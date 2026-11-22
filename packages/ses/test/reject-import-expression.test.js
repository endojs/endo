import '../index.js';
import './_lockdown-safe.js';
import test from 'ava';

test('reject import expressions in evaluate', t => {
  t.plan(9);

  const c = new Compartment();

  function wrap(s) {
    return `
      function name() {
        ${s};
        return a;
      }`;
  }

  const safe = 'const a = 1';
  const safe2 = "const a = notimport('evil')";
  const safe3 = "const a = importnot('evil')";

  const obvious = "const a = import('evil')";
  const whitespace = "const a = import ('evil')";
  const comment = "const a = import/*hah*/('evil')";
  const doubleSlashComment = "const a = import // hah\n('evil')";
  const newline = "const a = import\n('evil')";
  const multiline = "\nimport('a')\nimport('b')";

  t.notThrows(() => c.evaluate(wrap(safe)), 'safe');
  t.notThrows(() => c.evaluate(wrap(safe2)), 'safe2');
  t.notThrows(() => c.evaluate(wrap(safe3)), 'safe3');
  t.throws(
    () => c.evaluate(wrap(obvious)),
    { instanceOf: SyntaxError },
    'obvious',
  );
  t.throws(
    () => c.evaluate(wrap(whitespace)),
    { instanceOf: SyntaxError },
    'whitespace',
  );
  t.throws(
    () => c.evaluate(wrap(comment)),
    { instanceOf: SyntaxError },
    'comment',
  );
  t.throws(
    () => c.evaluate(wrap(doubleSlashComment)),
    { instanceOf: SyntaxError },
    'doubleSlashComment',
  );
  t.throws(
    () => c.evaluate(wrap(newline)),
    { instanceOf: SyntaxError },
    'newline',
  );
  t.throws(
    () => c.evaluate(wrap(multiline)),
    { instanceOf: SyntaxError },
    'multiline',
  );
});

test('reject import expressions in Function', t => {
  t.plan(9);

  const c = new Compartment();

  function wrap(s) {
    return `new Function(${'`'}${s}; return a;${'`'})`;
  }

  const safe = 'const a = 1';
  const safe2 = "const a = notimport('evil')";
  const safe3 = "const a = importnot('evil')";

  const obvious = "const a = import('evil')";
  const whitespace = "const a = import ('evil')";
  const comment = "const a = import/*hah*/('evil')";
  const doubleSlashComment = "const a = import // hah\n('evil')";
  const newline = "const a = import\n('evil')";
  const multiline = "\nimport('a')\nimport('b')";

  t.notThrows(() => c.evaluate(wrap(safe)), 'safe');
  t.notThrows(() => c.evaluate(wrap(safe2)), 'safe2');
  t.notThrows(() => c.evaluate(wrap(safe3)), 'safe3');
  t.throws(
    () => c.evaluate(wrap(obvious)),
    { instanceOf: SyntaxError },
    'obvious',
  );
  t.throws(
    () => c.evaluate(wrap(whitespace)),
    { instanceOf: SyntaxError },
    'whitespace',
  );
  t.throws(
    () => c.evaluate(wrap(comment)),
    { instanceOf: SyntaxError },
    'comment',
  );
  t.throws(
    () => c.evaluate(wrap(doubleSlashComment)),
    { instanceOf: SyntaxError },
    'doubleSlashComment',
  );
  t.throws(
    () => c.evaluate(wrap(newline)),
    { instanceOf: SyntaxError },
    'newline',
  );
  t.throws(
    () => c.evaluate(wrap(multiline)),
    { instanceOf: SyntaxError },
    'multiline',
  );
});

test('reject import expressions with error messages', t => {
  t.plan(2);

  const c = new Compartment();
  const code = 'import("attack?exfiltration")';
  t.throws(
    () => c.evaluate(code),
    {
      name: 'SyntaxError',
      message: /Possible import expression rejected at <unknown>:1/,
    },
    'without name',
  );

  t.throws(
    () => c.evaluate(`\n${code}//#sourceURL= never://land`),
    {
      name: 'SyntaxError',
      message: /Possible import expression rejected at never:\/\/land:2/,
    },
    'with name',
  );
});

