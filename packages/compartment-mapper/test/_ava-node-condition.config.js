import base from '../../../ava-base.config.mjs';

export default {
  ...base,
  files: ['test/**/*.node-condition.test.*'],
  nodeArguments: ['-C', 'blue-moon'],
};
