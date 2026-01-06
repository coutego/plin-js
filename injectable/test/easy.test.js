import { describe, it, expect } from 'vitest';
import { createContainer, compileContainerSpec } from '../src/index.js';

describe('easy', () => {
  describe('simple values', () => {
    it('should handle number values', () => {
      const config = { a: 1, b: 2 };
      const container = createContainer(config);
      
      expect(container.a).toBe(1);
      expect(container.b).toBe(2);
    });

    it('should handle string values as literals', () => {
      const config = { 
        a: 'hello',
        b: 'world'
      };
      const container = createContainer(config);
      
      expect(container.a).toBe('hello');
      expect(container.b).toBe('world');
    });

    it('should handle boolean values', () => {
      const config = { a: true, b: false };
      const container = createContainer(config);
      
      expect(container.a).toBe(true);
      expect(container.b).toBe(false);
    });

    it('should handle null values', () => {
      const config = { a: null };
      const container = createContainer(config);
      
      expect(container.a).toBe(null);
    });

    it('should handle object values', () => {
      const obj = { foo: 'bar' };
      const config = { a: obj };
      const container = createContainer(config);
      
      expect(container.a).toBe(obj);
    });
  });

  describe('aliases with @', () => {
    it('should handle @ prefix as alias to another bean', () => {
      const config = { 
        a: 1,
        b: '@a'  // alias to a
      };
      const container = createContainer(config);
      
      expect(container.a).toBe(1);
      expect(container.b).toBe(1);
    });

    it('should handle chained aliases', () => {
      const config = { 
        a: 1,
        b: '@a',
        c: '@b'
      };
      const container = createContainer(config);
      
      expect(container.a).toBe(1);
      expect(container.b).toBe(1);
      expect(container.c).toBe(1);
    });
  });

  describe('array shorthand', () => {
    it('should handle function with no dependencies', () => {
      const config = { a: [() => 42] };
      const container = createContainer(config);
      
      expect(container.a).toBe(42);
    });

    it('should handle function with bean dependencies using @', () => {
      const config = {
        a: 1,
        b: 2,
        sum: [(x, y) => x + y, '@a', '@b']
      };
      const container = createContainer(config);
      
      expect(container.sum).toBe(3);
    });

    it('should handle function with literal and bean dependencies', () => {
      const config = {
        a: 1,
        result: [(x, y) => x + y, '@a', 10]
      };
      const container = createContainer(config);
      
      expect(container.result).toBe(11);
    });

    it('should handle function with string literals (no @ prefix)', () => {
      const config = {
        greeting: [(g, n) => `${g}, ${n}!`, 'Hello', 'World']
      };
      const container = createContainer(config);
      
      expect(container.greeting).toBe('Hello, World!');
    });

    it('should handle mixed bean refs and string literals', () => {
      const config = {
        name: 'World',
        greeting: [(g, n) => `${g}, ${n}!`, 'Hello', '@name']
      };
      const container = createContainer(config);
      
      expect(container.greeting).toBe('Hello, World!');
    });
  });

  describe('literal values with =', () => {
    it('should handle literal marker for values', () => {
      const config = {
        a: ['=', 'some value']
      };
      const container = createContainer(config);
      
      expect(container.a).toBe('some value');
    });

    it('should handle literal array', () => {
      const arr = [1, 2, 3];
      const config = {
        a: ['=', arr]
      };
      const container = createContainer(config);
      
      expect(container.a).toBe(arr);
    });

    it('should handle literal string in array spec', () => {
      const config = {
        a: 1,
        result: [(x, y) => `${x}-${y}`, '@a', ['=', 'literal']]
      };
      const container = createContainer(config);
      
      expect(container.result).toBe('1-literal');
    });

    it('should handle literal that looks like bean ref', () => {
      const config = {
        a: ['=', '@notARef']
      };
      const container = createContainer(config);
      
      expect(container.a).toBe('@notARef');
    });
  });

  describe('partial application with ?', () => {
    it('should create partial function with single placeholder', () => {
      const greet = (greeting, name) => `${greeting}, ${name}!`;
      const config = {
        greeting: 'Hello',
        greet: [greet, '@greeting', '?']
      };
      const container = createContainer(config);
      
      expect(typeof container.greet).toBe('function');
      expect(container.greet('World')).toBe('Hello, World!');
    });

    it('should create partial function with multiple placeholders', () => {
      const format = (a, b, c) => `${a}-${b}-${c}`;
      const config = {
        middle: 'X',
        format: [format, '?', '@middle', '?']
      };
      const container = createContainer(config);
      
      expect(typeof container.format).toBe('function');
      expect(container.format('A', 'B')).toBe('A-X-B');
    });

    it('should handle placeholder with no bean refs', () => {
      const double = (x) => x * 2;
      const config = {
        double: [double, '?']
      };
      const container = createContainer(config);
      
      expect(typeof container.double).toBe('function');
      expect(container.double(5)).toBe(10);
    });

    it('should handle placeholder with string literals', () => {
      const format = (a, b, c) => `${a}-${b}-${c}`;
      const config = {
        format: [format, '?', 'LITERAL', '?']
      };
      const container = createContainer(config);
      
      expect(typeof container.format).toBe('function');
      expect(container.format('A', 'B')).toBe('A-LITERAL-B');
    });

    it('should handle complex partial application', () => {
      const fn = (a, b, c, d) => a + b + c + d;
      const config = {
        x: 1,
        y: 2,
        partial: [fn, '@x', '?', '@y', '?']
      };
      const container = createContainer(config);
      
      expect(container.partial(10, 20)).toBe(1 + 10 + 2 + 20);
    });
  });

  describe('full bean definitions', () => {
    it('should pass through full bean definitions', () => {
      const config = {
        a: { constructor: [() => 1] }
      };
      const container = createContainer(config);
      
      expect(container.a).toBe(1);
    });

    it('should pass through bean definitions with mutators', () => {
      const config = {
        a: 1,
        b: {
          constructor: [() => ({ value: 0 })],
          mutators: [[(obj, val) => { obj.value = val; }, 'b', 'a']]
        }
      };
      const container = createContainer(config);
      
      expect(container.b.value).toBe(1);
    });
  });

  describe('integration tests', () => {
    it('should handle the README example', () => {
      const createDbConn = (user, pass) => ({ user, pass, connected: true });
      const allProducts = (conn, query) => `Products for ${query} via ${conn.user}`;
      
      const config = {
        dbUser: 'john-doe',
        dbPass: 'hunter2',
        dbConn: [createDbConn, '@dbUser', '@dbPass'],
        allProducts: [allProducts, '@dbConn', '?']
      };
      const container = createContainer(config);
      
      expect(container.dbConn.user).toBe('john-doe');
      expect(container.dbConn.connected).toBe(true);
      expect(container.allProducts('electronics')).toBe('Products for electronics via john-doe');
    });

    it('should handle function beans referencing other function beans', () => {
      const config = {
        dashJoin: [(a, b) => `${a}-${b}`, '?', '?'],
        a: 1,
        b: 2,
        result: [(fn, x, y) => fn(x, y), '@dashJoin', '@a', '@b']
      };
      const container = createContainer(config);
      
      expect(container.result).toBe('1-2');
    });

    it('should match Clojure easy-basic-test', () => {
      const config = {
        a: [(x, y) => x + y, '@b', '@c'],
        b: 1,
        c: 2
      };
      const container = createContainer(config);
      
      expect(container.a).toBe(3);
    });

    it('should allow overriding config values', () => {
      const baseConfig = {
        a: [(x, y) => x + y, '@b', '@c'],
        b: 1,
        c: 2
      };
      const override = { c: 5 };
      const config = { ...baseConfig, ...override };
      const container = createContainer(config);
      
      expect(container.a).toBe(6);
    });
  });

  describe('validation', () => {
    it('should reject non-object config', () => {
      expect(() => compileContainerSpec(null)).toThrow();
      expect(() => compileContainerSpec([])).toThrow();
      expect(() => compileContainerSpec('string')).toThrow();
    });

    it('should throw for undefined bean reference', () => {
      const config = {
        a: '@nonexistent'
      };
      expect(() => createContainer(config)).toThrow(/[Nn]o definition found for bean/);
    });

    it('should throw for undefined bean reference in array', () => {
      const config = {
        a: [(x) => x, '@nonexistent']
      };
      expect(() => createContainer(config)).toThrow(/[Nn]o definition found for bean/);
    });
  });
});
