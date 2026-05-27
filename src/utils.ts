// ── 工具函数 ──

/** 检查值是否为普通对象。 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

/** 深度合并两个对象（用于 headers / 简单配置的浅层合并）。 */
export function mergeConfig<T extends Record<string, unknown>>(
  defaults: T,
  overrides?: Partial<T>,
): T {
  if (!overrides) return { ...defaults };
  const result = { ...defaults };
  for (const key of Object.keys(overrides) as (keyof T)[]) {
    const dv = defaults[key];
    const ov = overrides[key];
    if (ov !== undefined) {
      if (isPlainObject(dv) && isPlainObject(ov)) {
        (result as Record<string, unknown>)[key as string] = mergeConfig(
          dv as Record<string, unknown>,
          ov as Record<string, unknown>,
        );
      } else {
        result[key] = ov as T[keyof T];
      }
    }
  }
  return result;
}

/** 根据 method + url + params + data 生成确定性的请求键。 */
export function generateRequestKey(method: string, url: string, params?: unknown, data?: unknown): string {
  const normalized = `${method.toUpperCase()}:${url}`;
  const parts = [normalized];
  if (params !== undefined) {
    parts.push(JSON.stringify(params));
  }
  if (data !== undefined) {
    parts.push(JSON.stringify(data));
  }
  return parts.join('|');
}

/** 休眠指定的毫秒数。用于重试延迟。 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 根据 baseUrl 和 path 构建完整的 URL。 */
export function buildUrl(baseUrl: string, path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
