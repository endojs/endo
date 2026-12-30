import base from './ava-base.config.mjs';

export default {
  ...base,
  nodeArguments: ['-C', 'ses-ava:endo'],
  require: ['@endo/ses-ava/prepare-endo-config.js'],
};
