/**
 * Injectable Easy Module
 * 
 * Provides a more ergonomic way to define container configurations.
 * 
 * Supported formats:
 * 
 * 1. Simple values: 
 *    { myBean: 42 }
 *    → { myBean: { constructor: [() => 42] } }
 * 
 * 2. Aliases (@ prefix references another bean):
 *    { myBean: '@otherBean' }
 *    → { myBean: { constructor: [identity, 'otherBean'] } }
 * 
 * 3. Array shorthand with @ for bean references:
 *    { myBean: [fn, '@dep1', '@dep2'] }
 *    → { myBean: { constructor: [fn, 'dep1', 'dep2'] } }
 *    Note: strings without @ are literals
 * 
 * 4. Literal values (explicit):
 *    { myBean: ['=', someValue] }
 *    → { myBean: { constructor: [() => someValue] } }
 * 
 * 5. Partial application with '?':
 *    { myBean: [fn, '@dep1', '?', '@dep2', '?'] }
 *    → creates a function that waits for the '?' arguments
 * 
 * 6. Full bean definition (passed through):
 *    { myBean: { constructor: [fn, 'dep'], mutators: [...] } }
 *    → { myBean: { constructor: [fn, 'dep'], mutators: [...] } }
 */

/**
 * Identity function - returns its argument unchanged
 * @param {*} x 
 * @returns {*}
 */
const identity = x => x;

/**
 * Checks if a value is a bean reference (string starting with @)
 * @param {*} val 
 * @returns {boolean}
 */
function isBeanRef(val) {
  return typeof val === 'string' && val.startsWith('@') && val.length > 1;
}

/**
 * Extracts the bean key from a bean reference
 * @param {string} ref - The bean reference (e.g., '@myBean')
 * @returns {string} The bean key (e.g., 'myBean')
 */
function extractBeanKey(ref) {
  return ref.slice(1);
}

/**
 * Checks if a value is a placeholder for partial application
 * @param {*} val 
 * @returns {boolean}
 */
function isPlaceholder(val) {
  return val === '?';
}

/**
 * Checks if a spec is a literal value marker
 * @param {*} spec 
 * @returns {boolean}
 */
function isLiteral(spec) {
  return Array.isArray(spec) && spec.length === 2 && spec[0] === '=';
}

/**
 * Checks if a spec is already a full bean definition
 * @param {*} spec 
 * @returns {boolean}
 */
function isFullBeanDef(spec) {
  return spec !== null && 
         typeof spec === 'object' && 
         !Array.isArray(spec) && 
         Array.isArray(spec.constructor);
}

/**
 * Checks if a spec is an array constructor spec
 * @param {*} spec 
 * @returns {boolean}
 */
function isArraySpec(spec) {
  return Array.isArray(spec) && spec.length > 0 && typeof spec[0] === 'function';
}

/**
 * Compiles an array spec that may contain '?' placeholders into a constructor.
 * 
 * If there are no '?' placeholders, returns the array as-is.
 * If there are '?' placeholders, wraps the function to return a partially applied function.
 * 
 * Bean references start with @, everything else is a literal.
 * 
 * @param {Array} spec - The array spec [fn, ...args]
 * @returns {Array} The compiled constructor array
 */
function compileArraySpec(spec) {
  const [fn, ...args] = spec;
  
  // Process args: identify bean refs, placeholders, and literals
  const processedArgs = args.map(arg => {
    if (Array.isArray(arg) && arg.length === 2 && arg[0] === '=') {
      // Literal marker: ['=', value] -> treat as literal
      return { type: 'literal', value: arg[1] };
    } else if (isPlaceholder(arg)) {
      return { type: 'placeholder', value: arg };
    } else if (isBeanRef(arg)) {
      // @ prefix = bean reference
      return { type: 'beanRef', value: extractBeanKey(arg) };
    } else {
      // Everything else is a literal
      return { type: 'literal', value: arg };
    }
  });
  
  // Find indices by type
  const placeholderIndices = [];
  const beanRefIndices = [];
  const literalIndices = [];
  
  processedArgs.forEach((arg, i) => {
    if (arg.type === 'placeholder') {
      placeholderIndices.push(i);
    } else if (arg.type === 'beanRef') {
      beanRefIndices.push(i);
    } else {
      literalIndices.push(i);
    }
  });
  
  // No placeholders - simple case
  if (placeholderIndices.length === 0) {
    // If no bean refs either, just call the function with literals
    if (beanRefIndices.length === 0) {
      const literalValues = processedArgs.map(a => a.value);
      return [() => fn(...literalValues)];
    }
    
    // Create wrapper that receives bean values and fills in literals
    const wrapper = (...beanValues) => {
      const finalArgs = new Array(processedArgs.length);
      
      // Fill in literal values
      literalIndices.forEach(i => {
        finalArgs[i] = processedArgs[i].value;
      });
      
      // Fill in bean values
      beanRefIndices.forEach((argIndex, beanIndex) => {
        finalArgs[argIndex] = beanValues[beanIndex];
      });
      
      return fn(...finalArgs);
    };
    
    // Return constructor with wrapper and bean ref keys
    const beanRefKeys = beanRefIndices.map(i => processedArgs[i].value);
    return [wrapper, ...beanRefKeys];
  }
  
  // Has placeholders - need to create a wrapper that returns a partial function
  // The wrapper receives the bean refs, and returns a function that takes the placeholder args
  
  // Extract bean ref keys in order
  const beanRefKeys = beanRefIndices.map(i => processedArgs[i].value);
  
  // Create wrapper function
  const wrapper = (...beanValues) => {
    // Returns a function that takes the placeholder arguments
    return (...placeholderValues) => {
      // Build the final arguments array
      const finalArgs = new Array(processedArgs.length);
      
      // Fill in literal values
      literalIndices.forEach(i => {
        finalArgs[i] = processedArgs[i].value;
      });
      
      // Fill in bean values
      beanRefIndices.forEach((argIndex, beanIndex) => {
        finalArgs[argIndex] = beanValues[beanIndex];
      });
      
      // Fill in placeholder values
      placeholderIndices.forEach((argIndex, placeholderIndex) => {
        finalArgs[argIndex] = placeholderValues[placeholderIndex];
      });
      
      return fn(...finalArgs);
    };
  };
  
  // Return constructor with wrapper and bean ref keys
  return [wrapper, ...beanRefKeys];
}

/**
 * Normalizes a single bean spec into the full bean definition format
 * @param {*} spec - The bean spec in any supported format
 * @returns {object} The normalized bean definition
 */
function normalizeBeanSpec(spec) {
  // Already a full bean definition
  if (isFullBeanDef(spec)) {
    return spec;
  }
  
  // Literal value: ['=', value]
  if (isLiteral(spec)) {
    const value = spec[1];
    return { constructor: [() => value] };
  }
  
  // Array spec: [fn, ...args]
  if (isArraySpec(spec)) {
    return { constructor: compileArraySpec(spec) };
  }
  
  // Bean reference alias: '@otherBean'
  if (isBeanRef(spec)) {
    return { constructor: [identity, extractBeanKey(spec)] };
  }
  
  // Simple value (number, boolean, null, object without constructor, string, etc.)
  return { constructor: [() => spec] };
}

/**
 * Compiles a container spec from the easy format to the core format
 * @param {object} spec - The container spec in easy format
 * @returns {object} The container spec in core format
 */
export function compileContainerSpec(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    throw new Error('Container spec must be an object');
  }
  
  const result = {};
  
  for (const [key, value] of Object.entries(spec)) {
    result[key] = normalizeBeanSpec(value);
  }
  
  return result;
}
