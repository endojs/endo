// @ts-check

import harden from '@endo/harden';

/**
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 * }} powers
 */
export const makePromiseTargetMethods = ({ register }) =>
  harden({
    /**
     * @template T
     * @param {T | PromiseLike<T>} resolution
     * @returns {Promise<T>}
     */
    promiseResolve(resolution) {
      const target = new Promise(resolve => resolve(resolution));
      return register(this, target);
    },
  });

harden(makePromiseTargetMethods);
