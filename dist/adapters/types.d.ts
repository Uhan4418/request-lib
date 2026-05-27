/** 支持的 HTTP 方法。 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
/** 传递给适配器的配置。平台无关。 */
export interface AdapterRequestConfig {
    url: string;
    method: HttpMethod;
    headers?: Record<string, string>;
    body?: unknown;
    /** 超时时间（毫秒）。 */
    timeout?: number;
    /** 用于取消的 AbortSignal。 */
    signal?: AbortSignal;
    /** 额外的适配器特定选项。 */
    [key: string]: unknown;
}
/** 每个适配器返回的标准化响应。 */
export interface AdapterResponse<T = unknown> {
    data: T;
    status: number;
    statusText: string;
    headers: Record<string, string>;
    /** 原始底层响应 – 特定于适配器。 */
    raw?: unknown;
}
/**
 * HttpAdapter 接口 – 每种传输方式都必须实现此接口。
 *
 * 这是 RequestCore 用于发送 HTTP 请求的契约。
 * 实现者：FetchAdapter、AxiosAdapter 或自定义适配器。
 */
export interface HttpAdapter {
    readonly name: string;
    request<T = unknown>(config: AdapterRequestConfig): Promise<AdapterResponse<T>>;
}
//# sourceMappingURL=types.d.ts.map