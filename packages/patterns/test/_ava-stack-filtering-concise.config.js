import base, { environmentVariables } from '../../../ava-base.config.mjs';

export default {
  ...base,
  require: ['@endo/ses-ava/prepare-endo-config.js'],
  files: ['test/**/*.test-verbose.*'],
  environmentVariables: {
    ...environmentVariables,
    LOCKDOWN_STACK_FILTERING: 'verbose',
  },
};
