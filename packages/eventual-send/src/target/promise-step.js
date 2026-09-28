// @ts-check

import harden from '@endo/harden';

/**
 * @typedef {{
 *   onForwarded?: (next: unknown, ...context: unknown[]) => void,
 *   onFulfilled?: (fulfilment: unknown, ...context: unknown[]) => unknown,
 *   onRejected?: (reason: unknown, ...context: unknown[]) => unknown,
 * }} PromissoryWatcher
 */

/**
 * @typedef {
 *   | { status: 'fulfilled', value: unknown }
 *   | { status: 'rejected', reason: unknown }
 * } PromiseStepOutcome
 */

/** @param {unknown} value */
const isObject = value =>
  (typeof value === 'object' && value !== null) || typeof value === 'function';

/**
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 * }} powers
 */
export const makePromiseStepTargetMethods = ({ register }) => {
  /** @type {WeakMap<object, Promise<PromiseStepOutcome>>} */
  const promiseStepToOutcome = new WeakMap();

  /** @param {unknown} value */
  const fulfilled = value => Object.freeze({ status: 'fulfilled', value });
  /** @param {unknown} reason */
  const rejected = reason => Object.freeze({ status: 'rejected', reason });

  /**
   * @param {unknown} value
   * @returns {Promise<PromiseStepOutcome>}
   */
  const settle = value => {
    const known = isObject(value)
      ? promiseStepToOutcome.get(value)
      : undefined;
    if (known !== undefined) {
      return known;
    }
    return Promise.resolve()
      .then(() => value)
      .then(fulfilled, rejected);
  };

  return harden({
    /**
     * @param {unknown} [value]
     * @param {PromissoryWatcher} [watcher]
     * @param {...unknown} context
     * @returns {object}
     */
    promiseWatch(value, watcher, ...context) {
      const step = register(this, harden(Object.create(null)));
      const contextArgs = Object.freeze([...context]);
      const transformed = settle(value).then(outcome => {
        const callback =
          outcome.status === 'fulfilled'
            ? watcher?.onFulfilled
            : watcher?.onRejected;
        if (callback == null) {
          return outcome;
        }
        const input =
          outcome.status === 'fulfilled' ? outcome.value : outcome.reason;
        return settle(Reflect.apply(callback, watcher, [input, ...contextArgs]));
      });
      const outcome = transformed.then(
        result => result,
        reason => rejected(reason),
      );
      promiseStepToOutcome.set(step, outcome);

      // TODO(mfig): Share PromiseStep forwarding with makeAsyncHandler so
      // settled steps participate in shorten(), and report those controlled
      // edges through watcher.onForwarded. This factory-local registry only
      // provides settlement observation and chaining for now.
      return step;
    },
  });
};

harden(makePromiseStepTargetMethods);
