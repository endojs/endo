# @endo/compartment-mapper

## 2.4.1

### Patch Changes

- [#3363](https://github.com/endojs/endo/pull/3363) [`bb3f277`](https://github.com/endojs/endo/commit/bb3f2770ee86a558de9012961e16f4876cdca863) Thanks [@boneskull](https://github.com/boneskull)! - Fixed an issue where a package name could collide with an internal special compartment name.

- [#3380](https://github.com/endojs/endo/pull/3380) [`ab1eaf4`](https://github.com/endojs/endo/commit/ab1eaf417fff5c6d05214a6639378ab87bcfbbd6) Thanks [@boneskull](https://github.com/boneskull)! - Fixed an issue where an exit module (such as a Node.js builtin) loaded by a dynamic `require()` was not attenuated per `builtins` policy, so the requiring package received the whole module. Exit modules provided in the `modules` option can now also be loaded by a dynamic `require()`.

- [#3354](https://github.com/endojs/endo/pull/3354) [`77d9d0c`](https://github.com/endojs/endo/commit/77d9d0cdf82e58e0dcf6f38fdc54798e37f0ab93) Thanks [@boneskull](https://github.com/boneskull)! - Fixed an issue where certain combinations of conditions and subpath exports could result in the wrong module being loaded.
- Updated dependencies [[`679d9af`](https://github.com/endojs/endo/commit/679d9afaa4acd089f578055118b6711a22537f05), [`d745d3f`](https://github.com/endojs/endo/commit/d745d3fb4b78bf3838ab146fb2d15647255638f7), [`194f816`](https://github.com/endojs/endo/commit/194f816b415f6cceb1e964541da40e2b7decb505)]:
  - ses@2.4.0

## 2.4.0

### Minor Changes

- [#3221](https://github.com/endojs/endo/pull/3221) [`e054d1a`](https://github.com/endojs/endo/commit/e054d1a92032c40593388e7839c1e538e4b1a107) Thanks [@boneskull](https://github.com/boneskull)! - Expose `findUnknownCanonicalNames()` from new export `@endo/compartment-mapper/policy.js`.

- [#3338](https://github.com/endojs/endo/pull/3338) [`34da8b4`](https://github.com/endojs/endo/commit/34da8b493807d92901fb834bab8158f2db397d34) Thanks [@boneskull](https://github.com/boneskull)! - Added support for dynamic `import()` of absolute paths (POSIX/Win32). Added support for absolute Win32 paths to dynamic `require()`.

  Dynamic `import()` of absolute paths in a POSIX environment requires a `ReadPowers` object containing an `isAbsolute` function (`IsAbsoluteFn`). A `pathToFileURL` function (`PathToFileURLFn`) is strongly recommended.

  For absolute path support in a Windows environment (for both dynamic `import()` and `require()`), a `ReadPowers` object _must_ supply `isAbsolute` and `pathToFileURL`.

  Dynamic `require()` support for absolute paths retains the current baseline `ReadPowers` object requirements; see [`README.md`](https://github.com/endojs/endo/blob/master/packages/compartment-mapper/README.md) for details.

- [#3220](https://github.com/endojs/endo/pull/3220) [`be222ee`](https://github.com/endojs/endo/commit/be222ee40d1e552a52ca11af91ab5895a2dbe979) Thanks [@boneskull](https://github.com/boneskull)! - Expose Babel-based CJS parser, `parse-cjs-babel`. Expose shared functionality for wrapping CJS functors with `__dirname`, `__filename`, etc. Add support for dynamic `import()` (`parse-cjs-babel` only). Fix incorrect typings of `PackageDataHook`'s parameter.

### Patch Changes

- [#3247](https://github.com/endojs/endo/pull/3247) [`73e03aa`](https://github.com/endojs/endo/commit/73e03aa5bc461cd6eef3fc59dee50ab33ee174cf) Thanks [@boneskull](https://github.com/boneskull)! - Fixes `CompartmentDescriptor` so that it is generic on the `PackagePolicy`; externally-defined `ParseFn`s can now refer to the specific contents of a custom `PackagePolicy` present in a `CompartmentDescriptor`.

  Introduces `ParseSourceMapHook`; differentiated from `@endo/module-source`'s `SourceMapHook`.

  Fixes type of `PolicyItem`; eliminates confusion between `void` (no extra union members) and `any` (`SomePackagePolicy`).

- Updated dependencies [[`4da9a99`](https://github.com/endojs/endo/commit/4da9a9959e4376c5760a3232e978a4f8fe4ac6b7), [`eeefaa0`](https://github.com/endojs/endo/commit/eeefaa0100625d6ef7b712e7b79b2223d9e30a85), [`d47d74f`](https://github.com/endojs/endo/commit/d47d74f3139e737de932b3cb59b2b62d4c055299), [`a85b212`](https://github.com/endojs/endo/commit/a85b212344b2a1e2329e55852e11c590828fc450), [`8906393`](https://github.com/endojs/endo/commit/8906393c2a856ae883f2f67485449e45b7b40cea), [`c69eb03`](https://github.com/endojs/endo/commit/c69eb033e5db48c681e6ab39445142732871bb80), [`dfdfa08`](https://github.com/endojs/endo/commit/dfdfa085df47078b2f8e7d89d04bd92634651cda), [`71cbdb9`](https://github.com/endojs/endo/commit/71cbdb989afcc4b5633f8b3981ae8254109d8d2d), [`bfa149b`](https://github.com/endojs/endo/commit/bfa149b4f18c6ad1cf1fed3e91cbaddf1e61b39d)]:
  - ses@2.3.0
  - @endo/module-source@1.5.0

## 2.3.0

### Minor Changes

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

### Patch Changes

- [#3186](https://github.com/endojs/endo/pull/3186) [`d5e2498`](https://github.com/endojs/endo/commit/d5e2498260b4cd899b1929b5273aaa65929cea36) Thanks [@boneskull](https://github.com/boneskull)! - Fixes poorly-defined support for asynchronous parsers.

- Updated dependencies [[`3dee3aa`](https://github.com/endojs/endo/commit/3dee3aa7100a09e3b2c2e2e6ca75e34db91da9ea), [`889be5e`](https://github.com/endojs/endo/commit/889be5eda934c439e97df81104d35945c4f519e2), [`fe6be07`](https://github.com/endojs/endo/commit/fe6be074317c8afedc28139683e148a952377062)]:
  - @endo/hex@1.1.1
  - ses@2.2.0

## 2.2.0

### Minor Changes

- [#3150](https://github.com/endojs/endo/pull/3150) [`75253ad`](https://github.com/endojs/endo/commit/75253ad65745c308e3171d0345860c5b36d9c5e4) Thanks [@boneskull](https://github.com/boneskull)! - This adds a new option, `additionalLocations`, to `mapNodeModules`. This option enables addition of arbitrary packages to the resulting Compartment Map. It enables execution of packages which need to dynamically load files from Compartments which would otherwise not appear in the map. Specific use-cases include tooling like Webpack and ESLint.

### Patch Changes

- [#2901](https://github.com/endojs/endo/pull/2901) [`69ca27c`](https://github.com/endojs/endo/commit/69ca27c20c39101e9fa622876d9e3ba71ef2b3d6) Thanks [@kriskowal](https://github.com/kriskowal)! - Sweep `makeFunctorFromMap` in `bundle.js` and `bundle-lite.js` to use
  optional chaining and nullish coalescing for the alias lookup now that
  [#1514](https://github.com/endojs/endo/issues/1514) has completed. The "unable to locate module" diagnostic now
  distinguishes the alias-resolved case from the direct-key case, naming
  both the alias's resolved key and the original import key when the
  miss occurs via an alias.

- [#3201](https://github.com/endojs/endo/pull/3201) [`67ed1ce`](https://github.com/endojs/endo/commit/67ed1ce31b70126201756f7a3a54e1450a709665) Thanks [@boneskull](https://github.com/boneskull)! - Compatibility fix for passthrough-style wildcards in subpath exports.

- Updated dependencies [[`ad7a177`](https://github.com/endojs/endo/commit/ad7a177e84b08c74526ceb9b0ea15f3c81c06158), [`f2aa55a`](https://github.com/endojs/endo/commit/f2aa55a7d0ab3abfa7279e3973277faa7cdd791f), [`fa0b6a9`](https://github.com/endojs/endo/commit/fa0b6a9ad57c0791b314d233b7962ca860977216), [`459347b`](https://github.com/endojs/endo/commit/459347b34b8b5d5adfac9def8cee035b6cfa42d7)]:
  - @endo/hex@1.1.0
  - ses@2.1.0

## 2.1.0

### Minor Changes

- [#3132](https://github.com/endojs/endo/pull/3132) [`b4820dc`](https://github.com/endojs/endo/commit/b4820dc946821dd87f78ee856cd5e9292b55f83c) Thanks [@boneskull](https://github.com/boneskull)! - Expose `_redundantPreloadHook` option in `captureFromMap()`, which will be called for each item in the `_preload` array that was already indirectly loaded via the entry `Compartment`.

  Fixes a bug in the type of `_preload` option, which now allows for mixed arrays.

  Fixes a bug in the preloader, which was not exhaustively checking if a non-entry module was already loaded via the entry `Compartment`.

- [#3048](https://github.com/endojs/endo/pull/3048) [`6ad084a`](https://github.com/endojs/endo/commit/6ad084a6900b8b6cca5580977502d79389f3b209) Thanks [@kriskowal](https://github.com/kriskowal)! - Add support for Node.js subpath pattern replacement in `package.json` `exports` and `imports` fields. Patterns like `"./features/*.js": "./src/features/*.js"` and `"#internal/*.js": "./lib/*.js"` are now resolved at link time using prefix/suffix string matching with specificity ordering. Null-target patterns exclude matching specifiers. Conditional pattern values are resolved through the standard condition-matching rules. Patterns are expanded to concrete module entries during archiving.

### Patch Changes

- [#3111](https://github.com/endojs/endo/pull/3111) [`154102b`](https://github.com/endojs/endo/commit/154102b47491f8fc587c891cfe69d206bd7833d2) Thanks [@boneskull](https://github.com/boneskull)! - Fix type of `PackageDataHook.packageData` which now correctly allows `$root$` as a key.

- [#3182](https://github.com/endojs/endo/pull/3182) [`2b674ca`](https://github.com/endojs/endo/commit/2b674cad4149909b3063acb706eba70a1c8ab901) Thanks [@kriskowal](https://github.com/kriskowal)! - Cull underscore-prefixed internal properties (like `__createdBy`) from
  serialized compartment maps in archives. The compartment map validator
  now also ignores underscore-prefixed properties when checking for
  extraneous fields.

- [#3173](https://github.com/endojs/endo/pull/3173) [`acbacba`](https://github.com/endojs/endo/commit/acbacba5364f4f9ba85a962bef773c4170845b77) Thanks [@boneskull](https://github.com/boneskull)! - Fixes potential issue wherein a canonical name may be computed incorrectly. Includes performance improvements.

- [#3157](https://github.com/endojs/endo/pull/3157) [`cdb6eae`](https://github.com/endojs/endo/commit/cdb6eaed646c698a8a6d8d85f562fe63c31308cb) Thanks [@boneskull](https://github.com/boneskull)! - Dramatically improve performance of canonical name (shortest path) computation in `mapNodeModules()`.

- [#3127](https://github.com/endojs/endo/pull/3127) [`6ada52b`](https://github.com/endojs/endo/commit/6ada52b6e6fdb19508624a1c93bd4a65c60670dd) Thanks [@turadg](https://github.com/turadg)! - Remove stale runtime dependencies from package manifests.

- [#3115](https://github.com/endojs/endo/pull/3115) [`1cd1246`](https://github.com/endojs/endo/commit/1cd12469b6874bb181238c2d2e41ce9bc6e8bb9f) Thanks [@boneskull](https://github.com/boneskull)! - Remove unused "error" `ModuleSourceHookModuleSource` type.

- Updated dependencies [[`e619205`](https://github.com/endojs/endo/commit/e6192056a5d7ff5acb084f6a58dca3663aa9943e), [`6ada52b`](https://github.com/endojs/endo/commit/6ada52b6e6fdb19508624a1c93bd4a65c60670dd), [`a675d8e`](https://github.com/endojs/endo/commit/a675d8ec9df34d69cef84da6dec7750180108b59)]:
  - ses@2.0.0
  - @endo/module-source@1.4.1

## 2.0.0

### Major Changes

- [#3082](https://github.com/endojs/endo/pull/3082) [`2e00276`](https://github.com/endojs/endo/commit/2e00276ce0f08beb5e5259b8df195063fe008fe7) Thanks [@boneskull](https://github.com/boneskull)! - - **Breaking:** `CompartmentMapDescriptor` no longer has a `path` property.
  - **Breaking:** `CompartmentMapDescriptor`'s `label` property is now a
    _canonical name_ (a string of one or more npm package names separated by `>`).
  - **Breaking:** The `CompartmentMapDescriptor` returned by `captureFromMap()`
    now uses canonical names as the keys in its `compartments` property.
  - Breaking types: `CompartmentMapDescriptor`, `CompartmentDescriptor`,
    `ModuleConfiguration` (renamed from `ModuleDescriptor`) and `ModuleSource`
    have all been narrowed into discrete subtypes.
  - `captureFromMap()`, `loadLocation()` and `importLocation()` now accept a
    `moduleSourceHook` option. This hook is called when processing each module
    source, receiving the module source data (location, language, bytes, or error
    information) and the canonical name of the containing package.
  - `captureFromMap()` now accepts a `packageConnectionsHook` option. This hook is
    called for each retained compartment with its canonical name and the set of
    canonical names of compartments it links to (its connections). Useful for
    analyzing or visualizing the dependency graph.
  - `mapNodeModules()`, `loadLocation()`, `importLocation()`, `makeScript()`,
    `makeFunctor()`, and `writeScript()` now accept the following hook options:
    - `unknownCanonicalNameHook`: Called for each canonical name mentioned in
      policy but not found in the compartment map. Useful for detecting policy
      misconfigurations.
    - `packageDependenciesHook`: Called for each package with its set of
      dependencies. Can return partial updates to modify the dependencies,
      enabling dependency filtering or injection based on policy.
    - `packageDataHook`: Called once with data about all packages found while
      crawling `node_modules`, just prior to creation of a compartment map.
  - When dynamic requires are enabled via configuration, execution now takes
    policy into consideration when no other relationship (for example, a
    dependent/dependee relationship) between two Compartments exists. When policy
    explicitly allows access from package _A_ to _B_ and _A_ dynamically requires
    _B_ (via absolute path or otherwise), the operation will succeed. This can
    occur _if and only if_ dynamic requires are enabled _and_ a policy is
    provided.
  - Improved error messaging for policy enforcement failures.

### Patch Changes

- [#3055](https://github.com/endojs/endo/pull/3055) [`81b4c40`](https://github.com/endojs/endo/commit/81b4c4096d96e4624f0623a0c70006a1f1db17b4) Thanks [@naugtur](https://github.com/naugtur)! - - Introduces additional signal to consider an export from a package an ESM module when it's selected via an `import` key in `exports` in package.json in case no other indication of it being an ESM module is present.

- Updated dependencies [[`2e00276`](https://github.com/endojs/endo/commit/2e00276ce0f08beb5e5259b8df195063fe008fe7), [`a29ecd4`](https://github.com/endojs/endo/commit/a29ecd44c788440faf016f1f8e658a5a364d6181), [`a7d3d26`](https://github.com/endojs/endo/commit/a7d3d260d55b733e0bca1f7e40dbb0e2d87a0b3c), [`d83b1ab`](https://github.com/endojs/endo/commit/d83b1ab9fabc4f7b9b12fa9574749e46e03f26ea)]:
  - ses@1.15.0
  - @endo/module-source@1.4.0
  - @endo/zip@1.1.0

## [1.6.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.6.2...@endo/compartment-mapper@1.6.3) (2025-07-12)

### Bug Fixes

- **compartment-mapper:** convert dynamically-required relative paths to absolute ([208f2a8](https://github.com/endojs/endo/commit/208f2a8d8936421c485846909d7cbcb225a80552))
- **compartment-mapper:** guarantee stable paths ([#2872](https://github.com/endojs/endo/issues/2872)) ([5ff31f9](https://github.com/endojs/endo/commit/5ff31f950beef17bbdfd8e3f1dbc33eb1d60d782))

## [1.6.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.6.1...@endo/compartment-mapper@1.6.2) (2025-06-17)

- Produces a stub for `require.extensions` in CommonJS modules to increase
  ecosystem compatibility.

## [1.6.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.6.0...@endo/compartment-mapper@1.6.1) (2025-06-02)

- The `dev` flag for `mapNodeModules()` is no longer deprecated. The concept
  of a "condition" ([conditional
  exports](https://nodejs.org/api/packages.html#conditional-exports)) is
  disinct from the flag's original meaning (instructs `mapNodeModules()` to
  consider `devDependencies` when graphing packages).
  Users who have switched to using a `development` condition for `dev`'s
  purpose are encouraged to _switch back_ to using the `dev` flag instead.
  **In a future release, the presence of a `development` condition will no
  longer mimic an enabled `dev` flag** and will only be considered when
  evaluating conditional exports.

## [1.6.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.5.0...@endo/compartment-mapper@1.6.0) (2025-03-24)

- Accommodates CommonJS modules that use `defineProperty` on `exports`.

- Divides the role of `makeBundle` into `makeScript` and `makeFunctor`.
  The new `makeScript` replaces `makeBundle` without breaking changes,
  producing a JavaScript string that is suitable as a `<script>` tag in a web
  page.
- The new `makeFunctor` produces a JavaScript string that, when evaluated,
  produces a partially applied function, so the caller can provide runtime
  options.
- Both `makeScript` and `makeFunctor` now accept `format`, `useEvaluate` and
  `sourceUrlPrefix` options.
- The functor produced by `makeFunctor` now accepts `evaluate`, `require`, and
  `sourceUrlPrefix` runtime options.
- Both `makeScript` and `makeFunctor` now accept a `format` option.
  Specifiying the `"cjs"` format allows the bundle to exit to the host's
  CommonJS `require` for host modules.
- Adds `sourceDirname` to compartment descriptors in the compartment maps
  generated by `mapNodeModules` and uses these to provide better source URL
  comments for bundles generated by `makeScript` and `makeFunctor`, by default.

These changes collectively allow us to replace the implementation of
`nestedEvaluate` and `getExports` formats in `@endo/bundle-source`, including
the preservation of useful line numbers and file names in stack traces.

- `mapNodeModules`, `importLocation` and `loadLocation` now accept a `log`
  option for users to define a custom logging function. As of this writing,
  _only `mapNodeModules`_ will potentially call this function if provided.
  Expansion of log messaging and support for the `log` option in more APIs is
  expected _in the future_.

## [1.5.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.4.0...@endo/compartment-mapper@1.5.0) (2025-01-24)

- `mapNodeModules` and all functions that use it now tolerate the absence of
  expected packages.
  These packages are now omitted from the generated package skeleton map.
  So, loading a physically missing module now occurs during the load phase
  instead of the mapping phase.
- Adds a `strict` option to all functions that `mapNodeModules` to restore old
  behavior, which produces an error early if, for example, a non-optional
  peer dependency is missing.
  Peer dependencies are strictly required unless `peerDependenciesMeta` has an
  object with a truthy `optional` entry.
  Correct interpretation of `peerDependencies` is not distributed evenly, so
  this behavior is no longer the default.

Experimental:

- The module `@endo/compartment-mapper/import-archive-parsers.js` does not
  support modules in archives in their original ESM (`mjs`) or CommonJS (`cjs`)
  formats because they entrain Babel and a full JavaScript lexer that are
  not suitable for use in all environments, specifically XS.
  This version introduces an elective
  `@endo/compartment-mapper/import-archive-all-parsers.js` that has all of the
  precompiled module parsers (`pre-cjs-json` and `pre-mjs-json`) that Endo's
  bundler currently produces by default and additionally parsers for original
  sources (`mjs`, `cjs`).
  Also, provided the `xs` package condition,
  `@endo/compartment-mapper/import-archive-parsers.js` now falls through to the
  native `ModuleSource` and safely includes `mjs` and `cjs` without entraining
  Babel, but is only supported in conjunction with the `__native__` option
  for `Compartment`, `importArchive`, `parseArchive`, and `importBundle`.
  With the `node` package condition (present by default when running ESM on
  `node`), `@endo/compartment-mapper/import-archive-parsers.js` also now
  includes `mjs` and `cjs` by entraining Babel, which performs adequately on
  that platform.
- Adds a `__native__: true` option to all paths to import, that indicates that
  the application will fall through to the native implementation of
  Compartment, currently only available on XS, which lacks support for
  precompiled module sources (as exist in many archived applications,
  particularly Agoric smart contract bundles) and instead supports loading
  modules from original sources (which is not possible at runtime on XS).

## [1.4.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.3.1...@endo/compartment-mapper@1.4.0) (2024-11-13)

- Adds options `languageForExtension`, `moduleLanguageForExtension`,
  `commonjsLanguageForExtension`, and `languages` to `mapNodeModules` and
  `compartmentMapForNodeModules` allowing for certain mappings from extension
  (e.g., `ts`) to language (e.g., `mts` or `cts`) to depend on the each
  package’s `type` in the way we already vary `js` between `cjs` and `mjs`.
  These options enter through the high level functions including `makeArchive`
  and `importLocation`.
- The new options `workspaceLanguageForExtension`,
  `workspaceModuleLanguageForExtension`, and
  `workspaceCommonjsLanguageForExtension` apply like the above except more
  specifically and for packages that are not physically located under a
  `node_modules` directory, indicating that JavaScript has not yet been
  generated from any non-JavaScript source files.
- Omits unused module descriptors from `compartment-map.json` in archived
  applications, potentially reducing file sizes.
- Fixes an issue where errors thrown from exit module hooks (`importHook`) would
  be thrown at parse-time when the parser uses heuristic import analysis
  _instead of_ at runtime. Such errors will now be thrown at runtime, as
  originally intended. To those who expected the previous behavior: if you
  exist, please exercise caution when upgrading.

## [1.3.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.3.0...@endo/compartment-mapper@1.3.1) (2024-10-22)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.3.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.2.2...@endo/compartment-mapper@1.3.0) (2024-10-10)

- Adds support for dynamic requires in CommonJS modules. This requires specific
  configuration to be passed in (including new read powers), and is _not_
  enabled by default. See the signature of `loadFromMap()` in `import-lite.js`
  for details.

## [1.2.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.2.1...@endo/compartment-mapper@1.2.2) (2024-08-27)

### Bug Fixes

- **compartment-mapper:** fix [#2407](https://github.com/endojs/endo/issues/2407) include symbol-named properties ([#2408](https://github.com/endojs/endo/issues/2408)) ([2b799f8](https://github.com/endojs/endo/commit/2b799f8b1f0a1beb6f6841652ff2fa92e8458d23)), closes [#2377](https://github.com/endojs/endo/issues/2377)

## [1.2.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.2.0...@endo/compartment-mapper@1.2.1) (2024-08-01)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.2.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.5...@endo/compartment-mapper@1.2.0) (2024-07-30)

- Fixes incompatible behavior with Node.js package conditional exports #2276.
  Previously, the last matching tag would override all prior matches, often
  causing a bundle to adopt the `default` instead of a more specific condition.
- Adds `parserForLanguage` and `languageForExtension` options to all modes of
  operation such that the compartment mapper can analyze and bundle languages
  apart from the built-in languages, which include `esm` and `cjs`.
  The `languageForExtension` option provides defaults for the entire
  application and the `"parsers"` property in individual `package.json`
  descriptors may extend or override using any of the configured or built-in
  language parser names.
- Exports `import-lite.js`, `archive-lite.js`, `import-archive-lite.js`,
  `import-parsers.js`, `archive-parsers.js`, `import-archive-parsers.js`, and
  `node-modules.js`, allowing these to be mixed and matched.
  The existing `import.js`, `archive.js`, and `import-archive.js` all entrain
  by import their corresponding default behaviors, where the new modules do
  not.
  For example, `import-parsers.js` does not entrain Babel.
  The new `import-lite.js` does not entrain `node-modules.js` and composes
  with potential alternative package discovery, storage, and locks.
- Adds JSON module support to `makeBundle`.
- Aliases and deprecates `tags` in favor of `conditions` to align with Node.js
  terminology.
- `mapNodeModules` now infers that it should include `devDependencies` from
  the entry package from the presence of `"development"` in `conditions`,
  if the `dev` option is abseent.

## [1.1.5](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.4...@endo/compartment-mapper@1.1.5) (2024-05-07)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.1.4](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.3...@endo/compartment-mapper@1.1.4) (2024-04-04)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.1.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.2...@endo/compartment-mapper@1.1.3) (2024-03-20)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.1.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.1...@endo/compartment-mapper@1.1.2) (2024-02-23)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.1.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.1.0...@endo/compartment-mapper@1.1.1) (2024-02-15)

### Bug Fixes

- Add repository directory to all package descriptors ([e5f36e7](https://github.com/endojs/endo/commit/e5f36e7a321c13ee25e74eb74d2a5f3d7517119c))

## [1.1.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.0.1...@endo/compartment-mapper@1.1.0) (2024-01-18)

### Features

- **compartment-mapper:** add policy-related types ([d3b49e8](https://github.com/endojs/endo/commit/d3b49e828bd0ea2344079d2b0d205e4633624bee))

### Bug Fixes

- **compartment-mapper:** handle implicit policy/packagePolicy ([ed6f23e](https://github.com/endojs/endo/commit/ed6f23e5957dd89b9732aa087d99c10a58f56c26))
- **compartment-mapper:** throw if policy/packagePolicy mismatch ([ece09e2](https://github.com/endojs/endo/commit/ece09e253f48416e465a948c0e85ee6d866d7358))

## [1.0.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@1.0.0...@endo/compartment-mapper@1.0.1) (2023-12-20)

**Note:** Version bump only for package @endo/compartment-mapper

## [1.0.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.9.2...@endo/compartment-mapper@1.0.0) (2023-12-12)

### Features

- **compartment-mapper:** allow skipping powerless packages in policy resources WIP ([b03efc2](https://github.com/endojs/endo/commit/b03efc27dbd0a3f9fb3182f89f27895c87de4e56))
- **compartment-mapper:** improve unresolved module error message ([323ca32](https://github.com/endojs/endo/commit/323ca3215cc62bcdce78c70f0c1869c2faec85ac))

### Bug Fixes

- Adjust type generation in release process and CI ([9465be3](https://github.com/endojs/endo/commit/9465be369e53167815ca444f6293a8e9eb48501d))
- **compartment-mapper:** correct error interpretations, negative policy enforcement test ([d19afd2](https://github.com/endojs/endo/commit/d19afd2f9a194f554c7218f7190b0070d3e9278a))
- **compartment-mapper:** fix archive producing invalid compartment maps ([5d3a711](https://github.com/endojs/endo/commit/5d3a711b3f307f4e16221bba76b219b6f46dcab9))
- **compartment-mapper:** fix for bundling of appended cjs exports ([65c7750](https://github.com/endojs/endo/commit/65c775026838dba3b03a50c4dbc6f1708fcee76f))
- **compartment-mapper:** Import main as . ([19dc5bc](https://github.com/endojs/endo/commit/19dc5bc956e9e67fc1939df38ce337a58f858deb))
- **compartment-mapper:** policy - allow any packages imported in the attenuators compartment ([bc5a0ae](https://github.com/endojs/endo/commit/bc5a0aed2796ca601d1970f42defdd37b08cc85b))
- **compartment-mapper:** Turn empty policy into a null-prototype object ([db2545b](https://github.com/endojs/endo/commit/db2545b1d9b436baad597eea79154d9052e391f7))
- enable compatibility with node16/nodenext module resolution ([9063c47](https://github.com/endojs/endo/commit/9063c47a2016a8ed3ae371646c7b81e47006a091))

## [0.9.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.9.1...@endo/compartment-mapper@0.9.2) (2023-09-12)

### Bug Fixes

- **compartment-mapper/policy:** do not allow "resources" to be an array ([42a8817](https://github.com/endojs/endo/commit/42a88179a52e1a084c2b032896945f110e4836e8))
- **compartment-mapper:** Update stack trace sensitive snapshots ([7addc5c](https://github.com/endojs/endo/commit/7addc5c69c723d0d274cc6bc6842f507459543f3))
- **types:** SourceMapHook ([cf5f226](https://github.com/endojs/endo/commit/cf5f2262db684a972a59e2423595b91cc03d2d30))

## [0.9.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.5...@endo/compartment-mapper@0.9.1) (2023-08-07)

### Features

- **compartment-mapper:** One concurrent read ([29048a2](https://github.com/endojs/endo/commit/29048a2bbaaf16c8fc99a8e97c5d1ae49c8e74f2))
- **compartment-mapper:** Read more carefully ([edf058a](https://github.com/endojs/endo/commit/edf058ae423c403b7cee8f66a26ab95b53bb3258))
- **compartment-mapper:** Revert read more carefully ([cf668e2](https://github.com/endojs/endo/commit/cf668e2d692a55612f9849f745606a89eeff13c5))
- **compartment-mapper:** Support source map generation ([7f2dc59](https://github.com/endojs/endo/commit/7f2dc59db89a8a520622f5603e9138b1f67f2ef8))
- **compartment-mapper:** Use maybeRead to better classify read errors ([9bea95a](https://github.com/endojs/endo/commit/9bea95a45f258d07ea1ed91e512dc288b3c0b738))

## [0.9.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.5...@endo/compartment-mapper@0.9.0) (2023-08-07)

- Introduces support for source map generation.
  Look for `computeSourceMapLocation` and `sourceMapHook` in
  [`README.md`](README.md).

## [0.8.5](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.4...@endo/compartment-mapper@0.8.5) (2023-07-19)

- Adds `importHook` option to all applicable options bags.
- Bundler now supports aliases, so is now able to bundle most applications that
  consist entirely of CJS and ESM sources.
- Fixes archive generation, such that it throws if the entry module does not exist.
- Fixes preservation of order for imported shims.

## [0.8.4](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.3...@endo/compartment-mapper@0.8.4) (2023-04-20)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.8.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.2...@endo/compartment-mapper@0.8.3) (2023-04-14)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.8.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.1...@endo/compartment-mapper@0.8.2) (2023-03-07)

### Features

- **compartment-mapper:** add policy enforcement to compartment-mapper ([9315993](https://github.com/endojs/endo/commit/9315993d20f38c8b077a814cba67fd399e47ca1e))
- **compartment-mapper:** add the ability to specify a default attenuator for the policy ([95bdcc3](https://github.com/endojs/endo/commit/95bdcc3455deab091ebe423f2fc6cba4019b8df3))
- **compartment-mapper:** allow omitting globalThis freeze with policy ([bbec3ca](https://github.com/endojs/endo/commit/bbec3ca195cdc38f412e8194f9143bf6d8bb8759))
- **compartment-mapper:** attenuate builtins with attenuators from packages ([dc8426f](https://github.com/endojs/endo/commit/dc8426f40f4471ffd65db98451c9cde97b2064b9))
- **compartment-mapper:** error propagation from globalThis attenuators ([43799be](https://github.com/endojs/endo/commit/43799be7f3c895600a381c6e568cde3137fd5afd))
- **compartment-mapper:** expect independent names for globals and module attenuator ([5c7e048](https://github.com/endojs/endo/commit/5c7e0481a0c98dd991f9936031b7cc7a660847c3))
- **compartment-mapper:** globals attenuation enabling LavaMoat feature parity ([20acd6f](https://github.com/endojs/endo/commit/20acd6f428226b2a079a543e04cc7777e6b25e4f))
- **compartment-mapper:** validate policy in compartment map ([55a3991](https://github.com/endojs/endo/commit/55a39913253e1939dd3d494858e91d564097f9e1))
- **compartment-mapper:** wildcard policy specified as "any" ([89e7104](https://github.com/endojs/endo/commit/89e71043c104e701d361bde14f9a5669492228e1))

### Bug Fixes

- **compartment-mapper:** fix naming conventions, move entry compartment policy, clean up demo and readme ([35a7d8b](https://github.com/endojs/endo/commit/35a7d8bc26616a3511c72eb32e26f6cf41cb6c34))
- **compartment-mapper:** use reliable information to identify packages for policy application ([2fb7900](https://github.com/endojs/endo/commit/2fb7900f39f35232568c16328c5a07f13525695b))
- Fix hackerone.com links in SECURITY.md ([#1472](https://github.com/endojs/endo/issues/1472)) ([389733d](https://github.com/endojs/endo/commit/389733dbc7a74992f909c38d27ea7e8e68623959))
- Improve typing information ([7b3fc39](https://github.com/endojs/endo/commit/7b3fc397862ac2c8617454d587f1069be1e15517))

## [0.8.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.8.0...@endo/compartment-mapper@0.8.1) (2022-12-23)

- Increases ecosystem compatibility for reflective imports, the `browser` field
  specified ad hoc by Browserify, and a fix for differentiating module language
  from its extension.
- Adds CommonJS support to the unsafe bootstrapping bundle format.
- Introduces usage of `__reexportsMap__` from static module record
  to handle named reexports in the bundler.

## [0.8.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.15...@endo/compartment-mapper@0.8.0) (2022-11-14)

- Bundles now evaluate to their entrypoint module's namespace object.
- Removes support for `globalLexicals`.

## [0.7.15](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.14...@endo/compartment-mapper@0.7.15) (2022-10-24)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.14](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.13...@endo/compartment-mapper@0.7.14) (2022-10-19)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.13](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.12...@endo/compartment-mapper@0.7.13) (2022-09-27)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.12](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.11...@endo/compartment-mapper@0.7.12) (2022-09-14)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.11](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.10...@endo/compartment-mapper@0.7.11) (2022-08-26)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.10](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.9...@endo/compartment-mapper@0.7.10) (2022-08-26)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.9](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.8...@endo/compartment-mapper@0.7.9) (2022-08-25)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.8](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.7...@endo/compartment-mapper@0.7.8) (2022-08-23)

### Bug Fixes

- **compartment-mapper:** avoid mislabeling cjs files as esm based on type field ([5a6a501](https://github.com/endojs/endo/commit/5a6a501f14f53170d047f847fee7d08674e72f23))

## [0.7.7](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.6...@endo/compartment-mapper@0.7.7) (2022-06-28)

- Adds `require.resolve` support and provides its implementation from
  `readPowers.requireResolve` if available.

## [0.7.6](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.5...@endo/compartment-mapper@0.7.6) (2022-06-11)

- Adds support by default for "text" and "bytes" as file types with eponymous
  parser behavior, interpreting text as exporting a UTF-8 string named default,
  and bytes as exporting a default ArrayBuffer.
  The `"parsers"` directive in `package.json` can map additional extensions to
  either of these types, in the scope of the declaring package.
- Compartment maps in archives now only retain compartment descriptors for
  compartments that are necessary for the modules retained by the entry module.
- Compartment maps in archives now only include a sequence number to
  disambiguate compartments for which there are multiple original Node.js
  packages in the solution with the same version and name.
  We still allow for the possibility that these duplicates exist and in fact
  may contain different sources, since they may be retained as dependencies
  beyond the purview of npm.
- A package.json file with the "type" field nested within a package's folder
  structure a is now taken into account when determining if a .js file is an
  ES module.
- Adds means to make `__dirname` and `__filename` work in CommonJS modules when
  loaded via importLocation or loadLocation. Pass `readPowers` with
  `fileURLToPath` method present.

## [0.7.5](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.4...@endo/compartment-mapper@0.7.5) (2022-04-15)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.4](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.3...@endo/compartment-mapper@0.7.4) (2022-04-14)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.2...@endo/compartment-mapper@0.7.3) (2022-04-13)

### Bug Fixes

- Revert dud release ([c8a7101](https://github.com/endojs/endo/commit/c8a71017d8d7af10a97909c9da9c5c7e59aed939))

## [0.7.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.1...@endo/compartment-mapper@0.7.2) (2022-04-12)

- Fixes treatment of packages with a `"module"` property in their
  `package.json`: When the compartment mapper encounters such a package, every
  module in that package with `.js` extension including the referenced module
  will be treated an ESM, as if it had the `.mjs` extension.
- Ensures that the `"endo"`, `"import"`, and `"default"` tags (Node.js
  conditions) are respected in `package.json` `"exports"` conditions.

## [0.7.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.7.0...@endo/compartment-mapper@0.7.1) (2022-03-07)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.7.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.7...@endo/compartment-mapper@0.7.0) (2022-03-02)

- _BREAKING:_ Archive integrity checks now occur when the archive is loaded
  instead of waiting for the archive to be instantiated or executed.
  This will cause corrupt archives to produce errors earlier.
- Adds a `makeAndHashArchive` function that returns both the generated bytes
  and the SHA-512 of an archive as its created.
  `makeArchive` just returns the bytes.

## [0.6.7](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.6...@endo/compartment-mapper@0.6.7) (2022-02-20)

- _BREAKING:_ The `loadArchive` and `parseArchive` functions, when given a
  `computeSha512`, now check the integrity of every module in the archive, and
  forbid the presence of any unused files in the archive.
  So, these functions now require a `modules` option if the archive will expect
  any built-in modules. The `modules` option is an object with a key for every
  built-in module the archive expects.
  The load and parse functions ignore corresponding values (even if they are
  falsey!) but will accept the same type of object as the import function.
- The `parseArchive` function returns a promise for an archive. If provided a
  `computeSha512`, regardless of whether provided `expectedSha512`, the archive
  will have a `sha512` property computed from the parsed archive, for
  the purpose of verifying integrity.

## [0.6.6](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.5...@endo/compartment-mapper@0.6.6) (2022-02-18)

### Bug Fixes

- Address TypeScript recommendations ([2d1e1e0](https://github.com/endojs/endo/commit/2d1e1e0bdd385a514315be908c33b8f8eb157295))
- Make jsconfigs less brittle ([861ca32](https://github.com/endojs/endo/commit/861ca32a72f0a48410fd93b1cbaaad9139590659))
- Make sure lint:type runs correctly in CI ([a520419](https://github.com/endojs/endo/commit/a52041931e72cb7b7e3e21dde39c099cc9f262b0))
- Unify TS version to ~4.2 ([5fb173c](https://github.com/endojs/endo/commit/5fb173c05c9427dca5adfe66298c004780e8b86c))
- **compartment-mapper:** change how parse-cjs.js treats exports to align with behavior of cjs in Node.js; make execute synchronous ([d1eb363](https://github.com/endojs/endo/commit/d1eb36326d487c61d111dc1edea446b1a5e0cfce))

## [0.6.5](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.4...@endo/compartment-mapper@0.6.5) (2022-01-31)

### Bug Fixes

- **compartment-mapper:** Needless genericity considered harmful ([#1026](https://github.com/endojs/endo/issues/1026)) ([77e3d91](https://github.com/endojs/endo/commit/77e3d91364782dbd293c5dbc64f6ef29942369f0))

## [0.6.4](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.3...@endo/compartment-mapper@0.6.4) (2022-01-27)

### Bug Fixes

- Publish all materials consistently ([#1021](https://github.com/endojs/endo/issues/1021)) ([a2c74d9](https://github.com/endojs/endo/commit/a2c74d9de68a325761d62e1b2187a117ef884571))

## [0.6.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.2...@endo/compartment-mapper@0.6.3) (2022-01-25)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.6.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.1...@endo/compartment-mapper@0.6.2) (2022-01-23)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.6.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.6.0...@endo/compartment-mapper@0.6.1) (2021-12-14)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.6.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.6...@endo/compartment-mapper@0.6.0) (2021-12-08)

### Features

- **compartment-mapper:** Thread url into power makers for Windows support ([fedcc8c](https://github.com/endojs/endo/commit/fedcc8c2b1204a76af3ff8211ea7033411c657f8))

### Bug Fixes

- Avoid eslint globs for Windows ([4b4f3cc](https://github.com/endojs/endo/commit/4b4f3ccaf3f5e8d53faefb4264db343dd603bf80))
- **compartment-mapper:** prettier bundle code, with some reduction ([dc9ccaa](https://github.com/endojs/endo/commit/dc9ccaae184d6346d11d90df46a2ed46c3ad3480))
- **static-module-record:** cleaner Babel codegen ([6e22569](https://github.com/endojs/endo/commit/6e22569b0c3f56e9f78d59943235b97ba0429921))

## [0.5.6](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.5...@endo/compartment-mapper@0.5.6) (2021-11-16)

### Features

- **compartment-mapper:** Add hooks for sourceURL ([#932](https://github.com/endojs/endo/issues/932)) ([a7b42ae](https://github.com/endojs/endo/commit/a7b42ae2388b232f7daa099495ba11f385010fd1))
- **compartment-mapper:** Archive source URL suffixes ([#930](https://github.com/endojs/endo/issues/930)) ([0dfb83e](https://github.com/endojs/endo/commit/0dfb83ebc9221d15475aabe430645f5ac5d17e71))

## [0.5.5](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.4...@endo/compartment-mapper@0.5.5) (2021-11-02)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.5.4](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.3...@endo/compartment-mapper@0.5.4) (2021-10-15)

**Note:** Version bump only for package @endo/compartment-mapper

## [0.5.3](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.2...@endo/compartment-mapper@0.5.3) (2021-09-18)

- The `node-powers.js` module now exports `makeReadPowers` and
  `makeWritePowers` which replace the deprecated functions `makeNodeReadPowers`
  and `makeNodeWritePowers`.
  The rename is necessary to facilitate a change to the signature of these
  methods so that `url` may be accepted as another dependency, to facilitate
  Windows support.
  Both accept a bag of Node.js modules that must include `fs` and `url`.
  The read powers may optionally take the `crypto` module.

## [0.5.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.1...@endo/compartment-mapper@0.5.2) (2021-08-14)

- Adds source URL suffixes to archives, such that the archive hash remains
  orthogonal to the local directory but has sufficient information that editors
  like VS Code can match the suffix to a file in the IDE workspace.
- Adds hooks to archive production and consumption for reading and writing
  source locations, such that other tools yet to be written can use these hooks
  to provide fully qualified local debug source URLs.
  Archive creation functions now accept a
  `captureSourceLocation(compartmentName, moduleSpecifier, sourceLocation)`
  hook and archive parsing functions accept
  `computeSourceLocation(compartmentName, moduleSpecifier)`.

## [0.5.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.5.0...@endo/compartment-mapper@0.5.1) (2021-08-13)

- Adds support for reflexive import specifiers, so modules in package named
  `@example/example` may import `@example/example` from their own modules.
  This is necessary for parity with Node.js.

## [0.5.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.4.1...@endo/compartment-mapper@0.5.0) (2021-07-22)

- The calling convention between SES and StaticModuleRecords has changed and
  this impacts the code generated by the bundler.
- Adds a support for consistent hashing (SHA-512) of applications:
  - `nodeReadPowers(fs, crypto)` produces the necessary capabilities for
    hashing, when passed the Node.js `crypto` module.
  - `writeArchive` and `makeArchive` accept a `computeSha512` capability and
    use it to populate the `compartment-map.json` included within the archive
    with the SHA-512 of every module in the archive. This ensures that the
    hash of `compartment-map.json` in a pair of archives is consistent only if
    every file is consistent.
  - `importArchive`, `loadArchive`, and `parseArchive` all optionally accept a
    `computeSha512` capability, use it to verify the integrity of the archive
    and verify the `expectedSha512` of the contained `compartment-map.json`
    `importArchive` and `loadArchive` receive the hash function as a read
    power. `parseArchive` receives the hash function as an option since it
    doesn't receive read powers.
  - `hashLocation` produces the hash of an application off the filesystem,
    suitable for validating that an archive with the same hash was generated
    from identical files.
- Also adds `mapLocation`, which produces the compartment map that _would_ be
  in the corresponding archive for a package.
- Ensures that IO errors on Node.js include a meaningful stack trace.

## [0.4.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.4.0...@endo/compartment-mapper@0.4.1) (2021-06-20)

- Fixes internal type references.

## [0.4.0](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.3.2...@endo/compartment-mapper@0.4.0) (2021-06-16)

- _BREAKING_: When constructing an archive, the creator must provide a record
  of exit modules. Unlike import functions, the values of the exit module
  record are ignored.
  Any omitted exit module will cause an exception during archive creation.
- Adds a `dev` option to archive and import workflows to include the
  `devDependencies` of the entry package (but not other packages).
- Fixes a missing file in the published assets for
  `@endo/compartment-mapper/node-powers.js`.

## [0.3.2](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.3.1...@endo/compartment-mapper@0.3.2) (2021-06-14)

- Follows Node.js packages through symbolic links, but requires an additional
  read power to do this. Some functions now accept `{ read, canonical }` powers
  in places only `read` was accepted previously, specifically
  `compartmentMapFromNodeModules`, `makeArchive`, `writeArchive`, and
  `loadLocation`.
- Adds an `"@endo/compartment-mapper/node-powers.js"` entry point utility
  module that exports `makeNodeReadPowers` and `makeNodeWritePowers` that adapt
  the Node.js `fs` module to the promise and URL oriented interfaces expected
  by compartment mapper functions.

## [0.3.1](https://github.com/endojs/endo/compare/@endo/compartment-mapper@0.3.0...@endo/compartment-mapper@0.3.1) (2021-06-06)

**Note:** Version bump only for package @endo/compartment-mapper

## 0.3.0 (2021-06-02)

- Reenables CommonJS support with a fast lexer and without a dependency on
  Babel.
- The Compartment Mapper now produces archives containing SES-shim
  pre-compiled StaticModuleRecords for ESM instead of the source.
- The Compartment Mapper can now produce bundles of concatenated modules but
  without Compartments and only supporting ESM but not supporting live
  bindings.
- Adds entrypoint modules `import.js`, `archive.js`, and `import-archive.js`
  to capture narrower dependency subgraphs.
- _BREAKING_: Removes CommonJS and UMD downgrade compatibility.
  Supporting both Node.js ESM and the `node -r esm` shim requires the main
  entry point module to be ESM regardless of environment.
  UMD and CommonJS facets will likely return after all dependees have migrated
  away from depending upon the `esm` JavaScript module emulator.
- _BREAKING_: Archives created for the previous version will no longer work.
  The `importArchive` feature only supports pre-compiled ESM and CJS.
- _BREAKING_: This release parallels a breaking upgrade for SES to version
  0.13. This entails the removal of `StaticModuleRecord` from SES, and the
  removal of the `ses/lockdown` light layering (there is no heavy layer to
  distinguish as the weight has shifted to the `@endo/static-module-record`
  package).
- Archives are now deterministic.

## 0.2.4 (2021-03-30)

- Applications may now have asynchronous module transforms, per language.
  When applied to archive creation, the transformed sources appear in the
  archive.
- Every compartment's `globalThis` is frozen.

## 0.2.3 (2020-11-05)

- Embellishes all calls to methods named `import` to work around SES-shim
  `Compartment` censoring for dynamic import, using properties instead
  of parentheses, since the syntax transformation tools at hand do not
  currently simplify these.

## 0.2.2 (2020-11-05)

- Embellishes all calls to methods named `import` to work around SES-shim
  `Compartment` censoring for dynamic import.

## 0.2.1 (2020-11-04)

- Changes all private fields to internal weak maps to Compartment Mapper
  can be read by parsers that do not yet support private fields.

## 0.2.0 (2020-11-03)

- _BREAKING_: All `import` methods now take an options bag that may contain
  `globals` and `modules` options if present, instead of these as positional
  arguments.
- _BREAKING_: Support for CommonJS is temporarily withdrawn to relieve a
  dependency on Node.js built-ins entrained by Babel that in turn make
  Compartment Mapper unusable with a combination of `-r esm` and Rollup.
  CommonJS support should be restored with an alternate implementation in
  a future version.
- The `import` options bag now also accepts `globalLexicals`, `transforms`, and
  `__shimTransforms__`, passing these without alteration to each `Compartment`.
- The `import` options bag now also accepts a `Compartment` constructor, to use
  instead of the one assumed to be present globally.

## 0.1.0 (2020-09-21)

- This initial relase supports importing, archiving, and importing archives
  with the same authorities delegated to every compartment in an application.
  Future releases will support the attenuation of authority per-compartment,
  broaden support for Node.js module conventions, address the issue
  of shimming, and orchestrate SES lockdown.
