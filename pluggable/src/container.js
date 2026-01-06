/**
 * The Pluggable plugin container
 */

function crash(msg) {
  throw new Error(msg);
}

function crashIf(condition, msg) {
  if (condition) {
    crash(msg);
  }
}

function validatePlugin(plugin) {
  if (!plugin || typeof plugin !== 'object') {
    crash(`Plugin must be an object: ${JSON.stringify(plugin)}`);
  }
  if (!plugin.id) {
    crash(`Plugin must have an 'id': ${JSON.stringify(plugin)}`);
  }
  if (typeof plugin.id !== 'string' && typeof plugin.id !== 'symbol') {
    crash(`Plugin id must be a string or symbol: ${JSON.stringify(plugin)}`);
  }
  if (plugin.loader !== undefined && typeof plugin.loader !== 'function') {
    crash(`Plugin loader must be a function: ${plugin.id}`);
  }
  if (plugin.deps !== undefined && !Array.isArray(plugin.deps)) {
    crash(`Plugin deps must be an array: ${plugin.id}`);
  }
}

function validatePlugins(plugins) {
  if (!Array.isArray(plugins)) {
    crash('Plugins must be passed as an array');
  }
  plugins.forEach(validatePlugin);
}

/**
 * Check for duplicate plugin ids in the input list.
 * Only flags as duplicate if two different plugin objects have the same id.
 * The same plugin object appearing multiple times is allowed (will be deduplicated).
 * @param {Array} plugins - Array of plugin objects
 */
function checkDuplicateIds(plugins) {
  const seenById = new Map();
  const duplicates = [];
  
  for (const plugin of plugins) {
    const existing = seenById.get(plugin.id);
    if (existing !== undefined) {
      // Only flag as duplicate if it's a different object with the same id
      if (existing !== plugin) {
        duplicates.push(plugin.id);
      }
    } else {
      seenById.set(plugin.id, plugin);
    }
  }
  
  crashIf(duplicates.length > 0, `Duplicate plugin id: ${duplicates.join(', ')}`);
}

/**
 * Build the ordered plugin list respecting dependencies.
 * @param {Object} plugin - The plugin to process
 * @param {Set} parents - Set of parent plugin ids (for cycle detection)
 * @param {Array} loaded - Already loaded plugins
 * @returns {Array} Updated loaded plugins list
 */
function makePluginList(plugin, parents, loaded) {
  const loadedIds = new Set(loaded.map(p => p.id));
  
  if (loadedIds.has(plugin.id)) {
    return loaded;
  }
  
  if (parents.has(plugin.id)) {
    crash(`Cyclic dependencies: ${plugin.id} depends on itself through ${[...parents].join(', ')}`);
  }
  
  const deps = plugin.deps || [];
  const newParents = new Set(parents);
  newParents.add(plugin.id);
  
  let transDeps = loaded;
  for (const dep of deps) {
    transDeps = makePluginList(dep, newParents, transDeps);
  }
  
  return [...transDeps, plugin];
}

/**
 * Ensures that dependencies are loaded in the right order, returning the list
 * of plugins (which can be longer than the original one, because of declared
 * dependencies). It throws an exception if cyclic dependencies are found.
 * @param {Array} plugins - Array of plugin objects
 * @returns {Array} Ordered array of plugins
 */
function processPluginDeps(plugins) {
  // Check for duplicates in the original input first
  checkDuplicateIds(plugins);
  
  const superPlugin = { id: '__meta_plugin__', deps: plugins };
  const result = makePluginList(superPlugin, new Set(), []);
  // Remove the meta plugin from the end
  const ret = result.slice(0, -1);
  
  return ret;
}

/**
 * Internal implementation of plugin loading.
 * @param {Array} plugins - Ordered array of plugins
 * @param {Object} db - Current state
 * @returns {Object} Final state
 */
function loadPluginsImpl(plugins, db) {
  let currentDb = db;
  let remainingPlugins = plugins;
  
  while (remainingPlugins.length > 0) {
    const [first, ...rest] = remainingPlugins;
    const loader = first.loader;
    
    if (loader) {
      currentDb = loader(currentDb, remainingPlugins);
    }
    
    remainingPlugins = rest;
  }
  
  return currentDb;
}

/**
 * Load plugins into the initial state.
 * @param {Array} plugins - Array of plugin objects
 * @param {Object} [db={}] - Initial state
 * @returns {Object} Final state after all plugins are loaded
 */
function loadPlugins(plugins, db = {}) {
  crashIf(!Array.isArray(plugins), 'pluggable: plugins need to be passed as an array');
  crashIf(db !== null && typeof db !== 'object', 'pluggable: db must be an object');
  
  validatePlugins(plugins);
  
  return loadPluginsImpl(processPluginDeps(plugins), db || {});
}

export {
  loadPlugins,
  processPluginDeps,
  validatePlugin
};
