import base from '../../../ava-base.config.mjs';

export default {
  ...base,
  files: ['test/**/*.raw-test.*'],
  nodeArguments: ['-C', 'ses-ava-is-ava'],
};
