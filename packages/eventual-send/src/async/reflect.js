// @ts-check

import harden from '@endo/harden';
import { watchPromise } from '../target/promise-step.js';
import { makeAsyncHandler } from './handler.js';

/** @import { AsyncHandler, HandlerOptions } from './handler.js' */

/**
 * @typedef {object} Metadata
 * @property {Record<string, any>} senderContext
 * @property {'none' | 'all'} harden
 */

/**
 * @typedef {object} EventualOptions
 * @property {Promise<unknown>} [result]
 * @property {Record<string, any>} senderContext
 * @property {'send' | 'sendOnly'} [sendMode]
 * @property {'none' | 'all'} [harden]
 */

/** @type {WeakMap<Promise<unknown>, Promise<void>>} */
const queuedOperations = new WeakMap();
/** @type {WeakMap<Promise<unknown>, Promise<unknown>>} */
const completedOperations = new WeakMap();

/**
 * Obtain the queue stage of a result returned by this ponyfill.
 * @param {Promise<unknown>} result
 */
export const whenQueued = result => queuedOperations.get(result) ?? result;

/**
 * Obtain the completed value needed to continue a pipelined send-only chain.
 * @param {Promise<unknown>} result
 */
export const whenCompleted = result =>
  completedOperations.get(result) ?? result;

/**
 * @param {Pick<PromiseConstructor, 'resolve'>} [PromiseCtor]
 * @param {AsyncHandler} [handler]
 */
