// @ts-nocheck

// Node.js does not contextify `URL` and `URLSearchParams`
// (https://github.com/nodejs/node/issues/28823): a `node:vm` context has
// none of its own, and a host that copies the main context's into a `vm`
// context gives that realm constructors whose prototype chains end in
// another realm's `Function.prototype` and `Object.prototype`. By default
// lockdown replaces them with `URL` and `URLSearchParams` of this realm that
// delegate to the host's.
//
// This file stands the condition up in reverse: the realm under test keeps
// its own intrinsics, and its `URL` and `URLSearchParams` come from a fresh
// `vm` context (see _foreign-url.js).

import '../index.js';
import test from 'ava';
import { makeForeignUrl, urlCorpus, urlMembers } from './_foreign-url.js';

const RealURL = globalThis.URL;
const RealURLSearchParams = globalThis.URLSearchParams;
const foreign = makeForeignUrl(RealURL, RealURLSearchParams);

for (const name of ['URL', 'URLSearchParams']) {
  Object.defineProperty(globalThis, name, {
    value: foreign[name],
    writable: true,
    configurable: true,
  });
}

const warnings = [];
console.warn = (...args) => {
  warnings.push(args.join(' '));
};
lockdown({ reporting: 'console' });

const observe = (C, args) => {
  try {
    const u = new C(...args);
    const record = {};
    for (const m of urlMembers) record[m] = u[m];
    record.toString = u.toString();
    record.toJSON = u.toJSON();
    record.search = u.search;
    record.params = [...u.searchParams];
    return record;
  } catch (error) {
    return { throws: error.name };
  }
};

test('lockdown succeeds and does not warn', t => {
  t.true(Object.isFrozen(Object.prototype));
  t.deepEqual(
    warnings.filter(w => w.includes('nodejs/node/issues/28823')),
    [],
  );
});

test('the wrappers are of this realm', t => {
  t.not(globalThis.URL, foreign.URL);
  t.not(globalThis.URLSearchParams, foreign.URLSearchParams);
  t.is(Object.getPrototypeOf(URL), Function.prototype);
  t.is(Object.getPrototypeOf(URL.prototype), Object.prototype);
  t.is(Object.getPrototypeOf(URLSearchParams), Function.prototype);
  t.is(Object.getPrototypeOf(URLSearchParams.prototype), Object.prototype);
  const u = new URL('https://example.com/?a=1');
  t.true(u instanceof URL);
  t.true(u instanceof Object);
  t.true(u.searchParams instanceof URLSearchParams);
  const iter = u.searchParams.entries();
  t.true(iter instanceof Object);
  const IteratorPrototype = Object.getPrototypeOf(
    Object.getPrototypeOf([][Symbol.iterator]()),
  );
  t.is(Object.getPrototypeOf(Object.getPrototypeOf(iter)), IteratorPrototype);
  t.is(Object.prototype.toString.call(u), '[object URL]');
  t.is(
    Object.prototype.toString.call(u.searchParams),
    '[object URLSearchParams]',
  );
});

test('the wrappers and the iterator prototype are hardened', t => {
  t.true(Object.isFrozen(URL));
  t.true(Object.isFrozen(URL.prototype));
  t.true(Object.isFrozen(URLSearchParams.prototype));
  t.true(
    Object.isFrozen(
      Object.getPrototypeOf(new URLSearchParams('a=1').entries()),
    ),
  );
});

test('the other realm is left unfrozen', t => {
  t.false(Object.isFrozen(foreign.ObjectPrototype));
  t.false(Object.isFrozen(foreign.FunctionPrototype));
  t.false(Object.isFrozen(foreign.URL));
  t.false(Object.isFrozen(foreign.URL.prototype));
  t.false(Object.isFrozen(foreign.URLSearchParams.prototype));
  t.is(foreign.URL.prototype.constructor, foreign.URL);
});

test('every supported member round-trips against the host', t => {
  for (const args of urlCorpus) {
    t.deepEqual(observe(URL, args), observe(RealURL, args), String(args));
    t.is(URL.canParse(...args), RealURL.canParse(...args), String(args));
    const parsed = URL.parse(...args);
    const real = RealURL.parse(...args);
    t.is(parsed === null, real === null, String(args));
    if (parsed !== null) {
      t.true(parsed instanceof URL);
      t.is(parsed.href, real.href);
    }
  }
});

