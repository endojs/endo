import base, { environmentVariables } from '../../../ava-base.config.mjs';

export default {
  ...base,
  require: ['@endo/ses-ava/prepare-endo-config.js'],
  files: ['test/**/*.test-concise.*'],
  environmentVariables: {
    ...environmentVariables,
    LOCKDOWN_STACK_FILTERING: 'concise',
  },
};
