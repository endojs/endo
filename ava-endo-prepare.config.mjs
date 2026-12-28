import base from './ava-base.config.mjs';

// Like ava-endo-lockdown.config.mjs, but without the ses-ava:endo condition,
// so `@endo/ses-ava/test.js` is AVA's own `test`.
export default {
  ...base,
  require: ['@endo/ses-ava/prepare-endo-config.js'],
};
