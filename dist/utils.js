// ── 工具函数 ──
/** 检查值是否为普通对象。 */
export function isPlainObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]';
}
/** 深度合并两个对象（用于 headers / 简单配置的浅层合并）。 */
export function mergeConfig(defaults, overrides) {
    if (!overrides)
        return { ...defaults };
    const result = { ...defaults };
    for (const key of Object.keys(overrides)) {
        const dv = defaults[key];
        const ov = overrides[key];
        if (ov !== undefined) {
            if (isPlainObject(dv) && isPlainObject(ov)) {
                result[key] = mergeConfig(dv, ov);
            }
            else {
                result[key] = ov;
            }
        }
    }
    return result;
}
/** 根据 method + url + params + data 生成确定性的请求键。 */
export function generateRequestKey(method, url, params, data) {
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
export function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/** 根据 baseUrl 和 path 构建完整的 URL。 */
export function buildUrl(baseUrl, path) {
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }
    const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${cleanPath}`;
}
//# sourceMappingURL=utils.js.map