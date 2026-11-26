/* global btoa, performance */
import test from 'ava';
import {
  rejectImportExpressions,
  rejectHtmlComments,
  rejectSomeDirectEvalExpressions,
} from '../src/transforms.js';

test('no-import-expression regexp', t => {
  t.plan(24);

  // Note: we cannot define these as regular functions (and then stringify)
  // because the 'esm' module loader that we use for running the tests (i.e.
  // 'tape -r esm ./shim/test/**/*.js') sees the 'import' statements and
  // rewrites them.

  // Mentioning import() in a comment *should* be safe, but requires a full
  // parser to check, and a cheap regexp test will conservatively reject it.
  // So we don't assert that behavior one way or the other

  const safe = 'const a = 1';
  const safe2 = "const a = notimport('evil')";
  const safe3 = "const a = importnot('evil')";
  const safe4 = "const a = compartment.import('name')";

  const obvious = "const a = import('evil')";
  const whitespace = "const a = import ('evil')";
  const comment = "const a = import/*hah*/('evil')";
  const doubleSlashComment = "const a = import // hah\n('evil')";
  const newline = "const a = import\n('evil')";
  const multiline = "\nimport('a')\nimport('b')";
  const spread = "{...import('exfil')}";
  const spread2 = "{... import('exfil')}";
  const spread3 = "{\n...\nimport\n('exfil')}";
  const spread4 = "{\n...\nimport/**/\n('exfil')}";

  // Source-phase and defer-phase dynamic import, e.g. `import.source('./x.wasm')`
  // and `import.defer('./x.js')`, reach the host module loader exactly like
  // `import(...)` does, and so must be rejected the same way.
  const safe5 = "const a = foo.import('x')";
  const safe6 = "const a = foo.import.source('x')";
  const importSource = "const a = import.source('./module.wasm')";
  const importSourceWhitespace = "const a = import . source('./module.wasm')";
  // Already rejected before the fix: the comment-start branch of the pattern
  // fires regardless of what follows the comment. Kept as a non-regression case.
  const importSourceComment = "const a = import/*hah*/.source('./module.wasm')";
  const importDefer = "const a = import.defer('./module.js')";

  // Any property access under `import` is rejected, called or not: this
  // disallows an acceptable set of valid programs (any text containing the
  // substring "import." is now conservatively rejected) in exchange for a
  // simpler rule that covers every `import.<name>` form, including
  // `import.meta`, without naming specific property names.
  const importMeta = 'const a = import.meta';
  const importMetaChain = 'const a = import.meta.url';
  const importMetaWhitespace = 'const a = import . meta';
  const importAnyProperty = 'const a = import.anyPropertyAtAll';

  t.is(rejectImportExpressions(safe), safe, 'safe');
  t.is(rejectImportExpressions(safe2), safe2, 'safe2');
  t.is(rejectImportExpressions(safe3), safe3, 'safe3');
  t.is(rejectImportExpressions(safe4), safe4, 'safe4');
  t.is(rejectImportExpressions(safe5), safe5, 'safe5');
  t.is(rejectImportExpressions(safe6), safe6, 'safe6');
  t.throws(
    () => rejectImportExpressions(obvious),
    { instanceOf: SyntaxError },
    'obvious',
  );
  t.throws(
    () => rejectImportExpressions(whitespace),
    { instanceOf: SyntaxError },
    'whitespace',
  );
  t.throws(
    () => rejectImportExpressions(comment),
    { instanceOf: SyntaxError },
    'comment',
  );
  t.throws(
    () => rejectImportExpressions(doubleSlashComment),
    { instanceOf: SyntaxError },
    'doubleSlashComment',
  );
  t.throws(
    () => rejectImportExpressions(newline),
    { instanceOf: SyntaxError },
    'newline',
  );
  t.throws(
    () => rejectImportExpressions(multiline),
    { instanceOf: SyntaxError },
    'possible import expression rejected around line 2',
    'multiline',
  );
  t.throws(
    () => rejectImportExpressions(spread),
    { instanceOf: SyntaxError },
    'spread',
  );
  t.throws(
    () => rejectImportExpressions(spread2),
    { instanceOf: SyntaxError },
    'spread2',
  );
  t.throws(
    () => rejectImportExpressions(spread3),
    { instanceOf: SyntaxError },
    'spread3',
  );
  t.throws(
    () => rejectImportExpressions(spread4),
    { instanceOf: SyntaxError },
    'spread4',
  );
  t.throws(
    () => rejectImportExpressions(importSource),
    { instanceOf: SyntaxError },
    'importSource',
  );
  t.throws(
    () => rejectImportExpressions(importSourceWhitespace),
    { instanceOf: SyntaxError },
    'importSourceWhitespace',
  );
  t.throws(
    () => rejectImportExpressions(importSourceComment),
    { instanceOf: SyntaxError },
    'importSourceComment',
  );
  t.throws(
    () => rejectImportExpressions(importDefer),
    { instanceOf: SyntaxError },
    'importDefer',
  );
  t.throws(
    () => rejectImportExpressions(importMeta),
    { instanceOf: SyntaxError },
    'importMeta',
  );
  t.throws(
    () => rejectImportExpressions(importMetaChain),
    { instanceOf: SyntaxError },
    'importMetaChain',
  );
  t.throws(
    () => rejectImportExpressions(importMetaWhitespace),
    { instanceOf: SyntaxError },
    'importMetaWhitespace',
  );
  t.throws(
    () => rejectImportExpressions(importAnyProperty),
    { instanceOf: SyntaxError },
    'importAnyProperty',
  );
});

