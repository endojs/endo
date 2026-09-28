import test from 'ava';
import harden from '@endo/harden';

import { makeAsyncKit } from '../src/async-kit.js';

const makeEnvelope = value =>
  harden(Promise.resolve(harden({ result: harden(Promise.resolve(value)) })));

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
        return makeEnvelope('handled');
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
    harden({ get: () => makeEnvelope('custom') }),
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
