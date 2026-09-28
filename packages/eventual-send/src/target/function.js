// @ts-check

import harden from '@endo/harden';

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
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 * }} powers
 */
export const makeFunctionTargetMethods = ({ register }) =>
  harden({
    /**
     * @template {FunctionObject} T
     * @param {T} wrappedFunction
     * @returns {T}
     */
    functionCreate(wrappedFunction) {
      return register(this, wrapFunction(wrappedFunction));
    },
  });

harden(makeFunctionTargetMethods);
