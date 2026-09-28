// @ts-check

import harden from '@endo/harden';

import { makeAsyncClient } from './async-client.js';
import { makeAsyncHandler } from './async-handler.js';
import { makeAsyncReflect } from './async-reflect.js';
import { makeAsyncTargetFactoryConstructor } from './async-target.js';

/**
 * @param {Pick<PromiseConstructor, 'resolve' | 'reject'>} [PromiseCtor]
 */
export const makeAsyncKit = (PromiseCtor = Promise) => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const asyncReflect = makeAsyncReflect(PromiseCtor, handler);
  const asyncClient = makeAsyncClient(PromiseCtor, asyncReflect);
  const AsyncTargetFactory =
    makeAsyncTargetFactoryConstructor(asyncHandlers, handler);

  return harden({ asyncReflect, asyncClient, AsyncTargetFactory });
};

harden(makeAsyncKit);
