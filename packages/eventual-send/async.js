// This thunk is load-bearing for legacy subpath resolution and intentionally
// filters the public async ponyfill surface to the coherent kit maker.
export { makeAsyncKit } from './src/async/kit.js';
