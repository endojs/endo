// @ts-check

import {
  TypeError,
  WeakMap,
  String,
  apply,
  arrayPush,
  construct,
  create,
  defineProperties,
  defineProperty,
  getOwnPropertyDescriptor,
  getOwnPropertyDescriptors,
  getPrototypeOf,
  globalThis,
  iteratorPrototype,
  iteratorSymbol,
  objectPrototype,
  ownKeys,
  toStringTagSymbol,
  weakmapGet,
  weakmapHas,
  weakmapSet,
} from './commons.js';
import { isConstructorOfThisRealm } from './host-realm.js';

/**
 * WebIDL's `USVString` conversion as far as this realm can do it: `ToString`,
 * which throws on a symbol. Unpaired surrogates are left to the host, which
 * replaces them when it receives the string.
 *
 * @param {unknown} value
 * @returns {string}
 */
const toUSVString = value => `${value}`;

/**
 * Calls a host-realm function and rethrows anything it throws as an error of
 * this realm, so that no host-realm error object (and through it the host's
 * `Error.prototype` and `Function`) reaches the caller.
 *
 * @param {(...args: any[]) => any} fn
 * @param {unknown} receiver
 * @param {unknown[]} args
 */
const callHost = (fn, receiver, args) => {
  try {
    return apply(fn, receiver, args);
  } catch (error) {
    let message = 'URL operation failed';
    try {
      // The host realm is trusted to answer; only its objects are withheld.
      const { message: hostMessage } = /** @type {any} */ (error);
      if (typeof hostMessage === 'string') {
        message = hostMessage;
      }
    } catch (_) {
      // Keep the generic message.
    }
    throw TypeError(message);
  }
};

/**
 * Reads an accessor or method off a host-realm prototype once, at
 * construction of the wrappers, so later changes to the host's prototypes do
 * not change what the wrappers call.
 *
 * @param {object} proto
 * @param {PropertyKey} name
 */
const hostGetter = (proto, name) => {
  const desc = getOwnPropertyDescriptor(proto, name);
  if (desc === undefined || typeof desc.get !== 'function') {
    throw TypeError(`Host URL lacks getter ${String(name)}`);
  }
  return /** @type {{ get: (...args: any[]) => any, set: (...args: any[]) => any }} */ (
    desc
  );
};

/**
 * @param {object} proto
 * @param {PropertyKey} name
 * @returns {(...args: any[]) => any}
 */
const hostMethod = (proto, name) => {
  const desc = getOwnPropertyDescriptor(proto, name);
  if (desc === undefined || typeof desc.value !== 'function') {
    throw TypeError(`Host URL lacks method ${String(name)}`);
  }
  return desc.value;
};

/**
 * Like `hostMethod`, but finds the method on the nearest prototype that has
 * it as an own data property, as a host's iterator prototypes may inherit
 * `next` (a generator's does, from %GeneratorPrototype%).
 *
 * @param {object | null} proto
 * @param {PropertyKey} name
 * @returns {(...args: any[]) => any}
 */
const hostInheritedMethod = (proto, name) => {
  while (proto !== null) {
    const desc = getOwnPropertyDescriptor(proto, name);
    if (desc !== undefined) {
      if (typeof desc.value !== 'function') {
        break;
      }
      return desc.value;
    }
    proto = getPrototypeOf(proto);
  }
  throw TypeError(`Host URL lacks method ${String(name)}`);
};

const urlAttributes = /** @type {const} */ ([
  'href',
  'protocol',
  'username',
  'password',
  'host',
  'hostname',
  'port',
  'pathname',
  'search',
  'hash',
]);

/**
 * Makes a `URL` and a `URLSearchParams` of this realm that delegate parsing
 * and serialization to a host's `URL` and `URLSearchParams` from another
 * realm, as Node.js installs in a `node:vm` context
 * (https://github.com/nodejs/node/issues/28823).
 *
 * Each wrapper instance holds its host-realm object in a `WeakMap` closed
 * over here, never in a property. Arguments are converted to strings in this
 * realm before they cross; only primitives and this realm's wrapper objects
 * come back. A `URL`'s `searchParams` is a `URLSearchParams` wrapper over the
 * host URL's own `searchParams`, made once and kept, so it is live in both
 * directions as the host's is. The wrappers' methods refuse a receiver that
 * is not one of their own instances.
 *
 * Deliberately omitted: `URL.createObjectURL` and `URL.revokeObjectURL`
 * (ambient blob-registry authority, which `tameUrlConstructor` already
 * withholds from shared compartments), and anything a host adds beyond the
 * WHATWG URL Standard.
 *
 * @param {any} HostURL
 * @param {any} HostURLSearchParams
 */
