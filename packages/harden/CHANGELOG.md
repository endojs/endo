# Change Log

## 1.1.1

### Patch Changes

- [#3404](https://github.com/endojs/endo/pull/3404) [`2a658e0`](https://github.com/endojs/endo/commit/2a658e0d401202481a17ada6aa7a198f4b616928) Thanks [@kriskowal](https://github.com/kriskowal)! - `harden` no longer throws on a TypedArray with an own accessor property (a getter, a setter, or both). Hardening a TypedArray redefined every non-index property with `writable: false`, which an accessor descriptor cannot carry, so `harden` threw a `TypeError` and left the array non-extensible with the accessor still configurable and its getter and setter unhardened. As `Object.freeze` does, only data properties now become non-writable; accessors become non-configurable, and their getters and setters are hardened. Fixes [#3402](https://github.com/endojs/endo/issues/3402).

## 1.1.0

### Minor Changes

- [#3008](https://github.com/endojs/endo/pull/3008) [`029dcc4`](https://github.com/endojs/endo/commit/029dcc464cd93bc7380da45e694585ab2f7aa139) Thanks [@kriskowal](https://github.com/kriskowal)! - - Introduces `@endo/harden`, providing a `harden` implementation that works
  both inside and outside HardenedJS.
  - Supports the `hardened` and `harden:unsafe` build conditions to select
    hardened-environment and no-op behaviors.
  - Detects pre-lockdown use of `harden` so `lockdown()` fails with a helpful
    error instead of leaving modules incorrectly hardened.

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.
