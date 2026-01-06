import { describe, it, expect } from 'vitest';
import { create } from '../src/container.js';

describe('container', () => {
  describe('simple tests', () => {
    it('should create a single bean', () => {
      const cons = () => 1;
      const ci = { one: { constructor: [cons] } };
      const cs = create(ci);
      
      expect(cs.one).toBe(1);
    });

    it('should create two independent beans', () => {
      const f1 = () => 1;
      const f2 = () => 2;
      const ci = {
        one: { constructor: [f1] },
        two: { constructor: [f2] }
      };
      const cs = create(ci);
      
      expect(cs.one).toBe(1);
      expect(cs.two).toBe(2);
    });

    it('should create two dependent beans', () => {
      const f1 = () => 1;
      const f2 = (x) => x;
      const ci = {
        one: { constructor: [f1] },
        two: { constructor: [f2, 'one'] }
      };
      const cs = create(ci);
      
      expect(cs.one).toBe(1);
      expect(cs.two).toBe(1);
    });

    it('should create two dependent beans in inverse order', () => {
      const f1 = () => 1;
      const f2 = (x) => x;
      const ci = {
        two: { constructor: [f2, 'one'] },
        one: { constructor: [f1] }
      };
      const cs = create(ci);
      
      expect(cs.one).toBe(1);
      expect(cs.two).toBe(1);
    });
  });

  describe('vectors/arrays', () => {
    it('should handle array constructor', () => {
      const ci = {
        one: { constructor: [(...args) => args, 'two'] },
        two: { constructor: [() => 2] }
      };
      const cs = create(ci);
      
      expect(cs.one).toEqual([2]);
    });
  });

  describe('circular dependencies', () => {
    it('should detect circular dependencies', () => {
      const ci = {
        a: { constructor: [(x) => x, 'b'] },
        b: { constructor: [(x) => x, 'c'] },
        c: { constructor: [(x) => x, 'a'] }
      };
      
      expect(() => create(ci)).toThrow(/[Cc]ircular/);
    });
  });

  describe('bean not defined', () => {
    it('should throw when a dependency is not defined', () => {
      const ci = {
        a: { constructor: [(x) => x, 'b'] }
      };
      
      expect(() => create(ci)).toThrow(/[Nn]o definition found for bean "b"/);
    });
  });

  describe('mutators', () => {
    it('should call mutators', () => {
      const ci = {
        b1: { constructor: [() => 1] },
        b2: {
          constructor: [() => ({ value: 2 })],
          mutators: [[(a, v) => { a.value = v; }, 'b2', 'b1']]
        }
      };
      const res = create(ci);
      
      expect(res.b1).toBe(1);
      expect(res.b2.value).toBe(1);
    });

    it('should support mutual dependency through setter injection', () => {
      const fa = () => ({ message: 'Hi', fromB: { value: 'Mutable' } });
      const fas = (a, b) => { a.fromB.value = b.computed; };
      const fb = (a) => ({
        message: a.message,
        computed: `B: ${a.message}`
      });
      
      const ci = {
        a: {
          constructor: [fa],
          mutators: [[fas, 'a', 'b']]
        },
        b: { constructor: [fb, 'a'] }
      };
      const cs = create(ci);
      
      expect(cs.a.fromB.value).toBe('B: Hi');
    });
  });

  describe('validation', () => {
    it('should reject non-object container', () => {
      expect(() => create(null)).toThrow(/[Ii]nvalid container/);
      expect(() => create([])).toThrow(/[Ii]nvalid container/);
      expect(() => create('string')).toThrow(/[Ii]nvalid container/);
    });

    it('should reject bean without constructor array', () => {
      expect(() => create({ a: {} })).toThrow(/constructor must be an array/);
      expect(() => create({ a: { constructor: 'not array' } })).toThrow(/constructor must be an array/);
    });

    it('should reject bean with empty constructor', () => {
      expect(() => create({ a: { constructor: [] } })).toThrow(/must have at least a function/);
    });

    it('should reject bean with non-function as first constructor element', () => {
      expect(() => create({ a: { constructor: ['not a function'] } })).toThrow(/must be a function/);
    });

    it('should reject invalid mutators', () => {
      expect(() => create({
        a: { constructor: [() => 1], mutators: 'not array' }
      })).toThrow(/mutators must be an array/);
      
      expect(() => create({
        a: { constructor: [() => 1], mutators: ['not array'] }
      })).toThrow(/mutator 0 must be an array/);
      
      expect(() => create({
        a: { constructor: [() => 1], mutators: [[]] }
      })).toThrow(/mutator 0 must start with a function/);
    });
  });

  describe('complex scenarios', () => {
    it('should handle diamond dependencies', () => {
      const ci = {
        a: { constructor: [() => 1] },
        b: { constructor: [(a) => a + 10, 'a'] },
        c: { constructor: [(a) => a + 100, 'a'] },
        d: { constructor: [(b, c) => b + c, 'b', 'c'] }
      };
      const cs = create(ci);
      
      expect(cs.a).toBe(1);
      expect(cs.b).toBe(11);
      expect(cs.c).toBe(101);
      expect(cs.d).toBe(112);
    });

    it('should handle function beans', () => {
      const ci = {
        multiplier: { constructor: [() => 2] },
        multiply: { constructor: [(m) => (x) => x * m, 'multiplier'] }
      };
      const cs = create(ci);
      
      expect(cs.multiplier).toBe(2);
      expect(cs.multiply(5)).toBe(10);
    });

    it('should handle deeply nested dependencies', () => {
      const ci = {
        a: { constructor: [() => 1] },
        b: { constructor: [(x) => x + 1, 'a'] },
        c: { constructor: [(x) => x + 1, 'b'] },
        d: { constructor: [(x) => x + 1, 'c'] },
        e: { constructor: [(x) => x + 1, 'd'] }
      };
      const cs = create(ci);
      
      expect(cs.e).toBe(5);
    });
  });
});
