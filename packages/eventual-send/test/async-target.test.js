import test from 'ava';
import harden from '@endo/harden';

import { makeAsyncHandler } from '../src/async/handler.js';
import { makeAsyncReflect } from '../src/async/reflect.js';
import { makeAsyncTargetFactoryConstructor } from '../src/async/target.js';

const makeResult = value =>
  harden(Promise.resolve(value));

const waitForImmediate = () =>
  new Promise(resolve => {
    setImmediate(resolve);
  });

/**
 * @param {InstanceType<ReturnType<typeof makeAsyncTargetFactoryConstructor>>} targets
 * @param {object} step
 * @returns {Promise<unknown>}
 */
const observeStep = (targets, step) =>
  new Promise((resolve, reject) => {
    targets.promiseWatch(step, {
      onFulfilled: resolve,
      onRejected: reject,
    });
  });

test('makeAsyncTargetFactoryConstructor returns a hardened constructor', t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const partialHandler = { get: () => makeResult('handled') };
  const targets = new AsyncTargetFactory(partialHandler);

  t.true(Object.isFrozen(makeAsyncTargetFactoryConstructor));
  t.true(Object.isFrozen(AsyncTargetFactory));
  t.true(Object.isFrozen(AsyncTargetFactory.prototype));
  t.true(Object.isFrozen(targets));
  t.true(Object.isFrozen(partialHandler));
  t.deepEqual(Object.keys(AsyncTargetFactory.prototype), []);
  t.throws(
    () => Reflect.apply(AsyncTargetFactory, undefined, [partialHandler]),
    { message: 'AsyncTargetFactory must be called with new' },
  );
});

