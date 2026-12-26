import vm from 'node:vm';
import test from 'ava';
import {
  getForeignHostConstructorNames,
  isConstructorOfThisRealm,
} from '../src/host-realm.js';

test('the host realm URL and URLSearchParams are of this realm', t => {
  if (typeof globalThis.URL !== 'function') {
    t.pass('host does not provide URL');
    return;
  }
  t.true(isConstructorOfThisRealm(globalThis.URL));
  t.true(isConstructorOfThisRealm(globalThis.URLSearchParams));
  t.deepEqual(getForeignHostConstructorNames(), []);
});

test('a constructor from a vm context is not of this realm', t => {
  const C = vm.runInNewContext('(class URL {})');
  t.false(isConstructorOfThisRealm(C));
  t.deepEqual(getForeignHostConstructorNames({ URL: C }), ['URL']);
});

test('a same-realm subclass or non-constructor is not admitted as of this realm', t => {
  class Derived extends Object {}
  t.false(isConstructorOfThisRealm(Derived));
  t.false(isConstructorOfThisRealm({}));
  t.false(isConstructorOfThisRealm(undefined));
});

test('absent constructors are not reported as foreign', t => {
  t.deepEqual(getForeignHostConstructorNames({}), []);
});

test('a constructor of this realm whose prototype is foreign is not of this realm', t => {
  function Mixed() {}
  Mixed.prototype = vm.runInNewContext('({})');
  t.false(isConstructorOfThisRealm(Mixed));
});
