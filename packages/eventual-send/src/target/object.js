// @ts-check

import harden from '@endo/harden';

/**
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 * }} powers
 */
export const makeObjectTargetMethods = ({ register }) =>
  harden({
    /**
     * @param {object | null} prototype
     * @param {PropertyDescriptorMap} [properties]
     * @returns {object}
     */
    objectCreate(prototype, properties) {
      const target =
        properties === undefined
          ? Object.create(prototype)
          : Object.create(prototype, properties);
      return register(this, target);
    },
  });

harden(makeObjectTargetMethods);