export const makeAsyncReflect = (
  PromiseCtor = Promise,
  handler = makeAsyncHandler(),
) => {
  /** @param {unknown} target */
  const later = target => PromiseCtor.resolve().then(() => target);

  /**
   * @template T
   * @param {T} value
   * @param {HandlerOptions} options
   * @returns {T}
   */
  const hardenIfAll = (value, options) =>
    options.harden === 'all' ? harden(value) : value;

  /**
   * @param {readonly unknown[]} args
   * @param {HandlerOptions} options
   */
  const sanitizeArgs = (args, options) =>
    hardenIfAll(
      Object.freeze([...(options.harden === 'all' ? harden(args) : args)]),
      options,
    );

  /** @param {EventualOptions | undefined} eventualOptions */
  const captureOptions = eventualOptions => {
    if (eventualOptions?.result !== undefined) {
      throw TypeError('eventualOptions.result must be empty');
    }
    const sendMode = eventualOptions?.sendMode ?? 'send';
    if (sendMode !== 'send' && sendMode !== 'sendOnly') {
      throw TypeError("eventualOptions.sendMode must be 'send' or 'sendOnly'");
    }
    const hardenMode = eventualOptions?.harden ?? 'none';
    if (hardenMode !== 'none' && hardenMode !== 'all') {
      throw TypeError("eventualOptions.harden must be 'none' or 'all'");
    }
    const senderContext = harden(
      Object.fromEntries(Object.entries(eventualOptions?.senderContext ?? {})),
    );
    return harden({ sendMode, harden: hardenMode, senderContext });
  };

  /**
   * @param {unknown} target
   * @param {EventualOptions | undefined} eventualOptions
   * @param {(resolved: unknown, options: HandlerOptions, args: readonly unknown[] | undefined) => Promise<unknown>} operation
   * @param {unknown[]} [args]
   * @returns {Promise<unknown>}
   */
  const dispatch = (target, eventualOptions, operation, args) => {
    /** @type {ReturnType<typeof captureOptions> | undefined} */
    let capturedOptions;
    /** @type {readonly unknown[] | undefined} */
    let capturedArgs;
    let captureFailed = false;
    /** @type {unknown} */
    let captureFailure;
    try {
      capturedOptions = captureOptions(eventualOptions);
      capturedArgs = args === undefined ? undefined : Object.freeze([...args]);
      if (capturedOptions.harden === 'all' && args !== undefined) {
        harden(args);
      }
    } catch (reason) {
      captureFailed = true;
      captureFailure = reason;
    }
    /** @type {HandlerOptions} */
    let handlerOptions;
    /** @type {Promise<unknown>} */
    let resultP;
    const sendOnly = capturedOptions?.sendMode === 'sendOnly';
    const hardenAll = capturedOptions?.harden === 'all';
    const handlerResultP = PromiseCtor.resolve()
      .then(() => {
        if (captureFailed) {
          throw captureFailure;
        }
        const metadata = /** @type {NonNullable<typeof capturedOptions>} */ (
          capturedOptions
        );
        if (hardenAll) {
          harden(eventualOptions);
        }
        handlerOptions = harden({
          result: resultP,
          ...metadata,
        });
        const operationResult = operation(
          hardenIfAll(target, handlerOptions),
          handlerOptions,
          capturedArgs,
        );
        if (typeof operationResult?.then !== 'function') {
          throw TypeError('AsyncHandler must return a promise');
        }
        return operationResult;
      })
      .catch(reason => {
        if (hardenAll) {
          harden(reason);
        }
        throw reason;
      });
    harden(handlerResultP);
    const queuedP = harden(handlerResultP.then(() => undefined));
    const completionP = harden(
      watchPromise(handlerResultP).then(
        value => (hardenAll ? harden(value) : value),
        reason => {
          if (hardenAll) {
            harden(reason);
          }
          throw reason;
        },
      ),
    );
    if (sendOnly) {
      completionP.catch(() => undefined);
    }
    resultP = harden(
      queuedP.then(
        () => (sendOnly ? undefined : completionP),
        () => completionP,
      ),
    );
    queuedOperations.set(resultP, queuedP);
    completedOperations.set(resultP, completionP);
    return resultP;
  };

  /**
   * @param {unknown} target
   * @param {PropertyKey} propertyKey
   * @param {unknown} [receiver]
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<unknown>}
   */
  function get(target, propertyKey, receiver, eventualOptions) {
    const hasReceiver = arguments.length >= 3;
    return dispatch(target, eventualOptions, (resolved, options) =>
      handler.get(
        resolved,
        propertyKey,
        hardenIfAll(hasReceiver ? receiver : resolved, options),
        options,
      ),
    );
  }

  /**
   * @param {unknown} target
   * @param {PropertyKey} propertyKey
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<boolean>}
   */
  const has = (target, propertyKey, eventualOptions) =>
    /** @type {Promise<boolean>} */ (
      dispatch(target, eventualOptions, (resolved, options) =>
        handler.has(resolved, propertyKey, options),
      )
    );

  /**
   * @param {unknown} target
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<PropertyKey[]>}
   */
  const ownKeys = (target, eventualOptions) =>
    /** @type {Promise<PropertyKey[]>} */ (
      dispatch(target, eventualOptions, (resolved, options) =>
        handler.ownKeys(resolved, options),
      )
    );

  /**
   * @param {unknown} target
   * @param {unknown} thisArg
   * @param {unknown[]} args
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<unknown>}
   */
  const apply = (target, thisArg, args, eventualOptions) =>
    dispatch(
      target,
      eventualOptions,
      (resolved, options, capturedArgs) =>
        handler.apply(
          resolved,
          hardenIfAll(thisArg, options),
          sanitizeArgs(/** @type {unknown[]} */ (capturedArgs), options),
          options,
        ),
      args,
    );

  /**
   * @param {unknown} target
   * @param {unknown} thisArg
   * @param {PropertyKey} propertyKey
   * @param {unknown[]} args
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<unknown>}
   */
  const invoke = (target, thisArg, propertyKey, args, eventualOptions) =>
    dispatch(
      target,
      eventualOptions,
      (resolved, options, capturedArgs) =>
        handler.invoke(
          resolved,
          hardenIfAll(thisArg, options),
          propertyKey,
          sanitizeArgs(/** @type {unknown[]} */ (capturedArgs), options),
          options,
        ),
      args,
    );

  /**
   * @param {unknown} target
   * @param {unknown[]} args
   * @param {unknown} [newTarget]
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<object>}
   */
  function construct(target, args, newTarget, eventualOptions) {
    const hasNewTarget = arguments.length >= 3;
    return /** @type {Promise<object>} */ (
      dispatch(
        target,
        eventualOptions,
        async (resolved, options, capturedArgs) => {
          const chosenNewTarget = hasNewTarget ? newTarget : resolved;
          const resolvedNewTarget = await later(chosenNewTarget);
          return handler.construct(
            resolved,
            sanitizeArgs(/** @type {unknown[]} */ (capturedArgs), options),
            hasNewTarget && resolvedNewTarget !== resolved
              ? harden(resolvedNewTarget)
              : hardenIfAll(resolvedNewTarget, options),
            options,
          );
        },
        args,
      )
    );
  }

  /**
   * @param {unknown} target
   * @param {PropertyKey} propertyKey
   * @param {unknown} value
   * @param {unknown} [receiver]
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<boolean>}
   */
  function set(target, propertyKey, value, receiver, eventualOptions) {
    const hasReceiver = arguments.length >= 4;
    return /** @type {Promise<boolean>} */ (
      dispatch(target, eventualOptions, (resolved, options) =>
        handler.set(
          resolved,
          propertyKey,
          harden(value),
          hardenIfAll(hasReceiver ? receiver : resolved, options),
          options,
        ),
      )
    );
  }

  /**
   * @param {unknown} target
   * @param {PropertyKey} propertyKey
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<boolean>}
   */
  const deleteProperty = (target, propertyKey, eventualOptions) =>
    /** @type {Promise<boolean>} */ (
      dispatch(target, eventualOptions, (resolved, options) =>
        handler.deleteProperty(resolved, propertyKey, options),
      )
    );

  /**
   * @template V
   * @template R
   * @param {V} value
   * @param {(nonNullish: Exclude<Awaited<V>, null | undefined>) => R} continuation
   * @param {EventualOptions} [eventualOptions]
   * @returns {Promise<Awaited<R> | undefined>}
   */
  const optional = (value, continuation, eventualOptions) =>
    /** @type {Promise<Awaited<R> | undefined>} */ (
      dispatch(value, eventualOptions, (resolved, options) =>
        handler.optional(resolved, harden(continuation), options),
      )
    );

  return harden({
    get,
    has,
    ownKeys,
    apply,
    invoke,
    construct,
    set,
    deleteProperty,
    optional,
  });
};

harden(makeAsyncReflect);