test('objectCreate registers fresh mutable targets without exposing handlers', async t => {
  const asyncHandlers = new WeakMap();
  const partialHandler = harden({
    get(target, key) {
      return makeResult(`handled ${String(key)}`);
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const prototype = { inherited: true };
  const properties = {
    described: {
      value: 2,
      enumerable: false,
      writable: true,
      configurable: true,
    },
  };

  const first = targets.objectCreate(prototype, properties);
  const second = targets.objectCreate(prototype);
  t.not(first, second);
  t.is(Object.getPrototypeOf(first), prototype);
  t.is(asyncHandlers.get(first), partialHandler);
  t.is(asyncHandlers.get(second), partialHandler);
  t.deepEqual(Object.getOwnPropertyDescriptor(first, 'described'), {
    value: 2,
    enumerable: false,
    writable: true,
    configurable: true,
  });
  t.deepEqual(Reflect.ownKeys(first), ['described']);
  t.false(Object.isFrozen(first));
  Reflect.set(first, 'local', 1);
  t.is(Reflect.get(first, 'local'), 1);

  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );
  const result = await reflectAsync.get(first, 'value', first);
  t.is(result, 'handled value');
  t.deepEqual(Reflect.ownKeys(first), ['described', 'local']);
});

test('object targets use local fallback for absent handler operations', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const target = new AsyncTargetFactory(
    harden({ get: () => makeResult('custom') }),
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
      return makeResult('async value');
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
      return makeResult('handled');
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

test('functionCreate registers a distinct transparent callable', async t => {
  const asyncHandlers = new WeakMap();
  const calls = [];
  const partialHandler = harden({
    apply(target, thisArg, args) {
      calls.push([target, thisArg, args]);
      return makeResult('async result');
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  /**
   * @this {{ prefix: string }}
   * @param {number} left
   * @param {number} right
   */
  function original(left, right) {
    return `${this.prefix}${left + right}`;
  }
  const wrapped = targets.functionCreate(original);

  t.not(wrapped, original);
  t.is(asyncHandlers.get(wrapped), partialHandler);
  t.false(asyncHandlers.has(original));
  t.is(wrapped.name, original.name);
  t.is(wrapped.length, original.length);
  t.deepEqual(
    Object.getOwnPropertyDescriptor(wrapped, 'prototype'),
    Object.getOwnPropertyDescriptor(original, 'prototype'),
  );
  t.false(Object.isFrozen(wrapped));
  t.is(Reflect.apply(wrapped, { prefix: 'sum:' }, [2, 3]), 'sum:5');

  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );
  const receiver = { prefix: 'ignored:' };
  const result = await reflectAsync.apply(wrapped, receiver, [4, 5]);
  t.is(result, 'async result');
  t.deepEqual(calls, [[wrapped, receiver, [4, 5]]]);
});

test('functionCreate preserves ordinary method invocation', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  /**
   * @this {{ value: number }}
   * @param {number} increment
   */
  function add(increment) {
    this.value += increment;
    return this.value;
  }
  const wrapped = targets.functionCreate(add);
  const receiver = { value: 1, add: wrapped };
  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  const result = await reflectAsync.invoke(receiver, receiver, 'add', [2]);
  t.is(result, 3);
  t.is(receiver.value, 3);
});

test('functionCreate preserves construction and new.target behavior', t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  function Original(value) {
    this.value = value;
    this.newTarget = new.target;
  }
  const Wrapped = targets.functionCreate(Original);

  const direct = new Wrapped(1);
  t.true(direct instanceof Original);
  t.is(direct.value, 1);
  t.is(direct.newTarget, Original);

  class Derived extends Wrapped {}
  const derived = new Derived(2);
  t.true(derived instanceof Derived);
  t.true(derived instanceof Original);
  t.is(derived.value, 2);
  t.true(Object.is(derived.newTarget, Derived));
});

test('functionCreate preserves non-constructability', t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  const original = (left, right) => left + right;
  const wrapped = targets.functionCreate(original);

  t.is(wrapped(2, 3), 5);
  t.is(wrapped.name, original.name);
  t.is(wrapped.length, original.length);
  t.false(Object.hasOwn(wrapped, 'prototype'));
  t.throws(() => Reflect.construct(wrapped, []), { instanceOf: TypeError });
});

test('promiseResolve creates and registers a fresh promise identity', async t => {
  const asyncHandlers = new WeakMap();
  const partialHandler = harden({});
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const resolution = Promise.resolve({ value: 1 });
  const target = targets.promiseResolve(resolution);

  t.not(target, resolution);
  t.is(asyncHandlers.get(target), partialHandler);
  const result = await target;
  t.deepEqual(result, { value: 1 });
});

test('promiseResolve dispatches on its identity before settlement', async t => {
  const asyncHandlers = new WeakMap();
  /** @type {(value: { value: string }) => void} */
  let resolve = () => {
    throw Error('Promise resolver was not initialized');
  };
  const pending = new Promise(r => {
    resolve = r;
  });
  const calls = [];
  const partialHandler = harden({
    get(target, key, receiver) {
      calls.push([target, key, receiver]);
      return makeResult('pipelined');
    },
  });
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const target = targets.promiseResolve(pending);
  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  const result = await reflectAsync.get(target, 'value', target);
  t.is(result, 'pipelined');
  t.deepEqual(calls, [[target, 'value', target]]);

  resolve({ value: 'settled' });
  t.deepEqual(await target, { value: 'settled' });
});

test('promiseResolve follows fulfillment for local fallback', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  const target = targets.promiseResolve({ inherited: 3 });
  const reflectAsync = makeAsyncReflect(
    Promise,
    makeAsyncHandler(asyncHandlers),
  );

  const result = await reflectAsync.get(target, 'inherited', target);
  t.is(result, 3);
});

test('promiseResolve retains native thenable and rejection behavior', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  let assimilated = false;
  const target = targets.promiseResolve({
    then(resolve) {
      assimilated = true;
      resolve?.('fulfilled');
    },
  });
  const reason = Error('rejected');
  const rejected = targets.promiseResolve(Promise.reject(reason));

  const fulfillment = await target;
  t.is(fulfillment, 'fulfilled');
  t.true(assimilated);
  t.is(await t.throwsAsync(rejected), reason);
});

test('promiseWatch returns a registered opaque PromiseStep', async t => {
  const asyncHandlers = new WeakMap();
  const partialHandler = harden({});
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const step = targets.promiseWatch(1);

  t.is(Object.getPrototypeOf(step), null);
  t.deepEqual(Reflect.ownKeys(step), []);
  t.true(Object.isFrozen(step));
  t.is(asyncHandlers.get(step), partialHandler);

  const result = await observeStep(targets, step);
  t.is(result, 1);
});

test('stepWithResolver returns a registered step and hardened resolver', async t => {
  const asyncHandlers = new WeakMap();
  const partialHandler = harden({});
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(partialHandler);
  const kit = targets.stepWithResolver();
  const { step, resolver } = kit;

  t.true(Object.isFrozen(kit));
  t.true(Object.isFrozen(resolver));
  t.true(Object.isFrozen(resolver.resolve));
  t.true(Object.isFrozen(resolver.reject));
  t.is(Object.getPrototypeOf(step), null);
  t.deepEqual(Reflect.ownKeys(step), []);
  t.true(Object.isFrozen(step));
  t.is(asyncHandlers.get(step), partialHandler);

  t.is(resolver.resolve(4), undefined);
  t.is(resolver.reject(Error('ignored')), undefined);
  const result = await observeStep(targets, step);
  t.is(result, 4);
});

test('stepWithResolver rejects once and rejects self-resolution', async t => {
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(new WeakMap());
  const targets = new AsyncTargetFactory(harden({}));
  const reason = Error('rejected');
  const rejected = targets.stepWithResolver();

  t.is(rejected.resolver.reject(reason), undefined);
  t.is(rejected.resolver.resolve(1), undefined);
  await t.throwsAsync(observeStep(targets, rejected.step), { is: reason });

  const selfResolved = targets.stepWithResolver();
  selfResolved.resolver.resolve(selfResolved.step);
  await t.throwsAsync(observeStep(targets, selfResolved.step), {
    instanceOf: TypeError,
    message: 'Cannot resolve a PromiseStep with itself',
  });
});

test('promiseWatch delivers fulfillment later with context', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  const events = [];
  const step = targets.promiseWatch(
    Promise.resolve(2),
    {
      onForwarded(next, label) {
        events.push(['forwarded', next, label]);
      },
      onFulfilled(value, label) {
        events.push(['fulfilled', value, label]);
        const numberValue = /** @type {number} */ (value);
        return numberValue + 1;
      },
      onRejected(reason, label) {
        events.push(['rejected', reason, label]);
      },
    },
    'context',
  );

  t.deepEqual(events, []);
  await waitForImmediate();
  t.deepEqual(events, [['fulfilled', 2, 'context']]);
  const result = await observeStep(targets, step);
  t.is(result, 3);
});

