// @ts-nocheck
// Stand-ins for a `URL` and `URLSearchParams` installed from another realm.
// Node.js's `vm` contexts have none of their own, so the stand-ins are
// classes of a fresh `vm` context that delegate to this realm's real ones:
// their prototype chains end in the other realm's intrinsics, as Node.js's
// do in a `vm` context endowed with them, and they parse and serialize as
// Node.js does.

import vm from 'node:vm';

export const makeForeignUrl = (RealURL, RealURLSearchParams) =>
  vm.runInNewContext(
    `(() => {
  const real = new WeakMap();
  const params = new WeakMap();
  const wrapParams = p => {
    const w = Object.create(URLSearchParams.prototype);
    real.set(w, p);
    return w;
  };
  class URL {
    constructor(...args) {
      try {
        real.set(this, new RealURL(...args));
      } catch (error) {
        // As Node.js's would in a vm context: an error of the other realm.
        throw new TypeError(error.message);
      }
    }
    get searchParams() {
      if (!params.has(this)) params.set(this, wrapParams(real.get(this).searchParams));
      return params.get(this);
    }
    get origin() { return real.get(this).origin; }
    toString() { return real.get(this).toString(); }
    toJSON() { return real.get(this).toJSON(); }
    static canParse(...args) { return RealURL.canParse(...args); }
    static parse(...args) { const u = RealURL.parse(...args); return u && new URL(u.href); }
    static createObjectURL() { return 'blob:stand-in'; }
    static revokeObjectURL() {}
  }
  for (const name of ['href', 'protocol', 'username', 'password', 'host',
    'hostname', 'port', 'pathname', 'search', 'hash']) {
    Object.defineProperty(URL.prototype, name, {
      get() { return real.get(this)[name]; },
      set(v) { real.get(this)[name] = v; },
      enumerable: true,
      configurable: true,
    });
  }
  class URLSearchParams {
    constructor(init) { real.set(this, new RealURLSearchParams(init)); }
    get size() { return real.get(this).size; }
  }
  for (const name of ['append', 'delete', 'get', 'getAll', 'has', 'set',
    'sort', 'toString', 'entries', 'keys', 'values', 'forEach']) {
    URLSearchParams.prototype[name] = function (...args) {
      const r = real.get(this)[name](...args);
      if (Array.isArray(r)) return [...r];
      if (name === 'entries' || name === 'keys' || name === 'values') {
        // An iterator of this realm, yielding arrays of this realm.
        return (function* () { for (const x of r) yield Array.isArray(x) ? [...x] : x; })();
      }
      return r;
    };
  }
  URLSearchParams.prototype[Symbol.iterator] = URLSearchParams.prototype.entries;
  return {
    URL,
    URLSearchParams,
    ObjectPrototype: Object.prototype,
    FunctionPrototype: Function.prototype,
    TypeError,
  };
})()`,
    { RealURL, RealURLSearchParams },
  );

// A hand-picked corpus after the shapes in WPT's urltestdata.json: special
// and non-special schemes, credentials, ports, IPv4 and IPv6 hosts,
// percent-encoding, relative resolution, and failures.
export const urlCorpus = [
  ['https://example.com/'],
  ['HTTPS://EXAMPLE.COM:443/a/./b/../c?x=1#y'],
  ['http://user:pass@example.com:8080/p?q=r#f'],
  ['http://[::1]:80/'],
  ['http://192.168.0.257/'],
  ['http://0x7f.1/'],
  ['file:///C:/x/y'],
  ['file://host/share/file'],
  ['data:text/plain,hello world'],
  ['mailto:someone@example.com'],
  ['blob:https://example.com/uuid'],
  ['non-special://host/path?q#f'],
  ['http://example.com/ü?ü=ü#ü'],
  ['http://xn--nxasmq6b.com/'],
  ['http://ex%41mple.com/'],
  ['../up', 'http://example.com/a/b/c'],
  ['?only-query', 'http://example.com/path'],
  ['#only-hash', 'http://example.com/path?q'],
  ['//other.example/x', 'https://example.com/'],
  ['relative'],
  ['http://exa mple.com/'],
  ['http://[::1/'],
  ['https://example.com:99999/'],
  ['', 'about:blank'],
];

export const urlMembers = [
  'href',
  'origin',
  'protocol',
  'username',
  'password',
  'host',
  'hostname',
  'port',
  'pathname',
  'search',
  'hash',
];