export const makeUrlWrappers = (HostURL, HostURLSearchParams) => {
  const HostURLPrototype = HostURL.prototype;
  const HostParamsPrototype = HostURLSearchParams.prototype;

  const hostUrlAccessors = create(null);
  for (const name of urlAttributes) {
    hostUrlAccessors[name] = hostGetter(HostURLPrototype, name);
  }
  const hostOrigin = hostGetter(HostURLPrototype, 'origin').get;
  const hostSearchParams = hostGetter(HostURLPrototype, 'searchParams').get;
  const hostUrlToString = hostMethod(HostURLPrototype, 'toString');

  const hostAppend = hostMethod(HostParamsPrototype, 'append');
  const hostDelete = hostMethod(HostParamsPrototype, 'delete');
  const hostGet = hostMethod(HostParamsPrototype, 'get');
  const hostGetAll = hostMethod(HostParamsPrototype, 'getAll');
  const hostHas = hostMethod(HostParamsPrototype, 'has');
  const hostSet = hostMethod(HostParamsPrototype, 'set');
  const hostSort = hostMethod(HostParamsPrototype, 'sort');
  const hostParamsToString = hostMethod(HostParamsPrototype, 'toString');
  const hostEntries = hostMethod(HostParamsPrototype, 'entries');
  const hostSizeDesc = getOwnPropertyDescriptor(HostParamsPrototype, 'size');
  const hostSize = hostSizeDesc && hostSizeDesc.get;
  // The host's iterator `next`, read once here from the prototype of an
  // iterator the host makes, like every other host member, so that a later
  // change to the host's iterator prototype (or an own `next` on one host
  // iterator) cannot change what the wrappers' iterators call.
  const hostIteratorNext = hostInheritedMethod(
    getPrototypeOf(apply(hostEntries, construct(HostURLSearchParams, []), [])),
    'next',
  );

  /** @type {WeakMap<object, any>} wrapper URL to host URL */
  const hostUrls = new WeakMap();
  /** @type {WeakMap<object, any>} wrapper URL to its searchParams wrapper */
  const searchParamsOf = new WeakMap();
  /** @type {WeakMap<object, any>} wrapper params to host params */
  const hostParams = new WeakMap();
  /** @type {WeakMap<object, {iterator: any, kind: string}>} */
  const iteratorStates = new WeakMap();

  /** @param {any} self */
  const hostUrlOf = self => {
    if (!weakmapHas(hostUrls, self)) {
      throw TypeError('Receiver is not a URL');
    }
    return weakmapGet(hostUrls, self);
  };

  /** @param {any} self */
  const hostParamsOf = self => {
    if (!weakmapHas(hostParams, self)) {
      throw TypeError('Receiver is not a URLSearchParams');
    }
    return weakmapGet(hostParams, self);
  };

  /**
   * @this {object}
   * @param {unknown} url
   * @param {unknown} [base]
   */
  const URL = function URL(url, base = undefined) {
    if (new.target === undefined) {
      throw TypeError("Constructor URL requires 'new'");
    }
    const args = [toUSVString(url)];
    if (base !== undefined) {
      arrayPush(args, toUSVString(base));
    }
    const hostUrl = callHost(construct, undefined, [HostURL, args]);
    weakmapSet(hostUrls, this, hostUrl);
  };

  /**
   * @this {object}
   * @param {any} [init]
   */
  const URLSearchParams = function URLSearchParams(init = undefined) {
    if (new.target === undefined) {
      throw TypeError("Constructor URLSearchParams requires 'new'");
    }
    let host;
    if (init === undefined) {
      host = callHost(() => new HostURLSearchParams(), undefined, []);
    } else if (
      (typeof init === 'object' && init !== null) ||
      typeof init === 'function'
    ) {
      host = callHost(() => new HostURLSearchParams(), undefined, []);
      const iteratorMethod = init[iteratorSymbol];
      if (iteratorMethod !== undefined) {
        // sequence<sequence<USVString>>
        for (const pair of /** @type {Iterable<any>} */ (
          /** @type {unknown} */ ({
            [iteratorSymbol]: () => apply(iteratorMethod, init, []),
          })
        )) {
          const items = [];
          for (const item of pair) {
            arrayPush(items, toUSVString(item));
          }
          if (items.length !== 2) {
            throw TypeError(
              'Each URLSearchParams init pair must have exactly two items',
            );
          }
          callHost(hostAppend, host, items);
        }
      } else {
        // record<USVString, USVString>
        for (const key of ownKeys(init)) {
          const desc = getOwnPropertyDescriptor(init, key);
          if (desc !== undefined && desc.enumerable) {
            const name = toUSVString(key);
            callHost(hostAppend, host, [name, toUSVString(init[key])]);
          }
        }
      }
    } else {
      host = callHost(value => new HostURLSearchParams(value), undefined, [
        toUSVString(init),
      ]);
    }
    weakmapSet(hostParams, this, host);
  };

  const URLSearchParamsIteratorPrototype = create(iteratorPrototype, {
    next: {
      value: {
        next() {
          if (!weakmapHas(iteratorStates, this)) {
            throw TypeError('Receiver is not a URLSearchParams Iterator');
          }
          const state = /** @type {any} */ (weakmapGet(iteratorStates, this));
          // Reading the host's result object is host code too (its getters,
          // its array's indices), so it happens inside `callHost`, and only
          // this realm's booleans and strings come out.
          const step = callHost(
            () => {
              const result = apply(hostIteratorNext, state.iterator, []);
              if (result.done) {
                return undefined;
              }
              const { 0: key, 1: val } = result.value;
              return [`${key}`, `${val}`];
            },
            undefined,
            [],
          );
          if (step === undefined) {
            return { value: undefined, done: true };
          }
          const [name, value] = step;
          if (state.kind === 'keys') return { value: name, done: false };
          if (state.kind === 'values') return { value, done: false };
          return { value: [name, value], done: false };
        },
      }.next,
      writable: true,
      enumerable: true,
      configurable: true,
    },
    [toStringTagSymbol]: {
      value: 'URLSearchParams Iterator',
      writable: false,
      enumerable: false,
      configurable: true,
    },
  });

  /**
   * @param {any} self
   * @param {string} kind
   */
  const makeIterator = (self, kind) => {
    const host = hostParamsOf(self);
    const iterator = callHost(hostEntries, host, []);
    const wrapper = create(URLSearchParamsIteratorPrototype);
    weakmapSet(iteratorStates, wrapper, { iterator, kind });
    return wrapper;
  };

  const urlMethods = {
    toString() {
      return callHost(hostUrlToString, hostUrlOf(this), []);
    },
    toJSON() {
      return callHost(hostUrlToString, hostUrlOf(this), []);
    },
    get origin() {
      return callHost(hostOrigin, hostUrlOf(this), []);
    },
    get searchParams() {
      const hostUrl = hostUrlOf(this);
      if (!weakmapHas(searchParamsOf, this)) {
        const params = create(URLSearchParams.prototype);
        weakmapSet(hostParams, params, callHost(hostSearchParams, hostUrl, []));
        weakmapSet(searchParamsOf, this, params);
      }
      return weakmapGet(searchParamsOf, this);
    },
  };
  const urlDescriptors = getOwnPropertyDescriptors(urlMethods);
  for (const name of urlAttributes) {
    const { get: hostGet_, set: hostSet_ } = hostUrlAccessors[name];
    const accessors = {
      get [name]() {
        return callHost(hostGet_, hostUrlOf(this), []);
      },
      set [name](value) {
        const hostUrl = hostUrlOf(this);
        callHost(hostSet_, hostUrl, [toUSVString(value)]);
      },
    };
    urlDescriptors[name] = /** @type {any} */ (
      getOwnPropertyDescriptor(accessors, name)
    );
  }

  const paramsMethods = {
    append(name, value) {
      const host = hostParamsOf(this);
      callHost(hostAppend, host, [toUSVString(name), toUSVString(value)]);
    },
    delete(name, value = undefined) {
      const host = hostParamsOf(this);
      const args = [toUSVString(name)];
      if (value !== undefined) arrayPush(args, toUSVString(value));
      callHost(hostDelete, host, args);
    },
    get(name) {
      return callHost(hostGet, hostParamsOf(this), [toUSVString(name)]);
    },
    getAll(name) {
      const host = hostParamsOf(this);
      const key = toUSVString(name);
      // Copy the host's array inside `callHost`: its length and indices are
      // read from an object of the other realm.
      return callHost(
        () => {
          const all = apply(hostGetAll, host, [key]);
          const copy = [];
          for (let i = 0; i < all.length; i += 1) {
            arrayPush(copy, `${all[i]}`);
          }
          return copy;
        },
        undefined,
        [],
      );
    },
    has(name, value = undefined) {
      const host = hostParamsOf(this);
      const args = [toUSVString(name)];
      if (value !== undefined) arrayPush(args, toUSVString(value));
      return !!callHost(hostHas, host, args);
    },
    set(name, value) {
      const host = hostParamsOf(this);
      callHost(hostSet, host, [toUSVString(name), toUSVString(value)]);
    },
    sort() {
      callHost(hostSort, hostParamsOf(this), []);
    },
    toString() {
      return callHost(hostParamsToString, hostParamsOf(this), []);
    },
    get size() {
      const host = hostParamsOf(this);
      if (hostSize !== undefined) {
        return callHost(hostSize, host, []);
      }
      let count = 0;
      for (const _ of makeIterator(this, 'keys')) count += 1;
      return count;
    },
    entries() {
      return makeIterator(this, 'entries');
    },
    keys() {
      return makeIterator(this, 'keys');
    },
    values() {
      return makeIterator(this, 'values');
    },
    forEach(callback, thisArg = undefined) {
      hostParamsOf(this);
      if (typeof callback !== 'function') {
        throw TypeError(
          'URLSearchParams.prototype.forEach requires a function',
        );
      }
      for (const [name, value] of makeIterator(this, 'entries')) {
        apply(callback, thisArg, [value, name, this]);
      }
    },
  };
  const paramsDescriptors = getOwnPropertyDescriptors(paramsMethods);

  // WebIDL members are enumerable; their functions are not constructors.
  /** @param {PropertyDescriptorMap} descs */
  const webidl = descs => {
    for (const key of ownKeys(descs)) {
      descs[/** @type {any} */ (key)].enumerable = true;
    }
    return descs;
  };

  const URLPrototype = create(objectPrototype, webidl(urlDescriptors));
  defineProperty(URLPrototype, toStringTagSymbol, {
    value: 'URL',
    configurable: true,
  });
  defineProperty(URLPrototype, 'constructor', {
    value: URL,
    writable: true,
    configurable: true,
  });

  const paramsDescs = webidl(paramsDescriptors);
  const ParamsPrototype = create(objectPrototype, paramsDescs);
  defineProperty(ParamsPrototype, iteratorSymbol, {
    value: paramsDescs.entries.value,
    writable: true,
    configurable: true,
  });
  defineProperty(ParamsPrototype, toStringTagSymbol, {
    value: 'URLSearchParams',
    configurable: true,
  });
  defineProperty(ParamsPrototype, 'constructor', {
    value: URLSearchParams,
    writable: true,
    configurable: true,
  });

  defineProperties(URL, {
    prototype: { value: URLPrototype, writable: false },
    length: { value: 1 },
  });
  defineProperties(URLSearchParams, {
    prototype: { value: ParamsPrototype, writable: false },
    length: { value: 0 },
  });

  const statics = {
    canParse(url, base = undefined) {
      const args = [toUSVString(url)];
      if (base !== undefined) arrayPush(args, toUSVString(base));
      try {
        construct(HostURL, args);
        return true;
      } catch (_) {
        return false;
      }
    },
    parse(url, base = undefined) {
      // Convert first: WebIDL converts the arguments before the algorithm
      // runs, so a symbol throws a TypeError here rather than being taken
      // for a parse failure and answered with null.
      const href = toUSVString(url);
      const baseHref = base === undefined ? undefined : toUSVString(base);
      try {
        return baseHref === undefined ? new URL(href) : new URL(href, baseHref);
      } catch (_) {
        return null;
      }
    },
  };
  const staticDescs = getOwnPropertyDescriptors(statics);
  defineProperties(URL, {
    canParse: { ...staticDescs.canParse, enumerable: true },
    parse: { ...staticDescs.parse, enumerable: true },
  });

  return { URL, URLSearchParams };
};

