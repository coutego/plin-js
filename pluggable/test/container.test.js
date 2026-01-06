import { describe, it, expect } from 'vitest';
import { loadPlugins, processPluginDeps } from '../src/container.js';

describe('basic plugin functionality', () => {
  it('minimal plugin is loaded', () => {
    const p = { id: 'plugin1' };
    const db = loadPlugins([p]);
    expect(db).toEqual({});
  });

  it('plugin without id throws exception', () => {
    const p = { noId: 'foo' };
    expect(() => loadPlugins([p])).toThrow();
  });
});

describe('dependency management', () => {
  it('duplicate ids are detected', () => {
    const p1 = { id: 'p1' };
    const p2 = { id: 'p1', foo: 'bar' };
    expect(() => loadPlugins([p1, p2])).toThrow(/Duplicate plugin id/);
  });

  it('circular dependencies are detected', () => {
    const p1Base = { id: 'p1' };
    const p3 = { id: 'p3', deps: [p1Base] };
    const p2 = { id: 'p2', deps: [p3] };
    const p1 = { id: 'p1', deps: [p2] };
    expect(() => processPluginDeps([p1, p2, p3])).toThrow(/Cyclic dependencies/);
  });

  it('plugin dependencies are taken into account', () => {
    const p1 = { id: 'p1' };
    const p2 = { id: 'p2', deps: [p1] };
    const p3 = { id: 'p3', deps: [p2] };

    const getIds = (plugins) => plugins.map(p => p.id);

    expect(getIds(processPluginDeps([p1, p2, p3]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p1, p3, p2]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p2, p1, p3]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p2, p3, p1]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p3, p2, p1]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p3, p1, p2]))).toEqual(['p1', 'p2', 'p3']);
  });

  it('plugin dependencies and plugin order are taken into account', () => {
    const p1 = { id: 'p1' };
    const p2 = { id: 'p2', deps: [p1] };
    const p3 = { id: 'p3', deps: [p1] };
    const p4 = { id: 'p4', deps: [p2] };
    const p5 = { id: 'p5', deps: [p2, p4] };
    const p6 = { id: 'p6', deps: [p1] };

    const getIds = (plugins) => plugins.map(p => p.id);

    expect(getIds(processPluginDeps([p1, p2, p3]))).toEqual(['p1', 'p2', 'p3']);
    expect(getIds(processPluginDeps([p1, p3, p2]))).toEqual(['p1', 'p3', 'p2']);
    expect(getIds(processPluginDeps([p4, p2, p1, p3]))).toEqual(['p1', 'p2', 'p4', 'p3']);
    expect(getIds(processPluginDeps([p6, p5, p3, p1, p3]))).toEqual(['p1', 'p6', 'p2', 'p4', 'p5', 'p3']);
  });
});

describe('loaders', () => {
  it('loaders are invoked', () => {
    const p1Loader = (db, plugins) => ({ ...db, p1: (db.p1 || 0) + 1 });
    const p2Loader = (db, plugins) => ({ ...db, p2: (db.p2 || 0) + 1 });
    const p1 = { id: 'p1', loader: p1Loader };
    const p2 = { id: 'p2', loader: p2Loader };
    const db = loadPlugins([p1, p2], {});

    expect(db.p1).toBe(1);
    expect(db.p2).toBe(1);
  });

  it('loaders can process extensions', () => {
    const p1Loader = (db, plugins) => {
      const foo = plugins.reduce((acc, p) => {
        return p.foo !== undefined ? acc + p.foo : acc;
      }, 0);
      return { ...db, fooAcc: foo };
    };

    const p2Loader = (db, plugins) => {
      const bar = plugins.reduce((acc, p) => {
        return p.bar !== undefined ? acc + p.bar : acc;
      }, 0);
      return { ...db, barAcc: bar };
    };

    const p1 = { id: 'p1', loader: p1Loader, foo: 1, bar: 1 };
    const p2 = { id: 'p2', loader: p2Loader, foo: 2, bar: 2 };
    const db = loadPlugins([p1, p2], {});

    expect(db.fooAcc).toBe(3);
    expect(db.barAcc).toBe(2);
  });
});
