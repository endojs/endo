import base, { environmentVariables } from './ava-base.config.mjs';

export default {
  ...base,
  nodeArguments: ['-C', 'ses-ava:endo'],
  environmentVariables: {
    ...environmentVariables,
    LOCKDOWN_HARDEN_TAMING: 'unsafe',
  },
  require: ['@endo/ses-ava/prepare-endo-config.js'],
};
