// @ts-check

import harden from '@endo/harden';
import { makeResultStep } from '../target/promise-step.js';

/**
 * @typedef {Required<import('./reflect.js').EventualOptions>} HandlerOptions
 */

/**
 * @param {() => unknown} operation
 * @param {HandlerOptions} options
 * @returns {Promise<unknown>}
 */
const queue = (operation, options) => {
  const operationResult = Promise.resolve().then(operation);
  const result = harden(
    options.harden === 'all'
      ? operationResult.then(
          value => harden(value),
          reason => {
            harden(reason);
            throw reason;
          },
        )
      : operationResult,
  );
  return options.sendMode === 'sendOnly'
    ? harden(Promise.resolve(makeResultStep(result)))
    : result;
};

const localOperations = harden({
  /**
   * @param {unknown} target
   * @param {PropertyKey} key
   * @param {unknown} receiver
   * @param {HandlerOptions} options
   */
  get(target, key, receiver, options) {
    return queue(
      () => Reflect.get(/** @type {object} */ (target), key, receiver),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {PropertyKey} key
   * @param {HandlerOptions} options
   */
  has(target, key, options) {
    return queue(
      () => Reflect.has(/** @type {object} */ (target), key),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {HandlerOptions} options
   */
  ownKeys(target, options) {
    return queue(
      () => Reflect.ownKeys(/** @type {object} */ (target)),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {unknown} thisArg
   * @param {readonly unknown[]} args
   * @param {HandlerOptions} options
   */
  apply(target, thisArg, args, options) {
    return queue(
      () =>
        Reflect.apply(
          /** @type {(...args: unknown[]) => unknown} */ (target),
          thisArg,
          /** @type {unknown[]} */ (args),
        ),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {unknown} thisArg
   * @param {PropertyKey} key
   * @param {readonly unknown[]} args
   * @param {HandlerOptions} options
   */
  invoke(target, thisArg, key, args, options) {
    return queue(() => {
      const method = Reflect.get(/** @type {object} */ (target), key);
      return Reflect.apply(
        /** @type {(...args: unknown[]) => unknown} */ (method),
        thisArg,
        /** @type {unknown[]} */ (args),
      );
    }, options);
  },

  /**
   * @param {unknown} target
   * @param {readonly unknown[]} args
   * @param {unknown} newTarget
   * @param {HandlerOptions} options
   */
  construct(target, args, newTarget, options) {
    return queue(
      () =>
        Reflect.construct(
          /** @type {new (...args: unknown[]) => object} */ (target),
          /** @type {unknown[]} */ (args),
          /** @type {new (...args: unknown[]) => object} */ (newTarget),
        ),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {PropertyKey} key
   * @param {unknown} value
   * @param {unknown} receiver
   * @param {HandlerOptions} options
   */
  set(target, key, value, receiver, options) {
    return queue(
      () => Reflect.set(/** @type {object} */ (target), key, value, receiver),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {PropertyKey} key
   * @param {HandlerOptions} options
   */
  deleteProperty(target, key, options) {
    return queue(
      () => Reflect.deleteProperty(/** @type {object} */ (target), key),
      options,
    );
  },

  /**
   * @param {unknown} target
   * @param {(value: any) => unknown} continuation
   * @param {HandlerOptions} options
   */
  optional(target, continuation, options) {
    return queue(
      () => (target == null ? undefined : continuation(target)),
      options,
    );
  },
});

/** @typedef {typeof localOperations} AsyncHandler */

/**
 * @typedef {object} AsyncHandlerForwardingPowers
 * @property {(target: unknown) => unknown} shorten
 * @property {(target: unknown, resolution: unknown) => unknown} recordForwarding
 * @property {(target: unknown, onForwarded: (next: unknown) => void) => () => void} subscribeForwarding
 */

/** @type {WeakMap<AsyncHandler, AsyncHandlerForwardingPowers>} */
const handlerToForwardingPowers = new WeakMap();

/**
 * @param {AsyncHandler} handler
 * @returns {AsyncHandlerForwardingPowers | undefined}
 */
export const getAsyncHandlerForwardingPowers = handler =>
  handlerToForwardingPowers.get(handler);

harden(getAsyncHandlerForwardingPowers);

/** @param {unknown} value */
const isObject = value =>
  (typeof value === 'object' && value !== null) || typeof value === 'function';

/**
 * @param {WeakMap<object, Partial<AsyncHandler>>} [asyncHandlers]
 * @returns {AsyncHandler}
 */
export const makeAsyncHandler = (asyncHandlers = new WeakMap()) => {
  /** @type {WeakMap<object, unknown>} */
  const forwardedTargetToTarget = new WeakMap();
  const observedTargets = new WeakSet();
  /**
   * @type {WeakMap<object, Set<{
   *   current: object | undefined,
   *   onForwarded: (next: unknown) => void,
   * }>>}
   */
  const forwardingSubscriptions = new WeakMap();

  /** @param {unknown} target */
  const shorten = target => {
    let mostResolved = target;
    while (
      isObject(mostResolved) &&
      forwardedTargetToTarget.has(mostResolved)
    ) {
      mostResolved = forwardedTargetToTarget.get(mostResolved);
    }
    while (isObject(target) && !Object.is(target, mostResolved)) {
      const parent = forwardedTargetToTarget.get(target);
      forwardedTargetToTarget.set(target, mostResolved);
      target = parent;
    }
    return mostResolved;
  };

  /**
   * @param {unknown} target
   * @param {unknown} resolution
   */
  const recordForwarding = (target, resolution) => {
    const source = shorten(target);
    const destination = shorten(resolution);
    if (isObject(source) && !Object.is(source, destination)) {
      forwardedTargetToTarget.set(source, destination);
      const subscriptions = forwardingSubscriptions.get(source);
      if (subscriptions !== undefined) {
        forwardingSubscriptions.delete(source);
        for (const subscription of subscriptions) {
          subscription.current = undefined;
          if (isObject(destination)) {
            const destinationSubscriptions =
              forwardingSubscriptions.get(destination) ?? new Set();
            destinationSubscriptions.add(subscription);
            forwardingSubscriptions.set(
              destination,
              destinationSubscriptions,
            );
            subscription.current = destination;
          }
          subscription.onForwarded(destination);
        }
      }
    }
    return shorten(target);
  };

  /** @param {unknown} target */
  const observe = target => {
    if (!isObject(target) || observedTargets.has(target)) {
      return;
    }
    observedTargets.add(target);
    Promise.resolve(target).then(
      resolution => recordForwarding(target, resolution),
      () => undefined,
    );
  };

  /**
   * @param {unknown} target
   * @param {(next: unknown) => void} onForwarded
   */
  const subscribeForwarding = (target, onForwarded) => {
    /** @type {{ current: object | undefined, onForwarded: (next: unknown) => void }} */
    const subscription = { current: undefined, onForwarded };
    const current = shorten(target);
    if (isObject(current)) {
      const subscriptions =
        forwardingSubscriptions.get(current) ?? new Set();
      subscriptions.add(subscription);
      forwardingSubscriptions.set(current, subscriptions);
      subscription.current = current;
      observe(current);
    }
    if (!Object.is(current, target)) {
      Promise.resolve().then(() => onForwarded(current));
    }
    return harden(() => {
      if (subscription.current !== undefined) {
        forwardingSubscriptions
          .get(subscription.current)
          ?.delete(subscription);
        subscription.current = undefined;
      }
    });
  };

  /**
   * @param {keyof AsyncHandler} operation
   * @param {unknown[]} args
   * @param {unknown} nextTarget
   */
  const retarget = (operation, args, nextTarget) => {
    const [target] = args;
    const nextArgs = [...args];
    nextArgs[0] = nextTarget;
    const receiverIndex = {
      get: 2,
      set: 3,
      apply: 1,
      invoke: 1,
      construct: 2,
    }[operation];
    if (
      receiverIndex !== undefined &&
      Object.is(nextArgs[receiverIndex], target)
    ) {
      nextArgs[receiverIndex] = nextTarget;
    }
    return nextArgs;
  };

  /**
   * @param {keyof AsyncHandler} operation
   * @param {unknown[]} args
   * @param {object | undefined} cacheTarget
   */
  const dispatchNow = (operation, args, cacheTarget) => {
    const target = shorten(args[0]);
    const targetArgs = retarget(operation, args, target);
    const customHandler = isObject(target)
      ? asyncHandlers.get(target)
      : undefined;
    const custom = customHandler?.[operation];
    if (custom != null) {
      observe(target);
      return Reflect.apply(custom, customHandler, targetArgs);
    }
    return Promise.resolve(target).then(resolution => {
      if (Object.is(resolution, target)) {
        return Reflect.apply(
          localOperations[operation],
          localOperations,
          targetArgs,
        );
      }
      const nextTarget = recordForwarding(target, resolution);
      const nextHandler = isObject(nextTarget)
        ? asyncHandlers.get(nextTarget)
        : undefined;
      if (cacheTarget !== undefined && nextHandler !== undefined) {
        asyncHandlers.set(cacheTarget, nextHandler);
      }
      return dispatchNow(
        operation,
        retarget(operation, targetArgs, nextTarget),
        cacheTarget,
      );
    });
  };

  /**
   * @param {keyof AsyncHandler} operation
   * @param {unknown[]} args
   */
  const dispatch = (operation, args) => {
    const operationP = Promise.resolve().then(() => {
      const target = args[0];
      const cacheTarget =
        isObject(target) && !asyncHandlers.has(target) ? target : undefined;
      return dispatchNow(operation, args, cacheTarget);
    });
    return harden(operationP);
  };

  const handler = harden({
    get: (...args) => dispatch('get', args),
    has: (...args) => dispatch('has', args),
    ownKeys: (...args) => dispatch('ownKeys', args),
    apply: (...args) => dispatch('apply', args),
    invoke: (...args) => dispatch('invoke', args),
    construct: (...args) => dispatch('construct', args),
    set: (...args) => dispatch('set', args),
    deleteProperty: (...args) => dispatch('deleteProperty', args),
    optional: (...args) => dispatch('optional', args),
  });
  handlerToForwardingPowers.set(
    handler,
    harden({ shorten, recordForwarding, subscribeForwarding }),
  );
  return handler;
};

harden(makeAsyncHandler);

export const localAsyncHandler = makeAsyncHandler();
