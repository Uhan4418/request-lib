import { describe, it, expect } from 'vitest';
import {
  RequestLibError,
  NetworkError,
  HttpError,
  TimeoutError,
  CancelError,
  BusinessError,
  RetryExhaustedError,
} from '../src/errors.js';

describe('RequestLibError', () => {
  it('应该继承 Error', () => {
    const err = new RequestLibError('something broke', 'TEST_ERROR');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(RequestLibError);
  });

  it('应该设置 name、message 和 code', () => {
    const err = new RequestLibError('something broke', 'TEST_ERROR');
    expect(err.name).toBe('RequestLibError');
    expect(err.message).toBe('something broke');
    expect(err.code).toBe('TEST_ERROR');
  });
});

describe('NetworkError', () => {
  it('应该使用 NETWORK_ERROR 作为 code', () => {
    const err = new NetworkError('fetch failed');
    expect(err.code).toBe('NETWORK_ERROR');
    expect(err.name).toBe('NetworkError');
  });

  it('应该保存原始错误', () => {
    const cause = new Error('DNS error');
    const err = new NetworkError('fetch failed', cause);
    expect(err.originalError).toBe(cause);
  });

  it('originalError 可选', () => {
    const err = new NetworkError('fetch failed');
    expect(err.originalError).toBeUndefined();
  });

  it('应该继承 RequestLibError', () => {
    const err = new NetworkError('fetch failed');
    expect(err).toBeInstanceOf(RequestLibError);
  });
});

describe('HttpError', () => {
  it('应该使用 HTTP_ERROR 作为 code', () => {
    const err = new HttpError(404, 'Not Found', { error: 'missing' });
    expect(err.code).toBe('HTTP_ERROR');
    expect(err.name).toBe('HttpError');
  });

  it('应该保存 status、statusText 和 responseBody', () => {
    const body = { errors: ['invalid id'] };
    const err = new HttpError(422, 'Unprocessable Entity', body);
    expect(err.status).toBe(422);
    expect(err.statusText).toBe('Unprocessable Entity');
    expect(err.responseBody).toBe(body);
  });

  it('message 应包含 status 和 statusText', () => {
    const err = new HttpError(500, 'Internal Server Error', null);
    expect(err.message).toBe('HTTP 500: Internal Server Error');
  });

  it('应该继承 RequestLibError', () => {
    const err = new HttpError(400, 'Bad Request', null);
    expect(err).toBeInstanceOf(RequestLibError);
  });
});

describe('TimeoutError', () => {
  it('应该使用 TIMEOUT_ERROR 作为 code', () => {
    const err = new TimeoutError(5000, 'https://api.example.com/data');
    expect(err.code).toBe('TIMEOUT_ERROR');
    expect(err.name).toBe('TimeoutError');
  });

  it('应该保存 timeoutMs', () => {
    const err = new TimeoutError(5000, 'https://api.example.com/data');
    expect(err.timeoutMs).toBe(5000);
  });

  it('message 应包含 url 和超时时长', () => {
    const err = new TimeoutError(3000, 'https://api.example.com/data');
    expect(err.message).toContain('https://api.example.com/data');
    expect(err.message).toContain('3000ms');
  });
});

describe('CancelError', () => {
  it('应该使用 CANCEL_ERROR 作为 code', () => {
    const err = new CancelError('https://api.example.com/data');
    expect(err.code).toBe('CANCEL_ERROR');
    expect(err.name).toBe('CancelError');
  });

  it('有 url 时 message 应包含 url', () => {
    const err = new CancelError('https://api.example.com/data');
    expect(err.message).toContain('https://api.example.com/data');
    expect(err.message).toContain('cancelled');
  });

  it('没有 url 时使用默认 message', () => {
    const err = new CancelError();
    expect(err.message).toBe('Request was cancelled');
  });
});

describe('BusinessError', () => {
  it('应该使用 BUSINESS_ERROR 作为 code', () => {
    const err = new BusinessError(1001, '余额不足', null);
    expect(err.code).toBe('BUSINESS_ERROR');
    expect(err.name).toBe('BusinessError');
  });

  it('应该保存 bizCode、bizMsg 和 data', () => {
    const payload = { userId: 1 };
    const err = new BusinessError(1001, '余额不足', payload);
    expect(err.bizCode).toBe(1001);
    expect(err.bizMsg).toBe('余额不足');
    expect(err.data).toBe(payload);
  });

  it('message 应包含 bizCode 和 bizMsg', () => {
    const err = new BusinessError(500, '服务器内部错误', null);
    expect(err.message).toBe('[500] 服务器内部错误');
  });

  it('支持泛型 data', () => {
    interface ErrorData {
      field: string;
      reason: string;
    }
    const data: ErrorData = { field: 'email', reason: '已存在' };
    const err = new BusinessError<ErrorData>(2001, '参数错误', data);
    expect(err.data.field).toBe('email');
    expect(err.data.reason).toBe('已存在');
  });
});

describe('RetryExhaustedError', () => {
  it('应该使用 RETRY_EXHAUSTED 作为 code', () => {
    const lastErr = new Error('timeout');
    const err = new RetryExhaustedError(3, lastErr);
    expect(err.code).toBe('RETRY_EXHAUSTED');
    expect(err.name).toBe('RetryExhaustedError');
  });

  it('应该保存 attempts 和 lastError', () => {
    const lastErr = new NetworkError('fetch failed');
    const err = new RetryExhaustedError(5, lastErr);
    expect(err.attempts).toBe(5);
    expect(err.lastError).toBe(lastErr);
  });

  it('message 应包含重试次数', () => {
    const err = new RetryExhaustedError(3, new Error('fail'));
    expect(err.message).toContain('3');
    expect(err.message).toContain('retry');
  });

  it('应该继承 RequestLibError', () => {
    const err = new RetryExhaustedError(1, new Error('fail'));
    expect(err).toBeInstanceOf(RequestLibError);
  });
});
