/**
 * Plin - A Data-Driven Plugin Architecture for JavaScript
 * 
 * Plin integrates the `pluggable` and `injectable` libraries to provide
 * a robust, data-driven plugin system with dependency injection.
 * 
 * ## Core Concepts
 * 
 * - **Plugin**: A map defining a unit of functionality. It can define **Beans** (internal logic)
 *   and **Extensions** (hooks for other plugins), and make **Contributions** to other plugins.
 * - **Bean**: A component managed by the dependency injection container.
 * - **Extension**: A named hook defined by a plugin that allows other plugins to contribute data or logic.
 * - **Contribution**: Data provided by a plugin to satisfy an extension defined by another plugin.
 */

import { loadPlugins as pluggableLoadPlugins, plugin as pluggablePlugin } from 'pluggable';
import { createContainer } from 'injectable';
import { injectablePlugin } from './injectable-plugin.js';
import { applyBeanRedefs } from './bean-redefs.js';

/**
 * Key for storing definitions in the container
 */
export const DEFINITIONS = 'plin/definitions';

/**
 * Creates a plugin definition with validation.
 * 
 * @param {object} pluginDef - The plugin definition object
 * @param {string} [pluginDef.id] - Unique ID for the plugin (auto-generated if omitted)
 * @param {string} [pluginDef.doc] - Documentation string
 * @param {Array} [pluginDef.deps] - Array of plugin dependencies
 * @param {object} [pluginDef.beans] - Map of bean definitions
 * @param {Array} [pluginDef.extensions] - Array of extension definitions
 * @param {object} [pluginDef.contributions] - Map of contributions to other plugins' extensions
 * @returns {object} The validated plugin
 */
export function plugin(pluginDef) {
  // Auto-generate ID if not provided
  const withId = pluginDef.id ? pluginDef : { ...pluginDef, id: `plugin-${Date.now()}-${Math.random().toString(36).slice(2)}` };
  
  return pluggablePlugin(withId);
}

/**
 * Merges bean definitions, combining metadata and map properties.
 * @param {object} existingBeans - Current beans map
 * @param {object} newBeans - New beans to merge
 * @returns {object} Merged beans map
 */
function mergeBeans(existingBeans, newBeans) {
  const result = { ...existingBeans };
  
  for (const [key, value] of Object.entries(newBeans)) {
    const oldValue = result[key];
    
    if (oldValue && typeof oldValue === 'object' && typeof value === 'object' && 
        !Array.isArray(oldValue) && !Array.isArray(value)) {
      // Merge objects, new value takes precedence
      result[key] = { ...oldValue, ...value };
    } else {
      result[key] = value;
    }
  }
  
  return result;
}

/**
 * Gets bean-redefs from a plugin, checking both root level and contributions.
 * @param {object} plugin - The plugin object
 * @returns {object|undefined} The bean-redefs map or undefined
 */
function getBeanRedefsFromPlugin(plugin) {
  return plugin.contributions?.['bean-redefs'] || plugin['bean-redefs'];
}

/**
 * Loads a list of plugins and creates a new Injectable container.
 * 
 * This is the core function for bootstrapping the application. It performs:
 * 1. **Pluggable Phase**: Processes plugins, resolves dependencies, executes extension handlers
 * 2. **Bean Redefinition Phase**: Processes any bean redefinitions to wrap existing beans
 * 3. **Injectable Phase**: Creates the dependency injection container
 * 
 * @param {Array} plugins - Array of plugin objects
 * @returns {object} The constructed Injectable container (a map of instantiated beans)
 */
export function loadPlugins(plugins) {
  // Add injectable-plugin first
  const pluginsWithInjectable = [injectablePlugin, ...plugins];
  
  // Run pluggable to process extensions and collect beans
  const db = pluggableLoadPlugins(pluginsWithInjectable);
  
  // Apply bean redefinitions after all beans are collected
  const allRedefs = plugins.map(getBeanRedefsFromPlugin).filter(Boolean);
  const beansWithRedefs = applyBeanRedefs(db.beans || {}, allRedefs);
  
  // Inject the definitions map into the container so tools can inspect it
  const beansWithDefs = {
    ...beansWithRedefs,
    [DEFINITIONS]: ['=', beansWithRedefs]
  };
  
  // Create the container
  const container = createContainer(beansWithDefs);
  
  return container;
}

/**
 * Cached container atom (for hot-reloading scenarios)
 */
let cachedContainer = {};

/**
 * Gets the cached container.
 * @returns {object} The cached container
 */
export function getCachedContainer() {
  return cachedContainer;
}

/**
 * Loads plugins and caches the result.
 * Useful for hot-reloading or testing scenarios.
 * 
 * @param {Array} plugins - Array of plugin objects
 * @returns {object} The new Injectable container
 */
export function pushPlugins(plugins) {
  cachedContainer = loadPlugins(plugins);
  return cachedContainer;
}

/**
 * Extension Handler Helper.
 * 
 * Returns a handler function that keeps only the **last** value contributed to an extension.
 * Useful for 'singleton' extensions where the last plugin to load wins.
 * 
 * @param {string} beanKey - The key in the DB where the result should be stored
 * @returns {function} A handler function `(db, vals) => ...`
 */
export function collectLast(beanKey) {
  return (db, vals) => {
    if (vals.length === 0) {
      return db;
    }
    
    const beans = db.beans || {};
    return {
      ...db,
      beans: {
        ...beans,
        [beanKey]: vals[vals.length - 1]
      }
    };
  };
}

/**
 * Extension Handler Helper.
 * 
 * Returns a handler function that collects **all** values contributed to an extension.
 * It assumes the contributions are collections (arrays) and flattens them into a single array.
 * The result is stored as a bean definition that resolves to that array.
 * 
 * Useful for 'registry' style extensions (e.g., a list of menu items).
 * 
 * @param {string} beanKey - The key in the DB where the result should be stored
 * @returns {function} A handler function `(db, vals) => ...`
 */
export function collectAll(beanKey) {
  return (db, vals) => {
    const flatValues = vals.flat();
    const beans = db.beans || {};
    
    return {
      ...db,
      beans: {
        ...beans,
        [beanKey]: ['=', flatValues]
      }
    };
  };
}

/**
 * Extension Handler Helper.
 * 
 * Similar to `collectAll`, but stores the result as a **literal value** (`['=', ...]`)
 * instead of a constructor. This is slightly more efficient if the data is static
 * and doesn't need to be built by the container.
 * 
 * @param {string} beanKey - The key in the DB where the result should be stored
 * @returns {function} A handler function `(db, vals) => ...`
 */
export function collectData(beanKey) {
  return (db, vals) => {
    const flatValues = vals.flat();
    const beans = db.beans || {};
    
    return {
      ...db,
      beans: {
        ...beans,
        [beanKey]: ['=', flatValues]
      }
    };
  };
}

// Re-export for convenience
export { injectablePlugin } from './injectable-plugin.js';
export { applyBeanRedefs } from './bean-redefs.js';
