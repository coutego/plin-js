/**
 * Injectable Plugin
 * 
 * Internal plugin that defines the 'beans' extension point.
 * This allows other plugins to define beans that will be loaded into the Injectable container.
 */

import { plugin as pluggablePlugin } from 'pluggable';

/**
 * Handler for the 'beans' extension point.
 * Merges all bean definitions from plugins.
 * 
 * @param {object} db - Current database state
 * @param {Array} vals - Array of bean definition maps from plugins
 * @returns {object} Updated database state
 */
function beansHandler(db, vals) {
  const existingBeans = db.beans || {};
  
  // Merge all bean definitions
  const merged = vals.reduce((acc, beans) => {
    if (!beans || typeof beans !== 'object') {
      return acc;
    }
    
    const result = { ...acc };
    
    for (const [key, value] of Object.entries(beans)) {
      const oldValue = result[key];
      
      // Merge objects (preserving metadata-like properties)
      if (oldValue && typeof oldValue === 'object' && typeof value === 'object' &&
          !Array.isArray(oldValue) && !Array.isArray(value)) {
        result[key] = { ...oldValue, ...value };
      } else {
        result[key] = value;
      }
    }
    
    return result;
  }, existingBeans);
  
  return { ...db, beans: merged };
}

/**
 * The Injectable Plugin definition.
 * 
 * Defines the 'beans' extension point that allows plugins to contribute
 * bean definitions to the dependency injection container.
 */
export const injectablePlugin = pluggablePlugin({
  id: 'injectable-plugin',
  extensions: [
    {
      key: 'beans',
      doc: 'Map containing a valid configuration map for Injectable. ' +
           'The configuration map may refer to keys that are not defined. ' +
           'This is fine, as long as some other plugin defines them.',
      handler: beansHandler,
      validate: (val) => {
        if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
          return null; // Valid
        }
        return 'beans must be an object';
      }
    }
  ]
});
