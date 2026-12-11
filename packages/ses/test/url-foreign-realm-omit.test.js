// @ts-nocheck

// Node.js does not contextify `URL` and `URLSearchParams`
// (https://github.com/nodejs/node/issues/28823): a `node:vm` context has
// none of its own, and a host that copies the main context's into a `vm`
// context gives that realm constructors whose prototype chains end in
// another realm's `Function.prototype` and `Object.prototype`. Lockdown used
// to fail there with "Unexpected [[Prototype]] at
// intrinsics.URLSearchParams.__proto__", and hardening the start
// compartment's `URL` froze the other realm's intrinsics.
//
// With `foreignUrlTaming: 'omit'`, lockdown treats them as absent.
//
// This file stands the condition up in reverse: the realm under test keeps
// its own intrinsics, and its `URL` and `URLSearchParams` come from a fresh
// `vm` context, the same shape a `vm` context endowed with Node.js's own has.

import '../index.js';
import test from 'ava';
import { makeForeignUrl } from './_foreign-url.js';

const foreign = makeForeignUrl(globalThis.URL, globalThis.URLSearchParams);

const hostURL = globalThis.URL;
const hostURLSearchParams = globalThis.URLSearchParams;
Object.defineProperty(globalThis, 'URL', {
  value: foreign.URL,
  writable: true,
  configurable: true,
});
Object.defineProperty(globalThis, 'URLSearchParams', {
  value: foreign.URLSearchParams,
  writable: true,
  configurable: true,
});

// Lockdown's console reporter warns through the current `console`; lockdown
// then replaces `console`, so the stand-in needs no restoring.
const warnings = [];
console.warn = (...args) => {
  warnings.push(args.join(' '));
};
lockdown({ reporting: 'console', foreignUrlTaming: 'omit' });

test('lockdown succeeds with URL and URLSearchParams from another realm', t => {
  t.true(Object.isFrozen(Object.prototype));
});

test('lockdown reports the foreign constructors once', t => {
  const relevant = warnings.filter(w => w.includes('nodejs/node/issues/28823'));
  t.is(relevant.length, 1);
  t.regex(relevant[0], /URL/);
  t.regex(relevant[0], /URLSearchParams/);
});

test('the other realm is left unfrozen', t => {
  t.false(Object.isFrozen(foreign.ObjectPrototype));
  t.false(Object.isFrozen(foreign.FunctionPrototype));
  t.false(Object.isFrozen(foreign.URL));
  t.false(Object.isFrozen(foreign.URL.prototype));
  t.false(Object.isFrozen(foreign.URLSearchParams.prototype));
});

test('the start compartment keeps the host bindings as the host left them', t => {
  t.is(globalThis.URL, foreign.URL);
  t.is(globalThis.URLSearchParams, foreign.URLSearchParams);
  t.is(foreign.URL.prototype.constructor, foreign.URL);
});

test('compartments observe URL and URLSearchParams as absent', t => {
  const c = new Compartment();
  t.is(c.evaluate('typeof URL'), 'undefined');
  t.is(c.evaluate('typeof URLSearchParams'), 'undefined');
});

test('no compartment reaches the other realm through the intrinsics', t => {
  const c = new Compartment();
  t.false(
    c.evaluate(`
      Object.getOwnPropertyNames(globalThis).some(name => {
        const value = globalThis[name];
        return (
          (typeof value === 'function' || (typeof value === 'object' && value !== null)) &&
          !(value instanceof Object)
        );
      })
    `),
  );
});

test('a compartment may still be endowed with a URL deliberately', t => {
  const c = new Compartment({
    __options__: true,
    globals: { URL: foreign.URL },
  });
  t.is(
    c.evaluate('new URL("https://example.com/").href'),
    'https://example.com/',
  );
});

test.after.always(() => {
  // AVA runs each file in its own worker; restore anyway.
  if (hostURL) {
    Object.defineProperty(globalThis, 'URL', {
      value: hostURL,
      writable: true,
      configurable: true,
    });
  }
  if (hostURLSearchParams) {
    Object.defineProperty(globalThis, 'URLSearchParams', {
      value: hostURLSearchParams,
      writable: true,
      configurable: true,
    });
  }
});
