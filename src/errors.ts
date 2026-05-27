// ── 统一错误类 ──

/** 所有 request-lib 错误的基类。 */
export class RequestLibError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'RequestLibError';
  }
}

/** 网络/传输层错误（fetch 失败、超时、DNS 等）。 */
export class NetworkError extends RequestLibError {
  constructor(
    message: string,
    public readonly originalError?: Error,
  ) {
    super(message, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

/** HTTP 错误（状态码非 2xx）。 */
export class HttpError extends RequestLibError {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    public readonly responseBody: unknown,
  ) {
    super(`HTTP ${status}: ${statusText}`, 'HTTP_ERROR');
    this.name = 'HttpError';
  }
}

/** 超时错误。 */
export class TimeoutError extends RequestLibError {
  constructor(public readonly timeoutMs: number, url: string) {
    super(`Request to "${url}" timed out after ${timeoutMs}ms`, 'TIMEOUT_ERROR');
    this.name = 'TimeoutError';
  }
}

/** 取消错误（AbortController）。 */
export class CancelError extends RequestLibError {
  constructor(url?: string) {
    super(url ? `Request to "${url}" was cancelled` : 'Request was cancelled', 'CANCEL_ERROR');
    this.name = 'CancelError';
  }
}

/** 业务错误 — 当业务协议中响应 code 不为 0 时抛出。 */
export class BusinessError<T = unknown> extends RequestLibError {
  constructor(
    public readonly bizCode: number,
    public readonly bizMsg: string,
    public readonly data: T,
  ) {
    super(`[${bizCode}] ${bizMsg}`, 'BUSINESS_ERROR');
    this.name = 'BusinessError';
  }
}

/** 重试耗尽错误 — 所有重试尝试失败后抛出。 */
export class RetryExhaustedError extends RequestLibError {
  constructor(
    public readonly attempts: number,
    public readonly lastError: Error,
  ) {
    super(`Request failed after ${attempts} retry attempts`, 'RETRY_EXHAUSTED');
    this.name = 'RetryExhaustedError';
  }
}
