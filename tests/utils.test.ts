import { describe, it, expect } from 'vitest';
import {
  isPlainObject,
  mergeConfig,
  generateRequestKey,
  sleep,
  buildUrl,
} from '../src/utils.js';

describe('isPlainObject', () => {
  it('{} 返回 true', () => {
    expect(isPlainObject({})).toBe(true);
  });

  it('{ a: 1 } 返回 true', () => {
    expect(isPlainObject({ a: 1 })).toBe(true);
  });

  it('[] 返回 false', () => {
    expect(isPlainObject([])).toBe(false);
  });

  it('null 返回 false', () => {
    expect(isPlainObject(null)).toBe(false);
  });

  it('Date 返回 false', () => {
    expect(isPlainObject(new Date())).toBe(false);
  });

  it('class 实例在 toString 层面等同于普通对象', () => {
    class Foo {}
    // Object.prototype.toString.call(new Foo()) 返回 '[object Object]'
    // isPlainObject 不区分 class 实例和普通对象，这是有意为之
    expect(isPlainObject(new Foo())).toBe(true);
  });

  it('string 返回 false', () => {
    expect(isPlainObject('hello')).toBe(false);
  });
});

describe('mergeConfig', () => {
  it('没有 overrides 时返回 defaults 副本', () => {
    const defaults = { a: 1, b: 2 };
    const result = mergeConfig(defaults);
    expect(result).toEqual({ a: 1, b: 2 });
    expect(result).not.toBe(defaults);
  });

  it('覆盖基本值', () => {
    const result = mergeConfig({ a: 1, b: 2 }, { b: 3 });
    expect(result).toEqual({ a: 1, b: 3 });
  });

  it('忽略 undefined 值', () => {
    const result = mergeConfig({ a: 1, b: 2 }, { b: undefined });
    expect(result).toEqual({ a: 1, b: 2 });
  });

  it('深度合并嵌套对象', () => {
    const result = mergeConfig(
      { headers: { 'Content-Type': 'application/json', 'X-A': '1' } },
      { headers: { 'X-B': '2' } },
    );
    expect(result.headers).toEqual({
      'Content-Type': 'application/json',
      'X-A': '1',
      'X-B': '2',
    });
  });

  it('新增字段', () => {
    const result = mergeConfig({ a: 1 }, { b: 2 } as any);
    expect(result).toEqual({ a: 1, b: 2 });
  });

  it('不修改原 defaults 对象', () => {
    const defaults = { headers: { 'X-A': '1' } };
    mergeConfig(defaults, { headers: { 'X-B': '2' } });
    expect(defaults.headers).toEqual({ 'X-A': '1' });
  });
});

describe('generateRequestKey', () => {
  it('基于 method 和 url 生成 key', () => {
    const key = generateRequestKey('get', '/api/users');
    expect(key).toBe('GET:/api/users');
  });

  it('method 统一转大写', () => {
    const key = generateRequestKey('post', '/api/users');
    expect(key.startsWith('POST:')).toBe(true);
  });

  it('有 params 时拼接到 key 中', () => {
    const key = generateRequestKey('GET', '/api/users', { id: 1, name: 'tom' });
    expect(key).toContain('|');
    expect(key).toContain('{"id":1,"name":"tom"}');
  });

  it('相同内容生成相同 key', () => {
    const a = generateRequestKey('GET', '/api/users', { id: 1 });
    const b = generateRequestKey('GET', '/api/users', { id: 1 });
    expect(a).toBe(b);
  });

  it('params 键顺序不同会生成不同 key（JSON.stringify 保留插入顺序）', () => {
    const a = generateRequestKey('GET', '/api/users', { a: 1, b: 2 });
    const b = generateRequestKey('GET', '/api/users', { a: 1, b: 2 });
    const c = generateRequestKey('GET', '/api/users', { b: 2, a: 1 });
    // 相同顺序相同 key
    expect(a).toBe(b);
    // 不同顺序不同 key — JSON.stringify 保留键插入顺序
    expect(a).not.toBe(c);
  });

  it('同时有 params 和 data', () => {
    const key = generateRequestKey('POST', '/api/users', { page: 1 }, { name: 'tom' });
    expect(key).toContain('POST:/api/users');
    expect(key).toContain('{"page":1}');
    expect(key).toContain('{"name":"tom"}');
  });
});

describe('sleep', () => {
  it('返回 Promise', () => {
    const result = sleep(10);
    expect(result).toBeInstanceOf(Promise);
  });

  it('在指定时间后 resolve', async () => {
    const start = Date.now();
    await sleep(50);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(40); // 允许微小偏差
  });
});

describe('buildUrl', () => {
  it('path 以 http 开头直接返回 path', () => {
    const url = buildUrl('https://api.example.com', 'https://other.example.com/data');
    expect(url).toBe('https://other.example.com/data');
  });

  it('baseUrl 不以 / 结尾，path 不以 / 开头', () => {
    const url = buildUrl('https://api.example.com', 'users');
    expect(url).toBe('https://api.example.com/users');
  });

  it('baseUrl 以 / 结尾，path 不以 / 开头', () => {
    const url = buildUrl('https://api.example.com/', 'users');
    expect(url).toBe('https://api.example.com/users');
  });

  it('baseUrl 不以 / 结尾，path 以 / 开头', () => {
    const url = buildUrl('https://api.example.com', '/users');
    expect(url).toBe('https://api.example.com/users');
  });

  it('baseUrl 和 path 都有 /', () => {
    const url = buildUrl('https://api.example.com/', '/users');
    expect(url).toBe('https://api.example.com/users');
  });

  it('多级 path', () => {
    const url = buildUrl('https://api.example.com', '/v1/users/123');
    expect(url).toBe('https://api.example.com/v1/users/123');
  });

  it('http path 直接返回', () => {
    const url = buildUrl('https://api.example.com', 'http://cdn.example.com/img.png');
    expect(url).toBe('http://cdn.example.com/img.png');
  });
});