test('no-import-expression regexp skips a trailing sourceURL comment', t => {
  // module-source, compartment-mapper and bundlers append
  // `//# sourceURL=<location>` to evaluated code, and a location may contain
  // `import.` (`conditional-import.js`). Such a trailer is not scanned, so
  // long as nothing on it could close a comment, string or template.
  const accepted = [
    'x;\n//# sourceURL=file:///app/conditional-import.js\n',
    'x;\n//# sourceURL=file:///app/import.js',
    'x;\r\n//# sourceURL=file:///app/import.js\r\n',
    'x;\u2028//# sourceURL=file:///app/import(1).js',
    '//# sourceURL=file:///app/import.js\n',
    'x;\n//# sourceMappingURL=import.js.map\n//# sourceURL=file:///import.js\n',
  ];
  for (const src of accepted) {
    t.is(rejectImportExpressions(src), src, JSON.stringify(src));
  }

  const rejected = [
    // Not at the end of the source.
    'x;\n//# sourceURL=file:///app/import.js\nimport.source(y)',
    // Code before the trailer is still scanned.
    'import.meta\n//# sourceURL=file:///app/ok.js\n',
    // Not at a line start: the `//` is inside a regular expression literal.
    'y = /[//# sourceURL=]/;import.source(x)\n',
    // Whitespace ends the value.
    'x\n//# sourceURL=a import.source(x)\n',
    // `*` could close a block comment.
    '/*\n//# sourceURL=*/import.source(x)\n',
    // `$` could open a template substitution, a backtick close a template.
    // eslint-disable-next-line no-template-curly-in-string
    'a = `\n//# sourceURL=${import.source(x)}`\n',
    'a = `\n//# sourceURL=`;import.source(x)\n',
    // A quote could close a string continued from the line before.
    "a = 'x\\\n//# sourceURL=';import.source(x)\n",
    // A backslash could escape a line terminator.
    'x;\n//# sourceURL=a\\import.source(x)\n',
  ];
  for (const src of rejected) {
    t.throws(
      () => rejectImportExpressions(src),
      { instanceOf: SyntaxError },
      JSON.stringify(src),
    );
  }
});

// Every line terminator the language defines, written as escapes. `\n` is
// the control: each other terminator must behave exactly as it does.
const lineTerminators = [
  ['LF', '\n'],
  ['CR', '\r'],
  ['CRLF', '\r\n'],
  ['LS', '\u2028'],
  ['PS', '\u2029'],
];

test('no-import-expression regexp rejects property access across any line terminator', t => {
  const properties = [
    'source',
    'defer',
    'meta',
    'meta.url',
    'anyPropertyAtAll',
  ];
  for (const [name, eol] of lineTerminators) {
    for (const property of properties) {
      for (const src of [
        `const a = import${eol}.${property}`,
        `const a = import.${eol}${property}`,
        `const a = import${eol}.${eol}${property}`,
        `const a = import ${eol} . ${eol} ${property}`,
      ]) {
        t.throws(
          () => rejectImportExpressions(src),
          { instanceOf: SyntaxError },
          `${name}: ${JSON.stringify(src)}`,
        );
      }
    }
  }
});

