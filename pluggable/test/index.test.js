import { describe, it, expect } from 'vitest';
import { loadPlugins, plugin } from '../src/index.js';

describe('basic plugin functionality', () => {
  it('minimal plugin is loaded', () => {
    const p = plugin({ id: 'plugin1' });
    const db = loadPlugins([p]);
    expect(db).toEqual({});
  });

  it('plugin without id throws exception', () => {
    const p = { noId: 'foo' };
    expect(() => loadPlugins([p])).toThrow();
  });
});

describe('extensions', () => {
  it('basic extensions work', () => {
    const h1 = (db, extVals) => ({ ...db, test: extVals });
    const h2 = (db, extVals) => ({ ...db, h2: (extVals || [])[0] });

    const p1 = plugin({
      id: 'p1',
      extensions: [
        {
          key: 'test',
          handler: h1,
          doc: "This extension loads keys 'test' and puts them on a list",
          validate: (val) => typeof val === 'string' ? null : 'must be a string'
        }
      ],
      test: 'Tp1',
      h2: 'p1'
    });

    const p2 = plugin({
      id: 'p2',
      extensions: [
        {
          key: 'h2',
          handler: h2,
          doc: '...'
        }
      ],
      test: 'Tp2',
      h2: 'p2'
    });

    const p3 = plugin({
      id: 'p3',
      test: 'Tp3',
      h2: 'p3'
    });

    const res = loadPlugins([p1, p2, p3]);
    expect(res.test).toEqual(['Tp1', 'Tp2', 'Tp3']);
    expect(res.h2).toBe('p2');
  });

  it('validation is checked', () => {
    const h1 = (db, extVals) => ({ ...db, test: extVals });

    const p1 = plugin({
      id: 'p1',
      extensions: [
        {
          key: 'test',
          handler: h1,
          doc: "This extension loads keys 'test' and puts them on a list",
          validate: (val) => typeof val === 'string' ? null : 'must be a string'
        }
      ],
      test: 'Tp1'
    });

    const p2 = plugin({
      id: 'p2',
      test: 42
    });

    expect(() => loadPlugins([p1, p2])).toThrow();
  });

  it('nils are filtered out', () => {
    const h1 = (db, extVals) => ({ ...db, test: extVals });
    const h2 = (db, extVals) => ({ ...db, h2: (extVals || [])[0] });

    const p1 = plugin({
      id: 'p1',
      extensions: [
        {
          key: 'test',
          handler: h1,
          doc: '',
          validate: (val) => typeof val === 'string' ? null : 'must be a string'
        }
      ],
      h2: 'p1'
    });

    const p2 = plugin({
      id: 'p2',
      extensions: [
        {
          key: 'h2',
          handler: h2,
          doc: '...'
        }
      ],
      test: 'Tp2',
      h2: 'p2'
    });

    const p3 = plugin({
      id: 'p3',
      h2: 'p3'
    });

    const res = loadPlugins([p1, p2, p3]);
    expect(res.test).toEqual(['Tp2']);
    expect(res.h2).toBe('p2');
  });
});
