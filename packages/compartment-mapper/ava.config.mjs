import base from '../../ava-base.config.mjs';

export default {
  ...base,
  files: ['test/**/*.test.*', '!test/**/*.node-condition.test.*'],
};
