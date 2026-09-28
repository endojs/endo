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

/** @type {WeakMap<object, Promise<PromiseStepOutcome>>} */
const promiseStepToOutcome = new WeakMap();

/** @param {PromiseLike<unknown>} result */
export const makeResultStep = result => {
  const step = harden(Object.create(null));
  promiseStepToOutcome.set(
    step,
    Promise.resolve(result).then(
      value =>
        Object.freeze({ status: /** @type {const} */ ('fulfilled'), value }),
      reason =>
        Object.freeze({ status: /** @type {const} */ ('rejected'), reason }),
    ),
  );
  return step;
};

/** @param {unknown} value */
export const watchPromise = value =>
  Promise.resolve(value).then(resolved => {
    const outcome = isObject(resolved)
      ? promiseStepToOutcome.get(resolved)
      : undefined;
    if (outcome === undefined) {
      return resolved;
    }
    return outcome.then(result => {
      if (result.status === 'rejected') {
        throw result.reason;
      }
      return watchPromise(result.value);
    });
  });

harden(makeResultStep);
harden(watchPromise);

/**
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 *   forwarding?: import('../async/handler.js').AsyncHandlerForwardingPowers,
 * }} powers
 */
export const makePromiseStepTargetMethods = ({ register, forwarding }) => {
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
     * @returns {{
     *   step: object,
     *   resolver: {
     *     resolve: (value: unknown) => void,
     *     reject: (reason: unknown) => void,
     *   },
     * }}
     */
    stepWithResolver() {
      const step = register(this, harden(Object.create(null)));
      /** @type {(outcome: PromiseStepOutcome) => void} */
      let finish = () => {
        throw Error('PromiseStep resolver was not initialized');
      };
      const outcome = new Promise(resolve => {
        finish = resolve;
      });
      promiseStepToOutcome.set(step, outcome);
      let settled = false;

      /** @param {unknown} value */
      const resolve = value => {
        if (settled) {
          return;
        }
        settled = true;
        if (Object.is(value, step)) {
          finish(rejected(TypeError('Cannot resolve a PromiseStep with itself')));
          return;
        }
        forwarding?.recordForwarding(step, value);
        settle(value).then(finish);
      };

      /** @param {unknown} reason */
      const reject = reason => {
        if (settled) {
          return;
        }
        settled = true;
        finish(rejected(reason));
      };

      return harden({ step, resolver: { resolve, reject } });
    },

    /**
     * @param {unknown} [value]
     * @param {PromissoryWatcher} [watcher]
     * @param {...unknown} context
     * @returns {object}
     */
    promiseWatch(value, watcher, ...context) {
      const step = register(this, harden(Object.create(null)));
      const contextArgs = Object.freeze([...context]);
      /** @type {Promise<PromiseStepOutcome>} */
      let forwardingCallbacks = Promise.resolve(fulfilled(undefined));
      const onForwarded = watcher?.onForwarded;
      const unsubscribe =
        forwarding === undefined || onForwarded == null
          ? undefined
          : forwarding.subscribeForwarding(value, next => {
              forwardingCallbacks = forwardingCallbacks.then(previous => {
                if (previous.status === 'rejected') {
                  return previous;
                }
                return Promise.resolve()
                  .then(() =>
                    Reflect.apply(onForwarded, watcher, [
                      next,
                      ...contextArgs,
                    ]),
                  )
                  .then(
                    () => fulfilled(undefined),
                    reason => rejected(reason),
                  );
              });
            });
      const transformed = settle(value).then(outcome => {
        unsubscribe?.();
        return forwardingCallbacks.then(forwardingOutcome => {
          if (forwardingOutcome.status === 'rejected') {
            throw forwardingOutcome.reason;
          }
          const callback =
            outcome.status === 'fulfilled'
              ? watcher?.onFulfilled
              : watcher?.onRejected;
          if (callback == null) {
            return outcome;
          }
          const input =
            outcome.status === 'fulfilled' ? outcome.value : outcome.reason;
          return settle(
            Reflect.apply(callback, watcher, [input, ...contextArgs]),
          );
        });
      });
      const outcome = transformed.then(
        result => {
          if (result.status === 'fulfilled') {
            forwarding?.recordForwarding(step, result.value);
          }
          return result;
        },
        reason => rejected(reason),
      );
      promiseStepToOutcome.set(step, outcome);
      return step;
    },
  });
};

harden(makePromiseStepTargetMethods);