test('promiseWatch handles rejection and adopts callback results', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  const reason = Error('source failed');
  const step = targets.promiseWatch(
    Promise.reject(reason),
    {
      onRejected(received, increment) {
        t.is(received, reason);
        const numberIncrement = /** @type {number} */ (increment);
        return Promise.resolve(numberIncrement + 1);
      },
    },
    4,
  );

  const result = await observeStep(targets, step);
  t.is(result, 5);

  const callbackReason = Error('callback failed');
  const rejectedStep = targets.promiseWatch('value', {
    onFulfilled() {
      throw callbackReason;
    },
  });
  await t.throwsAsync(observeStep(targets, rejectedStep), {
    is: callbackReason,
  });
});

test('promiseWatch preserves rejection without an onRejected callback', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  const reason = Error('unhandled by watcher');
  let fulfilled = false;
  const step = targets.promiseWatch(Promise.reject(reason), {
    onFulfilled() {
      fulfilled = true;
    },
  });

  await t.throwsAsync(observeStep(targets, step), { is: reason });
  t.false(fulfilled);
});

test('promiseWatch fulfills non-Promissories and adopts local steps', async t => {
  const asyncHandlers = new WeakMap();
  const AsyncTargetFactory = makeAsyncTargetFactoryConstructor(asyncHandlers);
  const targets = new AsyncTargetFactory(harden({}));
  let rejected = false;
  const inner = targets.promiseWatch(7, {
    onRejected() {
      rejected = true;
    },
  });
  const outer = targets.promiseWatch('start', {
    onFulfilled() {
      return inner;
    },
    onRejected() {
      rejected = true;
    },
  });

  t.false(rejected);
  const result = await observeStep(targets, outer);
  t.is(result, 7);
  t.false(rejected);
});
