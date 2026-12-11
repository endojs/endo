// @ts-nocheck

// The real condition of https://github.com/nodejs/node/issues/28823: a
// `node:vm` context endowed with this (main) realm's `URL` and
// `URLSearchParams`, as test runners do, then the bundled SES evaluated and
// locked down inside it. Lockdown replaces the foreign constructors with
// same-realm wrappers, so compartments in the vm realm get a working `URL`,
// and the main realm's intrinsics are never frozen.
//
// This needs the bundle (`yarn build`, which `prepare` runs), as
// package.test.js does.

import fs from 'node:fs';
import vm from 'node:vm';
import test from 'ava';

const bundle = fs.readFileSync(
  new URL('../dist/ses.cjs', import.meta.url),
  'utf8',
);

const makeVmRealm = (options = {}) => {
  const lockdownOptions = { reporting: 'console', ...options };
  const warnings = [];
  const context = vm.createContext({
    URL,
    URLSearchParams,
    console: { ...console, warn: (...args) => warnings.push(args.join(' ')) },
  });
  vm.runInContext(bundle, context);
  context.lockdownOptions = lockdownOptions;
  vm.runInContext('lockdown(lockdownOptions)', context);
  return { context, warnings };
};

const wrapped = makeVmRealm();
const run = source =>
  vm.runInContext(`(() => { ${source} })()`, wrapped.context);

test('lockdown succeeds and leaves the main realm unfrozen', t => {
  t.true(run('return Object.isFrozen(Object.prototype)'));
  t.false(Object.isFrozen(Object.prototype));
  t.false(Object.isFrozen(Function.prototype));
  t.false(Object.isFrozen(URL));
  t.false(Object.isFrozen(URL.prototype));
  t.false(Object.isFrozen(URLSearchParams.prototype));
  t.is(URL.prototype.constructor, URL);
  t.deepEqual(
    wrapped.warnings.filter(w => w.includes('28823')),
    [],
  );
});

test('the start compartment and compartments get same-realm wrappers', t => {
  t.not(run('return URL'), URL);
  t.not(run('return URLSearchParams'), URLSearchParams);
  t.true(
    run(`
      const c = new Compartment();
      const u = c.evaluate('new URL("https://example.com/a?b=c#d")');
      return [
        Object.getPrototypeOf(c.globalThis.URL) === Function.prototype,
        Object.getPrototypeOf(URL.prototype) === Object.prototype,
        u instanceof URL,
        u instanceof c.globalThis.URL,
        Object.getPrototypeOf(u) === URL.prototype,
        u.searchParams instanceof URLSearchParams,
        u.searchParams === u.searchParams,
        Object.isFrozen(URL) && Object.isFrozen(URL.prototype),
        Object.isFrozen(URLSearchParams.prototype),
        Object.isFrozen(Object.getPrototypeOf(new URLSearchParams().keys())),
        c.evaluate('typeof URL.createObjectURL') === 'undefined',
      ].every(x => x === true);
    `),
  );
});

test('results agree with the main realm', t => {
  const cases = [
    ['https://user:pw@example.com:8080/a/../b?x=1&y=2#z'],
    ['../c', 'https://example.com/a/b'],
    ['https://faß.example/'],
  ];
  for (const [url, base] of cases) {
    const expected = new URL(url, base);
    const actual = run(
      `return (() => { const u = new URL(${JSON.stringify(url)}, ${JSON.stringify(base)}); return [u.href, u.origin, u.host, u.pathname, u.search, u.hash, [...u.searchParams].join(';')].join('|'); })()`,
    );
    t.is(
      actual,
      [
        expected.href,
        expected.origin,
        expected.host,
        expected.pathname,
        expected.search,
        expected.hash,
        [...expected.searchParams].join(';'),
      ].join('|'),
    );
  }
});

test('no compartment reaches the main realm through URL', t => {
  t.true(
    run(`
      const c = new Compartment();
      return c.evaluate(\`
        const u = new URL('https://example.com/?a=1');
        const reached = [
          u, u.searchParams, u.searchParams.entries(),
          u.searchParams.getAll('a'), u.searchParams.entries().next().value,
          URL.parse('https://example.com/'),
        ];
        let error;
        try { new URL('not a url'); } catch (e) { error = e; }
        reached.push(error);
        reached.every(x => x instanceof Object);
      \`)
    `),
  );
});

test('a guard: the foreign main-realm objects stay unreachable by reflection', t => {
  t.true(
    run(`
      const u = new URL('https://example.com/');
      return Reflect.ownKeys(u).length === 0 &&
        Reflect.ownKeys(u.searchParams).length === 0
    `),
  );
});

test('errors, brand checks included, are of the vm realm', t => {
  t.true(
    run(`
      const attempts = [
        () => new URL('not a url'),
        () => URLSearchParams.prototype.get.call({}, 'a'),
        () => Object.getOwnPropertyDescriptor(URL.prototype, 'href').get.call({}),
        () => new URLSearchParams().keys().next.call({}),
        () => { new URL('https://example.com/').href = 'not a url'; },
      ];
      return attempts.every(attempt => {
        try {
          attempt();
          return false;
        } catch (error) {
          return error instanceof TypeError;
        }
      });
    `),
  );
});

test("foreignUrlTaming: 'omit' keeps the first version's behaviour", t => {
  const { context, warnings } = makeVmRealm({ foreignUrlTaming: 'omit' });
  t.is(vm.runInContext('URL', context), URL);
  t.is(
    vm.runInContext('new Compartment().evaluate("typeof URL")', context),
    'undefined',
  );
  t.is(warnings.filter(w => w.includes('28823')).length, 1);
  t.false(Object.isFrozen(Object.prototype));
});
