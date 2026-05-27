import type { AdapterRequestConfig, AdapterResponse, HttpAdapter } from '../adapters/types.js';
/** 请求拦截器的函数签名。 */
export type RequestInterceptor = (config: AdapterRequestConfig) => AdapterRequestConfig | Promise<AdapterRequestConfig>;
/** 响应拦截器的函数签名。 */
export type ResponseInterceptor<T = unknown> = (response: AdapterResponse<T>) => AdapterResponse<T> | Promise<AdapterResponse<T>>;
/** 错误拦截器的函数签名。 */
export type ErrorInterceptor = (error: Error, config: AdapterRequestConfig) => Error | Promise<Error>;
/** 重试退避策略。 */
export type RetryBackoff = 'fixed' | 'exponential';
/** 重试配置。 */
export interface RetryConfig {
    /** 最大重试次数（不包括原始请求）。 */
    maxRetries: number;
    /** 重试之间的基础延迟（毫秒）。 */
    retryDelay: number;
    /** 退避策略。默认：'exponential'。 */
    backoff?: RetryBackoff;
    /** 最大延迟上限（毫秒）。 */
    maxDelay?: number;
    /**
     * 返回 true 表示该错误可重试。
     * 默认：重试网络错误、超时错误和 5xx 状态码。
     */
    retryCondition?: (error: Error) => boolean;
}
/** 重复请求策略。 */
export type DuplicateStrategy = 'reuse' | 'cancel';
/** 重复请求配置。 */
export interface DedupConfig {
    /** 是否启用去重。默认：true。 */
    enabled?: boolean;
    /** 策略：'reuse'（共享同一个 promise）或 'cancel'（拒绝重复请求）。默认：'reuse'。 */
    strategy?: DuplicateStrategy;
    /** 自定义键生成器。默认：method + url + params + data。 */
    keyGenerator?: (config: AdapterRequestConfig) => string;
}
/** 核心层请求选项。 */
export interface RequestOptions extends AdapterRequestConfig {
    /** 为单个请求覆盖重试配置。 */
    retry?: Partial<RetryConfig>;
    /** 为单个请求覆盖去重配置。 */
    dedup?: Partial<DedupConfig>;
    /** 用于去重的自定义请求键。如未提供则自动生成。 */
    requestKey?: string;
    /** 优先级 – 值越小优先级越高。默认：0。 */
    priority?: number;
}
/** 核心层响应。 */
export interface CoreResponse<T = unknown> extends AdapterResponse<T> {
    /** 产生此响应的原始请求配置。 */
    config: AdapterRequestConfig;
    /** 此响应是否来自重复请求缓存。 */
    fromDedup?: boolean;
}
/** 用于构建 RequestCore 的配置。 */
export interface CoreConfig {
    /** 要使用的 HTTP 适配器。默认使用 FetchAdapter。 */
    adapter: HttpAdapter;
    /** 添加到所有请求前面的基础 URL。 */
    baseUrl?: string;
    /** 合并到每个请求的默认 headers。 */
    defaultHeaders?: Record<string, string>;
    /** 默认超时时间（毫秒）。 */
    timeout?: number;
    /** 全局重试配置。 */
    retry?: RetryConfig;
    /** 全局去重配置。 */
    dedup?: DedupConfig;
    /** 最大并发请求数。默认：Infinity。设为 1 表示串行。 */
    maxConcurrent?: number;
}
//# sourceMappingURL=types.d.ts.map