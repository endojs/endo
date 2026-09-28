// @ts-check

import harden from '@endo/harden';

/** @import { AsyncHandler } from './async-handler.js' */

/** @typedef {{ readonly name: string, readonly length: number }} FunctionObject */

const constructDetectHandler = harden({
  /** @param {object} target */
  construct(target) {
    return target;
  },
});

/** @param {FunctionObject} candidate */
const isConstructor = candidate => {
  try {
    const probe = new Proxy(candidate, constructDetectHandler);
    Reflect.construct(/** @type {new () => object} */ (probe), []);
    return true;
  } catch (_error) {
    return false;
  }
};
harden(isConstructor);

/**
 * @template {FunctionObject} T
 * @param {T} original
 * @returns {T}
 */
const wrapFunction = original => {
  const callable = /** @type {(...args: unknown[]) => unknown} */ (
    /** @type {unknown} */ (original)
  );
  const constructable = /** @type {new (...args: unknown[]) => object} */ (
    /** @type {unknown} */ (original)
  );
  const { [original.name]: result } = isConstructor(original)
    ? {
        // A method shorthand would not be constructable.
        [original.name]: function wrapper(...args) {
          switch (new.target) {
            case undefined:
              return Reflect.apply(callable, this, args);
            case result:
              return Reflect.construct(constructable, args);
            default:
              return Reflect.construct(constructable, args, new.target);
          }
        },
      }
    : {
        [original.name](...args) {
          return Reflect.apply(callable, this, args);
        },
      };

  for (const property of ['name', 'length', 'prototype']) {
    const descriptor = Reflect.getOwnPropertyDescriptor(original, property);
    if (descriptor === undefined) {
      Reflect.deleteProperty(result, property);
    } else {
      Reflect.defineProperty(result, property, descriptor);
    }
  }

  return /** @type {T} */ (/** @type {unknown} */ (result));
};
harden(wrapFunction);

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
     * @template T
     * @param {T | PromiseLike<T>} resolution
     * @returns {Promise<T>}
     */
    promiseResolve(resolution) {
      const target = new Promise(resolve => resolve(resolution));
      return register(this, target);
    }

    /**
     * @param {object | null} prototype
     * @param {PropertyDescriptorMap} [properties]
     * @returns {object}
     */
    objectCreate(prototype, properties) {
      const target =
        properties === undefined
          ? Object.create(prototype)
          : Object.create(prototype, properties);
      return register(this, target);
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

    /**
     * @template {FunctionObject} T
     * @param {T} wrappedFunction
     * @returns {T}
     */
    functionCreate(wrappedFunction) {
      return register(this, wrapFunction(wrappedFunction));
    }
  }

  return harden(AsyncTargetFactory);
};

harden(makeAsyncTargetFactoryConstructor);
