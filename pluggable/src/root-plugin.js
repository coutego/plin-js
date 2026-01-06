/**
 * The Root Plugin is automatically loaded by Pluggable as the very first plugin.
 * It provides foundational extension points that all other plugins can use.
 *
 * ## Core Responsibilities
 *
 * 1. **Extension Processing**: Implements the `extensions` mechanism that allows
 *    plugins to declare extension points and handlers.
 *
 * ## Extension Points Provided
 *
 * ### `extensions`
 * Allows plugins to declare their own extension points. Each extension definition
 * is an object with the following keys:
 *
 * | Key       | Required | Description |
 * |-----------|----------|-------------|
 * | `key`     | Yes      | The string key that other plugins will use to contribute |
 * | `handler` | Yes      | A function `(db, vals) => ...` that processes contributions |
 * | `doc`     | Yes      | Documentation string describing the extension |
 * | `validate`| No       | Optional validation function for contributed values |
 */

/**
 * Validates an extension definition.
 * @param {Object} extension - The extension to validate
 */
function validateExtension(extension) {
  if (!extension || typeof extension !== 'object') {
    throw new Error(`Extension must be an object: ${JSON.stringify(extension)}`);
  }
  if (!extension.key || typeof extension.key !== 'string') {
    throw new Error(`Extension must have a string 'key': ${JSON.stringify(extension)}`);
  }
  if (typeof extension.handler !== 'function') {
    throw new Error(`Extension must have a 'handler' function: ${extension.key}`);
  }
  if (typeof extension.doc !== 'string') {
    throw new Error(`Extension must have a 'doc' string: ${extension.key}`);
  }
  if (extension.validate !== undefined && typeof extension.validate !== 'function') {
    throw new Error(`Extension 'validate' must be a function: ${extension.key}`);
  }
}

/**
 * Retrieves the value contributed by a plugin for a given extension key.
 * Looks first in `contributions`, then falls back to root-level keys
 * (with a deprecation warning) unless strict mode is enabled.
 * @param {Object} plugin - The plugin
 * @param {string} key - The extension key
 * @param {boolean} strict - Whether strict mode is enabled
 * @returns {*} The contributed value or undefined
 */
function getExtensionValue(plugin, key, strict) {
  const contrib = plugin.contributions?.[key];
  
  if (contrib !== undefined && contrib !== null) {
    return contrib;
  }
  
  if (!strict) {
    const rootVal = plugin[key];
    if (rootVal !== undefined && rootVal !== null) {
      console.warn(
        `WARNING: Extension "${key}" found at root of plugin "${plugin.id}" - please move to contributions`
      );
      return rootVal;
    }
  }
  
  return undefined;
}

/**
 * Processes a single extension by collecting all plugin contributions and
 * invoking the extension's handler.
 * @param {Object} acc - Accumulator with db and plugins
 * @param {Object} extension - The extension definition
 * @returns {Object} Updated accumulator
 */
function processExtension(acc, extension) {
  const { db, plugins } = acc;
  const { key, handler, validate } = extension;
  const strict = db['pluggable/strict'];
  
  const vals = plugins
    .map(plugin => getExtensionValue(plugin, key, strict))
    .filter(val => val !== undefined && val !== null);
  
  if (validate) {
    for (const val of vals) {
      const error = validate(val);
      if (error) {
        throw new Error(`Wrong value for extension "${key}": ${error}`);
      }
    }
  }
  
  return {
    db: handler(db, vals),
    plugins
  };
}

/**
 * Loads a single plugin by processing all its declared extensions.
 * @param {Object} acc - Accumulator with db and plugins
 * @param {Object} plugin - The plugin being loaded
 * @returns {Object} Updated accumulator
 */
function loadPlugin(acc, plugin) {
  const { plugins } = acc;
  const extensions = plugin.extensions || [];
  
  if (!Array.isArray(extensions)) {
    throw new Error(`Plugin extensions must be an array: ${plugin.id}`);
  }
  
  extensions.forEach(validateExtension);
  
  let result = acc;
  for (const extension of extensions) {
    result = processExtension(result, extension);
  }
  
  return {
    db: result.db,
    plugins: plugins.slice(1)
  };
}

/**
 * Standard plugin loader that processes all extensions in order.
 * @param {Object} db - Current state
 * @param {Array} plugins - Remaining plugins
 * @returns {Object} Updated state
 */
function standardLoader(db, plugins) {
  let acc = { db, plugins };
  
  for (const plugin of plugins) {
    acc = loadPlugin(acc, plugin);
  }
  
  return acc.db;
}

/**
 * The Root Plugin definition.
 *
 * This plugin is automatically prepended to the plugin list by `loadPlugins`.
 * It must not be added manually.
 *
 * ## Provides
 *
 * - `loader` - The core plugin loading mechanism
 * - `extensions` extension point - For plugins to declare their own hooks
 */
const rootPlugin = {
  id: 'root-plugin',
  loader: standardLoader,
  extensions: []
};

export { rootPlugin, validateExtension };
