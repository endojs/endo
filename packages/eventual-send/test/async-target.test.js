import test from 'ava';
import harden from '@endo/harden';

import { makeAsyncHandler } from '../src/async-handler.js';
import { makeAsyncReflect } from '../src/async-reflect.js';
import { makeAsyncTargetFactoryConstructor } from '../src/async-target.js';

const makeEnvelope = value =>
  harden(Promise.resolve(harden({ result: harden(Promise.resolve(value)) })));

test('makeAsyncTargetFactoryConstructor returns a hardened constructor', t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const partialHandler = { get: () => makeEnvelope('handled') };
  const targets = new AsyncTargetFactory(partialHandler);

  t.true(Object.isFrozen(makeAsyncTargetFactoryConstructor));
  t.true(Object.isFrozen(AsyncTargetFactory));
  t.true(Object.isFrozen(AsyncTargetFactory.prototype));
  t.true(Object.isFrozen(targets));
  t.true(Object.isFrozen(partialHandler));
});

test('objectCreate registers fresh mutable targets without exposing handlers', async t => {
  const asyncHandlers = new WeakMap();
  const partialHandler = harden({
    get(target, key) {
      return makeEnvelope(`handled ${String(key)}`);
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const prototype = { inherited: true };

  const first = targets.objectCreate(prototype);
  const second = targets.objectCreate(prototype);
  t.not(first, second);
  t.is(Object.getPrototypeOf(first), prototype);
  t.is(asyncHandlers.get(first), partialHandler);
  t.is(asyncHandlers.get(second), partialHandler);
  t.deepEqual(Reflect.ownKeys(first), []);
  t.false(Object.isFrozen(first));
  Reflect.set(first, 'local', 1);
  t.is(Reflect.get(first, 'local'), 1);

  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );
  const result = await reflectAsync.get(first, 'value', first);
  t.is(result, 'handled value');
  t.deepEqual(Reflect.ownKeys(first), ['local']);
});

test('object targets use local fallback for absent handler operations', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const target = new AsyncTargetFactory(
    harden({ get: () => makeEnvelope('custom') }),
  ).objectCreate(null);
  Reflect.set(target, 'visible', true);
  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  const hasVisible = await reflectAsync.has(target, 'visible');
  const ownKeys = await reflectAsync.ownKeys(target);
  t.true(hasVisible);
  t.deepEqual(ownKeys, ['visible']);
});

test('newProxy registers the proxy identity and preserves proxy behavior', async t => {
  const asyncHandlers = new WeakMap();
  const calls = [];
  const partialHandler = harden({
    get(target, key) {
      calls.push([target, key]);
      return makeEnvelope('async value');
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const proxyTarget = { ordinary: 1 };
  const proxy = targets.newProxy(proxyTarget, {
    get(target, key, receiver) {
      if (key === 'ordinary') {
        return Reflect.get(target, key, receiver) + 1;
      }
      return Reflect.get(target, key, receiver);
    },
  });

  t.not(proxy, proxyTarget);
  t.is(asyncHandlers.get(proxy), partialHandler);
  t.false(asyncHandlers.has(proxyTarget));
  t.is(proxy.ordinary, 2);

  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );
  const result = await reflectAsync.get(proxy, 'eventual', proxy);
  t.is(result, 'async value');
  t.deepEqual(calls, [[proxy, 'eventual']]);
});

test('proxyRevocable removes its association and revokes synchronously', async t => {
  const asyncHandlers = new WeakMap();
  let calls = 0;
  const partialHandler = harden({
    get() {
      calls += 1;
      return makeEnvelope('handled');
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const proxyTarget = { value: 1 };
  const revocable = targets.proxyRevocable(proxyTarget, {});
  const { proxy, revoke } = revocable;
  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  t.true(Object.isFrozen(revocable));
  t.true(Object.isFrozen(revoke));
  t.is(asyncHandlers.get(proxy), partialHandler);
  const value = await reflectAsync.get(proxy, 'value', proxy);
  t.is(value, 'handled');
  t.is(calls, 1);

  revoke();
  t.false(asyncHandlers.has(proxy));
  t.throws(() => proxy.value, { instanceOf: TypeError });
  await t.throwsAsync(() => reflectAsync.get(proxy, 'value', proxy), {
    instanceOf: TypeError,
  });
  t.is(calls, 1);
  t.false(Object.isFrozen(proxyTarget));
});