test('no-import-expression regexp scans past a sourceURL comment that a line terminator ends', t => {
  for (const [name, eol] of lineTerminators) {
    // The terminator ends the line comment, so what follows it is live code.
    const live = `//# sourceURL=file:///${eol};import.source('x')`;
    t.throws(
      () => rejectImportExpressions(live),
      { instanceOf: SyntaxError },
      `${name}: ${JSON.stringify(live)}`,
    );
    const liveAfterCode = `x;\n//# sourceURL=file:///${eol}import('x')`;
    t.throws(
      () => rejectImportExpressions(liveAfterCode),
      { instanceOf: SyntaxError },
      `${name}: ${JSON.stringify(liveAfterCode)}`,
    );
    // A terminator after the trailer leaves the trailer at the end, skipped.
    for (const src of [
      `x;${eol}//# sourceURL=file:///app/import.js${eol}`,
      `x;${eol}//# sourceURL=file:///app/import.js${eol}${eol}`,
      `x;\n//# sourceURL=file:///app/import.source.js${eol}`,
    ]) {
      t.is(
        rejectImportExpressions(src),
        src,
        `${name}: ${JSON.stringify(src)}`,
      );
    }
  }
});

test('no-import-expression regexp does not skip a block-comment source map', t => {
  // Only `//#` line comments are skipped. A `/*# sourceMappingURL=... */`
  // trailer is scanned like any code, so the check is only stricter.
  for (const src of [
    'x;\n/*# sourceMappingURL=import.js.map */',
    'x;\n/*# sourceMappingURL=a.js.map */\n',
    "x;\n/*# sourceMappingURL=a.js.map */import('y')",
    "x;\n/*# sourceMappingURL=a.js.map */\nimport.source('y')",
    "x;\n/*\n//# sourceMappingURL=a.js.map */\nimport.source('y')",
  ]) {
    if (src.includes('import')) {
      t.throws(
        () => rejectImportExpressions(src),
        { instanceOf: SyntaxError },
        JSON.stringify(src),
      );
    } else {
      t.is(rejectImportExpressions(src), src, JSON.stringify(src));
    }
  }
});

test('no-import-expression regexp skips an inline data: source map', t => {
  // A realistic inline source map: a few kilobytes of base64 JSON.
  const map = JSON.stringify({
    version: 3,
    sources: ['file:///app/conditional-import.js'],
    names: ['importSource', 'meta'],
    mappings: 'AAAA,SAASA,YAAY,CAACC,IAAI;'.repeat(200),
  });
  const trailer = `//# sourceMappingURL=data:application/json;base64,${btoa(
    map,
  )}`;
  t.true(trailer.length > 4096);
  const code = 'export const x = 1;\n';
  for (const src of [
    `${code}${trailer}`,
    `${code}${trailer}\n`,
    `${code}//# sourceURL=file:///app/conditional-import.js\n${trailer}\n`,
  ]) {
    t.is(rejectImportExpressions(src), src, `${src.length} characters`);
  }
  for (const src of [
    `${code}${trailer}\nimport('x');\n`,
    `${code}${trailer}\nimport.source('x');\n`,
  ]) {
    t.throws(
      () => rejectImportExpressions(src),
      { instanceOf: SyntaxError },
      `${src.length} characters`,
    );
  }
});

test('no-html-comment-expression regexp', t => {
  t.plan(6);

  const htmlOpenComment1 = "const a = foo <!-- hah\n('evil')";
  const htmlCloseComment1 = "const a = foo --> hah\n('evil')";
  const htmlOpenComment2 = "const a = eval <!-- hah\n('evil')";
  const htmlCloseComment2 = "const a = eval --> hah\n('evil')";
  const htmlOpenComment3 = "const a = import <!-- hah\n('evil')";
  const htmlCloseComment3 = "const a = import --> hah\n('evil')";

  t.throws(
    () => rejectHtmlComments(htmlOpenComment1),
    { instanceOf: SyntaxError },
    'htmlOpenComment',
  );

  t.throws(
    () => rejectHtmlComments(htmlCloseComment1),
    { instanceOf: SyntaxError },
    'htmlCloseComment',
  );

  t.throws(
    () => rejectHtmlComments(htmlOpenComment2),
    { instanceOf: SyntaxError },
    'htmlOpenComment',
  );

  t.throws(
    () => rejectHtmlComments(htmlCloseComment2),
    { instanceOf: SyntaxError },
    'htmlCloseComment',
  );

  t.throws(
    () => rejectHtmlComments(htmlOpenComment3),
    { instanceOf: SyntaxError },
    'htmlOpenComment',
  );

  t.throws(
    () => rejectHtmlComments(htmlCloseComment3),
    { instanceOf: SyntaxError },
    'htmlCloseComment',
  );
});

