/**
 * Bean Redefinition Module
 * 
 * Handles the wrapping and redefinition of existing beans without replacing them entirely.
 * Provides a clean way to extend or modify bean behavior through composition.
 */

/**
 * Recursively replaces a placeholder in a bean specification.
 * 
 * Handles both syntaxes:
 * - **Array (Easy Syntax)**: `[myFn, arg1, 'orig', arg2]`
 * - **Object Syntax**: `{ constructor: [myFn, 'orig'] }`
 * 
 * The replacement is prefixed with '@' to make it a bean reference for injectable.
 * 
 * @param {*} spec - The bean specification (array or object)
 * @param {string} placeholder - The placeholder to replace (e.g., 'orig')
 * @param {string} replacement - The bean key to substitute (will be prefixed with @)
 * @returns {*} The spec with all occurrences of placeholder replaced
 */
function replacePlaceholder(spec, placeholder, replacement) {
  if (Array.isArray(spec)) {
    return spec.map(arg => arg === placeholder ? `@${replacement}` : arg);
  }
  
  if (spec && typeof spec === 'object' && spec.constructor && Array.isArray(spec.constructor)) {
    return {
      ...spec,
      constructor: replacePlaceholder(spec.constructor, placeholder, replacement)
    };
  }
  
  return spec;
}

/**
 * Process a single bean redefinition.
 * 
 * @param {object} currentBeans - Current beans map
 * @param {string} targetKey - The key of the bean to redefine
 * @param {*} redefConfig - The redefinition configuration (array or object)
 * @returns {object} Updated beans map
 */
function processSingleBeanRedef(currentBeans, targetKey, redefConfig) {
  // Normalize config: support both array and object syntax
  const config = (redefConfig && typeof redefConfig === 'object' && 
                  !Array.isArray(redefConfig) &&
                  (redefConfig.spec !== undefined || redefConfig.placeholder !== undefined))
    ? redefConfig
    : { spec: redefConfig };
  
  const spec = config.spec;
  const placeholder = config.placeholder || 'orig';
  
  // Look up the original bean definition
  const originalDef = currentBeans[targetKey];
  
  if (originalDef === undefined) {
    console.warn(`WARNING: Cannot redefine bean "${targetKey}" - original not found. Skipping redefinition.`);
    return currentBeans;
  }
  
  // Generate a unique key for the original bean
  // The random suffix prevents collisions if the same bean is wrapped multiple times
  const origKey = `${targetKey}-ORIG-${Math.floor(Math.random() * 100000)}`;
  
  // Substitute the placeholder with the unique key (prefixed with @ for bean reference)
  const newSpec = replacePlaceholder(spec, placeholder, origKey);
  
  return {
    ...currentBeans,
    // Preserve the original definition under the unique key
    [origKey]: originalDef,
    // Register the wrapper at the original key
    [targetKey]: newSpec
  };
}

/**
 * Apply all bean redefinitions from plugins to the beans map.
 * 
 * @param {object} beans - Current beans map
 * @param {Array} allRedefs - Array of bean-redefs maps from all plugins
 * @returns {object} Updated beans map with redefinitions applied
 */
export function applyBeanRedefs(beans, allRedefs) {
  let currentBeans = beans;
  
  for (const redefsMap of allRedefs) {
    if (redefsMap && typeof redefsMap === 'object') {
      for (const [targetKey, redefConfig] of Object.entries(redefsMap)) {
        currentBeans = processSingleBeanRedef(currentBeans, targetKey, redefConfig);
      }
    }
  }
  
  return currentBeans;
}
