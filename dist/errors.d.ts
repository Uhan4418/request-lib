/** 所有 request-lib 错误的基类。 */
export declare class RequestLibError extends Error {
    readonly code: string;
    constructor(message: string, code: string);
}
/** 网络/传输层错误（fetch 失败、超时、DNS 等）。 */
export declare class NetworkError extends RequestLibError {
    readonly originalError?: Error | undefined;
    constructor(message: string, originalError?: Error | undefined);
}
/** HTTP 错误（状态码非 2xx）。 */
export declare class HttpError extends RequestLibError {
    readonly status: number;
    readonly statusText: string;
    readonly responseBody: unknown;
    constructor(status: number, statusText: string, responseBody: unknown);
}
/** 超时错误。 */
export declare class TimeoutError extends RequestLibError {
    readonly timeoutMs: number;
    constructor(timeoutMs: number, url: string);
}
/** 取消错误（AbortController）。 */
export declare class CancelError extends RequestLibError {
    constructor(url?: string);
}
/** 业务错误 — 当业务协议中响应 code 不为 0 时抛出。 */
export declare class BusinessError<T = unknown> extends RequestLibError {
    readonly bizCode: number;
    readonly bizMsg: string;
    readonly data: T;
    constructor(bizCode: number, bizMsg: string, data: T);
}
/** 重试耗尽错误 — 所有重试尝试失败后抛出。 */
export declare class RetryExhaustedError extends RequestLibError {
    readonly attempts: number;
    readonly lastError: Error;
    constructor(attempts: number, lastError: Error);
}
//# sourceMappingURL=errors.d.ts.map