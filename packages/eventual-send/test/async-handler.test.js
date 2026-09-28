import test from 'ava';
import harden from '@endo/harden';

import {
  localAsyncHandler,
  makeAsyncHandler,
} from '../src/async-handler.js';
import { makeAsyncReflect } from '../src/async-reflect.js';

/** @type {import('../src/async-handler.js').HandlerOptions} */
const options = harden({
  result: Promise.resolve(),
  senderContext: {},
  sendMode: 'send',
  harden: 'none',
});

const resultOf = async envelopeP => {
  const envelope = await envelopeP;
  return envelope.result;
};

const nextTurn = () => new Promise(resolve => setImmediate(resolve));

const makeEnvelope = value =>
  harden(Promise.resolve(harden({ result: harden(Promise.resolve(value)) })));

test('makeAsyncHandler returns independent hardened complete handlers', t => {
  const first = makeAsyncHandler();
  const second = makeAsyncHandler();

  t.not(first, second);
  t.true(Object.isFrozen(makeAsyncHandler));
  t.true(Object.isFrozen(first));
  t.deepEqual(Reflect.ownKeys(first), Reflect.ownKeys(localAsyncHandler));
  for (const operation of Reflect.ownKeys(localAsyncHandler)) {
    t.is(typeof first[operation], 'function');
  }
});

test('makeAsyncHandler retains local queue and completion behavior', async t => {
  let read = false;
  const target = {
    get value() {
      read = true;
      return 42;
    },
  };

  const envelopeP = makeAsyncHandler().get(
    target,
    'value',
    target,
    options,
  );
  t.false(read);
  const envelope = await envelopeP;
  t.true(Object.isFrozen(envelopeP));
  t.true(Object.isFrozen(envelope));
  t.true(Object.isFrozen(envelope.result));
  t.is(await envelope.result, 42);
  t.true(read);
});

test('makeAsyncHandler dispatches by exact identity with partial fallback', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const prototype = { inherited: 1 };
  const associated = Object.create(prototype);
  associated.local = 2;
  const sibling = Object.create(prototype);
  sibling.local = 3;
  const calls = [];
  const customEnvelope = harden({
    result: harden(Promise.resolve('custom')),
  });
  asyncHandlers.set(
    associated,
    harden({
      get(target, key, receiver, receivedOptions) {
        calls.push({ target, key, receiver, receivedOptions });
        return harden(Promise.resolve(customEnvelope));
      },
    }),
  );

  const customEnvelopeResult = await handler.get(
    associated,
    'local',
    associated,
    options,
  );
  t.is(customEnvelopeResult, customEnvelope);
  t.is(await customEnvelopeResult.result, 'custom');
  t.deepEqual(calls, [
    {
      target: associated,
      key: 'local',
      receiver: associated,
      receivedOptions: options,
    },
  ]);

  t.true(await resultOf(handler.has(associated, 'inherited', options)));
  t.is(await resultOf(handler.get(sibling, 'local', sibling, options)), 3);
  t.is(await resultOf(handler.optional(7, value => value, options)), 7);
});

test('makeAsyncHandler distinguishes proxy and target associations', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const target = { value: 'local' };
  const proxy = new Proxy(target, {});
  asyncHandlers.set(
    target,
    harden({
      get: () => harden(Promise.resolve(harden({ result: Promise.resolve('target') }))),
    }),
  );
  asyncHandlers.set(
    proxy,
    harden({
      get: () => harden(Promise.resolve(harden({ result: Promise.resolve('proxy') }))),
    }),
  );

  const targetResult = await resultOf(
    handler.get(target, 'value', target, options),
  );
  t.is(targetResult, 'target');
  t.is(await resultOf(handler.get(proxy, 'value', proxy, options)), 'proxy');
});

test('makeAsyncHandler looks up and invokes custom operations later', async t => {
  const events = [];
  class ObservedWeakMap extends WeakMap {
    get(target) {
      events.push(['get', target]);
      return super.get(target);
    }
  }
  const asyncHandlers = new ObservedWeakMap();
  const target = {};
  asyncHandlers.set(
    target,
    harden({
      ownKeys(receivedTarget) {
        events.push(['ownKeys', receivedTarget]);
        return harden(Promise.resolve(harden({ result: Promise.resolve(['ok']) })));
      },
    }),
  );

  const resultP = resultOf(
    makeAsyncHandler(asyncHandlers).ownKeys(target, options),
  );
  t.deepEqual(events, []);
  const result = await resultP;
  t.deepEqual(result, ['ok']);
  t.deepEqual(events, [
    ['get', target],
    ['ownKeys', target],
  ]);
});

test('makeAsyncHandler propagates custom failures without local retry', async t => {
  const reason = Error('custom failure');
  const target = {
    get value() {
      throw Error('local fallback must not run');
    },
  };
  const asyncHandlers = new WeakMap();
  asyncHandlers.set(
    target,
    harden({
      get() {
        throw reason;
      },
    }),
  );
  const handler = makeAsyncHandler(asyncHandlers);

  const thrown = await t.throwsAsync(() =>
    handler.get(target, 'value', target, options),
  );
  t.is(thrown, reason);

  asyncHandlers.set(target, harden({ get: 1 }));
  await t.throwsAsync(() => handler.get(target, 'value', target, options), {
    instanceOf: TypeError,
  });
});