test('setters round-trip against the host', t => {
  const sets = [
    ['protocol', 'http'],
    ['username', 'üser'],
    ['password', 'p@ss'],
    ['host', 'example.org:81'],
    ['hostname', 'EXAMPLE.net'],
    ['port', '8443'],
    ['port', ''],
    ['pathname', '/a b/c'],
    ['search', '?x=1&y=2'],
    ['hash', 'frag ment'],
    ['href', 'https://other.example/new'],
  ];
  for (const [name, value] of sets) {
    const u = new URL('https://user:pw@example.com:8080/p?q=1#h');
    const r = new RealURL('https://user:pw@example.com:8080/p?q=1#h');
    u[name] = value;
    r[name] = value;
    t.is(u.href, r.href, name);
  }
  t.throws(
    () => {
      new URL('https://example.com/').href = 'not a url';
    },
    { instanceOf: TypeError },
  );
});

test('errors are of this realm', t => {
  const error = t.throws(() => new URL('not a url'));
  t.is(Object.getPrototypeOf(error), TypeError.prototype);
  t.throws(() => URL('https://example.com/'), { instanceOf: TypeError });
  t.throws(() => new URL(Symbol('x')), { instanceOf: TypeError });
  // WebIDL refuses a symbol where a string is expected; String(symbol) would
  // not.
  t.throws(() => new URLSearchParams().append(Symbol('x'), 'v'), {
    instanceOf: TypeError,
  });
});

test('statics convert their arguments before parsing', t => {
  // WebIDL converts arguments before the algorithm runs: a symbol is a
  // TypeError, never a parse failure answered with null or false.
  t.throws(() => URL.parse(Symbol('x')), { instanceOf: TypeError });
  t.throws(() => URL.parse('x', Symbol('y')), { instanceOf: TypeError });
  t.throws(() => URL.canParse(Symbol('x')), { instanceOf: TypeError });
  t.throws(() => URL.canParse('x', Symbol('y')), { instanceOf: TypeError });
  t.is(URL.parse('not a url'), null);
  t.false(URL.canParse('not a url'));
  t.is(URL.parse('a', 'https://example.com/').href, 'https://example.com/a');
});

test('iterators call the host next captured at lockdown', t => {
  // The other realm is not frozen, so its code may later replace the `next`
  // its iterators inherit. The wrappers captured it at lockdown, as they did
  // every other host member, and are not redirected.
  const hostIterator = new foreign.URLSearchParams('a=1').entries();
  let proto = Object.getPrototypeOf(hostIterator);
  while (!Object.prototype.hasOwnProperty.call(proto, 'next')) {
    proto = Object.getPrototypeOf(proto);
  }
  const original = proto.next;
  proto.next = function next() {
    return { done: true, value: undefined };
  };
  try {
    const p = new URLSearchParams('a=1&b=2');
    t.deepEqual(
      [...p],
      [
        ['a', '1'],
        ['b', '2'],
      ],
    );
    t.deepEqual([...p.keys()], ['a', 'b']);
  } finally {
    proto.next = original;
  }
});

test('searchParams is identity-stable and live in both directions', t => {
  const u = new URL('https://example.com/?a=1');
  const p = u.searchParams;
  t.is(u.searchParams, p);
  p.append('b', '2 3');
  t.is(u.search, '?a=1&b=2+3');
  t.is(u.href, 'https://example.com/?a=1&b=2+3');
  u.search = '?c=4';
  t.deepEqual([...p], [['c', '4']]);
  t.is(p.size, 1);
});

