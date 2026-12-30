import base from './ava-base.config.mjs';

export default {
  ...base,
  nodeArguments: ['-C', 'noop-harden'],
};