test('associated promises dispatch while pending and shorten after settlement', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  /** @type {(value: unknown) => void} */
  let resolveTarget = () => t.fail('resolveTarget was not initialized');
  const pending = new Promise(resolve => {
    resolveTarget = resolve;
  });
  const resolution = { value: 'local' };
  const seen = [];
  asyncHandlers.set(
    pending,
    harden({
      get(target) {
        seen.push(['pending', target]);
        return makeEnvelope('pipelined');
      },
    }),
  );
  asyncHandlers.set(
    resolution,
    harden({
      get(target) {
        seen.push(['resolution', target]);
        return makeEnvelope('settled');
      },
    }),
  );

  const pipelined = await resultOf(
    handler.get(pending, 'value', pending, options),
  );
  t.is(pipelined, 'pipelined');
  t.deepEqual(seen, [['pending', pending]]);

  resolveTarget(resolution);
  await nextTurn();
  const settled = await resultOf(
    handler.get(pending, 'value', pending, options),
  );
  t.is(settled, 'settled');
  t.deepEqual(seen, [
    ['pending', pending],
    ['resolution', resolution],
  ]);
});

test('missing operations follow promises and cache discovered handlers', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const resolution = { value: 42 };
  asyncHandlers.set(
    resolution,
    harden({
      get(target) {
        t.is(target, resolution);
        return makeEnvelope(42);
      },
    }),
  );
  /** @type {(value: unknown) => void} */
  let resolveTarget = () => t.fail('resolveTarget was not initialized');
  const pending = new Promise(resolve => {
    resolveTarget = resolve;
  });

  const resultP = resultOf(handler.get(pending, 'value', pending, options));
  resolveTarget(resolution);
  const result = await resultP;
  t.is(result, 42);
  t.is(asyncHandlers.get(pending), asyncHandlers.get(resolution));
});

test('multi-hop forwarding shortens to the final target and ignores stale handlers', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  /** @type {(value: unknown) => void} */
  let resolveFirst = () => t.fail('resolveFirst was not initialized');
  /** @type {(value: unknown) => void} */
  let resolveSecond = () => t.fail('resolveSecond was not initialized');
  const first = new Promise(resolve => {
    resolveFirst = resolve;
  });
  const second = new Promise(resolve => {
    resolveSecond = resolve;
  });
  const finalTarget = { value: 'local' };
  const finalHandler = harden({
    get(target) {
      t.is(target, finalTarget);
      return makeEnvelope('final');
    },
  });
  asyncHandlers.set(finalTarget, finalHandler);

  const firstResultP = resultOf(
    handler.get(first, 'value', first, options),
  );
  resolveFirst(second);
  resolveSecond(finalTarget);
  const firstResult = await firstResultP;
  t.is(firstResult, 'final');

  asyncHandlers.set(
    first,
    harden({
      get: () => makeEnvelope('stale'),
    }),
  );
  const shortenedResult = await resultOf(
    handler.get(first, 'value', first, options),
  );
  t.is(shortenedResult, 'final');
});

test('promise following retargets matching receivers', async t => {
  const handler = makeAsyncHandler();
  const resolution = {
    method() {
      return this;
    },
  };
  const target = Promise.resolve(resolution);

  const result = await resultOf(
    handler.invoke(target, target, 'method', [], options),
  );
  t.is(result, resolution);
});

test('promise forwarding propagates rejection without local fallback', async t => {
  const handler = makeAsyncHandler();
  const reason = Error('forwarding failed');
  /** @type {(reason: unknown) => void} */
  let rejectTarget = () => t.fail('rejectTarget was not initialized');
  const target = new Promise((_resolve, reject) => {
    rejectTarget = reject;
  });

  const thrownP = t.throwsAsync(() =>
    handler.get(target, 'value', target, options),
  );
  rejectTarget(reason);
  const thrown = await thrownP;
  t.is(thrown, reason);
});

test('thenable inspection and forwarding occur in a future turn', async t => {
  const events = [];
  const thenable = {
    get then() {
      events.push('then');
      return resolve => resolve({ value: 4 });
    },
  };
  const resultP = resultOf(
    makeAsyncHandler().get(thenable, 'value', thenable, options),
  );
  t.deepEqual(events, []);
  const result = await resultP;
  t.is(result, 4);
  t.deepEqual(events, ['then']);
});

test('Reflect.async preserves associated promise identity until dispatch', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const reflectAsync = makeAsyncReflect(Promise, handler);
  /** @type {(value: unknown) => void} */
  let resolveTarget = () => t.fail('resolveTarget was not initialized');
  const pending = new Promise(resolve => {
    resolveTarget = resolve;
  });
  /** @type {Promise<unknown>} */
  let resultP;
  asyncHandlers.set(
    pending,
    harden({
      get(target, key, receiver, receivedOptions) {
        t.is(target, pending);
        t.is(receiver, pending);
        t.is(key, 'value');
        t.is(receivedOptions.result, resultP);
        return makeEnvelope('pipelined');
      },
    }),
  );

  resultP = reflectAsync.get(pending, 'value', pending);
  setImmediate(() => resolveTarget({ value: 'settled' }));
  const result = await resultP;
  t.is(result, 'pipelined');
});