test('URLSearchParams constructor forms and methods match the host', t => {
  const inits = [
    undefined,
    '',
    '?a=1&b=2&a=3',
    'a=%20&b=+&c',
    [
      ['x', '1'],
      ['y', '2'],
    ],
    { z: '1', y: 2 },
    new URLSearchParams('k=v&k=w'),
  ];
  for (const init of inits) {
    const mine = new URLSearchParams(init);
    const real = new RealURLSearchParams(
      init instanceof URLSearchParams ? [...init] : init,
    );
    t.is(mine.toString(), real.toString(), String(init));
    t.is(mine.size, real.size);
    t.deepEqual([...mine.keys()], [...real.keys()]);
    t.deepEqual([...mine.values()], [...real.values()]);
    t.deepEqual([...mine.entries()], [...real.entries()]);
  }
  // WebIDL converts null to the string 'null', as browsers do; Node.js treats
  // it as absent. The wrapper converts arguments itself, so it follows the
  // standard.
  t.is(new URLSearchParams(null).toString(), 'null=');
  t.throws(() => new URLSearchParams([['a', 'b', 'c']]), {
    instanceOf: TypeError,
  });
  const hidden = Object.defineProperty({ shown: '1' }, 'hidden', {
    value: '2',
    enumerable: false,
  });
  t.is(new URLSearchParams(hidden).toString(), 'shown=1');
  t.is(
    Object.getPrototypeOf([...new URLSearchParams('a=1').entries()][0]),
    Array.prototype,
  );
  t.throws(() => new URLSearchParams([['only-one']]), {
    instanceOf: TypeError,
  });

  const mine = new URLSearchParams('b=2&a=1&b=3');
  const real = new RealURLSearchParams('b=2&a=1&b=3');
  t.is(mine.get('b'), real.get('b'));
  t.is(mine.get('none'), null);
  t.deepEqual(mine.getAll('b'), real.getAll('b'));
  t.is(Object.getPrototypeOf(mine.getAll('b')), Array.prototype);
  t.is(mine.has('a'), true);
  t.is(mine.has('b', '3'), real.has('b', '3'));
  t.is(mine.has('b', '4'), real.has('b', '4'));
  for (const target of [mine, real]) {
    target.sort();
    target.set('a', 'x');
    target.delete('b', '2');
    target.append('c', 'ü');
  }
  t.is(mine.toString(), real.toString());
  const seen = [];
  mine.forEach(function each(value, name, parent) {
    seen.push([name, value, parent === mine, this]);
  }, 'that');
  t.deepEqual(
    seen,
    [...real].map(([n, v]) => [n, v, true, 'that']),
  );
});

test('methods refuse foreign and other-wrapper receivers', t => {
  const u = new URL('https://example.com/');
  const p = new URLSearchParams('a=1');
  // The wrapper's own brand check answers, not the host's.
  const notUrl = { instanceOf: TypeError, message: /^Receiver is not a URL$/ };
  const notParams = {
    instanceOf: TypeError,
    message: /^Receiver is not a URLSearchParams$/,
  };
  const notIter = {
    instanceOf: TypeError,
    message: /^Receiver is not a URLSearchParams Iterator$/,
  };
  const foreignUrl = new foreign.URL('https://example.com/');
  const foreignParams = new foreign.URLSearchParams('a=1');
  const hrefGetter = Object.getOwnPropertyDescriptor(URL.prototype, 'href').get;
  t.throws(() => hrefGetter.call(foreignUrl), notUrl);
  t.throws(() => hrefGetter.call(p), notUrl);
  t.throws(() => hrefGetter.call(Object.create(URL.prototype)), notUrl);
  t.throws(() => URL.prototype.toString.call(foreignUrl), notUrl);
  t.throws(
    () => URLSearchParams.prototype.get.call(foreignParams, 'a'),
    notParams,
  );
  t.throws(() => URLSearchParams.prototype.get.call(u, 'a'), notParams);
  const next = Object.getPrototypeOf(p.entries()).next;
  t.throws(() => next.call({}), notIter);
  t.throws(() => next.call(foreignParams.entries()), notIter);
});

test('nothing of the other realm is reachable from a wrapper', t => {
  const u = new URL('https://example.com/?a=1');
  t.deepEqual(Reflect.ownKeys(u), []);
  t.deepEqual(Reflect.ownKeys(u.searchParams), []);
  t.deepEqual(Reflect.ownKeys(u.searchParams.entries()), []);
  t.is(URL.createObjectURL, undefined);
  t.is(URL.revokeObjectURL, undefined);
});

test('compartments get the tamed URL and URLSearchParams', t => {
  const c = new Compartment();
  t.is(c.evaluate('URL'), URL.prototype.constructor);
  t.is(c.evaluate('URLSearchParams'), URLSearchParams);
  t.is(
    c.evaluate(`
      const u = new URL('../x?y=1', 'https://example.com/a/b');
      u.searchParams.append('z', '2');
      u.href
    `),
    'https://example.com/x?y=1&z=2',
  );
  t.true(c.evaluate('new URL("https://example.com/") instanceof Object'));
  t.is(c.evaluate('typeof URL.createObjectURL'), 'undefined');
});