test('no-eval-expression regexp', t => {
  t.plan(10);

  const safe = 'const a = 1';
  const safe2 = "const a = noteval('evil')";
  const safe3 = "const a = evalnot('evil')";

  // "bogus" is actually direct eval syntax which ideally we could
  // reject. However, it escapes our regexp, which we allow because
  // accepting it is a future compat issue, not a security issue.
  const bogus = "const a = (eval)('evil')";

  const obvious = "const a = eval('evil')";
  const whitespace = "const a = eval ('evil')";
  const comment = "const a = eval/*hah*/('evil')";
  const doubleSlashComment = "const a = eval // hah\n('evil')";
  const newline = "const a = eval\n('evil')";
  const multiline = "\neval('a')\neval('b')";

  t.is(rejectSomeDirectEvalExpressions(safe), safe, 'safe');
  t.is(rejectSomeDirectEvalExpressions(safe2), safe2, 'safe2');
  t.is(rejectSomeDirectEvalExpressions(safe3), safe3, 'safe3');

  t.is(rejectSomeDirectEvalExpressions(bogus), bogus, 'bogus');

  t.throws(
    () => rejectSomeDirectEvalExpressions(obvious),
    { instanceOf: SyntaxError },
    'obvious',
  );
  t.throws(
    () => rejectSomeDirectEvalExpressions(whitespace),
    { instanceOf: SyntaxError },
    'whitespace',
  );
  t.notThrows(() => rejectSomeDirectEvalExpressions(comment), 'comment');
  t.notThrows(
    () => rejectSomeDirectEvalExpressions(doubleSlashComment),
    'doubleSlashComment',
  );
  // t.throws(
  //   () => rejectSomeDirectEvalExpressions(htmlOpenComment),
  //   { instanceOf: SyntaxError },
  //   'htmlOpenComment'
  // );
  // t.throws(
  //   () => rejectSomeDirectEvalExpressions(htmlCloseComment),
  //   { instanceOf: SyntaxError },
  //   'htmlCloseComment'
  // );
  t.throws(
    () => rejectSomeDirectEvalExpressions(newline),
    { instanceOf: SyntaxError },
    'newline',
  );
  t.throws(
    () => rejectSomeDirectEvalExpressions(multiline),
    { instanceOf: SyntaxError },
    'possible direct eval expression rejected around line 2',
    'multiline',
  );

  // mentioning eval() in a comment *should* be safe, but requires a full
  // parser to check, and a cheap regexp test will conservatively reject it.
  // So we don't assert that behavior one way or the other
});

test('no-import-expression regexp finds a source meta trailer in linear time', t => {
  // Each input is some 200,000 characters of trailer-shaped lines that do
  // not end the source as a trailer must, so a regular expression search for
  // the run retries it at every line. Found by reading the source backward,
  // each takes well under a millisecond.
  const lines = '\n//# sourceURL=a'.repeat(12_500);
  /** @type {Array<[string, boolean]>} */
  const inputs = [
    [`x;${lines}\nx`, false],
    [`x;${lines} x`, false],
    [`x;${lines}*`, false],
    [`x;${lines}\nimport('x')`, true],
    [`x;${lines}\n`, false],
  ];
  for (const [src, rejected] of inputs) {
    const start = performance.now();
    if (rejected) {
      t.throws(() => rejectImportExpressions(src), { instanceOf: SyntaxError });
    } else {
      t.is(rejectImportExpressions(src), src);
    }
    const elapsed = performance.now() - start;
    t.true(elapsed < 100, `${src.length} characters in ${elapsed} ms`);
  }
});
