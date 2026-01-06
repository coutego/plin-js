/**
 * Injectable - A lightweight IoC container for JavaScript
 */

import { create as createCore } from './container.js';
import { compileContainerSpec } from './easy.js';

/**
 * Creates a container from an easy-format configuration.
 * 
 * @param {object} config - The container configuration in easy format
 * @returns {object} An object mapping bean keys to their constructed instances
 */
export function createContainer(config) {
  const compiled = compileContainerSpec(config);
  return createCore(compiled);
}

// Also export the lower-level APIs for advanced usage
export { create } from './container.js';
export { compileContainerSpec } from './easy.js';
