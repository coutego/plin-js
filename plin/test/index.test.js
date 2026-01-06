import { describe, it, expect, vi } from 'vitest';
import { 
  plugin, 
  loadPlugins, 
  collectLast, 
  collectAll, 
  collectData,
  DEFINITIONS 
} from '../src/index.js';

describe('plin', () => {
  describe('basic plugin functionality', () => {
    it('should load a minimal plugin', () => {
      const p = plugin({ id: 'test-plugin' });
      const container = loadPlugins([p]);
      
      expect(container).toBeDefined();
    });

    it('should auto-generate plugin id if not provided', () => {
      const p = plugin({});
      expect(p.id).toBeDefined();
      expect(typeof p.id).toBe('string');
    });

    it('should load plugins with beans', () => {
      const p = plugin({
        id: 'test-plugin',
        beans: {
          myValue: 42,
          myString: 'hello'
        }
      });
      const container = loadPlugins([p]);
      
      expect(container.myValue).toBe(42);
      expect(container.myString).toBe('hello');
    });

    it('should handle bean dependencies', () => {
      const p = plugin({
        id: 'test-plugin',
        beans: {
          a: 1,
          b: 2,
          sum: [(x, y) => x + y, '@a', '@b']
        }
      });
      const container = loadPlugins([p]);
      
      expect(container.sum).toBe(3);
    });
  });

  describe('multiple plugins', () => {
    it('should merge beans from multiple plugins', () => {
      const p1 = plugin({
        id: 'plugin1',
        beans: { a: 1 }
      });
      const p2 = plugin({
        id: 'plugin2',
        beans: { b: 2 }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.a).toBe(1);
      expect(container.b).toBe(2);
    });

    it('should allow later plugins to override beans', () => {
      const p1 = plugin({
        id: 'plugin1',
        beans: { value: 1 }
      });
      const p2 = plugin({
        id: 'plugin2',
        beans: { value: 2 }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.value).toBe(2);
    });

    it('should handle cross-plugin dependencies', () => {
      const p1 = plugin({
        id: 'plugin1',
        beans: { base: 10 }
      });
      const p2 = plugin({
        id: 'plugin2',
        beans: { doubled: [(x) => x * 2, '@base'] }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.base).toBe(10);
      expect(container.doubled).toBe(20);
    });
  });

  describe('extensions', () => {
    it('should support custom extensions with collectLast', () => {
      const p1 = plugin({
        id: 'plugin1',
        extensions: [
          {
            key: 'config',
            doc: 'Configuration value',
            handler: collectLast('configBean')
          }
        ],
        config: { theme: 'dark' }
      });
      const p2 = plugin({
        id: 'plugin2',
        config: { theme: 'light' }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.configBean).toEqual({ theme: 'light' });
    });

    it('should support custom extensions with collectAll', () => {
      const p1 = plugin({
        id: 'plugin1',
        extensions: [
          {
            key: 'menuItems',
            doc: 'Menu items registry',
            handler: collectAll('allMenuItems')
          }
        ],
        menuItems: [{ label: 'Home', path: '/' }]
      });
      const p2 = plugin({
        id: 'plugin2',
        menuItems: [{ label: 'About', path: '/about' }]
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.allMenuItems).toEqual([
        { label: 'Home', path: '/' },
        { label: 'About', path: '/about' }
      ]);
    });

    it('should support custom extensions with collectData', () => {
      const p1 = plugin({
        id: 'plugin1',
        extensions: [
          {
            key: 'routes',
            doc: 'Route definitions',
            handler: collectData('allRoutes')
          }
        ],
        routes: ['/home', '/about']
      });
      const p2 = plugin({
        id: 'plugin2',
        routes: ['/contact']
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.allRoutes).toEqual(['/home', '/about', '/contact']);
    });

    it('should support contributions syntax', () => {
      const p1 = plugin({
        id: 'plugin1',
        extensions: [
          {
            key: 'items',
            doc: 'Items registry',
            handler: collectData('allItems')
          }
        ],
        contributions: {
          items: ['item1']
        }
      });
      const p2 = plugin({
        id: 'plugin2',
        contributions: {
          items: ['item2']
        }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.allItems).toEqual(['item1', 'item2']);
    });
  });

  describe('bean redefinitions', () => {
    it('should wrap existing beans with bean-redefs', () => {
      const original = () => 'original';
      const wrapper = (origFn) => () => `wrapped:${origFn()}`;
      
      const p1 = plugin({
        id: 'plugin1',
        beans: {
          // Use ['=', fn] to store the function itself, not call it
          myBean: ['=', original]
        }
      });
      const p2 = plugin({
        id: 'plugin2',
        'bean-redefs': {
          myBean: [wrapper, 'orig']
        }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.myBean()).toBe('wrapped:original');
    });

    it('should support custom placeholder', () => {
      const original = () => 'original';
      const wrapper = (origFn) => () => `wrapped:${origFn()}`;
      
      const p1 = plugin({
        id: 'plugin1',
        beans: {
          myBean: ['=', original]
        }
      });
      const p2 = plugin({
        id: 'plugin2',
        'bean-redefs': {
          myBean: {
            spec: [wrapper, 'originalBean'],
            placeholder: 'originalBean'
          }
        }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.myBean()).toBe('wrapped:original');
    });

    it('should support chained redefinitions', () => {
      const original = () => 'original';
      const wrap1 = (origFn) => () => `wrap1:${origFn()}`;
      const wrap2 = (origFn) => () => `wrap2:${origFn()}`;
      
      const p1 = plugin({
        id: 'plugin1',
        beans: { myBean: ['=', original] }
      });
      const p2 = plugin({
        id: 'plugin2',
        'bean-redefs': { myBean: [wrap1, 'orig'] }
      });
      const p3 = plugin({
        id: 'plugin3',
        'bean-redefs': { myBean: [wrap2, 'orig'] }
      });
      const container = loadPlugins([p1, p2, p3]);
      
      expect(container.myBean()).toBe('wrap2:wrap1:original');
    });

    it('should support bean-redefs in contributions', () => {
      const original = () => 'original';
      const wrapper = (origFn) => () => `wrapped:${origFn()}`;
      
      const p1 = plugin({
        id: 'plugin1',
        beans: { myBean: ['=', original] }
      });
      const p2 = plugin({
        id: 'plugin2',
        contributions: {
          'bean-redefs': {
            myBean: [wrapper, 'orig']
          }
        }
      });
      const container = loadPlugins([p1, p2]);
      
      expect(container.myBean()).toBe('wrapped:original');
    });

    it('should warn but not crash when redefining non-existent bean', () => {
      const wrapper = (origFn) => () => `wrapped:${origFn()}`;
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const p1 = plugin({
        id: 'plugin1',
        'bean-redefs': {
          nonExistent: [wrapper, 'orig']
        }
      });
      const container = loadPlugins([p1]);
      
      expect(warnSpy).toHaveBeenCalled();
      expect(container.nonExistent).toBeUndefined();
      
      warnSpy.mockRestore();
    });
  });

  describe('definitions introspection', () => {
    it('should include DEFINITIONS in container', () => {
      const p = plugin({
        id: 'test-plugin',
        beans: { a: 1, b: 2 }
      });
      const container = loadPlugins([p]);
      
      expect(container[DEFINITIONS]).toBeDefined();
      expect(container[DEFINITIONS].a).toBeDefined();
      expect(container[DEFINITIONS].b).toBeDefined();
    });
  });

  describe('partial application', () => {
    it('should support partial application with ?', () => {
      const greet = (greeting, name) => `${greeting}, ${name}!`;
      
      const p = plugin({
        id: 'test-plugin',
        beans: {
          greeting: 'Hello',
          greet: [greet, '@greeting', '?']
        }
      });
      const container = loadPlugins([p]);
      
      expect(typeof container.greet).toBe('function');
      expect(container.greet('World')).toBe('Hello, World!');
    });
  });

  describe('complex scenarios', () => {
    it('should handle interface/implementation pattern', () => {
      // Interface plugin defines the contract
      const interfacePlugin = plugin({
        id: 'i-service',
        beans: {
          'i-service/api': ['=', { 
            getData: () => 'default' 
          }]
        }
      });
      
      // Implementation plugin overrides
      const implPlugin = plugin({
        id: 'p-service-impl',
        deps: [interfacePlugin],
        beans: {
          'i-service/api': ['=', {
            getData: () => 'real data'
          }]
        }
      });
      
      // Consumer uses the interface
      const consumerPlugin = plugin({
        id: 'consumer',
        deps: [interfacePlugin],
        beans: {
          result: [(api) => api.getData(), '@i-service/api']
        }
      });
      
      const container = loadPlugins([interfacePlugin, implPlugin, consumerPlugin]);
      
      expect(container.result).toBe('real data');
    });

    it('should handle diamond dependencies', () => {
      const base = plugin({
        id: 'base',
        beans: { value: 1 }
      });
      const left = plugin({
        id: 'left',
        deps: [base],
        beans: { leftValue: [(v) => v + 10, '@value'] }
      });
      const right = plugin({
        id: 'right',
        deps: [base],
        beans: { rightValue: [(v) => v + 100, '@value'] }
      });
      const top = plugin({
        id: 'top',
        deps: [left, right],
        beans: { 
          combined: [(l, r) => l + r, '@leftValue', '@rightValue'] 
        }
      });
      
      const container = loadPlugins([base, left, right, top]);
      
      expect(container.value).toBe(1);
      expect(container.leftValue).toBe(11);
      expect(container.rightValue).toBe(101);
      expect(container.combined).toBe(112);
    });
  });
});
