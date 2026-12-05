// @ts-check
import 'ses';
import test from 'ava';
import { exitModuleImportHookMaker } from '../src/import-hook.js';

/**
 * @import {ExitModuleImportHook, ExitModuleImportNowHook} from '../src/types.js'
 */

const emptyModule = Object.freeze({
  imports: [],
  exports: [],
  execute() {},
});

/**
 * Like {@link exitModuleImportHookMaker}, but insists upon making a hook.
 *
 * @template {ExitModuleImportHook | ExitModuleImportNowHook} [THook=ExitModuleImportHook]
 * @param {Parameters<typeof exitModuleImportHookMaker<THook>>[0]} options
 * @returns {THook}
 */
const makeHook = options => {
  const hook = exitModuleImportHookMaker(options);
  if (!hook) {
    throw Error('Expected a hook to be made');
  }
  return hook;
};

test('returns nothing without modules or a hook', t => {
  t.is(exitModuleImportHookMaker({}), undefined);
});

test('returns the hook itself when there are no modules', t => {
  /** @type {ExitModuleImportHook} */
  const exitModuleImportHook = async () => emptyModule;
  t.is(
    exitModuleImportHookMaker({ exitModuleImportHook }),
    exitModuleImportHook,
  );
});

test('prefers modules and exposes their exports (sync hook)', t => {
  const hook = makeHook({
    modules: { fruit: { apple: 'red' } },
  });
  const record = /** @type {any} */ (hook('fruit', 'file:///pkg/'));
  t.deepEqual(record.exports, ['apple']);

  const moduleExports = /** @type {any} */ ({});
  record.execute(moduleExports);
  t.is(moduleExports.apple, 'red');
  t.deepEqual(moduleExports.default, { apple: 'red' });
});

test('passes specifier and package location to a sync hook', t => {
  /** @type {Array<[string, string]>} */
  const calls = [];
  /** @type {ExitModuleImportNowHook} */
  const exitModuleImportHook = (specifier, packageLocation) => {
    calls.push([specifier, packageLocation]);
    return emptyModule;
  };
  const hook = makeHook({
    modules: { fruit: {} },
    exitModuleImportHook,
  });

  // Not in `modules`, so it falls through to the hook.
  t.is(hook('vegetable', 'file:///some/package/'), emptyModule);
  // In `modules`, so the hook is never consulted.
  hook('fruit', 'file:///other/package/');
  t.deepEqual(calls, [['vegetable', 'file:///some/package/']]);
});

test('passes specifier and package location to an async hook', async t => {
  await null;
  /** @type {Array<[string, string]>} */
  const calls = [];
  /** @type {ExitModuleImportHook} */
  const exitModuleImportHook = async (specifier, packageLocation) => {
    calls.push([specifier, packageLocation]);
    return emptyModule;
  };
  const hook = makeHook({
    modules: { fruit: {} },
    exitModuleImportHook,
  });

  // The package location is that of the importing package, rather than that of
  // any one entry compartment.
  t.is(await hook('vegetable', 'file:///some/package/'), emptyModule);
  t.is(await hook('mineral', 'file:///other/package/'), emptyModule);
  t.deepEqual(calls, [
    ['vegetable', 'file:///some/package/'],
    ['mineral', 'file:///other/package/'],
  ]);
});

test('finds nothing when neither modules nor hook has it', async t => {
  await null;
  const hook = makeHook({ modules: { fruit: {} } });
  t.is(await hook('vegetable', 'file:///some/package/'), undefined);
});
