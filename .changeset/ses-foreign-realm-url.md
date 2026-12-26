---
'ses': minor
---

`lockdown()` no longer fails when the host's `URL` and `URLSearchParams` come from another realm, as when a test runner copies Node.js's into a `node:vm` context (https://github.com/nodejs/node/issues/28823). It used to throw `Unexpected [[Prototype]] at intrinsics.URLSearchParams.__proto__`, and hardening the start compartment's `URL` would have frozen the other realm's `Object.prototype` and `Function.prototype`.

By default, when both constructors come from another realm, `lockdown()` now replaces them with a `URL` and a `URLSearchParams` of the locked-down realm that delegate parsing and serialization to the host's, then tames and hardens those like any `URL` and `URLSearchParams`, so that the start compartment and every compartment get a working, hardened `URL` without lockdown reaching the other realm. The wrappers support the WHATWG URL Standard's API and omit `URL.createObjectURL` and `URL.revokeObjectURL`.

A new lockdown option, `foreignUrlTaming` (`LOCKDOWN_FOREIGN_URL_TAMING`), selects this behavior:

```js
lockdown({ foreignUrlTaming: 'omit' }); // default: 'wrap'
```

With `'omit'`, lockdown treats a foreign `URL` or `URLSearchParams` as absent, as on XS, leaves the start compartment's binding as the host made it, and warns once. Compartments that need `URL` there may be endowed with a same-realm implementation. `'omit'` is also the fallback when the wrappers cannot be installed. On hosts whose `URL` and `URLSearchParams` are of the realm itself, or absent, the option has no effect.
