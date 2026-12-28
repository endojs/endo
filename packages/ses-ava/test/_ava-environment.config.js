import base, { environmentVariables } from '../../../ava-base.config.mjs';

export default {
  ...base,
  files: ['test/**.env-test.js'],
  environmentVariables: {
    ...environmentVariables,
    SES_AVA: '1',
  },
};
