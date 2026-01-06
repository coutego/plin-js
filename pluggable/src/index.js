/**
 * Pluggable - A nano framework implementing a plugin architecture for JavaScript applications.
 *
 * Pluggable is very general. It supports the creation of plugin architectures, but
 * there is little imposed in how to actually do it. The only requirement is that a
 * plugin is an object with a key 'id' and, optionally, a key 'loader' pointing to a
 * function that can load other plugins later in the list of plugins.
 *
 * A plugin can optionally refer to dependencies to other plugins (`deps`), which
 * then are loaded before the plugin that defines the dependency (but only once).
 * Circular dependencies are automatically detected.
 *
 * Plugins can define "extensions": new keys with arbitrary meanings, which are available
 * to plugins loaded afterwards.
 */

import { loadPlugins as containerLoadPlugins, processPluginDeps, validatePlugin } from './container.js';
import { rootPlugin } from './root-plugin.js';

/**
 * Creates and validates a plugin definition.
 * @param {Object} pluginDef - The plugin definition object
 * @returns {Object} The validated plugin
 */
function plugin(pluginDef) {
  validatePlugin(pluginDef);
  return pluginDef;
}

/**
 * Load the plugins into the (optional argument, defaulting to '{}')
 * initial state 'db', returning the modified state db.
 *
 * This function automatically adds the root plugin to the list of plugins
 * to be loaded in the first place. All plugins can, therefore, assume that
 * the root plugin has been loaded.
 *
 * @param {Array} plugins - Array of plugin objects
 * @param {Object} [db={}] - Initial state
 * @returns {Object} Final state after all plugins are loaded
 */
function loadPlugins(plugins, db) {
  if (!Array.isArray(plugins)) {
    throw new Error('pluggable: plugins need to be passed as an array');
  }
  
  return containerLoadPlugins([rootPlugin, ...plugins], db);
}

export {
  plugin,
  loadPlugins,
  processPluginDeps,
  rootPlugin
};
