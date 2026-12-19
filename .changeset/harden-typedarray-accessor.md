---
'ses': patch
'@endo/harden': patch
---

`harden` no longer throws on a TypedArray with an own accessor property (a getter, a setter, or both). Hardening a TypedArray redefined every non-index property with `writable: false`, which an accessor descriptor cannot carry, so `harden` threw a `TypeError` and left the array non-extensible with the accessor still configurable and its getter and setter unhardened. As `Object.freeze` does, only data properties now become non-writable; accessors become non-configurable, and their getters and setters are hardened. Fixes #3402.
