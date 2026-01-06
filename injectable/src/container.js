/**
 * Injectable Container - Core Module
 * 
 * An IOC container that builds a set of beans from a definition expressed as an object.
 * 
 * Bean definition format:
 * {
 *   constructor: [fn, ...dependencies],  // dependencies are string keys
 *   mutators: [[fn, ...dependencies], ...]  // optional
 * }
 * 
 * Container format:
 * {
 *   beanKey: beanDefinition,
 *   ...
 * }
 */

/**
 * Validates that a bean definition has the correct structure
 * @param {string} key - The bean key (for error messages)
 * @param {object} beanDef - The bean definition to validate
 * @throws {Error} If the bean definition is invalid
 */
function validateBeanDef(key, beanDef) {
  if (!beanDef || typeof beanDef !== 'object') {
    throw new Error(`Invalid bean definition for "${key}": must be an object`);
  }
  
  if (!Array.isArray(beanDef.constructor)) {
    throw new Error(`Invalid bean definition for "${key}": constructor must be an array`);
  }
  
  if (beanDef.constructor.length === 0) {
    throw new Error(`Invalid bean definition for "${key}": constructor array must have at least a function`);
  }
  
  if (typeof beanDef.constructor[0] !== 'function') {
    throw new Error(`Invalid bean definition for "${key}": first element of constructor must be a function`);
  }
  
  if (beanDef.mutators !== undefined) {
    if (!Array.isArray(beanDef.mutators)) {
      throw new Error(`Invalid bean definition for "${key}": mutators must be an array`);
    }
    
    for (let i = 0; i < beanDef.mutators.length; i++) {
      const mutator = beanDef.mutators[i];
      if (!Array.isArray(mutator)) {
        throw new Error(`Invalid bean definition for "${key}": mutator ${i} must be an array`);
      }
      if (mutator.length === 0 || typeof mutator[0] !== 'function') {
        throw new Error(`Invalid bean definition for "${key}": mutator ${i} must start with a function`);
      }
    }
  }
}

/**
 * Validates the entire container definition
 * @param {object} container - The container definition
 * @throws {Error} If the container definition is invalid
 */
function validateContainer(container) {
  if (!container || typeof container !== 'object' || Array.isArray(container)) {
    throw new Error('Invalid container definition: must be an object');
  }
  
  for (const [key, beanDef] of Object.entries(container)) {
    validateBeanDef(key, beanDef);
  }
}

/**
 * Ensures a bean is built, building its dependencies first if needed
 * @param {object} cont - The container state (with bean definitions and built beans)
 * @param {string} key - The key of the bean to build
 * @param {string[]} parents - The chain of parent dependencies (for circular detection)
 * @returns {object} The updated container state
 */
function ensureBeanBuilt(cont, key, parents = []) {
  // Check for circular dependencies
  if (parents.includes(key)) {
    const cycle = [...parents.slice(parents.indexOf(key)), key].join(' -> ');
    throw new Error(`Circular dependency detected: ${cycle}`);
  }
  
  // Bean already built
  if (cont[key] && cont[key].bean !== undefined) {
    return cont;
  }
  
  // Bean not defined
  if (!cont[key]) {
    throw new Error(`No definition found for bean "${key}"`);
  }
  
  const beanDef = cont[key];
  const [fn, ...beanDeps] = beanDef.constructor;
  
  // Build all dependencies first
  let result = cont;
  for (const dep of beanDeps) {
    result = ensureBeanBuilt(result, dep, [...parents, key]);
  }
  
  // Resolve built dependencies
  const builtDeps = beanDeps.map(dep => result[dep].bean);
  
  // Build the bean
  let rawInstance;
  try {
    rawInstance = fn(...builtDeps);
  } catch (e) {
    console.error(`ERROR constructing bean: ${key}`);
    console.error('Bean definition:', beanDef);
    console.error('Resolved dependencies:', builtDeps);
    throw new Error(`Error constructing bean "${key}": ${e.message}`);
  }
  
  // Wrap functions for runtime error catching
  let instance;
  if (typeof rawInstance === 'function') {
    instance = (...args) => {
      try {
        return rawInstance(...args);
      } catch (e) {
        console.error(`ERROR executing bean: ${key}`);
        console.error('Arguments:', args);
        throw e;
      }
    };
  } else {
    instance = rawInstance;
  }
  
  // Update container state with built bean
  return {
    ...result,
    [key]: {
      ...result[key],
      bean: instance
    }
  };
}

/**
 * Applies a single mutator
 * @param {object} cont - The container state
 * @param {array} mutator - The mutator definition [fn, ...deps]
 * @returns {object} The updated container state
 */
function applyMutator(cont, mutator) {
  const [fn, ...deps] = mutator;
  
  // Ensure all dependencies are built
  let result = cont;
  for (const dep of deps) {
    result = ensureBeanBuilt(result, dep);
  }
  
  // Resolve dependencies and call mutator
  const builtDeps = deps.map(dep => result[dep].bean);
  fn(...builtDeps);
  
  return result;
}

/**
 * Applies all mutators for a specific bean
 * @param {object} cont - The container state
 * @param {string} key - The bean key
 * @returns {object} The updated container state
 */
function applyMutatorsForKey(cont, key) {
  const mutators = cont[key].mutators || [];
  let result = cont;
  
  for (const mutator of mutators) {
    result = applyMutator(result, mutator);
  }
  
  return result;
}

/**
 * Applies all mutators in the container
 * @param {object} cont - The container state
 * @returns {object} The updated container state
 */
function applyMutators(cont) {
  let result = cont;
  
  for (const key of Object.keys(cont)) {
    result = applyMutatorsForKey(result, key);
  }
  
  return result;
}

/**
 * Builds all beans in the container
 * @param {object} cont - The container definition
 * @returns {object} The container with all beans built
 */
function buildBeansInContainer(cont) {
  let result = cont;
  
  // Build all beans
  for (const key of Object.keys(cont)) {
    result = ensureBeanBuilt(result, key);
  }
  
  // Apply all mutators
  result = applyMutators(result);
  
  return result;
}

/**
 * Creates a container from a definition.
 * 
 * Given a container definition (object mapping keys to bean definitions),
 * returns an object mapping keys to constructed beans.
 * 
 * Detects circular dependencies and missing bean definitions.
 * 
 * @param {object} container - The container definition
 * @returns {object} An object mapping bean keys to their constructed instances
 */
export function create(container) {
  validateContainer(container);
  
  const built = buildBeansInContainer(container);
  
  // Extract just the beans from the container state
  const result = {};
  for (const [key, value] of Object.entries(built)) {
    result[key] = value.bean;
  }
  
  return result;
}
