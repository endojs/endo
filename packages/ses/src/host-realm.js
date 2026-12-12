// @ts-check

import {
  arrayPush,
  functionPrototype,
  getPrototypeOf,
  globalThis,
  objectPrototype,
} from './commons.js';

/**
 * The host-provided constructors that SES admits as intrinsics but that a
 * host may install from another realm. Node.js does not contextify its web
 * platform globals: a `node:vm` context has none of its own, and a host that
 * copies the main context's `URL` and `URLSearchParams` into a `vm` context
 * (as test runners commonly do) gives that realm constructors whose
 * prototype chains end in the main realm's `Function.prototype` and
 * `Object.prototype` (https://github.com/nodejs/node/issues/28823).
 */
export const hostConstructorNames = ['URL', 'URLSearchParams'];

/**
 * Whether a constructor and its prototype descend directly from this realm's
 * `Function.prototype` and `Object.prototype`, as `URL` and
 * `URLSearchParams` do on every host that provides them in the realm itself
 * (browsers, Node.js outside `vm`, Deno, Bun).
 *
 * @param {unknown} C
 */
export const isConstructorOfThisRealm = C =>
  typeof C === 'function' &&
  getPrototypeOf(C) === functionPrototype &&
  typeof C.prototype === 'object' &&
  C.prototype !== null &&
  getPrototypeOf(C.prototype) === objectPrototype;

/**
 * The names in `hostConstructorNames` that the global object provides from
 * another realm. Lockdown treats each as absent, as on a host that does not
 * provide it (XS): admitting it would put another realm's unhardened
 * `Object.prototype` and `Function` constructor in every compartment's reach,
 * and hardening it would freeze that other realm's intrinsics.
 *
 * @param {object} [globalObject]
 * @returns {string[]}
 */
export const getForeignHostConstructorNames = (globalObject = globalThis) => {
  const foreign = [];
  for (const name of hostConstructorNames) {
    const C = globalObject[name];
    if (C !== undefined && !isConstructorOfThisRealm(C)) {
      arrayPush(foreign, name);
    }
  }
  return foreign;
};
