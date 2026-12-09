import test from 'ava';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const hasURL = typeof globalThis.URL === 'function';
const require = createRequire(import.meta.url);

// has to live in a separate test file, so that we don't lockdown the top realm before passing URL down.
test('lockdown succeeds in a node vm realm containing URL', t => {
  if (!hasURL) {
    t.pass('host does not provide URL');
    return;
  }
  const ses = readFileSync(require.resolve('ses'), 'utf8');

  t.notThrows(() =>
    runInNewContext(`${ses}; lockdown({ errorTaming: 'unsafe' })`, {URL}),
  );
});
