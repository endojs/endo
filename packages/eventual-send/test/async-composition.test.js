import test from 'ava';
import harden from '@endo/harden';

import { makeAsyncClient } from '../src/async-client.js';
import { makeAsyncHandler } from '../src/async-handler.js';
import { makeAsyncReflect } from '../src/async-reflect.js';
import { makeAsyncTargetFactoryConstructor } from '../src/async-target.js';

const makeEnvelope = value =>
  harden(Promise.resolve(harden({ result: harden(Promise.resolve(value)) })));

const waitForImmediate = () =>
  new Promise(resolve => {
    setImmediate(resolve);
  });

const makeComposition = () => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const reflectAsync = makeAsyncReflect(Promise, handler);
  const client = makeAsyncClient(Promise, reflectAsync);
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  return {
    asyncHandlers,
    handler,
    reflectAsync,
    client,
    AsyncTargetFactory,
  };
};

test('shared components dispatch client operations to target handlers', async t => {
  const { client, AsyncTargetFactory } = makeComposition();
  const calls = [];
  const targets = new AsyncTargetFactory(
    harden({
      invoke(target, thisArg, key, args) {
        calls.push([target, thisArg, key, args]);
        return makeEnvelope('handled');
      },
    }),
  );
  const target = targets.objectCreate(null);

  const result = await client(target).run(1, 2);
  t.is(result, 'handled');
  t.deepEqual(calls, [[target, target, 'run', [1, 2]]]);
});

test('independent handler tables do not leak target associations', async t => {
  const first = makeComposition();
  const second = makeComposition();
  const targets = new first.AsyncTargetFactory(
    harden({ get: () => makeEnvelope('custom') }),
  );
  const target = targets.objectCreate(null, {
    value: { value: 'local', enumerable: true },
  });

  const custom = await first.reflectAsync.get(target, 'value', target);
  const local = await second.reflectAsync.get(target, 'value', target);
  t.is(custom, 'custom');
  t.is(local, 'local');
  t.false(second.asyncHandlers.has(target));
});

test('dispatching handlers retain independent forwarding forests', async t => {
  const asyncHandlers = new WeakMap();
  const handlerCalls = [];
  const partialHandler = harden({
    get(target) {
      handlerCalls.push(target);
      return makeEnvelope('custom');
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  /** @type {(value: unknown) => void} */
  let resolve = _value => {
    throw Error('Promise resolver was not initialized');
  };
  const pending = new Promise(r => {
    resolve = r;
  });
  const target = targets.promiseResolve(pending);
  const firstReflect = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );
  const secondReflect = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  const pipelined = await firstReflect.get(target, 'value', target);
  t.is(pipelined, 'custom');
  resolve({ value: 'settled' });
  await waitForImmediate();

  const shortened = await firstReflect.get(target, 'value', target);
  const independent = await secondReflect.get(target, 'value', target);
  t.is(shortened, 'settled');
  t.is(independent, 'custom');
  t.deepEqual(handlerCalls, [target, target]);
});

test('composition hardens public surfaces without freezing targets', t => {
  const {
    handler,
    reflectAsync,
    client,
    AsyncTargetFactory,
    asyncHandlers,
  } = makeComposition();
  const targets = new AsyncTargetFactory(harden({}));
  const target = targets.objectCreate(null);

  t.true(Object.isFrozen(makeAsyncHandler));
  t.true(Object.isFrozen(makeAsyncReflect));
  t.true(Object.isFrozen(makeAsyncClient));
  t.true(Object.isFrozen(makeAsyncTargetFactoryConstructor));
  t.true(Object.isFrozen(handler));
  t.true(Object.isFrozen(reflectAsync));
  t.true(Object.isFrozen(client));
  t.true(Object.isFrozen(AsyncTargetFactory));
  t.true(Object.isFrozen(targets));
  t.false(Object.isFrozen(target));
  Reflect.set(target, 'mutable', true);
  t.true(Reflect.get(target, 'mutable'));
  t.true(asyncHandlers.has(target));
});

test('ponyfills do not install proposed globals', t => {
  t.false(Object.hasOwn(Reflect, 'async'));
  t.false(Object.hasOwn(Proxy, 'async'));
  t.false(Object.hasOwn(globalThis, 'AsyncTargetFactory'));
});