/**
 * When the global object holds a `URL` and a `URLSearchParams` that both come
 * from another realm, replaces both with wrappers of this realm, keeping each
 * binding's attributes. Returns whether it replaced them. It does nothing,
 * and returns false, when either is absent or already of this realm, when
 * either binding cannot be replaced, or when the host's prototypes lack a
 * member the wrappers need; lockdown then treats a foreign constructor as
 * absent (see `host-realm.js`).
 *
 * @param {object} [globalObject]
 */
export const wrapForeignUrlConstructors = (globalObject = globalThis) => {
  const HostURL = globalObject.URL;
  const HostURLSearchParams = globalObject.URLSearchParams;
  if (
    typeof HostURL !== 'function' ||
    typeof HostURLSearchParams !== 'function' ||
    isConstructorOfThisRealm(HostURL) ||
    isConstructorOfThisRealm(HostURLSearchParams)
  ) {
    return false;
  }
  const urlDesc = getOwnPropertyDescriptor(globalObject, 'URL');
  const paramsDesc = getOwnPropertyDescriptor(globalObject, 'URLSearchParams');
  if (
    urlDesc === undefined ||
    paramsDesc === undefined ||
    !('value' in urlDesc) ||
    !('value' in paramsDesc) ||
    !urlDesc.configurable ||
    !paramsDesc.configurable
  ) {
    return false;
  }
  let wrappers;
  try {
    wrappers = makeUrlWrappers(HostURL, HostURLSearchParams);
  } catch (_) {
    return false;
  }
  defineProperty(globalObject, 'URL', { ...urlDesc, value: wrappers.URL });
  defineProperty(globalObject, 'URLSearchParams', {
    ...paramsDesc,
    value: wrappers.URLSearchParams,
  });
  return true;
};
