import base from './ava-base.config.mjs';

export default {
  ...base,
  require: ['ses', '@endo/eventual-send/shim.js'],
};
