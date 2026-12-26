// @ts-nocheck

// The wrapper's install guard, without lockdown.

import test from 'ava';
import { wrapForeignUrlConstructors } from '../src/url-wrapper.js';
import { makeForeignUrl } from './_foreign-url.js';

const foreign = makeForeignUrl(URL, URLSearchParams);

test('does nothing when the constructors are of this realm', t => {
  const g = { URL, URLSearchParams };
  t.false(wrapForeignUrlConstructors(g));
  t.is(g.URL, URL);
});

test('does nothing when either constructor is absent', t => {
  const g = { URL: foreign.URL };
  t.false(wrapForeignUrlConstructors(g));
  t.is(g.URL, foreign.URL);
});

test('does nothing when only one constructor is foreign', t => {
  const g = { URL: foreign.URL, URLSearchParams };
  t.false(wrapForeignUrlConstructors(g));
  t.is(g.URL, foreign.URL);
});

test('does nothing when only URLSearchParams is foreign', t => {
  const g = { URL, URLSearchParams: foreign.URLSearchParams };
  t.false(wrapForeignUrlConstructors(g));
  t.is(g.URLSearchParams, foreign.URLSearchParams);
});

test('does nothing when a binding cannot be replaced', t => {
  const g = {};
  Object.defineProperty(g, 'URL', { value: foreign.URL, configurable: false });
  g.URLSearchParams = foreign.URLSearchParams;
  t.false(wrapForeignUrlConstructors(g));
  t.is(g.URL, foreign.URL);
  t.is(g.URLSearchParams, foreign.URLSearchParams);
});

test('does nothing when the host prototype lacks a member', t => {
  const Bare = foreign.URL;
  const g = {
    URL: function URL() {},
    URLSearchParams: foreign.URLSearchParams,
  };
  Object.setPrototypeOf(g.URL, Object.getPrototypeOf(Bare));
  Object.setPrototypeOf(g.URL.prototype, Object.getPrototypeOf(Bare.prototype));
  t.false(wrapForeignUrlConstructors(g));
});

test('replaces both, keeping the bindings attributes', t => {
  const g = {};
  Object.defineProperty(g, 'URL', {
    value: foreign.URL,
    writable: true,
    enumerable: false,
    configurable: true,
  });
  g.URLSearchParams = foreign.URLSearchParams;
  t.true(wrapForeignUrlConstructors(g));
  t.not(g.URL, foreign.URL);
  t.is(Object.getPrototypeOf(g.URL.prototype), Object.prototype);
  t.false(Object.getOwnPropertyDescriptor(g, 'URL').enumerable);
  t.true(Object.getOwnPropertyDescriptor(g, 'URLSearchParams').enumerable);
  t.is(new g.URL('https://example.com/a').pathname, '/a');
});
