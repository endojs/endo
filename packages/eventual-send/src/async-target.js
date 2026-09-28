// @ts-check

import harden from '@endo/harden';

/** @import { AsyncHandler } from './async-handler.js' */

/**
 * @param {WeakMap<object, Partial<AsyncHandler>>} asyncHandlers
 */
export const makeAsyncTargetFactoryConstructor = asyncHandlers => {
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

  class AsyncTargetFactory {
    /** @param {Partial<AsyncHandler>} handler */
    constructor(handler) {
      instanceToHandler.set(this, harden(handler));
      harden(this);
    }

    /**
     * @param {object | null} prototype
     * @returns {object}
     */
    objectCreate(prototype) {
      return register(this, Object.create(prototype));
    }

    /**
     * @template T
     * @param {T & object} proxyTarget
     * @param {ProxyHandler<T & object>} proxyHandler
     * @returns {T & object}
     */
    newProxy(proxyTarget, proxyHandler) {
      return register(this, new Proxy(proxyTarget, proxyHandler));
    }

    /**
     * @template T
     * @param {T & object} proxyTarget
     * @param {ProxyHandler<T & object>} proxyHandler
     * @returns {{ proxy: T & object, revoke: () => void }}
     */
    proxyRevocable(proxyTarget, proxyHandler) {
      const revocable = Proxy.revocable(proxyTarget, proxyHandler);
      const { proxy } = revocable;
      register(this, proxy);
      const revoke = harden(() => {
        asyncHandlers.delete(proxy);
        revocable.revoke();
      });
      return Object.freeze({ proxy, revoke });
    }
  }

  return harden(AsyncTargetFactory);
};

harden(makeAsyncTargetFactoryConstructor);
