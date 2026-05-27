/** 检查值是否为普通对象。 */
export declare function isPlainObject(value: unknown): value is Record<string, unknown>;
/** 深度合并两个对象（用于 headers / 简单配置的浅层合并）。 */
export declare function mergeConfig<T extends Record<string, unknown>>(defaults: T, overrides?: Partial<T>): T;
/** 根据 method + url + params + data 生成确定性的请求键。 */
export declare function generateRequestKey(method: string, url: string, params?: unknown, data?: unknown): string;
/** 休眠指定的毫秒数。用于重试延迟。 */
export declare function sleep(ms: number): Promise<void>;
/** 根据 baseUrl 和 path 构建完整的 URL。 */
export declare function buildUrl(baseUrl: string, path: string): string;
//# sourceMappingURL=utils.d.ts.map