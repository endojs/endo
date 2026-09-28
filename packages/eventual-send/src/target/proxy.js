// @ts-check

import harden from '@endo/harden';

/**
 * @param {{
 *   register: <T extends object>(factory: object, target: T) => T,
 *   unregister: (target: object) => boolean,
 * }} powers
 */
export const makeProxyTargetMethods = ({ register, unregister }) =>
  harden({
    /**
     * @template T
     * @param {T & object} proxyTarget
     * @param {ProxyHandler<T & object>} proxyHandler
     * @returns {T & object}
     */
    newProxy(proxyTarget, proxyHandler) {
      return register(this, new Proxy(proxyTarget, proxyHandler));
    },

    /**
     * @template T
     * @param {T & object} proxyTarget
     * @param {ProxyHandler<T & object>} proxyHandler
     * @returns {{ proxy: T & object, revoke: () => void }}
     */
    proxyRevocable(proxyTarget, proxyHandler) {
      const revocable = Proxy.revocable(proxyTarget, proxyHandler);
      const { proxy } = revocable;
      register(this, proxy);
      const revoke = harden(() => {
        unregister(proxy);
        revocable.revoke();
      });
      return Object.freeze({ proxy, revoke });
    },
  });

harden(makeProxyTargetMethods);