test('allow import method invocation', t => {
  t.plan(1);

  const c = new Compartment({
    importer: { import: t.pass },
  });
  const code = 'importer.import()';
  c.evaluate(code);
});

test('allow import member access for source phase (not rejected)', t => {
  t.plan(2);

  const foo = { import: Object.assign(() => {}, { source: () => {} }) };
  const c = new Compartment({ foo });

  t.notThrows(() => c.evaluate("foo.import('x')"), 'foo.import(x)');
  t.notThrows(
    () => c.evaluate("foo.import.source('x')"),
    'foo.import.source(x)',
  );
});

test('reject import.source and import.defer expressions', t => {
  t.plan(4);

  // Node versions that do not yet implement source-phase imports natively
  // would otherwise reject `import.source(...)` with their own parser
  // SyntaxError, masking whether SES's own pre-parse rejection fired. Match
  // on SES's SES_IMPORT_REJECTED message (as in the 'with error messages'
  // test above) so this test only passes when rejectImportExpressions
  // itself, not the host parser, is what rejected the source.
  const rejectedBySes = { message: /Possible import expression rejected/ };

  const c = new Compartment();

  function wrap(s) {
    return `
      function name() {
        ${s};
        return a;
      }`;
  }

  const source = "const a = import.source('./module.wasm')";
  const sourceWhitespace = "const a = import . source('./module.wasm')";
  const sourceComment = "const a = import/*hah*/.source('./module.wasm')";
  const defer = "const a = import.defer('./module.js')";

  t.throws(() => c.evaluate(wrap(source)), rejectedBySes, 'import.source');
  t.throws(
    () => c.evaluate(wrap(sourceWhitespace)),
    rejectedBySes,
    'import . source',
  );
  t.throws(
    () => c.evaluate(wrap(sourceComment)),
    rejectedBySes,
    'import/*comment*/.source',
  );
  t.throws(() => c.evaluate(wrap(defer)), rejectedBySes, 'import.defer');
});

test('reject import property access, called or not', t => {
  t.plan(7);

  // As above, match on SES's own message so the test only passes when
  // rejectImportExpressions, not the host parser, is what rejected the
  // source. `import.meta` in particular is also independently rejected by
  // the host outside of module code, and any other `import.<name>` bare
  // property access is a syntax error to the host, so without this
  // disambiguation these cases would pass for the wrong reason.
  const rejectedBySes = { message: /Possible import expression rejected/ };

  const c = new Compartment();

  function wrap(s) {
    return `
      function name() {
        ${s};
        return a;
      }`;
  }

  const meta = 'const a = import.meta';
  const metaUrl = 'const a = import.meta.url';
  const metaWhitespace = 'const a = import . meta';
  const metaBlockComment = 'const a = import/*hah*/.meta';
  const metaLineComment = 'const a = import //hah\n.meta';
  const metaNewline = 'const a = import\n.meta';
  const anyProperty = 'const a = import.anyPropertyAtAll';

  t.throws(() => c.evaluate(wrap(meta)), rejectedBySes, 'import.meta');
  t.throws(() => c.evaluate(wrap(metaUrl)), rejectedBySes, 'import.meta.url');
  t.throws(
    () => c.evaluate(wrap(metaWhitespace)),
    rejectedBySes,
    'import . meta',
  );
  t.throws(
    () => c.evaluate(wrap(metaBlockComment)),
    rejectedBySes,
    'import/*comment*/.meta',
  );
  t.throws(
    () => c.evaluate(wrap(metaLineComment)),
    rejectedBySes,
    'import //comment\\n.meta',
  );
  t.throws(
    () => c.evaluate(wrap(metaNewline)),
    rejectedBySes,
    'import\\n.meta',
  );
  t.throws(
    () => c.evaluate(wrap(anyProperty)),
    rejectedBySes,
    'import.anyPropertyAtAll',
  );
});

test('allow import. in a trailing sourceURL comment', t => {
  const c = new Compartment();
  t.is(
    c.evaluate('1 + 1\n//# sourceURL=file:///app/conditional-import.js\n'),
    2,
  );
  t.throws(
    () =>
      c.evaluate(
        // eslint-disable-next-line no-template-curly-in-string
        'const a = `\n//# sourceURL=${import.source("x")}`\n',
      ),
    { message: /Possible import expression rejected/ },
  );
});
