// ── 统一错误类 ──
/** 所有 request-lib 错误的基类。 */
export class RequestLibError extends Error {
    code;
    constructor(message, code) {
        super(message);
        this.code = code;
        this.name = 'RequestLibError';
    }
}
/** 网络/传输层错误（fetch 失败、超时、DNS 等）。 */
export class NetworkError extends RequestLibError {
    originalError;
    constructor(message, originalError) {
        super(message, 'NETWORK_ERROR');
        this.originalError = originalError;
        this.name = 'NetworkError';
    }
}
/** HTTP 错误（状态码非 2xx）。 */
export class HttpError extends RequestLibError {
    status;
    statusText;
    responseBody;
    constructor(status, statusText, responseBody) {
        super(`HTTP ${status}: ${statusText}`, 'HTTP_ERROR');
        this.status = status;
        this.statusText = statusText;
        this.responseBody = responseBody;
        this.name = 'HttpError';
    }
}
/** 超时错误。 */
export class TimeoutError extends RequestLibError {
    timeoutMs;
    constructor(timeoutMs, url) {
        super(`Request to "${url}" timed out after ${timeoutMs}ms`, 'TIMEOUT_ERROR');
        this.timeoutMs = timeoutMs;
        this.name = 'TimeoutError';
    }
}
/** 取消错误（AbortController）。 */
export class CancelError extends RequestLibError {
    constructor(url) {
        super(url ? `Request to "${url}" was cancelled` : 'Request was cancelled', 'CANCEL_ERROR');
        this.name = 'CancelError';
    }
}
/** 业务错误 — 当业务协议中响应 code 不为 0 时抛出。 */
export class BusinessError extends RequestLibError {
    bizCode;
    bizMsg;
    data;
    constructor(bizCode, bizMsg, data) {
        super(`[${bizCode}] ${bizMsg}`, 'BUSINESS_ERROR');
        this.bizCode = bizCode;
        this.bizMsg = bizMsg;
        this.data = data;
        this.name = 'BusinessError';
    }
}
/** 重试耗尽错误 — 所有重试尝试失败后抛出。 */
export class RetryExhaustedError extends RequestLibError {
    attempts;
    lastError;
    constructor(attempts, lastError) {
        super(`Request failed after ${attempts} retry attempts`, 'RETRY_EXHAUSTED');
        this.attempts = attempts;
        this.lastError = lastError;
        this.name = 'RetryExhaustedError';
    }
}
//# sourceMappingURL=errors.js.map