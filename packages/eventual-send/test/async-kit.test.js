import test from 'ava';
import harden from '@endo/harden';

import { makeAsyncKit } from '../src/async/kit.js';

const makeResult = value =>
  harden(Promise.resolve(value));

const waitForImmediate = () =>
  new Promise(resolve => {
    setImmediate(resolve);
  });

/**
 * @param {InstanceType<ReturnType<typeof makeAsyncKit>['AsyncTargetFactory']>} targets
 * @param {object} step
 */
const observeStep = (targets, step) =>
  new Promise((resolve, reject) => {
    targets.promiseWatch(step, {
      onFulfilled: resolve,
      onRejected: reject,
    });
  });

test('makeAsyncKit returns only the hardened public composition', t => {
  const kit = makeAsyncKit();

  t.true(Object.isFrozen(makeAsyncKit));
  t.true(Object.isFrozen(kit));
  t.deepEqual(Reflect.ownKeys(kit), [
    'asyncReflect',
    'asyncClient',
    'AsyncTargetFactory',
  ]);
  t.false(Object.hasOwn(kit, 'handler'));
  t.true(Object.isFrozen(kit.asyncReflect));
  t.true(Object.isFrozen(kit.asyncClient));
  t.true(Object.isFrozen(kit.AsyncTargetFactory));
});

test('makeAsyncKit composes target dispatch through its hidden handler', async t => {
  const { asyncClient, AsyncTargetFactory } = makeAsyncKit();
  const calls = [];
  const targets = new AsyncTargetFactory(
    harden({
      invoke(target, thisArg, key, args) {
        calls.push([target, thisArg, key, args]);
        return makeResult('handled');
      },
    }),
  );
  const target = targets.objectCreate(null);

  const result = await asyncClient(target).run(1, 2);
  t.is(result, 'handled');
  t.deepEqual(calls, [[target, target, 'run', [1, 2]]]);
});

test('makeAsyncKit instances keep handler associations isolated', async t => {
  const first = makeAsyncKit();
  const second = makeAsyncKit();
  const targets = new first.AsyncTargetFactory(
    harden({ get: () => makeResult('custom') }),
  );
  const target = targets.objectCreate(null, {
    value: { value: 'local', enumerable: true },
  });

  const custom = await first.asyncReflect.get(target, 'value', target);
  const local = await second.asyncReflect.get(target, 'value', target);
  t.is(custom, 'custom');
  t.is(local, 'local');
});

test('makeAsyncKit does not install proposed globals', t => {
  makeAsyncKit();
  t.false(Object.hasOwn(Reflect, 'async'));
  t.false(Object.hasOwn(Proxy, 'async'));
  t.false(Object.hasOwn(globalThis, 'AsyncTargetFactory'));
});

test('kit PromiseSteps shorten from their handler to their fulfillment', async t => {
  const { asyncReflect, AsyncTargetFactory } = makeAsyncKit();
  const calls = [];
  const targets = new AsyncTargetFactory(
    harden({
      get(target) {
        calls.push(target);
        return makeResult('pipelined');
      },
    }),
  );
  /** @type {(value: unknown) => void} */
  let resolveSource = () => t.fail('resolveSource was not initialized');
  const source = new Promise(resolve => {
    resolveSource = resolve;
  });
  const step = targets.promiseWatch(source);

  const pipelined = await asyncReflect.get(step, 'value', step);
  t.is(pipelined, 'pipelined');
  t.deepEqual(calls, [step]);

  const fulfillment = { value: 'settled' };
  resolveSource(fulfillment);
  await waitForImmediate();

  const settled = await asyncReflect.get(step, 'value', step);
  t.is(settled, 'settled');
  t.deepEqual(calls, [step]);
});

test('kit promiseWatch reports controlled forwarding before fulfillment', async t => {
  const { AsyncTargetFactory } = makeAsyncKit();
  const targets = new AsyncTargetFactory(harden({}));
  const events = [];
  /** @type {(value: unknown) => void} */
  let resolveSource = () => t.fail('resolveSource was not initialized');
  const source = new Promise(resolve => {
    resolveSource = resolve;
  });
  const step = targets.promiseWatch(
    source,
    {
      onForwarded(next, label) {
        events.push(['forwarded', next, label]);
      },
      onFulfilled(value, label) {
        events.push(['fulfilled', value, label]);
        return value;
      },
    },
    'context',
  );
  const fulfillment = harden({ value: 3 });

  t.deepEqual(events, []);
  resolveSource(fulfillment);
  const result = await observeStep(targets, step);

  t.is(result, fulfillment);
  t.deepEqual(events, [
    ['forwarded', fulfillment, 'context'],
    ['fulfilled', fulfillment, 'context'],
  ]);
});

test('kit promiseWatch observes PromiseStep forwarding and callback failure', async t => {
  const { AsyncTargetFactory } = makeAsyncKit();
  const targets = new AsyncTargetFactory(harden({}));
  const reason = Error('forwarding callback failed');
  const inner = targets.promiseWatch(4);
  const outer = targets.promiseWatch(inner, {
    onForwarded(next) {
      t.is(next, 4);
      throw reason;
    },
    onFulfilled() {
      t.fail('onFulfilled must not run after onForwarded fails');
    },
  });

  await t.throwsAsync(observeStep(targets, outer), { is: reason });
});

test('kit resolver steps expose controlled multi-hop forwarding', async t => {
  const { asyncReflect, AsyncTargetFactory } = makeAsyncKit();
  const calls = [];
  const targets = new AsyncTargetFactory(
    harden({
      get(target) {
        calls.push(target);
        return Promise.resolve('pipelined');
      },
    }),
  );
  const first = targets.stepWithResolver();
  const second = targets.stepWithResolver();
  const forwarded = [];
  const watched = targets.promiseWatch(first.step, {
    onForwarded(next) {
      forwarded.push(next);
    },
  });

  const pipelined = await asyncReflect.get(first.step, 'value', first.step);
  t.is(pipelined, 'pipelined');
  t.deepEqual(calls, [first.step]);

  const fulfillment = { value: 8 };
  first.resolver.resolve(second.step);
  second.resolver.resolve(fulfillment);

  const watchedResult = await observeStep(targets, watched);
  t.is(watchedResult, fulfillment);
  t.deepEqual(forwarded, [second.step, fulfillment]);
  const settled = await asyncReflect.get(first.step, 'value', first.step);
  t.is(settled, 8);
  t.deepEqual(calls, [first.step]);
});
