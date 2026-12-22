---
"@endo/patterns": patch
"ses": patch
---

Makes some tests less sensitive to actual environment variable settings.

* The test `ses/test/error/assert-before-lockdown.test.js` tests redaction behavior pre and post lockdown. Before this change, if the environment from which this test were run contained the environment variable setting
  ```sh
  LOCKDOWN_ERROR_TAMING=unsafe
  ```
  then this test would inappropriately fail because this setting suppresses redaction. With this change, the test does not honor this environment variable setting, and continues to redact when it should, i.e., after `lockdown`

* At least the test `patterns/test/copySet.test.js` tests ordering within the representation of a copySet, including strings. Before this change, if the environment from which this test were run contained the environment variable setting
  ```sh
  ENDO_RANK_STRINGS=error-if-order-choice-matters
  ```
  then this test would inappropriately fail when asked to compare two strings that would compare differently under `'unicode-code-point-order'` vs `'utf16-code-unit-order'`. With this change, the test does not honor this environment variable setting, instead always using `'unicode-code-point-order'`. We extend this insensitivity to `copyBag.test.js`, `copyMap.test.js`, and `rankCover.test.js`, even though we had not observed this failure on those. For all these files, this change also makes them insensitive to
  ```sh
  ONLY_WELL_FORMED_STRINGS_PASSABLE=enabled
  ```
  although again, we did not observe actual failures caused by this setting.
