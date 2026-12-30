// The base AVA configuration. Every AVA configuration in this repository
// extends it, which scripts/check-package-uniformity.mjs checks.
//
// A test must not depend on the shell it runs from
// (https://github.com/endojs/endo/issues/3400). SES and Endo read the
// environment variables below, and a developer may set any of them for good
// reason, so the base configuration gives every one of them the value that
// the code reading it treats as unset. AVA sets `environmentVariables` over
// the environment it inherits, in each worker, so a value here wins over the
// shell. AVA cannot remove a variable, so each is set to its default instead.
//
// A configuration that wants another value overrides it, as
// ava-endo-lockdown-unsafe.config.mjs does for LOCKDOWN_HARDEN_TAMING.

/** @type {Record<string, string>} */
export const environmentVariables = {
  // lockdown options (packages/ses/src/lockdown.js)
  LOCKDOWN_ERROR_TAMING: 'safe',
  LOCKDOWN_ERROR_TRAPPING: 'platform',
  LOCKDOWN_REPORTING: 'platform',
  LOCKDOWN_UNHANDLED_REJECTION_TRAPPING: 'report',
  LOCKDOWN_REGEXP_TAMING: 'safe',
  LOCKDOWN_LOCALE_TAMING: 'safe',
  LOCKDOWN_CONSOLE_TAMING: 'safe',
  LOCKDOWN_OVERRIDE_TAMING: 'moderate',
  LOCKDOWN_STACK_FILTERING: 'concise',
  LOCKDOWN_DOMAIN_TAMING: 'safe',
  LOCKDOWN_EVAL_TAMING: 'safe-eval',
  LOCKDOWN_OVERRIDE_DEBUG: '',
  LOCKDOWN_LEGACY_REGENERATOR_RUNTIME_TAMING: 'safe',
  LOCKDOWN_HARDEN_TAMING: 'safe',
  LOCKDOWN_URL_BLOB_TAMING: 'retain',
  // @endo/lockdown/pre.js reads an empty value as unset.
  LOCKDOWN_OPTIONS: '',
  // packages/ses/src/module-load.js
  COMPARTMENT_LOAD_ERRORS: '',
  // packages/marshal/src/rankOrder.js
  ENDO_RANK_STRINGS: 'utf16-code-unit-order',
  // packages/pass-style/src/string.js
  ONLY_WELL_FORMED_STRINGS_PASSABLE: 'disabled',
  // packages/eventual-send
  TRACK_TURNS: 'disabled',
  ENDO_SEND_BREAKPOINTS: 'null',
  ENDO_DELIVERY_BREAKPOINTS: 'null',
  // A list read by @endo/eventual-send (track-turns), @endo/exo
  // (label-instances) and others.
  DEBUG: '',
};

export default {
  files: ['test/**/*.test.*'],
  timeout: '2m',
  environmentVariables,
};
