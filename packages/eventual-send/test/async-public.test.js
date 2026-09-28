import test from 'ava';
import harden from '@endo/harden';

import * as asyncPonyfill from '@endo/eventual-send/async.js';

test('async subpath exports only makeAsyncKit', async t => {
  t.deepEqual(Reflect.ownKeys(asyncPonyfill), [
    'makeAsyncKit',
    Symbol.toStringTag,
  ]);
  t.true(Object.isFrozen(asyncPonyfill.makeAsyncKit));

  const { asyncReflect, asyncClient, AsyncTargetFactory } =
    asyncPonyfill.makeAsyncKit();
  const targets = new AsyncTargetFactory(harden({}));
  const target = targets.objectCreate(null, {
    value: { value: 3, enumerable: true },
  });

  const reflected = await asyncReflect.get(target, 'value', target);
  t.is(reflected, 3);
  t.is(await asyncClient(target).value, 3);
});
