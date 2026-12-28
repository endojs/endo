---
'@endo/lockdown': patch
---

`@endo/lockdown` (and so `@endo/init`) now reads an empty `LOCKDOWN_OPTIONS` environment variable as unset, rather than failing to parse it as JSON. This lets a test configuration neutralize a `LOCKDOWN_OPTIONS` inherited from a developer's shell, as this repository's base AVA configuration now does for every SES and Endo environment option (https://github.com/endojs/endo/issues/3400).
