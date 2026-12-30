import base from '../../../ava-base.config.mjs';

export default {
  ...base,
  require: ['ses', 'test/_legacy-assert.js'],
  files: ['test/**/*.legacy-assert.js'],
};
