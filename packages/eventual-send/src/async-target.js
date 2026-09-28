// @ts-check

import harden from '@endo/harden';

import { makeFunctionTargetMethods } from './target/function.js';
import { getAsyncHandlerForwardingPowers } from './async-handler.js';
import { makeObjectTargetMethods } from './target/object.js';
import { makePromiseStepTargetMethods } from './target/promise-step.js';
import { makePromiseTargetMethods } from './target/promise.js';
import { makeProxyTargetMethods } from './target/proxy.js';

/** @import { AsyncHandler } from './async-handler.js' */

/**
 * @param {WeakMap<object, Partial<AsyncHandler>>} asyncHandlers
 * @param {AsyncHandler} [dispatchHandler]
 */
export const makeAsyncTargetFactoryConstructor = (
  asyncHandlers,
  dispatchHandler = undefined,
) => {
  /** @type {WeakMap<object, Partial<AsyncHandler>>} */
  const instanceToHandler = new WeakMap();

  /**
   * @template {object} T
   * @param {object} factory
   * @param {T} target
   * @returns {T}
   */
  const register = (factory, target) => {
    const handler = instanceToHandler.get(factory);
    if (handler === undefined) {
      throw TypeError('Invalid AsyncTargetFactory receiver');
    }
    asyncHandlers.set(target, handler);
    return target;
  };

  /** @param {object} target */
  const unregister = target => asyncHandlers.delete(target);
  const forwarding =
    dispatchHandler === undefined
      ? undefined
      : getAsyncHandlerForwardingPowers(dispatchHandler);
  const powers = harden({ register, unregister, forwarding });
  const methods = harden({
    ...makePromiseTargetMethods(powers),
    ...makePromiseStepTargetMethods(powers),
    ...makeProxyTargetMethods(powers),
    ...makeFunctionTargetMethods(powers),
    ...makeObjectTargetMethods(powers),
  });

  /**
   * @class
   * @param {Partial<AsyncHandler>} handler
   */
  function AsyncTargetFactory(handler) {
    if (new.target === undefined) {
      throw TypeError('AsyncTargetFactory must be called with new');
    }
    instanceToHandler.set(this, harden(handler));
    harden(this);
  }

  for (const [name, value] of Object.entries(methods)) {
    Object.defineProperty(AsyncTargetFactory.prototype, name, {
      value,
      writable: true,
      configurable: true,
      enumerable: false,
    });
  }

  /** @typedef {typeof methods} AsyncTargetFactoryInstance */
  /** @typedef {new (handler: Partial<AsyncHandler>) => AsyncTargetFactoryInstance} AsyncTargetFactoryConstructor */
  const Constructor = /** @type {AsyncTargetFactoryConstructor} */ (
    /** @type {unknown} */ (AsyncTargetFactory)
  );
  return harden(Constructor);
};

harden(makeAsyncTargetFactoryConstructor);
