# ses

## 2.4.2

### Patch Changes

- [#3404](https://github.com/endojs/endo/pull/3404) [`2a658e0`](https://github.com/endojs/endo/commit/2a658e0d401202481a17ada6aa7a198f4b616928) Thanks [@kriskowal](https://github.com/kriskowal)! - `harden` no longer throws on a TypedArray with an own accessor property (a getter, a setter, or both). Hardening a TypedArray redefined every non-index property with `writable: false`, which an accessor descriptor cannot carry, so `harden` threw a `TypeError` and left the array non-extensible with the accessor still configurable and its getter and setter unhardened. As `Object.freeze` does, only data properties now become non-writable; accessors become non-configurable, and their getters and setters are hardened. Fixes [#3402](https://github.com/endojs/endo/issues/3402).

## 2.4.1

### Patch Changes

- [#3392](https://github.com/endojs/endo/pull/3392) [`fe0853c`](https://github.com/endojs/endo/commit/fe0853c9e2b23566ce33f449045b68617ca2c22d) Thanks [@kriskowal](https://github.com/kriskowal)! - Direct private security reports to the Endo security disclosure group. The security policy explains how to assemble the group's email address.

- [#3395](https://github.com/endojs/endo/pull/3395) [`ca53145`](https://github.com/endojs/endo/commit/ca5314593c0fb41674a8d5b839180b29ad5c8b0a) Thanks [@kriskowal](https://github.com/kriskowal)! - `rejectImportExpressions` rejects any property access on `import`, including `import.source(...)`, `import.defer(...)`, the bare `import.meta` property and any future faux property of `import`, whether or not the access is then called. Engines that parse the source-phase and deferred-import proposals accept `import.source(specifier)` and `import.defer(specifier)` in script code as dynamic imports, which reached the host's module loader from inside a compartment.

  This is intentionally broader than strictly necessary: source text that only incidentally contains `import.` (in a string or a comment) is now rejected too, except in a trailing `//# sourceURL=` or `//# sourceMappingURL=` comment, as module loaders and bundlers append, whose value cannot end a comment, string or template. `evadeImportExpressionTest` shares the pattern and now also rewrites `import.` to `__import__.`.

## 2.4.0

### Minor Changes

- [#3332](https://github.com/endojs/endo/pull/3332) [`d745d3f`](https://github.com/endojs/endo/commit/d745d3fb4b78bf3838ab146fb2d15647255638f7) Thanks [@kriskowal](https://github.com/kriskowal)! - Permit `URL` and `URLSearchParams` as tamed intrinsics.

  `URLSearchParams` is a pure, powerless data structure and is now permitted on every compartment (start compartment and every compartment created after lockdown, identity-equal). Its hidden iterator prototype — reachable only as `Object.getPrototypeOf(new URLSearchParams().entries())` — is sampled and frozen alongside the other primordials, so a compartment holding a single `URLSearchParams` can no longer mutate the iterator prototype and influence every other compartment's iteration.

  `URL` takes the `Date`-style split. The start compartment keeps the host's full `URL`, including the ambient `createObjectURL` and `revokeObjectURL` blob-registry methods, which a host application may legitimately need. Every compartment created after lockdown instead receives a tamed `URL` that omits those two methods, so a shared compartment cannot mint or revoke blob URLs. The powered and tamed constructors share one `URL.prototype`, so an instance constructed on either side satisfies `instanceof URL` on the other.

  A new lockdown option collapses the split for embeddings that have no use for blob URLs even on the start compartment:

  ```js
  lockdown({ urlBlobTaming: 'remove' }); // default: 'retain'
  ```

  With `urlBlobTaming: 'remove'`, `createObjectURL` and `revokeObjectURL` are removed everywhere and the start compartment and every shared compartment share a single tamed `URL` binding.

  On hosts that do not provide `URL` or `URLSearchParams` (notably XS), lockdown proceeds without them and compartments observe their absence exactly as before.

  Code that monkey-patches `URL.prototype` or `URLSearchParams.prototype` after `lockdown()` will now throw, because the prototypes are frozen. Such mutations must happen before lockdown, the same rule that already applies to every other intrinsic. Code that relies on `URL.createObjectURL` inside a compartment must obtain the method from the host before lockdown and endow it deliberately; moving that ambient authority behind an explicit capability is the point of the taming.

### Patch Changes

- [#3376](https://github.com/endojs/endo/pull/3376) [`679d9af`](https://github.com/endojs/endo/commit/679d9afaa4acd089f578055118b6711a22537f05) Thanks [@kriskowal](https://github.com/kriskowal)! - `lockdown()` now tolerates an undeletable `arguments` or `caller` data property on an API function when it is a frozen `null` (non-writable, non-configurable), with a warning. This matches how it already tolerates an undeletable `prototype` that can be set to `undefined`. Chromium's V8 through at least 133, as shipped in the Android System WebView, puts such poison pills on every Web IDL function, and lockdown previously failed there. Any other value, or a writable or configurable pill, still fails lockdown.

- [#3355](https://github.com/endojs/endo/pull/3355) [`194f816`](https://github.com/endojs/endo/commit/194f816b415f6cceb1e964541da40e2b7decb505) Thanks [@gibson042](https://github.com/gibson042)! - - `console.dir(error)` emits the same enriched output as `console.log(error)`
- Updated dependencies [[`8e204e3`](https://github.com/endojs/endo/commit/8e204e32e22c10ade188f5fa56d37fd091cb155e)]:
  - @endo/immutable-arraybuffer@2.0.1

## 2.3.1

### Patch Changes

- `rejectImportExpressions` rejects any property access on `import`, including `import.source(...)`, `import.defer(...)`, the bare `import.meta` property and any future faux property of `import`, whether or not the access is then called. Engines that parse the source-phase and deferred-import proposals accept `import.source(specifier)` and `import.defer(specifier)` in script code as dynamic imports, which reached the host's module loader from inside a compartment.

  This is intentionally broader than strictly necessary: source text that only incidentally contains `import.` (in a string or a comment) is now rejected too, except in a trailing `//# sourceURL=` or `//# sourceMappingURL=` comment, as module loaders and bundlers append, whose value cannot end a comment, string or template. `evadeImportExpressionTest` shares the pattern and now also rewrites `import.` to `__import__.`.

## 2.3.0

### Minor Changes

- [#3308](https://github.com/endojs/endo/pull/3308) [`4da9a99`](https://github.com/endojs/endo/commit/4da9a9959e4376c5760a3232e978a4f8fe4ac6b7) Thanks [@kriskowal](https://github.com/kriskowal)! - Drop the immutable-ArrayBuffer pseudo-prototype.

  Emulated immutable `ArrayBuffer`s produced by `@endo/immutable-arraybuffer` now inherit directly from `ArrayBuffer.prototype` rather than from an intermediate prototype. `Object.getPrototypeOf(immuAB) === ArrayBuffer.prototype` for both emulated immutable and genuine buffers; the brand check is the new `immutable` accessor on `ArrayBuffer.prototype` installed by the shim.

  The `[Symbol.toStringTag]` slot is preserved as an own property on each emulated immutable buffer (not on the shared prototype), so `Object.prototype.toString.call(immuAB)` continues to return `'[object ImmutableArrayBuffer]'` (as in master) while genuine ArrayBuffers continue to read as `'[object ArrayBuffer]'`. This keeps `concordance` (and any other downstream consumer that sniffs the toStringTag to decide whether the value is a genuine exotic) from misrouting an emulated immutable through Node's `Buffer.from`, which throws because the emulated immutable is not an exotic object.

  `@endo/immutable-arraybuffer` is now a side-effect-only package: its sole public export is `./shim.js`. The `index.js` and the package's `.` entry are removed; the previously exported names (`isBufferImmutable`, `sliceBufferToImmutable`, `optTransferBufferToImmutable`) are no longer reachable from outside the package. Callers detect immutability via the `ArrayBuffer.prototype.immutable` accessor (or `Object.prototype.toString.call(buffer) === '[object ImmutableArrayBuffer]'` when the shim has not been loaded) and convert via `buffer.sliceToImmutable(...)` and `buffer.transferToImmutable(...)` on the prototype. The break is a major bump for the `@endo/immutable-arraybuffer` package.

  `@endo/bytes`'s `to-immutable.js` imports `@endo/immutable-arraybuffer/shim.js` (triggering the shim install) and calls `buffer.sliceToImmutable(...)` on `ArrayBuffer.prototype` instead of the previously exported `sliceBufferToImmutable` free function.

  The shim's install policy is now detect-then-skip rather than warn-and-overwrite: the Immutable ArrayBuffer proposal has reached stage 3, so any prior installation (native or previously loaded shim) wins. If `'sliceToImmutable' in ArrayBuffer.prototype` is already true when the shim loads, the shim does nothing.

  `ses` drops the `%ImmutableArrayBufferPrototype%` permits entry, which no longer has a referent. The three permits lines inside `%ArrayBufferPrototype%` that declare the shim-installed methods (`transferToImmutable`, `sliceToImmutable`, `immutable`) stay as-is.

  `@endo/pass-style`'s `byteArray` brand check no longer routes through an intermediate prototype; it consults the `immutable` accessor on `ArrayBuffer.prototype` directly. The check also tolerates the `[Symbol.toStringTag]` own-property on emulated immutable buffers and verifies that its value is a non-enumerable data property with a string value.

- [#3322](https://github.com/endojs/endo/pull/3322) [`eeefaa0`](https://github.com/endojs/endo/commit/eeefaa0100625d6ef7b712e7b79b2223d9e30a85) Thanks [@kriskowal](https://github.com/kriskowal)! - Permit `TextEncoder` and `TextDecoder` as universal intrinsics.

  `TextEncoder` and `TextDecoder` are pure transformations between `string` and `Uint8Array` with no static side channels, so they are now permitted on every compartment (start compartment and every compartment created after lockdown, identity-equal). Their prototypes are frozen alongside the other tamed primordials. On hosts that do not provide them (XS), lockdown proceeds without them and compartments observe their absence as before.

  Code that monkey-patches `TextEncoder.prototype` or `TextDecoder.prototype` after `lockdown()` will now throw, because the prototypes are frozen. Such mutations must happen before lockdown, the same rule that already applies to every other intrinsic.

- [#3220](https://github.com/endojs/endo/pull/3220) [`d47d74f`](https://github.com/endojs/endo/commit/d47d74f3139e737de932b3cb59b2b62d4c055299) Thanks [@boneskull](https://github.com/boneskull)! - Exposes `__noNamespaceBox__` getter on `Compartment`.

- [#3316](https://github.com/endojs/endo/pull/3316) [`71cbdb9`](https://github.com/endojs/endo/commit/71cbdb989afcc4b5633f8b3981ae8254109d8d2d) Thanks [@boneskull](https://github.com/boneskull)! - `makeError()` now allows a `code?: string` option, which sets a `code` property on the resulting `Error`, if so desired.

### Patch Changes

- [#3306](https://github.com/endojs/endo/pull/3306) [`a85b212`](https://github.com/endojs/endo/commit/a85b212344b2a1e2329e55852e11c590828fc450) Thanks [@gibson042](https://github.com/gibson042)! - - `consoleTaming: 'safe'` prevents Node.js console logging from invoking custom inspect methods

- [#3307](https://github.com/endojs/endo/pull/3307) [`c69eb03`](https://github.com/endojs/endo/commit/c69eb033e5db48c681e6ab39445142732871bb80) Thanks [@gibson042](https://github.com/gibson042)! - The console format specifier `%c` is for consuming a CSS style string and applying that style to the rendering of the remaining arguments. Node.js and browsers both parse `%c` the same way and have it consume one argument.
  - Browsers actually make use of the CSS, leading to security problems (e.g., <https://issues.chromium.org/40056332> ).
  - Node.js ignores the `%c` and its corresponding argument, which is allowed by the [WHATWG Console specification](https://console.spec.whatwg.org/).

  To avoid the CSS security problems on all platforms, under the defaut `consoleTaming: 'safe'`, we now sanitize out the `%c` and corresponding argument, emulating the allowed current Node.js behavior on all platforms. This fixes this CSS vulnerability while maintaining compatibility with the specification. We also treat unknown specifiers in a future-proof manner.

- [#3309](https://github.com/endojs/endo/pull/3309) [`bfa149b`](https://github.com/endojs/endo/commit/bfa149b4f18c6ad1cf1fed3e91cbaddf1e61b39d) Thanks [@boneskull](https://github.com/boneskull)! - `makeError` now narrows type of return instance when `errConstructor` provided.

- Updated dependencies [[`4da9a99`](https://github.com/endojs/endo/commit/4da9a9959e4376c5760a3232e978a4f8fe4ac6b7)]:
  - @endo/immutable-arraybuffer@2.0.0

## 2.2.0

### Minor Changes

- [#3285](https://github.com/endojs/endo/pull/3285) [`889be5e`](https://github.com/endojs/endo/commit/889be5eda934c439e97df81104d35945c4f519e2) Thanks [@erights](https://github.com/erights)! - Permit both initial powerful Temporal and safe shared Temporal

- [#2422](https://github.com/endojs/endo/pull/2422) [`fe6be07`](https://github.com/endojs/endo/commit/fe6be074317c8afedc28139683e148a952377062) Thanks [@kriskowal](https://github.com/kriskowal)! - Add support for host module exits in bundled compartments.

  `ses` exports a new `StrictModuleDescriptor` type that consists only of the
  `NamespaceModuleDescriptor` and `SourceModuleDescriptor` shapes mutually
  supported by SES and XS.

  `compartment-mapper` lets arbitrary module descriptors pass through
  `importHook` when no policy is in effect for that edge (the
  policy-enforcement runtime was previously limited to virtual module sources).
  It also implicitly treats any module specifier with a URL-scheme prefix
  (like `node:fs`) as an exit module when bundling, removing the need for an
  additional bundler flag in the common case.

  `import-bundle` threads the `importHook` option through to the underlying
  compartment so that bundled applications can route exits to host-provided
  implementations at import time.
  Host-provided modules must be hardened and pure to avoid being a
  side-channel or man-in-the-middle attack surface between guests.

## 2.1.0

### Minor Changes

- [#3284](https://github.com/endojs/endo/pull/3284) [`f2aa55a`](https://github.com/endojs/endo/commit/f2aa55a7d0ab3abfa7279e3973277faa7cdd791f) Thanks [@boneskull](https://github.com/boneskull)! - Allows `Map.prototype.getOrInsert`, `Map.prototype.getOrInsertComputed`, `WeakMap.prototype.getOrInsert` and `WeakMap.prototype.getOrInsertComputed`.

### Patch Changes

- [#3223](https://github.com/endojs/endo/pull/3223) [`fa0b6a9`](https://github.com/endojs/endo/commit/fa0b6a9ad57c0791b314d233b7962ca860977216) Thanks [@gibson042](https://github.com/gibson042)! - Addresses infidelities and inefficiencies of [#3214](https://github.com/endojs/endo/issues/3214)

- [#3214](https://github.com/endojs/endo/pull/3214) [`459347b`](https://github.com/endojs/endo/commit/459347b34b8b5d5adfac9def8cee035b6cfa42d7) Thanks [@erights](https://github.com/erights)! - Fixes bug [#3202](https://github.com/endojs/endo/issues/3202) repairing momentary breakage of setFloat16 and setFloat32

## 2.0.0

### Major Changes

- [#3153](https://github.com/endojs/endo/pull/3153) [`e619205`](https://github.com/endojs/endo/commit/e6192056a5d7ff5acb084f6a58dca3663aa9943e) Thanks [@erights](https://github.com/erights)! - # Plug NaN Side-channel

  The JavaScript language can leak the bit encoding of a NaN via shared TypedArray views of an common ArrayBuffer. Although the JavaScript language has only one NaN value, the underlying IEEE 754 double-precision floating-point representation has many different bit patterns that represent NaN. This can be exploited as a side-channel to leak information. This actually happens on some platforms such as v8.

  @ChALkeR explains at https://github.com/tc39/ecma262/pull/758#issuecomment-3919093669 that the behavior of this side-channel on v8. At https://junk.rray.org/poc/nani.html he demonstrates it, and it indeed even worse than I expected.

  To plug this side-channel, we make two coordinated changes.
  - We stop listing the `Float*Array` constructors as universal globals. This prevents them from being implicitly endowed to created compartments, because they are not harmless. However, we still keep them on the start compartment (the original global), consider them intrinsics, and still repair and harden them on `lockdown()`. Thus, they can be explicitly endowed to child compartments at the price of enabling code in that compartment to read the side-channel.
  - On `lockdown()`, we repair the `DataView.prototype.setFloat*` methods so that they only write canonical NaNs into the underlying ArrayBuffer.

  The `@endo.marshal` package's `encodePassable` encodings need to obtain the bit representation of floating point values. It had used `Float64Array` for that. However, sometimes the `@endo/marshal` package is evaluated in a created compartment that would now lack that constructor. (This reevaluation typically occurs when bundling bundles in that package.) So instead, `encodePassable` now uses the `DataView` methods which are now safe.

### Minor Changes

- [#3129](https://github.com/endojs/endo/pull/3129) [`a675d8e`](https://github.com/endojs/endo/commit/a675d8ec9df34d69cef84da6dec7750180108b59) Thanks [@erights](https://github.com/erights)! - `overrideTaming: 'moderate'` includes `overrideTaming: 'min'`.

  Previously `overrideTaming: 'min'` correctly enabled `Iterator.prototype.constructor` to be overridden by assignment, but due to an oversight, `overrideTaming: 'moderate'` did not. Now it does.

  To make such mistakes less likely, this PR also adopts a style where all records within larger enablements triple-dot the corresponding record from a smaller enablement, if present.

## 1.15.0

### Minor Changes

- [#3082](https://github.com/endojs/endo/pull/3082) [`2e00276`](https://github.com/endojs/endo/commit/2e00276ce0f08beb5e5259b8df195063fe008fe7) Thanks [@boneskull](https://github.com/boneskull)! - - Adds `assert.makeError` and deprecates `assert.error` as an alias, matching
  the API already exported from `@endo/errors`.
  - Before this version, the `assert` left in global scope before `lockdown`
    would redact errors and would be replaced by `lockdown` with a version that
    did _not_ redact errors if the caller opted-in with `errorTaming`
    set to one of the `unsafe` variants.
    After this version, the reverse is true: the `assert` left in global scope
    before `lockdown` does not redact.
    Then, `lockdown` replaces `assert` with a redacting `assert` unless the
    caller opted-out with `errorTaming` set to one of the `unsafe` variants.

- [#3008](https://github.com/endojs/endo/pull/3008) [`a29ecd4`](https://github.com/endojs/endo/commit/a29ecd44c788440faf016f1f8e658a5a364d6181) Thanks [@kriskowal](https://github.com/kriskowal)! - - `lockdown` and `repairIntrinsics` now detect when code has already called a
  `harden` imported from `@endo/harden` before lockdown, and fail with a clear
  error about hardened modules executing before lockdown.
  - Adds `Object[Symbol.for('harden')]` as a variant of `globalThis.harden` that
    cannot be overridden by an endowment named `harden` in compartments.

## [1.14.0](https://github.com/endojs/endo/compare/ses@1.13.1...ses@1.14.0) (2025-07-12)

### Features

- **cache-map:** Promote makeLRUCacheMap into a new package ([a39db9e](https://github.com/endojs/endo/commit/a39db9e03dd9bdcc20e25bb857351ca5bfe314ef))
- **cache-map:** Return a kit for exposing metrics ([f513ebd](https://github.com/endojs/endo/commit/f513ebd36c01ce45eb2684d5f9db4db57a4ac526))
- **ses:** add noAggregateLoadErrors flag ([#2832](https://github.com/endojs/endo/issues/2832)) ([b222f9f](https://github.com/endojs/endo/commit/b222f9f5c68ef373c31a68b091452b7789a6621b))

### Bug Fixes

- **immutable-arraybuffer:** unify shim to work on more platforms ([#2855](https://github.com/endojs/endo/issues/2855)) ([25039f5](https://github.com/endojs/endo/commit/25039f561d5e0c1bac48260adcf7e1a26d661659)), closes [#2785](https://github.com/endojs/endo/issues/2785) [#2399](https://github.com/endojs/endo/issues/2399) [#2785](https://github.com/endojs/endo/issues/2785) [#2785](https://github.com/endojs/endo/issues/2785)

## [1.13.1](https://github.com/endojs/endo/compare/ses@1.13.0...ses@1.13.1) (2025-06-17)

### Bug Fixes

- **pass-style:** better byteArray support ([#2843](https://github.com/endojs/endo/issues/2843)) ([492551a](https://github.com/endojs/endo/commit/492551a936cf74fbeff0935b95fbd02ce02f796a)), closes [#2248](https://github.com/endojs/endo/issues/2248) [#2248](https://github.com/endojs/endo/issues/2248) [#2248](https://github.com/endojs/endo/issues/2248)

## [1.13.0](https://github.com/endojs/endo/compare/ses@1.12.0...ses@1.13.0) (2025-06-02)

- Two new `stackFiltering:` options are added
  - `'omit-frames'` -- Only omit likely uninteresting frames. Keep original paths.
  - `'shorten-paths'` -- Only shorten paths to text likely clickable in an IDE

  This fills out the matrix of what should have been orthogonal options.
  The existing `'concise'` setting both omits likely uninteresting frames and
  shortens their paths. The existing `'verbose'` setting does neither.

- Uses the `@endo/immutable-arraybuffer` shim to add `ArrayBuffer.p.immutable`, `ArrayBuffer.p.transferToImmutable`, and `ArrayBuffer.p.sliceToImmutable` to ses, in order to emulate the [Immutable ArrayBuffer proposal](https://github.com/tc39/proposal-immutable-arraybuffer). These make an ArrayBuffer-like object whose contents cannot be mutated. However, due to limitations of the shim
  - Unlike `ArrayBuffer` and `SharedArrayBuffer` this shim's ArrayBuffer-like object cannot be transfered or cloned between JS threads.
  - Unlike `ArrayBuffer` and `SharedArrayBuffer`, this shim's ArrayBuffer-like object cannot be used as the backing store of TypeArrays or DataViews.
  - The shim depends on the platform providing either `structuredClone` or `Array.prototype.transfer`. Node <= 16 and provides neither, causing the shim to fail to initialize, and therefore SES to fail to initialize on such platforms.
  - Current Hermes has even stronger constraints, lacking `structuredClone`, `transfer`, private fields, and even `class` syntax. This requires other coping strategies. See <https://github.com/endojs/endo/pull/2785>
  - Even after the upcoming `transferToImmutable` proposal is implemented by the platform, the current code will still replace it with the shim implementation, in accord with shim best practices. See <https://github.com/endojs/endo/pull/2311#discussion_r1632607527> . It will require a later manual step to delete the shim or have it avoid overriting a platform implementation, after manual analysis of the compat implications.

- The [evalTaming](https://github.com/endojs/endo/blob/master/packages/ses/docs/lockdown.md#evaltaming-options)
  option `'safe-eval'` now can only throw error `SES_DIRECT_EVAL`.
  This allows SES to initialize with `'unsafe-eval'` or `'no-eval'` on hosts with no
  direct eval available such as Hermes for a successful lockdown that tolerates it's
  language [features](https://github.com/facebook/hermes/blob/main/doc/Features.md).

  The module name `ses/hermes` can now be required to call `lockdown` and
  `repairIntrinsics` only, `Compartment` is not yet available.

  It is currently compatible with Hermes [v0.12.0](https://www.npmjs.com/package/hermes-engine-cli/v/0.12.0),
  we plan to support [v0.13.0](https://github.com/facebook/hermes/releases/tag/v0.13.0)
  then subsequent Hermes [tags](https://github.com/facebook/hermes/tags) or side-by-side
  versions built for React Native depending on ecosystem usage and official
  [support](https://github.com/reactwg/react-native-releases/blob/main/docs/support.md),
  then Static Hermes when released.

  Also `ses/hermes` can now be hooked into bundlers such as Metro to run Hardened JS.

- The `Compartment` constructor now accepts a `boolean` option, `noAggregateLoadErrors`, to control how module-loading errors are reported.

  By default, its value is `false`, which retains the previous behavior (it causes all relevant errors to be collected and rejected or thrown in a single exception from `compartment.import()` or `compartment.importNow()`, respectively).

  If set to `true`, this will cause the _first_ module-loading error encountered to be thrown (or rejected) immediately; no further module-loading will be attempted, and no further errors will be collected.

  This is mostly useful for supporting optional dependencies in CommonJS modules.

## [1.12.0](https://github.com/endojs/endo/compare/ses@1.11.0...ses@1.12.0) (2025-03-24)

- The `evalTaming:` option values are renamed
  - from `'safeEval'`, `'unsafeEval'`, and `'noEval'`
  - to `'safe-eval'`, `'unsafe-eval'`, and `'no-eval'`

  in order to follow the convention that lockdown option values use kebob-case
  rather than camelCase. To avoid breaking old programs during the transition,
  the old names are deprecated, but continue to work for now.

- Evaluating a non-lexical name that is also absent on the global object of a
  compartment no longer throws a `ReferenceError` and instead produces
  `undefined` because it proves impossible to do so without revealing what
  properties exist on the host `globalThis` to compartmentalized code with a
  shim.
  This is a divergence from the expected behavior of a native Hardened
  JavaScript implementation, like XS.

## [1.11.0](https://github.com/endojs/endo/compare/ses@1.10.0...ses@1.11.0) (2025-01-24)

- Adds support for dynamic `import` in conjunction with an update to
  `@endo/module-source`.

- Specifying the long-discontinued `mathTaming` or `dateTaming` options logs a
  warning.

Incubating: Please do not rely on these features as they are under development
and subject to breaking changes that will not be signaled by semver.

- Adds support for an XS-specific variant of the SES shim that is triggered
  with the `xs` package export condition.
  This version of SES preserves all the features of `Compartment` provided
  uniquely by the SES shim, but with the `__native__` constructor option,
  loses support for importing precompiled module records and gains support
  for native `ModuleSource`.

## [1.10.0](https://github.com/endojs/endo/compare/ses@1.9.1...ses@1.10.0) (2024-11-13)

- Permit [Promise.try](https://github.com/tc39/proposal-promise-try),
  since it has reached Stage 4.

- Adds a `reporting` option to `lockdown` and `repairIntrinsics`.

  The default behavior is `"platform"` which will detect the platform and
  report warnings according to whether a web `console`, Node.js `console`, or
  `print` are available.
  The web platform is distinguished by the existence of `window` or
  `importScripts` (WebWorker).
  The Node.js behavior is to report all warnings to `stderr` visually
  consistent with use of a console group.
  SES will use `print` in the absence of a `console`.
  Captures the platform `console` at the time `lockdown` or `repairIntrinsics`
  are called, not at the time `ses` initializes.

  The `"console"` option forces the web platform behavior.
  On Node.js, this results in group labels being reported to `stdout`.

  The `"none"` option mutes warnings.

## [1.9.1](https://github.com/endojs/endo/compare/ses@1.9.0...ses@1.9.1) (2024-10-22)

**Note:** Version bump only for package ses

## [1.9.0](https://github.com/endojs/endo/compare/ses@1.8.0...ses@1.9.0) (2024-10-10)

- On platforms without
  [`Array.prototype.transfer`](https://github.com/tc39/proposal-resizablearraybuffer)
  but with a global `structuredClone`, the ses-shim's `lockdown` will now
  install an emulation of `Array.prototype.transfer`. On platforms with neither,
  the ses-shim will _currently_ not install such an emulation.
  However, once we verify that endo is not intended to support platforms
  without both, we may change `lockdown` to throw, failing to lock down.
  - XS and Node >= 22 already have `Array.prototype.transfer`.
  - Node 18, Node 20, and all browsers have `structuredClone`
  - Node <= 16 have neither, but are also no longer supported by Endo.
- Now exports separate layer for console shim: `ses/console-shim.js`.
- Adds permits for `ModuleSource`, either the native implementation or from
  `@endo/module-source/shim.js`.

## [1.8.0](https://github.com/endojs/endo/compare/ses@1.7.0...ses@1.8.0) (2024-08-27)

- New `legacyRegeneratorRuntimeTaming: 'unsafe-ignore'` lockdown option to tame
  old `regenerator-runtime` (from 0.10.5 to 0.13.7).
- If lockdown's `errorTrapping: 'report'` mode is selected (possibly via the
  `'platform'`, or `'exit'` or `'abort'` modes), uncaught exceptions will be
  written to standard error with the new `SES_UNCAUGHT_EXCEPTION:` prefix.
  This is intended to give valuable context to users of the system, especially
  when an uncaught exception is not an `Error` object, and therefore its origin
  may be hard to find in source code.

  This is not likely to affect most systems built with SES, as stderr is
  generally reserved for user-only messages. If your SES system sends its
  stderr to a program which parses it, you may need to adapt that program to be
  tolerant of the `SES_UNCAUGHT_EXCEPTION:` prefix. Even for such programs, it
  is unlikely they are that sensitive to stderr formatting.

## [1.7.0](https://github.com/endojs/endo/compare/ses@1.6.0...ses@1.7.0) (2024-08-01)

### Features

- **ses:** call lockdown before bundling SES shim ([#2337](https://github.com/endojs/endo/issues/2337)) ([8c01dd4](https://github.com/endojs/endo/commit/8c01dd4dd796d6fc492784d3a993d091fd3cd595))

## [1.6.0](https://github.com/endojs/endo/compare/ses@1.5.0...ses@1.6.0) (2024-07-30)

- _NOTICE_: This version introduces multiple features to converge upon a
  more common standard for [Hardened JavaScript](https://hardenedjs.org).
  All code should begin migrating to these usage patterns as the older
  patterns are now deprecated and will not be supported in a future major
  version of SES.

- To converge on a portable pattern for using `Compartment`, introduces an
  `__options__` property for the first argument of the `Compartment`
  constructor that must be `true` if present and indicates the object is the
  options bag and not the global endowments. All code going forward should
  include this flag until the next major version of SES, when we plan for it to
  become vesgitial and drop support for three-argument `Compartment`
  construction.

  In the unlikely event that existing code names an endowment `__options__`,
  that code will break and need to be adjusted to adopt this version.
  Because we rate this unlikely, we have elected not to mark this with
  a major version bump.

- Adds a `__noNamespaceBox__` option that aligns the behavior of the `import`
  method on SES `Compartment` with the behavior of XS and the behavior we will
  champion for compartment standards.
  All use of `Compartment` should migrate to use this option as the standard
  behavior will be enabled by default with the next major version of SES.

- Adds support for module descriptors better aligned with XS.
  Compartments use module desriptors to load and link modules.
  The importHook, importNowHook, and moduleMapHook all return module descriptors
  (sometimes promises for module descriptors).
  The modules option or argument to the Compatment constructor has module
  descriptors for all its values.
  - `{record, specifier, compartment}` should become `{source: record,
specifier, compartment}`.
  - `{specifier, compartment}` should become `{source: specifier,
compartment}`.
  - `{record: compartment.module(specifier)}` should become `{namespace:
specifier, compartment}`.

- When running transpiled code on Node, the SES error taming
  gives line-numbers into the generated JavaScript, which often don't match the
  the original lines. This happens even with the normal development-time
  lockdown options setting,

  ```js
  errorTaming: 'unsafe';
  ```

  or setting the environment variable

  ```sh
  export LOCKDOWN_ERROR_TAMING=unsafe
  ```

  To get the original line numbers, this release
  adds `'unsafe-debug'`. This `errorTaming: 'unsafe-debug'` setting
  should be used **_during development only_** when you can
  sacrifice more security for a better debugging experience, as explained at
  [`errorTaming` Options](https://github.com/endojs/endo/blob/master/packages/ses/docs/lockdown.md#errortaming-options).
  With this setting, when running transpiled code on Node (e.g. tests written
  in TypeScript),
  the stacktrace line-numbers point back into the original
  source, as they do on Node without SES.

## [1.5.0](https://github.com/endojs/endo/compare/ses@1.4.1...ses@1.5.0) (2024-05-07)

- Adds `importNowHook` to the `Compartment` options. The compartment will invoke the hook whenever it encounters a missing dependency while running `compartmentInstance.importNow(specifier)`, which cannot use an asynchronous `importHook`.
- To support TypeScript v5.5, a CommonJS-specific type declaration file is now explicitly exported.

## [1.4.1](https://github.com/endojs/endo/compare/ses@1.4.0...ses@1.4.1) (2024-04-04)

**Note:** Version bump only for package ses

## [1.4.0](https://github.com/endojs/endo/compare/ses@1.3.0...ses@1.4.0) (2024-03-20)

### Features

- **ses-ava:** import test from @endo/ses-ava/prepare-endo.js ([#2133](https://github.com/endojs/endo/issues/2133)) ([9d3a7ce](https://github.com/endojs/endo/commit/9d3a7ce150b6fd6fe7c8c4cc43da411e981731ac))
- **ses:** tolerate omitted species ([#2108](https://github.com/endojs/endo/issues/2108)) ([70c85ef](https://github.com/endojs/endo/commit/70c85ef3796acb579af8651e210f172ee200c364))

## [1.3.0](https://github.com/endojs/endo/compare/ses@1.2.0...ses@1.3.0) (2024-02-23)

- Now supports `Promise.any`, `AggegateError`, `error.errors`,
  and `error.cause`.
  - Assertion functions/methods that were parameterized by an error constructor
    (`makeError`, `assert`, `assert.fail`, `assert.equal`) now also accept named
    options `cause` and `errors` in their immediately succeeding
    `options` argument.
  - For all those, the error constructor can now be an `AggregateError`.
    If they do make an error instance, they encapsulate the
    non-uniformity of the `AggregateError` construction arguments, allowing
    all the error constructors to be used polymorphically
    (generic / interchangeable).
  - Adds a `GenericErrorConstructor` type to be effectively the common supertype
    of `ErrorConstructor` and `AggregateErrorConstructor`, for typing these
    error constructor parameters that handle the error constructor
    polymorphically.
  - The SES `console` now includes `error.cause` and `error.errors` in
    its diagnostic output for errors.

## [1.2.0](https://github.com/endojs/endo/compare/ses@1.1.0...ses@1.2.0) (2024-02-15)

- Exports `ses/lockdown-shim.js`, `ses/compartment-shim.js`, and
  `ses/assert-shim.js` for piecemeal usage.
  This change is motivated by the need to omit `ses/assert-shim.js` in Test262
  environments.

## [1.1.0](https://github.com/endojs/endo/compare/ses@1.0.1...ses@1.1.0) (2024-01-18)

- The [iterators-helpers](https://github.com/tc39/proposal-iterator-helpers)
  proposal includes two accessor properties whose purpose is to emulate
  a data property, but without the override mistake problem. The ses-shim
  creates many such properties, but was unprepared for them to already be
  present in the JS platform it starts with. Chrome Canary and Node 22
  both implement the iterators-helper proposal, triggering this bug, preventing
  the ses-shim from initializing. The ses-shim
  [now copes safely](https://github.com/endojs/endo/pull/1969) with an
  enumerated set of such properties, starting with these two properties from
  the iterators-helpers proposal.
- The ses-shim now permits the new methods from the
  [set-methods](https://github.com/tc39/proposal-set-methods) proposal,
  enabling these methods to be used on platforms where they are implemented,
  which are currently a Chrome Canary and a Node 22.

## [1.0.1](https://github.com/endojs/endo/compare/ses@1.0.0...ses@1.0.1) (2023-12-20)

**Note:** Version bump only for package ses

## [1.0.0](https://github.com/endojs/endo/compare/ses@0.18.8...ses@1.0.0) (2023-12-12)

### Features

- **ses:** add SES version ([db17743](https://github.com/endojs/endo/commit/db17743885e7a221eaf3f6cf5e811a1a1d97788f))
- **ses:** Freeze evaluators, Compartment constructor and Symbol ([1016375](https://github.com/endojs/endo/commit/1016375f86082e927e7906f11046bb53d9025d68))

### Bug Fixes

- enable compatibility with node16/nodenext module resolution ([9063c47](https://github.com/endojs/endo/commit/9063c47a2016a8ed3ae371646c7b81e47006a091))
- **ses:** Fake a good-enough console ([a2fd851](https://github.com/endojs/endo/commit/a2fd85145b6c0e316b2205090ba49b60974d10e0)), closes [#1819](https://github.com/endojs/endo/issues/1819)
- **ses:** fix ThirdPartyStaticModuleInterface type ([fe38c40](https://github.com/endojs/endo/commit/fe38c4095c059ed9550aa682a0de5ab958d3522e))
- **ses:** fix types export for newer module resolutions ([9cc3dd5](https://github.com/endojs/endo/commit/9cc3dd5551be369d854d5a4c3724b96dc8cc6691)), closes [#1803](https://github.com/endojs/endo/issues/1803)
- **ses:** refactor import assert {type: json} to fs ([d5741a4](https://github.com/endojs/endo/commit/d5741a44450bb31150cf90e9a0d12eecc836503a))
- **ses:** Support absence of console ([fece445](https://github.com/endojs/endo/commit/fece445f0191e41c1324d26d83d830dfa8822400)), closes [#1819](https://github.com/endojs/endo/issues/1819)

## [0.18.8](https://github.com/endojs/endo/compare/ses@0.18.7...ses@0.18.8) (2023-09-12)

- Extracts `repairIntrinsics(options)` and `hardenIntrinsics()` from the
  behavior of `lockdown(options)` so vetted shims can run between these
  calls.
  Any modifications to shared intrinsics survive if applied after
  `repairIntrinsics()`.
- In the SES-shim implementation of HardenedJS, all constructed compartments
  get the same safe `Date` constructor, that does not provide the ability to
  measure duration.
  It used to do this by having `Date.now()` return `NaN`, and to have calls on
  the constructor that would normally have returned an indication of the
  current date, instead return the corresponding invalid date indication.
  Now, all of these throw a `TypeError` whose message begins with `'secure
mode'`.
  This aligns with the XS implementation of HardenedJS.
- Similarly, In the SES-shim implementation of HardenedJS, all constructed
  compartments get the same safe `Math` namespace object that does not provide
  a working `random()` function.
  It used to do that by omitting the `random` property from the safe `Math`
  namespace object.
  Now, the safe shared `Math` namespace object has a `Math.random()` function
  that throws a `TypeError whose message begins with`'secure mode'`.
  This again aligns with the XS implementation of HardenedJS.

## [0.18.7](https://github.com/endojs/endo/compare/ses@0.18.5...ses@0.18.7) (2023-08-07)

### Bug Fixes

- **fix:** Censor spread import ([fc90c64](https://github.com/endojs/endo/commit/fc90c6429604dc79ce8e3355e236ccce2bada041))
- **ses:** add more missing permits ([222f8f1](https://github.com/endojs/endo/commit/222f8f1ee9f579de9e325a2807663fc3931efa9a))
- **ses:** normalize bestEffortsStringify property order ([137daff](https://github.com/endojs/endo/commit/137dafff089b7ff5bea74a398caa238f4d313f5e))

## [0.18.6](https://github.com/endojs/endo/compare/ses@0.18.5...ses@0.18.6) (2023-08-07)

- Censors the pattern `{...import(specifier)}`.
  We previously censored `import(specifier)` and expressly allowed
  `object.import(specifier)`.
  The relaxation for the latter form in version 0.13.0 inadvertently allowed
  import with the spread operator.

## [0.18.5](https://github.com/endojs/endo/compare/ses@0.18.4...ses@0.18.5) (2023-07-19)

- Adds `assert.bare` for embedding unquoted strings in details.
- Permits new `dispose` symbols, other recent additions to JavaScript, and for
  the anticipated iterator helpers.
- Tames `Symbol` so symbols can be preserved in the start compartment and
  denied to shared compartments.
- Improves debugging in Safari.
- Adds missing native function markers.
  All native functions should have a `toString` that says `[native code]`, even
  if emulated.

## [0.18.4](https://github.com/endojs/endo/compare/ses@0.18.3...ses@0.18.4) (2023-04-20)

- Pass through the start compartment's `globalThis.harden` if defined.

## [0.18.3](https://github.com/endojs/endo/compare/ses@0.18.2...ses@0.18.3) (2023-04-14)

- New `__hardenTaming__: 'unsafe'` lockdown option to fake harden unsafely,
  which can be used to improve performance for applications that are known to be
  safe even with a no-op `harden`.
- Finite deep stacks, using LRU budgets for depth of stacks an well as the
  maximum number of weakly-held errors to annotate.
- Add `%AsyncGenerator%.length` and `%AsyncFunctionPrototype%.length` `number`
  properties to allowlist.

## [0.18.2](https://github.com/endojs/endo/compare/ses@0.18.1...ses@0.18.2) (2023-03-07)

- Introduces the `__syncModuleFunctor__` property of static module record
  to replace evauluation of `__syncModuleProgram__` for environments without eval.

## [0.18.1](https://github.com/endojs/endo/compare/ses@0.18.0...ses@0.18.1) (2022-12-23)

- Fixes a bug for SES initialization in a no-unsafe-eval
  Content-Security-Policy.
- Fixes a bug where reexport of multiple named exports of the same name was
  causing them to be overridden by the last value. Now named exports are
  handled in the same manner as `export *`.
- Allows Compatment `importHook` implementations to return aliases: module
  descriptors that refer to a module by its specifier in the same or a
  specified compartment, without providing a static module record (module
  source).

## [0.18.0](https://github.com/endojs/endo/compare/ses@0.17.0...ses@0.18.0) (2022-11-14)

- _BREAKING_: Removes support for `globalLexicals`.
  To our knowledge, there are no production uses for `globalLexicals`.
  They currently could leak because `moduleLexicals` and `globalLexicals`
  used the same scope object, so properties of one would leak to the other
  with crafted modules.
  We had an opportunity to plug the leak at the cost of a fifth scope
  in all evaluators, but elected to remove the unnecessary complexity instead.

## [0.17.0](https://github.com/endojs/endo/compare/ses@0.16.0...ses@0.17.0) (2022-10-24)

- Previous versions of SES would leak the proxy used to isolate evaluated
  code to functions added to the global object by guest code.
  The value of `this` in such functions should be `undefined`, but that is not
  possible to emulate in this shim.
  This version changes the value of `this` in such functions to be the same as
  `globalThis` of the compartment, as would be correct in sloppy mode.
- Removes experimental support for "known scope proxies".

## [0.16.0](https://github.com/endojs/endo/compare/ses@0.15.23...ses@0.16.0) (2022-10-19)

- When hardening a typed array, detects and locks down properties named as
  number-coercible strings that are not index properties.

## [0.15.23](https://github.com/endojs/endo/compare/ses@0.15.22...ses@0.15.23) (2022-09-27)

- Fixes the unhandled promise rejection logic to report unhandled rejections
  when the promise is collected. Because of a bug it previously only reported
  at process exit.
- Improves the fidelity of emulation for V8 `Error.prepareStackTrace`,
  allowing more legacy code to work by default in isolation.

## [0.15.22](https://github.com/endojs/endo/compare/ses@0.15.21...ses@0.15.22) (2022-09-14)

### Bug Fixes

- alt syntax for positive but faster assertions ([#1280](https://github.com/endojs/endo/issues/1280)) ([dc24f2f](https://github.com/endojs/endo/commit/dc24f2f2c3cac7ce239a64c503493c41a2334315))

## [0.15.21](https://github.com/endojs/endo/compare/ses@0.15.20...ses@0.15.21) (2022-08-26)

**Note:** Version bump only for package ses

## [0.15.20](https://github.com/endojs/endo/compare/ses@0.15.19...ses@0.15.20) (2022-08-26)

**Note:** Version bump only for package ses

## [0.15.19](https://github.com/endojs/endo/compare/ses@0.15.18...ses@0.15.19) (2022-08-25)

**Note:** Version bump only for package ses

## [0.15.18](https://github.com/endojs/endo/compare/ses@0.15.17...ses@0.15.18) (2022-08-23)

- Removes the `__allowUnsafeMonkeyPatching__` option to lockdown. As the name
  should indicate, this was always an unsafe temporary kludge. Its only known
  use was in agoric-sdk, now gone at
  <https://github.com/Agoric/agoric-sdk/pull/5922> . Without this option, a
  successful `lockdown` will now always harden the primordials.

## [0.15.17](https://github.com/endojs/endo/compare/ses@0.15.16...ses@0.15.17) (2022-06-28)

### Features

- **compartment-mapper:** implement passing values in import.meta.url ([d6294f6](https://github.com/endojs/endo/commit/d6294f6832f978eaa7af94fee4496d76bd35a927))
- add the foundations for support of import.meta ([36f6449](https://github.com/endojs/endo/commit/36f644998c21f6333268707555b97938ff0fff08))
- call importMetaHook on instantiation if import.meta uttered by module ([23e8c40](https://github.com/endojs/endo/commit/23e8c405e0be823c728f8af1a6db9607e21f2f74))

### Bug Fixes

- rename meta to importMeta, fix detection to detect import.meta not import.meta.something ([c61a862](https://github.com/endojs/endo/commit/c61a862c9f4354f0e6d86d8c8efaa826840a6efd))
- tolerate empty func.prototype ([#1221](https://github.com/endojs/endo/issues/1221)) ([4da7742](https://github.com/endojs/endo/commit/4da7742e8017d07094ed9b9336a85b6a4d3ee7b6))

## [0.15.16](https://github.com/endojs/endo/compare/ses@0.15.15...ses@0.15.16) (2022-06-11)

### Features

- **console-taming:** `unhandledRejectionTrapping` after finalized ([7dccecf](https://github.com/endojs/endo/commit/7dccecfc1766b5287eeb0ebe958d1e1715cb63a4))
- **ses:** add to commons ([9dc2de8](https://github.com/endojs/endo/commit/9dc2de812755a3c2ba6f73764f8ee7f43dd6f717))

### Bug Fixes

- **console:** close over severity for error note callbacks ([59910b2](https://github.com/endojs/endo/commit/59910b2a0ac146162c5191a3b315421b92ac5d77))
- **console:** direct error output to the current severity ([f5d460d](https://github.com/endojs/endo/commit/f5d460d1cc1828100ce0ad237cb0f6bfd0a8e45c))
- **ses:** Fix compartment with name from object with toString ([405c00b](https://github.com/endojs/endo/commit/405c00b3cc8f663ef73ef4275ba1776913dc26e7))
- **static-module-record:** Make types consistent with implementation ([#1184](https://github.com/endojs/endo/issues/1184)) ([5b7e3a6](https://github.com/endojs/endo/commit/5b7e3a6d006a686520c4ffeedea5428a720f7e7d))
- all errors have stacks, even if empty ([#1171](https://github.com/endojs/endo/issues/1171)) ([25b7d86](https://github.com/endojs/endo/commit/25b7d86240a5fc2772343664e5a42d1400d363d9))
- make `*Trapping` orthogonal to `consoleTaming` ([8c5e12e](https://github.com/endojs/endo/commit/8c5e12e96f8c71d0c52e2d17786558e88585e04b))
- repair deviations from local convention ([#1183](https://github.com/endojs/endo/issues/1183)) ([13614f5](https://github.com/endojs/endo/commit/13614f56872ac976e3440f8bcce706200ffe9822))

## [0.15.15](https://github.com/endojs/endo/compare/ses@0.15.14...ses@0.15.15) (2022-04-15)

**Note:** Version bump only for package ses

## [0.15.14](https://github.com/endojs/endo/compare/ses@0.15.13...ses@0.15.14) (2022-04-14)

**Note:** Version bump only for package ses

## [0.15.13](https://github.com/endojs/endo/compare/ses@0.15.12...ses@0.15.13) (2022-04-13)

### Bug Fixes

- Revert dud release ([c8a7101](https://github.com/endojs/endo/commit/c8a71017d8d7af10a97909c9da9c5c7e59aed939))
- **ses:** Prevent hypothetical stack bumping to get unsafe eval ([3c64cde](https://github.com/endojs/endo/commit/3c64cdea5b410a053520dc29de04c43350a38e1a)), closes [#956](https://github.com/endojs/endo/issues/956)

## [0.15.12](https://github.com/endojs/endo/compare/ses@0.15.11...ses@0.15.12) (2022-04-12)

### Features

- add Array#at close [#1139](https://github.com/endojs/endo/issues/1139) ([#1146](https://github.com/endojs/endo/issues/1146)) ([43494c8](https://github.com/endojs/endo/commit/43494c8d0c50cba205050fcf472fda4aed03d6ca))
- **compartment-mapper:** proper default export implementation for cjs with import and require compatibility ([30cbaa8](https://github.com/endojs/endo/commit/30cbaa8cb79b906742a9f5c1854b22fe506b0575))
- **init:** Handle symbols installed on Promise by Node's `async_hooks` ([#1115](https://github.com/endojs/endo/issues/1115)) ([06827b9](https://github.com/endojs/endo/commit/06827b982c0450bae53b5ff0c410745678168c88))

### Bug Fixes

- **ses:** avoid cache corruption when execute() throws ([1d9c17b](https://github.com/endojs/endo/commit/1d9c17b4c4a5ed1450cddd996bd948dd59c80bf6))
- some tests sensitive to errorTaming ([#1135](https://github.com/endojs/endo/issues/1135)) ([0c22364](https://github.com/endojs/endo/commit/0c22364104fb8b2528cd5437accda09a045a6ff0))
- **endo:** Ensure conditions include default, import, and endo ([1361abd](https://github.com/endojs/endo/commit/1361abd8c732596d192ecef6a039eda98b4ee563))
- **ses:** Do not bundle modules for use as modules ([7d27020](https://github.com/endojs/endo/commit/7d2702037295211d8d3f08431a4d4de0a4e3ffd7))
- **ses:** Do not get confused by well-known look-alikes ([5139dad](https://github.com/endojs/endo/commit/5139dad7719d7a32360e2daf8a37b9ab3f2cd94a))
- **ses:** Ignore Array unscopable findLast{,Index} ([#1129](https://github.com/endojs/endo/issues/1129)) ([bbf7e7d](https://github.com/endojs/endo/commit/bbf7e7dd0ba19349120d4913016c62b9f8dc4995))
- **ses:** make import \* and default from cjs wire up correctly ([33cbd27](https://github.com/endojs/endo/commit/33cbd2776f9d47e6e8438650565155e4185d9373))

## [0.15.11](https://github.com/endojs/endo/compare/ses@0.15.10...ses@0.15.11) (2022-03-07)

**Note:** Version bump only for package ses

## [0.15.10](https://github.com/endojs/endo/compare/ses@0.15.9...ses@0.15.10) (2022-03-02)

### Features

- add evalTaming option ([#961](https://github.com/endojs/endo/issues/961)) ([735ff94](https://github.com/endojs/endo/commit/735ff94bf3513613e64aaca03116f289d07aa366))

## [0.15.9](https://github.com/endojs/endo/compare/ses@0.15.8...ses@0.15.9) (2022-02-20)

**Note:** Version bump only for package ses

## [0.15.8](https://github.com/endojs/endo/compare/ses@0.15.7...ses@0.15.8) (2022-02-18)

- Harden now gives special treatment to typed arrays.
  Instead of freezing a typed array, harden will seal it and make all of its
  non-integer properties non-writable.
  All of their integer properties will remain writable and non-configurable.
  TypedArrays are exceedingly unusual because their integer properties are
  writable and neither freeze nor defineProperty can convert them from writable
  to non-writable.

## [0.15.7](https://github.com/endojs/endo/compare/ses@0.15.6...ses@0.15.7) (2022-01-31)

### Bug Fixes

- **ses:** Globals have vars, not consts ([#1027](https://github.com/endojs/endo/issues/1027)) ([157669f](https://github.com/endojs/endo/commit/157669f0b669332f703747e36dd867bf6a823e59))

## [0.15.6](https://github.com/endojs/endo/compare/ses@0.15.5...ses@0.15.6) (2022-01-27)

**Note:** Version bump only for package ses

## [0.15.5](https://github.com/endojs/endo/compare/ses@0.15.4...ses@0.15.5) (2022-01-25)

**Note:** Version bump only for package ses

## [0.15.4](https://github.com/endojs/endo/compare/ses@0.15.3...ses@0.15.4) (2022-01-23)

### Features

- **ses:** Check early for dynamic evalability ([d0f6f09](https://github.com/endojs/endo/commit/d0f6f099d41edee3f484da5d5094848f72f93084)), closes [#343](https://github.com/endojs/endo/issues/343)

### Bug Fixes

- **ses:** Direct eval check should not preclude no-eval under CSP ([#1004](https://github.com/endojs/endo/issues/1004)) ([fc8f9ee](https://github.com/endojs/endo/commit/fc8f9eee5ec703ebc611bc015b94fc8ecb721324))
- **ses:** Fix mistaken this binding example ([#990](https://github.com/endojs/endo/issues/990)) ([71db876](https://github.com/endojs/endo/commit/71db876ee3d7557f0f19dd995a4e027cc7945c2b))
- minor wording ([#989](https://github.com/endojs/endo/issues/989)) ([f8d6ff6](https://github.com/endojs/endo/commit/f8d6ff6c63b0c46bcaf93378b61d7286d971fd5f))
- **ses:** Add assert.error options bag to type definition ([#978](https://github.com/endojs/endo/issues/978)) ([ca42997](https://github.com/endojs/endo/commit/ca4299714d5769ea15418612f679abb400ff7e25)), closes [#977](https://github.com/endojs/endo/issues/977)
- **ses:** Number.prototype.toLocaleString radix confusion ([#975](https://github.com/endojs/endo/issues/975)) ([6a17595](https://github.com/endojs/endo/commit/6a175953e5c78d2575c2e9e4e72e6b893bcdb631)), closes [#852](https://github.com/endojs/endo/issues/852)
- **ses:** Remove superfluous error cause on prototypes ([#955](https://github.com/endojs/endo/issues/955)) ([6e50c45](https://github.com/endojs/endo/commit/6e50c4526f457b31e00a783406d175b0088907eb))

## [0.15.3](https://github.com/endojs/endo/compare/ses@0.15.2...ses@0.15.3) (2021-12-14)

- Fixes the type definition for assert.error so that the final options bag,
  which may include `errorName`, checks correctly in TypeScript.
- Lockdown will now throw an error if code running before SES initialization
  replaced `eval`.

## [0.15.2](https://github.com/endojs/endo/compare/ses@0.15.1...ses@0.15.2) (2021-12-08)

- The `Removing...` messages that Lockdown emits when encountering unrecognized
  properties on shared intrinsics are now logged as "warnings".
  This has the material benefit of sending these messages to STDERR on Node.js.
- Updates permits for all current TC39 stage 3 and 4 proposals, notably
  suppressing the `Removing...` messages for `Object.hasOwn`; `findLast` and
  `findLastIndex` on both `Array.prototype` and `TypedArray.prototype`; and the
  properties `transfer`, `resize`, `resizable`, and `maxByteLength` of
  `ArrayBuffer.prototype`.

## [0.15.1](https://github.com/endojs/endo/compare/ses@0.15.0...ses@0.15.1) (2021-11-16)

- The TypeScript definition of `lockdown` now allows for the option
  `"errorTrapping": "none"`.
- Fixes error trapping on the web, showing both the message (and stack) of any
  error that throws out of the top of an event.

## [0.15.0](https://github.com/endojs/endo/compare/ses@0.14.4...ses@0.15.0) (2021-11-02)

- _BREAKING CHANGE_: The lockdown option `domainTaming` is now `safe` by
  default, which will break any application that depends transtively on the
  Node.js `domain` module.
  Notably, [standard-things/esm](https://github.com/standard-things/esm)
  uses domains and so SES will not support `node -r esm` going forward.

  This protects against the unhardened `domain` property appearing on shared
  objects like callbacks and promises.
  This overcomes the last _known_ obstacle toward object capability containment.

- Lockdown will now read options from the environment as defined by the Node.js
  `process.env` parameter space.
- _BREAKING CHANGE_: Lockdown may no longer be called more than once.
  Lockdown no longer returns a boolean to indicate whether it was effective
  (true) or redundant (false). Instead, Lockdown will return undefined for
  its first invocation or throw an error otherwise.

## [0.14.4](https://github.com/endojs/endo/compare/ses@0.14.3...ses@0.14.4) (2021-10-15)

- Fixes a defect in the per-compartment `Function` and `eval` functions, such
  that these environments did not have the compartment's `globalLexicals`.
  There is no known environment depending on this invariant for security
  reasons, but such a scenario would be a program arranging a translator that
  introduces run-time security checks, like metering, that depend on the
  existence of a named global lexical.
  [#898](https://github.com/endojs/endo/issues/898)
- The above fix incidentally improved the performance of compartment evaluation
  for cases that do not require special global lexicals, by sharing a single
  per-compartment evaluator.

## [0.14.3](https://github.com/endojs/endo/compare/ses@0.14.2...ses@0.14.3) (2021-09-18)

- Due to a peculiar bit of error handling code in Node 14, as explained at
  [Hardened JavaScript interferes with Node.js 14 Error
  construction](https://github.com/endojs/endo/issues/868),
  we have added more overrides to the default `overrideTaming: 'moderate'`
  setting. At this setting, assigning to the `name` property of a mutable error
  instance should work. It will continue not to work at the `'min'` setting, so
  use the default `'moderate'` setting if you need to.
- Adds a lockdown option `domainTaming` to detect whether Node.js domains have
  been initialized and prevents them from being initialized afterward.
  Domains otherwise presented a hazard to the integrity of SES containment on
  Node.js.
  The option defaults to `"unsafe"` in this version and will be switched to
  `"safe"` by default in the next release that allows for breaking-changes, to
  afford a gradual migration.
  Thank you to @dominictarr with [Least Authority](https://leastauthority.com/)
  for devising this feature.
- Fixes reflexive module imports. Previously, SES would fail to initialize a
  module graph where a module imported an alias to itself.

## [0.14.2](https://github.com/endojs/endo/compare/ses@0.14.1...ses@0.14.2) (2021-08-14)

**Note:** Version bump only for package ses

## [0.14.1](https://github.com/endojs/endo/compare/ses@0.14.0...ses@0.14.1) (2021-08-13)

- Adds permits for `Array.prototype.at` and `String.prototype.at` which are
  Stage 3 proposals for ECMA 262.

## [0.14.0](https://github.com/endojs/endo/compare/ses@0.13.4...ses@0.14.0) (2021-07-22)

- _BREAKING_: Any precompiled static module records from prior versions
  will not load in this version of SES or beyond. The format of the preamble
  has been changed to admit the possibility of a variable named `Map` declared
  in the scope of a module.
- Fixes the type assertions for `assert` and `assert.string`.
- Reveals `harden` only after `lockdown`. Harden was never usable before
  lockdown because it would render the environment irreparable.
  Calling `harden` before `lockdown` previously threw an exception.
  Now it is possible to write libraries that are usable both in JS and SES,
  which can know whether to harden their API by the presence of harden in
  global scope.
- Adds `errorTrapping` lockdown option and by default traps uncaught exceptions
  and logs them back with their original stack traces.
  These would previously appear as mysterios `{}` lines in Node.js.

## [0.13.4](https://github.com/endojs/endo/compare/ses@0.13.3...ses@0.13.4) (2021-06-20)

- Adds more TypeScript definitions, importable with `/// <reference types="ses"/>`, covering `harden`, `lockdown`, `assert`, and `Compartment`,
  and many types importable with `import('ses')` notation.
- Adds descriptive detail to module system link error messages and fixes the
  reported exports for one.

## [0.13.3](https://github.com/endojs/endo/compare/ses@0.13.2...ses@0.13.3) (2021-06-16)

### Features

- **ses:** Improve link errors ([71a509c](https://github.com/endojs/endo/commit/71a509cd67305b5af60d66f0b2b600ed0df8b632))

## [0.13.2](https://github.com/endojs/endo/compare/ses@0.13.1...ses@0.13.2) (2021-06-14)

**Note:** Version bump only for package ses

## [0.13.1](https://github.com/endojs/endo/compare/ses@0.13.0...ses@0.13.1) (2021-06-06)

- Fixes type exports for `harden`.
- Packaging fixes.

## 0.13.0 (2021-06-02)

- _BREAKING CHANGE_ The `ses/lockdown` module is again just `ses`.
  Instead of having a light 43KB `ses/lockdown` and a heavy 3.1MB `ses`, there
  is just a 52KB `ses` that has everything except `StaticModuleRecord`.
  For this release, there remains a `ses/lockdown` alias to `ses`.
- _BREAKING CHANGE_ Third-party static module interface implementations _must_
  now explicitly list their exported names.
  For CommonJS, this implies using a heuristic static analysis of `exports`
  changes.
  Consequently, third-party modules can now participate in linkage with ESM
  including support for `export * from './spec.cjs'` and also named imports
  like `import * from './spec.cjs'`.
- _BREAKING CHANGE_ The `StaticModuleRecord` constructor has been removed in
  favor of a duck-type for compiled static module records that is intrinsic to
  the shim and may be emulated by a third-party `StaticModuleRecord`
  constructor.
  The constructor must perform the module analysis and transform the source,
  and present this duck-type to the Compartment `importHook`.
  This relieves SES of a dependency on Babel and simplifies its API.
- _BREAKING CHANGE_ The UMD distribution of SES must have the UTF-8 charset.
  The prior versions were accidentally ASCII, so SES would have worked
  in any web page, regardless of the charset.
  To remedy this, be sure to include `<head><meta charset="utf-8"></head>` in
  the containing page (a general best-practice for web pages) or specifically
  use `<script charset="utf-8" src="ses.umd.min.js">` to address the single
  file.
- Relaxes the censorship of `import` and `eval` in programs evaluated
  under SES to specifically allow the use of `something.import()` or
  `something.eval()` methods.
- Fix: `new Compartment(null, null, options)` no longer throws.
- New lockdown option: `overrideDebug: [...props]` to detect where a property
  assignment needs to be turned into a `defineProperty` to avoid the override
  mistake. Most useful as `overrideTaming: 'severe', overrideDebug: ['constructor']`.
- We reopened Safari bug
  [Object.defineProperties triggering a setter](https://bugs.webkit.org/show_bug.cgi?id=222538#c17)
  when we found that it was causing an infinite recursion initializing SES
  on Safari.
- We revised an error message to include the error tag of a new error
  explanation page:
  [SES_DEFINE_PROPERTY_FAILED_SILENTLY](error-codes/SES_DEFINE_PROPERTY_FAILED_SILENTLY.md).
  We hope to add such explanations for more errors over time. Please let us
  know as you encounter errors that strongly needs explaining.

## 0.12.7 (2021-05-05)

- Added to `assert.error` an optional options bag with an option named
  `errorName`. The `assert.error` function makes error objects with detailed
  error messages whose unredacted contents appear only in `console` output
  and are otherwise unobservable. If `errorName` is provided, then
  it is also used in the console output instead of the normal error name,
  but is otherwise unobservable. This will rarely be used, but will be
  used by the `@agoric/marshal` package to name an unserialized error
  so that it can be traced back to the site that serialized it; and
  ultimately to its origin.

## 0.12.6 (2021-03-27)

- Added a new temporary `__allowUnsafeMonkeyPatching__` option to `lockdown`.

  Sometimes SES is used where SES's safety is not required. Some libraries
  are not compatible with SES because they monkey patch the shared primordials
  is ways SES cannot allow. We temporarily introduce this option to enable
  some of these libraries to work in, approximately, a SES environment
  whose safety was sacrificed in order to allow this monkey patching to
  succeed. More at the
  [\_\_allowUnsafeMonkeyPatching\_\_ Options](./lockdown-options.md#__allowUnsafeMonkeyPatching__-options)
  section of [lockdown-options](./lockdown-options.md).

## 0.12.5 (2021-03-25)

- The 0.12.4 release was broken by <https://github.com/endojs/endo/pull/552>
  since fixed by <https://github.com/endojs/endo/pull/638>
- These merely remove a repair needed by an old v8 / Node version that
  no one any longer supports.

## 0.12.4 (2021-03-24)

- Expand TypeScript definitions to include Compartment, StaticModuleRecord,
  StaticModuleType, RedirectStaticModuleInterface, FinalStaticModuleType,
  ThirdPartyStaticModuleInterface, Transform, ImportHook, and ModuleMapHook.
- The previous took `Object.prototype.constructor` off of the default
  [list of properties](src/enablements.js) we enable to be overridden by
  assignment. This default is the `{overrideTaming: 'moderate'}` setting.
  In this release, we stop enabling `'hasOwnProperty'` by default as
  well. With both of these gone, we now have a reasonable debugging
  experience.
- Unfortunately, both rollup and webpack seem to turn exported names
  into assignments to an `exports` object that inherits from
  `Object.prototype`, thereby potentially stepping on any name.
  To deal with this perverse case, the release also provides an
  `{overrideTaming: 'severe'}` option which enables all properties on
  at least `Object.prototype`. This is more compatible but makes the
  vscode debugger's inspector unusable. At
  [Tracking issue for getting 3rd party packages more SES friendly (#576)](https://github.com/endojs/endo/issues/576)
  we track the incompatibilities we encounter and progress toward
  getting them fixed.
- Add utility function `Compartment.prototype.__isKnownScopeProxy__(value)` to
  aid working around scopeProxy leakage. Returns true if `value` is one of the
  scopeProxies created during calls to this Compartment instances's
  `Compartment.prototype.evaluate`. See `test-compartment-known-scope-proxy.js`
  for an example of performing a scopeProxy leak workaround.
- Under the default `{errorTaming: 'safe'}` setting, the SES shim already redacts stack traces from error instances when it can (currently: v8, spiderMonkey, XS). The setting `{errorTaming: 'unsafe'}` suppresses that redaction, instead blabbing these stack traces on error instances via the expected `errorInstance.stack`.

  The purpose of the `details` template literal tag (often spelled `X`) together with the `quote` function (often spelled `q`) is to redact data from the error messages carried by error instances. With this release, the same `{errorTaming: 'unsafe'}` would suppress that redaction as well, so that all substitution values would act like they've been quoted. IOW, with this setting

  ```js
  assert(false, X`literal part ${secretData} with ${q(publicData)}.`);
  ```

  acts like

  ```js
  assert(false, X`literal part ${q(secretData)} with ${q(publicData)}.`);
  ```

  Note that the information rendered by the SES shim `console` object always includes all the unredacted data independent of the setting of `errorTaming`.

## 0.12.3 (2021-03-01)

- The `assert.js` module in the `ses` package of this repository exports
  a `makeAssert` function, to make other `assert` functions with a different
  failure scope. Inadvertantly, this did not enable the `@agoric/assert`
  package (currently defined in the agoric-sdk repository) to reexport
  the same `makeAssert` function as originally intended, and now
  [needed](https://github.com/Agoric/agoric-sdk/pull/2515).
  As of this release the `assert` object exported by the `assert.js` module
  now carries this function as a `makeAssert` property.
- The `assert.quote` function re-exported by `@agoric/assert` as `q`
  has always done only a best effort stringify, intended only to
  be interpreted by a human under benign conditions. Within that constraint
  its best effort is now better, providing informative though ambiguous
  renderings of values problematic for `JSON.stringify`, still including
  cycles, but now also functions, promises, `undefined`, `NaN`, `Infinity`,
  bigints, and symbols. To distinguish this from
  strings in the input, these synthesized strings always begin and
  end with square brackets. To distinguish those strings from an
  input string with square brackets, an input string that starts
  with an open square bracket `[` is itself placed in square brackets.
- The `q` function now has an optional second `spaces` parameter which is
  passed through to the underlying `JSON.stringfiy`. Passing in a space or
  two spaces makes the output much more readable using indentation and other
  whitespace, but takes multiple lines.
- The SES enhanced `console` had previously only produced meaningful stack
  traces on v8-based browsers such as Brave, Chromium, or Chrome. It now
  works on Firefox and Safari as well. It should work on all major browsers
  but have not yet been tested on others.
- On all platforms `Error.stackTrace` is now an assignable accessor property.
  On v8-based platforms, for the `Error` constructor in the start compartment,
  it has the same effect that it does outside SES. Outside the start
  compartment, or outside v8-based platforms, the assignment succeeds silently
  with no effect.
  This accommodates a de facto standard idiom encouraged by Google.
- The "SES Demo Console" and "SES Challenge" have been fixed to work with
  modern SES. Both now run in browsers, though these are not yet hosted
  for visiting as an external web page.
- We no longer enable overriding `Object.prototype.constructor` by assigning
  to the `constructor` property of a derived object. We were enabling it
  due to a bug in acorn 7, since fixed in acorn 8. To enable it, we were
  making `Object.prototype.constructor` into an accessor property, which
  confused the Node debugger, causing annoying extra noise in the console
  output. Now that we've worked around our acorn problem (currently with
  a patch) we have stopped enabling this assignment, and so stopped
  confusing the Node debugger.

## 0.12.2 (2021-02-05)

- fix non-standard regex range syntax that throws on XS (3877d72)
- refine concise stack traces (cbbabeb)

## 0.12.1 (2021-02-02)

- Consolidated documentation of [`lockdown` options](./lockdown-options.md) into its
  own page.
- Added a `stackFiltering` option to `lockdown` with
  two settings, `'concise'` and `'verbose'`. Stack traces are now filtered
  `'concise'` by default, making them typically much easier to work with.
  `'verbose'` shows complete stack traces, as sometimes it contains clues
  needed to find your bug.
  See [`stackFiltering` options](./lockdown-options.md#stackfiltering-options)
  for an explanation.
- Changed the meaning of the default `'moderate'` setting of the
  `overrideTaming` options of `lockdown`. See
  [`overrideTaming` options](./lockdown-options.md#overridetaming-options)
  for an explanation of when to use which.

:warning: This change of meaning of the `'moderate'` setting of the
`overrideTaming` option of `lockdown` is not strictly compatible with its
old meaning. The old `'moderate`' setting would enable all properties on a few
widely used prototype objects, including `Object.prototype`. Resulting in a
miserable debugging experience when using the VSCode debugger's object
inspector.

<details>
  <summary>Expand to see the vscode inspector display if enabling all of Object.prototype</summary>

![vscode inspector display if enabling all of Object.prototype](docs/images/override-taming-star-inspector.png)

</details>

The new `'moderate'` setting only tames those properties we know or expect to
be problematic. If you run into an override mistake problem not addressed at
the `'moderate'` setting **_please file an issue._**

<details>
  <summary>Expand for { overrideTaming: 'moderate' } vscode inspector display</summary>

![overrideTaming: 'moderate' vscode inspector display](docs/images/override-taming-moderate-inspector.png)

</details>

For an even better debugging experience, try the `'min'` setting, which
makes the debugging experience even less noisy, but may not be compatible with
all the code you're running under SES.

<details>
  <summary>Expand for { overrideTaming: 'min' } vscode inspector display</summary>

![overrideTaming: 'min' vscode inspector display](docs/images/override-taming-min-inspector.png)

</details>

## 0.11.1 (2021-01-21)

- Upgrades `harden` such that that it transitively freezes an object's
  prototype chain, eliminating the notion of a "fringe set" and errors
  that were previously thrown if an object's prototype was not already
  in the fringe.
- Added an `overrideTaming` option to `lockdown` with two settings,
  `'min'` and `'moderate'`. See
  [Enabling Override by Assignment](README.md#enabling-override-by-assignment)
  for an explanation of when to use which. **_(This documentation has moved
  to [`overrideTaming`
  options](./lockdown-options.md#overridetaming-options))_**
- Modules and evaluated code that contains the censored substrings
  for dynamic eval, dynamic import, and HTML comments will now
  throw errors that contain the `sourceURL` from any `//#sourceURL=` comment
  toward the end of the source or merely `<unknown>`.

## 0.11.0 (2020-11-03)

- `lockdown()` adds new global `assert` and tames the global `console`. The
  error taming hides error stacks, accumulating them in side tables. The
  `assert` system generated other diagnostic information hidden in side
  tables. The tamed console uses these side tables to output more informative
  diagnostics. [Logging Errors](./src/error/README.md) explains the design.
- Adds a non-standardizable `__shimTransforms__` option to the
  Compartment constructor that allows a single transform to work
  for both programs passed to `evaluate` and modules that the SES shim
  compiles to programs.

## 0.10.4 (2020-09-28)

- When converting each of [these data properties](src/enablements.js) to
  accessor properties, to suppress the
  [override mistake](https://github.com/tc39/ecma262/pull/1320), we now
  add to that accessor's getter an `originalValue` property to mark it
  as alleging that it is emulating a data property whose original value
  was that value.
- Fixes an exception thrown when calling `lockdown` after just importing
  `ses/lockdown` in all environments.

## 0.10.3 (2020-09-08)

- The `ses/lockdown` module and Rollup bundles now include a minimal
  implementation of `Compartment` that supports `evaluate` but not loading
  modules.
  This is sufficient for containment of JavaScript programs, including
  modules that have been pre-compiled to programs out-of-band, without
  entraining a full JavaScript parser framework.
- Allows a compartment's `importHook` to return an "alias" if the returned
  static module record has a different specifier than requested.
- Adds the `name` option to the `Compartment` constructor and `name` accessor
  to the `Compartment` prototype.
  Errors that propagate through the module loader will be rethrown anew with
  the name of the module and compartment so they can be traced.
  At this time, the intermediate stacks of the causal chain are lost.
  <https://github.com/Agoric/SES-shim/issues/440>

## 0.10.2 (2020-08-20)

- Adds a `moduleMapHook` option to the `Compartment` constructor options.
  The module map hook can return values for the `moduleMap` for
  any given module specifier, or return `undefined` to fall back to the
  `importHook`.
  This allows for wildcard linkage to other compartments.
- Fix dependency version for `@agoric/transform-module`.

## 0.10.1 (2020-08-13)

- Updates the whitelist to allow a `HandledPromise` global, which is provided
  by `@agoric/eventual-send`, an early implementation of
  <https://github.com/tc39/proposal-eventual-send>.
- Corrects our fix for the override mistake, so that it correctly emulates
  how assignment would work in the absence of the override mistake.
  A property created by assignment will now be a writable, enumerable,
  configurable data property, as it is for normal assignment.

## 0.10.0 (2020-08-08)

- Creates a `ses/lockdown` module that only introduces `lockdown` and `harden`
  to global scope, for a much smaller payload than `ses`, which entrains a
  JavaScript parser to support ECMAScript modules.
- Adds the `load` method to `Compartment`.
  Load allows a bundler or archiver to use the `Compartment` API to gather the
  transitive dependencies of modules without executing them.
- Adds support for third-party implementations of a `StaticModuleRecord`
  interface (`{imports, execute}`).

## 0.9.1 (2020-07-16)

- The `*Locale*` methods removed in the previous release are now restored
  by aliasing them to their non-locale equivalents. `localeCompare` had no builtin
  non-locale equivalent, so we provide one.
- Adds a TypeScript definition for `harden`.

## 0.9.0 (2020-07-13)

- BREAKING CHANGE: The compartment `evaluate` method no longer accepts an
  `endowments` option.
  Use `compartment.globalThis`, `endowments`, or `globalLexicals`.
  If per-evaluation `globalLexicals` or `endowments` are necessary,
  each evaluation will need a fresh `Compartment`.
- BREAKING CHANGE: The `lockdown` function's deprecated `noTame*` options have
  been removed in favor of the `*Taming` options introduced in version 0.8.0.
- BREAKING CHANGE: The `.toLocale*` methods of
  Object/Number/BigInt/Date/String/Array/%TypedArray% were removed from SES
  environments. This includes methods named `toLocaleString`,
  `toLocaleDateString`, `toLocaleTimeString`, `toLocaleLowerCase`,
  `toLocaleUpperCase`, and `localeCompare`. These may be restored (in a
  modified form) in a future release.
- The way `lockdown()` tames the `Error` constructor now cooperates
  with the V8 stack trace API to a degree that is permissible without
  breaking the integrity of applications that use it.
- The Compartment constructor now accepts a `globalLexicals` option.
  The own enumerable properties of the global lexicals are captured
  and presented as constants in the scope of all calls to `evaluate` and all
  modules.
  The global lexicals overshadow the global object.

## 0.8.0 (2020-05-26)

- Adds support for modules to Compartments.
- SES no longer exports anything.
  `Compartment`, `StaticModuleRecord`, `lockdown`, and `harden` are all
  introduced as properties of `globalThis`.
- The `Compartment` `global` getter is now named `globalThis`, consistent with
  the specification proposal.
- The `Compartment` `transforms` constructor option is now just an array of
  transform functions that accept and return program strings.
  Transforms can no longer introduce `endowments`.
  The compartment constructor's `endowments` argument (first) and assigning
  properties to `globalThis` are the remaining supported ways to introduce
  endowments.
- Repair `Function.apply` and `TypeError.message` (as well as `.message` on
  all the other Error types), to tolerate what the npm `es-abstract` module
  does. This allows `tape` (version 4.x) to be loaded in a locked-down SES
  world, and also allows its `t.throws` assertion to work. `tape` (version
  5.x) still has problems. [#293]

- Replaces the old `noTame*` options to `lockdown` with new `*Taming` options.
  The old style had boolean values defaulting to `false`. In the new style,
  each option supports at least the options `'safe'` and `'unsafe'` defaulting
  to `'safe'`. As a transitional matter, this release still supports the
  old style as well, as another way to say the same thing. [#326]

  [#293]: https://github.com/Agoric/SES-shim/issues/293
  [#326]: https://github.com/Agoric/SES-shim/issues/326

## 0.7.7 (2020-04-27)

- This version decouples lockdown and the Compartment constructor.
  The Compartment constructor is now exported by `ses` (was previously only
  available as a property of `globalThis` _after_ lockdown).
  The Compartment constructor will also create "privileged" compartments when
  constructed before lockdown.

## 0.7.6 (2020-03-31)

Bug fixes.
This release fixes issues in RegExp and Error taming.

## 0.7.4-5 (2020-03-21)

This release adds Node.js ESM support by upgrading @agoric/make-hardener to a
hybrid version for most modern module systems.

- Newless calls to the RegExp constructor now work after lockdown.

- upgrade @agoric/make-hardener v0.0.8

## 0.7.2-3 (2020-03-13)

Bug fixes.
This release addresses an exception observed where locking down fails because
SES cannot delete the prototype of the harden function.
This is addressed by upgrading @agoric/make-harden to version 0.0.7.
This release also restores fulls upport for importing SES as CommonJS, Node.js
ESM, and Node.js emulated ESM with the `esm` package.

## 0.7.1 (2020-13-10)

SECURITY UPDATE: This complete re-architecture which removes the realm-shim and
resolve the associatd sandbox escapes related to leaking cross-realm
intrinsics. All users should update to this version.

See [docs/ses-0.7.md].

## 0.6.4 (2019-10-16)

SECURITY UPDATE: This release upgrades realms-shim to fix multiple sandbox
escapes. All users should update to this version.

- upgrade to realms-shim v1.2.1

Non-security fixes:

- improve documentation

## 0.6.3 (2019-10-02)

SECURITY UPDATE: This release upgrades realms-shim to fix multiple sandbox
escapes. All users should update to this version.

- upgrade to realms-shim v1.2.0

Non-security fixes:

- add `SES.harden` to make hardening available from within the Realm. (#161)

## 0.6.2 (2019-09-25)

No user-visible changes.

Use realms-shim as a normal package, not a git-submodule. Update eslint
dependencies.

## 0.6.1 (2019-19-14)

- SECURITY UPDATE: This release fixes a sandbox escape discovered in the
  realms-shim by GitHub user "XmiliaH", which works by causing an infinite
  loop and extracting the real function constructor from the RangeError
  exception object. See <https://github.com/Agoric/realms-shim/issues/48> for
  more details.

## 0.6.0 (2019-09-03)

- Breaking change: `options.transforms` may no longer specify `endow()`
  transforms. Instead, use `rewrite()`, which can now modify endowments.
  See <https://github.com/Agoric/realms-shim/pull/38> for details.
- Repair the "override mistake", with optional repair plan in
  `options.dataPropertiesToRepair`. See src/bundle/dataPropertiesToRepair.js
  and <https://github.com/Agoric/SES/pull/146> for details.
- `options.sloppyGlobals` is rejected by `makeSESRootRealm()`, since all SES
  root realms are frozen. `sloppyGlobals` can only be used in a new
  "Compartment", made by calling `Realm.makeCompartment(options)`. See
  <https://github.com/Agoric/SES/issues/142>
  <https://github.com/Agoric/realms-shim/pull/33>
  <https://github.com/Agoric/realms-shim/pull/30> for details.
- Add `options.whitelist` to override the set of properties that are retained
  in the new realm. The default gives you SES, but it could be overridden to
  e.g. enforce a Jessie-only environment.

## 0.5.3 (2019-07-24)

- Re-enable indirect eval. (#131)

## 0.5.2 (2019-07-13)

Dependency updates only, no user-visible changes.

## 0.5.1 (2019-07-10)

- The 'realms-shim' module, upon which SES depends, has been split out of the
  TC39 'proposal-realms' repository, and now lives in
  <https://github.com/Agoric/realms-shim>. It has not been released to NPM,
  rather SES incorporates it as a git submodule. (#110)
- The documentation is now hosted on ReadTheDocs at
  <https://ses-secure-ecmascript.readthedocs.io/en/latest/> (#111, #117)
- SES.makeRootRealm() now accepts a 'transforms' option. This is a list of `{ endow, rewrite }` functions which can add/modify endowments and/or rewrite
  source code each time an `evaluate()` is performed. (#125)

Thanks to Kate Sills, Dan Connolly, Michael Fig, and the ever-dependable
Dependabot for additional fixes in this release.

## 0.5.0 (2019-04-05)

INCOMPATIBLE API CHANGE: Starting with this release, the SES package exports
a single default object (named `SES`, from which you can get the
`SES.makeSESRootRealm()` function). Previously, it exported both a `SES`
object and the `makeSESRootRealm` function.

Code which uses this package as an ES6 module must change its import from
`import { SES } from 'ses';` to:

```js
import SES from 'ses';
```

Similarly, for code which uses CommonJS-style, it must change from `const { SES } = require('ses')` to:

```js
const SES = require('ses');
```

The package now exports bundles in various flavors: CommonJS, ES6 Module, and
browser-based UMD.

Other changes:

- whitelist Symbol.matchAll, to fix Chrome-v73 (Issue #90)
- change primary export #88
- improve documentation #66 #67
- add integration tests #85
- packaging: remove ses-shim.js, add other generated bundles
- update Realms shim to commit 0c00eb, to fix Browserify #79
- test against node v10/v11, switch from travis to circleci #73
- fix examples #102

Thanks to Matt Bell, Kate Sills, and Mark Miller for additional fixes in this
release.

## 0.4.0 (2019-02-20)

Improve usability.

- remove `Nat` and `def` from the global environment #45
- provide a helper function named `s.makeRequire()` to build a `require`
  endowment. This can be configured to enable `require('@agoric/nat')` or
  `require('@agoric/harden')` (among others), so the same code can work
  either inside or outside of a SES realm. For details of its configuration,
  see the comments in the commit which landed it. #13
- harden() comes from `@agoric/make-hardener`, which doesn't climb
  prototype/inheritance chains, but does complain if the prototype wasn't
  already known to harden(). This avoids the "Ice-9" freeze-the-world
  problem, and also serves to signal when an object from one realm is passed
  into the harden() of a different realm. #15
- harden() now shares a WeakSet of previously-hardened objects #4
- use harden() instead of def() #39
- SES no longer depends upon Nat, but uses it during unit tests. Client code
  that wants Nat should use `require('@agoric/nat')`. #45
- Include AsyncIteratorPrototype in the set of anonIntrinsics #58
- use eslint to format all SES code

## 0.3.0 (2019-02-08)

Improves security and functionality.

This fixes all known confinement leaks:

- We now freeze AsyncGeneratorFunction and AsyncFunction, the last of the
  "anonymous" intrinsics (which are reachable by syntax but not simple
  property lookup). In the previous release, attacker code could modify their
  behavior (which defender code might have been relying upon) or use them as
  a communication channel. (#3, #41)
- We now remove all unknown properties from the global object, using a
  special list of ones that are safe to expose. This protects us from
  surprising platform-specific objects, or newly-added standard JS objects
  that have not yet been examined for safety. The 'Intl' object is currently
  removed by this check (and `intlMode: "allow"` has been removed), but may
  be brought back in a future release. (#26)
- RegExp.prototype.compile is removed unconditionally (even if regexpMode:
  "allow" is set), because it violates the semantics of Object.freeze

It also improves usability:

- Uncaught exceptions in Node.js are now rendered correctly when the
  `errorStackMode: "allow"` option is enabled. In the previous release, such
  exceptions were always displayed as "undefined", which was particularly
  unhelpful. If your program is abruptly exiting with "undefined", try
  turning this option on while you're debugging. But don't leave it on,
  because it probably enables a confinement breach.
- SES is an ES6 module, but should now be importable with `require()` by
  other code which is unaware of ES6 modules, because it now uses the `esm`
  module internally. (#32)
- `console.log` is now available within the confined code, if the
  `consoleMode: "allow"` option is enabled. If this is disabled,
  `console.log()` will throw a `TypeError` (since `console` is undefined, it
  has no `log` property). Many other `console` methods (but not all) are
  exposed too. (#35)

SES now requires Node.js version 10 or later.

## 0.2.0 (2019-01-18)

Improves confinement, small API changes.

The options passed as `SES.makeSESRootRealm(options)` have changed:

- `options.dateNowMode="allow"` allows `Date.now()` and `new Date()` to
  work normally, otherwise they return NaN
- `options.mathRandomMode="allow"` allows `Math.random()` to work
  normally (nondeterministically), else it will throw an Error
- `options.intlMode="allow"` lets `Intl.DateTimeFormat()`, `Intl.NumberFormat()`,
  and `Intl.getCanonicalLocales()` to work normally, else they throw Errors
- `options.errorStackMode="allow"` exposes `Error.prototype.stack` and
  `Error.captureStackTrace` (on platforms that support them), otherwise they
  are suppressed. Note that these could be used to break confinement, not
  just access nondeterminism.

Previously the only option honored was `options.dateNowTrap = false`

The suppression of `Error.captureStackTrace` is new in this release. This
release also suppresses `RegExp.prototype.compile` and properties like
`RegExp.$1` which cause some surprising behavior.

`SES.def` and `SES.Nat` are exported, so they can be used by non-confined
code (mostly in tests). `def(obj)` makes an object defensive, by freezing
it's external API surface (anything reachable by property lookup and
prototype traversal). `Nat(num)` throws an error unless its argument is a
natural number (a non-negative integer small enough to remain an integer
inside a Javascript `Number` type). Both are important for defensive
programming.

## 0.1.3 (2018-08-24)

Adds Nat and SES.confineExpr.

- `Nat(val)` ensures the value is a natural (non-negative) integer
- `SES.confineExpr(expr)` makes it easy to start with a function object, turn
  it into a string, then into a new function inside the SES realm.

This also updates the challenge page to fix a demo vulnerability (#8).

## 0.1.2 (2018-07-30)

- npm name is now 'ses'
- update to current proposal-realms

## 0.0.1 (2018-07-28)

first preliminary release
