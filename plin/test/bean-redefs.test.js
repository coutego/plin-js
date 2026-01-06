import { describe, it, expect, vi } from 'vitest';
import { applyBeanRedefs } from '../src/bean-redefs.js';

describe('bean-redefs', () => {
  describe('basic structure', () => {
    it('should create renamed original and new definition', () => {
      const beans = {
        myBean: [() => 'original']
      };
      const redefs = [{
        myBean: [(orig) => () => `wrapped:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      // Should have the original key with new spec
      expect(result.myBean).toBeDefined();
      
      // Should have an ORIG key
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });
  });

  describe('placeholder replacement', () => {
    it('should replace placeholder with generated key prefixed with @', () => {
      const beans = {
        targetBean: [() => 'original']
      };
      const redefs = [{
        targetBean: [(orig, extra) => () => `wrap:${orig()}:${extra}`, 'orig', 'extra-arg']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
      
      // The new spec should reference the ORIG key with @ prefix
      const newSpec = result.targetBean;
      expect(newSpec).toContain(`@${origKeys[0]}`);
    });
  });

  describe('map syntax', () => {
    it('should support map syntax with spec key', () => {
      const beans = {
        beanA: [() => 'a']
      };
      const redefs = [{
        beanA: { spec: [(orig) => () => `wrapped:${orig()}`, 'orig'] }
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });

    it('should support custom placeholder', () => {
      const beans = {
        beanB: [() => 'b']
      };
      const redefs = [{
        beanB: { 
          spec: [(orig) => () => `wrapped:${orig()}`, 'originalBean'],
          placeholder: 'originalBean'
        }
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });

    it('should support nested constructor in map syntax', () => {
      const beans = {
        beanC: [() => 'c']
      };
      const redefs = [{
        beanC: { 
          spec: { constructor: [(orig) => () => `wrapped:${orig()}`, 'orig'] },
          placeholder: 'orig'
        }
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });
  });

  describe('missing original', () => {
    it('should warn when original bean does not exist', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const beans = {};
      const redefs = [{
        nonExistent: [(orig) => () => `wrapped:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      expect(warnSpy).toHaveBeenCalled();
      expect(result.nonExistent).toBeUndefined();
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(0);
      
      warnSpy.mockRestore();
    });
  });

  describe('multiple redefinitions', () => {
    it('should handle multiple beans redefined in one plugin', () => {
      const beans = {
        bean1: [() => '1'],
        bean2: [() => '2']
      };
      const redefs = [{
        bean1: [(orig) => () => `wrap1:${orig()}`, 'orig'],
        bean2: [(orig) => () => `wrap2:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(2);
    });

    it('should handle chained redefinitions', () => {
      const beans = {
        chainedBean: [() => 'original']
      };
      const redefs = [
        { chainedBean: [(orig) => () => `wrap1:${orig()}`, 'orig'] },
        { chainedBean: [(orig) => () => `wrap2:${orig()}`, 'orig'] }
      ];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(2);
    });
  });

  describe('preserves original definition', () => {
    it('should preserve original bean definition under ORIG key', () => {
      const originalFn = () => 'original';
      const beans = {
        complexBean: {
          constructor: [originalFn],
          mutators: [[(x) => x, 'complexBean']]
        }
      };
      const redefs = [{
        complexBean: [(orig) => () => `wrapped:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
      
      // Original definition should be preserved
      const origDef = result[origKeys[0]];
      expect(origDef.constructor).toBeDefined();
      expect(origDef.mutators).toBeDefined();
    });
  });

  describe('edge cases', () => {
    it('should handle empty redefs map', () => {
      const beans = { myBean: [() => 'original'] };
      const redefs = [{}];
      
      const result = applyBeanRedefs(beans, redefs);
      
      expect(result.myBean).toEqual(beans.myBean);
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(0);
    });

    it('should handle spec without placeholder', () => {
      const beans = { myBean: [() => 'original'] };
      const redefs = [{
        myBean: [(arg) => () => `replacement:${arg}`, 'some-arg']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      // Bean should be replaced
      expect(result.myBean).toBeDefined();
      // Original should still be preserved
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });

    it('should preserve other beans', () => {
      const beans = {
        beanToWrap: [() => 'wrap'],
        beanToKeep: [() => 'keep'],
        anotherBean: [() => 'another']
      };
      const redefs = [{
        beanToWrap: [(orig) => () => `wrapped:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      expect(result.beanToKeep).toEqual(beans.beanToKeep);
      expect(result.anotherBean).toEqual(beans.anotherBean);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });

    it('should handle null/undefined in redefs array', () => {
      const beans = { myBean: [() => 'original'] };
      const redefs = [null, undefined, { myBean: [(orig) => () => `wrapped:${orig()}`, 'orig'] }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
    });

    it('should handle triple chain', () => {
      const beans = { chained: [() => 'original'] };
      const redefs = [
        { chained: [(orig) => () => `wrap1:${orig()}`, 'orig'] },
        { chained: [(orig) => () => `wrap2:${orig()}`, 'orig'] },
        { chained: [(orig) => () => `wrap3:${orig()}`, 'orig'] }
      ];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(3);
    });
  });

  describe('ORIG key naming', () => {
    it('should include original bean name in ORIG key', () => {
      const beans = { mySpecialBean: [() => 'original'] };
      const redefs = [{
        mySpecialBean: [(orig) => () => `wrapped:${orig()}`, 'orig']
      }];
      
      const result = applyBeanRedefs(beans, redefs);
      
      const origKeys = Object.keys(result).filter(k => k.includes('-ORIG-'));
      expect(origKeys.length).toBe(1);
      expect(origKeys[0]).toContain('mySpecialBean');
    });
  });
});
