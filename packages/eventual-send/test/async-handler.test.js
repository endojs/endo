import test from 'ava';
import harden from '@endo/harden';

import {
  localAsyncHandler,
  makeAsyncHandler,
} from '../src/async-handler.js';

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
