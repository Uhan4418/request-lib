# request-lib

一个生产级、分层架构的 HTTP 请求库，为现代 TypeScript 项目提供类型安全的网络请求能力。

## 特性

- **分层架构** — 适配器层 → 核心层 → 业务层，职责清晰，易扩展、易测试
- **适配器模式** — 抽象 HTTP 传输接口，支持 fetch、axios 及自定义适配器
- **拦截器链** — 请求/响应/错误三阶段拦截，支持异步处理
- **智能重试** — 支持固定步长和指数退避，可自定义重试判定条件
- **请求去重** — 自动检测并发重复请求，支持结果复用或取消两种策略
- **并发控制** — 可限制最大并发数，支持优先级调度
- **业务协议** — 内置 `{ code, data, msg }` 协议解析，自动区分业务错误和 HTTP 错误
- **Token 自动注入** — 每次请求前自动获取最新 Token 并注入请求头
- **统一错误** — 网络错误、HTTP 错误、超时、取消、业务错误、重试耗尽，分层清晰
- **类型安全** — 完整 TypeScript 类型定义，泛型覆盖全链路

## 安装

```bash
pnpm add request-lib
# or
npm install request-lib
```

## 快速开始

### 基础请求

```typescript
import { RequestCore, FetchAdapter } from 'request-lib';

const client = new RequestCore({
  adapter: new FetchAdapter(),
  baseUrl: 'https://api.example.com',
  timeout: 10000,
});

const users = await client.request({ url: '/users', method: 'GET' });
console.log(users.data);
```

### 配置重试

```typescript
const client = new RequestCore({
  adapter: new FetchAdapter(),
  baseUrl: 'https://api.example.com',
  retry: {
    maxRetries: 3,
    retryDelay: 1000,
    backoff: 'exponential',
    maxDelay: 10000,
  },
});
```

### 配置去重

```typescript
const client = new RequestCore({
  adapter: new FetchAdapter(),
  dedup: {
    enabled: true,
    strategy: 'reuse', // 相同请求共享结果
  },
});
```

### 拦截器

```typescript
// 请求拦截器 — 添加 Trace ID
client.addRequestInterceptor((config) => ({
  ...config,
  headers: { ...config.headers, 'X-Trace-Id': generateId() },
}));

// 响应拦截器 — 统一日志
client.addResponseInterceptor((response) => {
  console.log(`[${response.config.method}] ${response.config.url} → ${response.status}`);
  return response;
});

// 错误拦截器 — 统一提示
client.addErrorInterceptor((error) => {
  if (error instanceof NetworkError) {
    showToast('网络连接失败，请检查网络');
  }
  throw error;
});
```

### 业务层（推荐用于企业项目）

```typescript
import { BusinessClient, createApi } from 'request-lib';

const bizClient = new BusinessClient({
  baseUrl: 'https://api.example.com',
  tokenProvider: () => getStoredToken(),
  bizValidator: (res) => res.code === 0,
});

// 声明式 API 定义，自动获得类型安全
const getUserInfo = createApi({
  url: '/user/info',
  method: 'POST',
});

const updateProfile = createApi({
  url: '/user/profile',
  method: 'PUT',
  transformResponse: (data) => ({ ...data, updatedAt: new Date(data.updatedAt) }),
});

// 使用 — 参数和返回值均有完整类型推断
const user = await getUserInfo({ userId: 123 });  // Promise<UserInfo>
```

### 错误处理

```typescript
import { NetworkError, HttpError, TimeoutError, BusinessError } from 'request-lib';

try {
  await client.request({ url: '/data', method: 'GET' });
} catch (error) {
  if (error instanceof NetworkError) {
    console.error('网络错误:', error.message, error.originalError);
  } else if (error instanceof HttpError) {
    console.error(`HTTP ${error.status}:`, error.responseBody);
  } else if (error instanceof TimeoutError) {
    console.error('请求超时:', error.timeoutMs, 'ms');
  } else if (error instanceof BusinessError) {
    console.error(`业务错误 [${error.bizCode}]:`, error.bizMsg);
  }
}
```

## 使用案例

### 角色一：前端应用开发者

> 典型场景：React / Vue 单页应用，对接后端 REST API，需要 Token 鉴权、统一错误处理和声明式 API 管理。

```typescript
import { BusinessClient, createApi, BusinessError, HttpError, NetworkError } from 'request-lib';

// ── 1. 定义业务接口类型 ──
interface UserInfo {
  id: number;
  name: string;
  avatar: string;
}

interface LoginParams {
  username: string;
  password: string;
}

interface LoginResult {
  token: string;
  user: UserInfo;
}

// ── 2. 创建业务客户端 ──
const bizClient = new BusinessClient({
  baseUrl: 'https://api.example.com',
  // 从 localStorage 或状态管理中实时获取 token
  tokenProvider: () => localStorage.getItem('auth_token') ?? '',
  // 业务成功判定
  bizValidator: (res) => res.code === 0,
  // 10 秒超时
  coreOptions: { timeout: 10_000 },
});

// ── 3. 添加错误拦截器（全局生效） ──
bizClient.addErrorInterceptor((error) => {
  if (error instanceof HttpError && error.status === 401) {
    // token 过期 → 跳转登录
    localStorage.removeItem('auth_token');
    window.location.href = '/login';
    return error;
  }
  if (error instanceof BusinessError) {
    // 业务错误 → Toast 提示
    showToast(error.bizMsg);
    return error;
  }
  if (error instanceof NetworkError) {
    showToast('网络异常，请稍后重试');
    return error;
  }
  throw error;
});

// ── 4. 声明式定义 API（自动获得类型推断） ──
const login = createApi<LoginParams, LoginResult>({
  url: '/auth/login',
  method: 'POST',
});

const getUserInfo = createApi<void, UserInfo>({
  url: '/user/info',
  method: 'GET',
});

const updateProfile = createApi<{ name: string }, UserInfo>({
  url: '/user/profile',
  method: 'PUT',
  // 响应数据后处理
  transformResponse: (data) => ({ ...data, avatar: data.avatar || '/default.png' }),
});

// ── 5. 组件中调用 ──
async function handleLogin(username: string, password: string) {
  const result = await login({ username, password }); // result 类型为 LoginResult
  localStorage.setItem('auth_token', result.token);
  return result.user;
}

async function loadUserProfile() {
  const user = await getUserInfo(); // user 类型为 UserInfo
  renderUserCard(user);
}
```

---

### 角色二：Node.js 服务端开发者

> 典型场景：BFF（Backend For Frontend）层聚合调用多个下游微服务，需要精确的重试策略、并发控制和调用链追踪。

```typescript
import { RequestCore, FetchAdapter, NetworkError, HttpError } from 'request-lib';
import { randomUUID } from 'node:crypto';

// ── 1. 创建服务端 HTTP 客户端 ──
const client = new RequestCore({
  adapter: new FetchAdapter(),
  timeout: 30_000, // 下游超时 30s
  maxConcurrent: 10, // 最多同时 10 个并发，防止打爆下游
  retry: {
    maxRetries: 2,
    retryDelay: 500,
    backoff: 'exponential',
    maxDelay: 5_000,
    // 仅重试 5xx 和网络错误，4xx 不重试（参数错误重试无意义）
    retryCondition: (error) => {
      if (error instanceof NetworkError) return true;
      if (error instanceof HttpError && error.status >= 500) return true;
      return false;
    },
  },
  dedup: {
    enabled: true,
    strategy: 'reuse', // 相同请求共享结果，避免重复调用下游
  },
});

// ── 2. 请求拦截器 — 注入 TraceId ──
client.addRequestInterceptor((config) => ({
  ...config,
  headers: {
    ...config.headers,
    'X-Trace-Id': randomUUID(),
    'X-Caller': 'bff-service',
  },
}));

// ── 3. 响应拦截器 — 统一日志 ──
client.addResponseInterceptor((response) => {
  const traceId = response.config.headers?.['X-Trace-Id'];
  const cost = Date.now() - (response.config.__startTime as number);
  logger.info({ traceId, url: response.config.url, status: response.status, cost });
  return response;
});

// ── 4. 请求拦截器 — 记录起始时间 ──
client.addRequestInterceptor((config) => {
  (config as Record<string, unknown>).__startTime = Date.now();
  return config;
});

// ── 5. BFF 中聚合调用多个微服务 ──
async function getOrderDetail(orderId: string) {
  try {
    // 并行请求三个下游服务
    const [order, user, logistics] = await Promise.all([
      client.request({ url: `http://order-svc/orders/${orderId}`, method: 'GET' }),
      client.request({ url: `http://user-svc/profile`, method: 'GET', headers: { 'X-Order-Id': orderId } }),
      client.request({ url: `http://logistics-svc/track/${orderId}`, method: 'GET' }),
    ]);

    return {
      order: order.data,
      user: user.data,
      logistics: logistics.data,
    };
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      return null; // 订单不存在
    }
    if (error instanceof NetworkError) {
      // 下游不可达 — 触发降级
      return getCachedOrder(orderId);
    }
    throw error;
  }
}
```

---

### 角色三：架构师 / 全栈

> 典型场景：需要在微信小程序、React Native、Electron 等多端运行同一套业务代码，通过自定义适配器实现平台无关。

```typescript
import { HttpAdapter, AdapterRequestConfig, AdapterResponse, BusinessClient, createApi } from 'request-lib';

// ── 1. 实现微信小程序适配器 ──
class WechatAdapter implements HttpAdapter {
  readonly name = 'wechat';

  request<T = unknown>(config: AdapterRequestConfig): Promise<AdapterResponse<T>> {
    return new Promise((resolve, reject) => {
      wx.request({
        url: config.url,
        method: config.method as any,
        header: config.headers,
        data: config.body,
        timeout: config.timeout,
        success: (res) => {
          resolve({
            data: res.data as T,
            status: res.statusCode,
            statusText: '',
            headers: res.header as Record<string, string>,
            raw: res,
          });
        },
        fail: (err) => {
          reject(new Error(err.errMsg));
        },
      });
    });
  }
}

// ── 2. 全局拦截器链 — 请求加签 + 响应解密 ──
import { signRequest, decryptResponse } from './crypto';

// 请求拦截 — 参数签名
const signInterceptor = (config: AdapterRequestConfig) => {
  const timestamp = Date.now();
  const sign = signRequest(config.body, timestamp);
  return {
    ...config,
    headers: { ...config.headers, 'X-Timestamp': String(timestamp), 'X-Sign': sign },
  };
};

// 响应拦截 — 数据解密
const decryptInterceptor = <T>(response: AdapterResponse<T>) => {
  if (response.headers['x-encrypted'] === '1') {
    return { ...response, data: decryptResponse(response.data) };
  }
  return response;
};

// 错误拦截 — 埋点上报
const reportInterceptor = (error: Error, config: AdapterRequestConfig) => {
  analytics.track('request_error', {
    url: config.url,
    error: error.message,
    platform: getPlatform(), // 'wechat' | 'web' | 'rn'
  });
  throw error;
};

// ── 3. 根据平台选择适配器 ──
function createBizClient() {
  const adapter = isWechatMiniProgram()
    ? new WechatAdapter()
    : new FetchAdapter();

  const client = new BusinessClient({
    baseUrl: 'https://api.example.com',
    adapter,
    tokenProvider: () => getUniversalToken(),
  });

  client.addRequestInterceptor(signInterceptor);
  client.addResponseInterceptor(decryptInterceptor);
  client.addErrorInterceptor(reportInterceptor);

  return client;
}

// ── 4. 业务代码跨平台复用（不感知底层传输） ──
const client = createBizClient();
const getProductList = createApi<{ page: number }, Product[]>({
  url: '/products',
  method: 'GET',
});

// Web、小程序、RN 使用完全相同的调用方式
const products = await getProductList({ page: 1 });
```

---

### 角色四：SDK / 库开发者

> 典型场景：将 request-lib 封装为公司内部 npm 包（如 `@acme/api-sdk`），预置公司协议、鉴权逻辑和 API 集合，提供给多个业务项目直接使用。

```typescript
// ── @acme/api-sdk/index.ts ──
import {
  BusinessClient,
  createApi,
  type BizResponse,
  type ApiDefinition,
  type BusinessClientConfig,
} from 'request-lib';

// ── 1. 定义公司协议响应 ──
interface AcmeResponse<T = unknown> {
  code: number;
  message: string;
  result: T;
}

// ── 2. 封装 SDK 客户端 ──
export class AcmeClient {
  private bizClient: BusinessClient;

  constructor(config: { env: 'dev' | 'prod' }) {
    this.bizClient = new BusinessClient({
      baseUrl:
        config.env === 'prod'
          ? 'https://api.acme.com'
          : 'https://api-dev.acme.com',
      // 内置协议判定：code 为 0 或 200 均视为成功
      bizValidator: (res) => res.code === 0 || (res as any).code === 200,
      // 从 SDK 内部维护的 token store 获取
      tokenProvider: () => TokenStore.get(),
      // SDK 默认 15s 超时 + 2 次重试
      coreOptions: {
        timeout: 15_000,
        retry: { maxRetries: 2, retryDelay: 1_000 },
      },
    });
  }

  /** 注册 token 刷新回调 */
  onTokenRefresh(fn: () => Promise<string>) {
    // SDK 内部处理 token 刷新逻辑 ...
  }

  /** 调用自定义 API */
  request = this.bizClient.request.bind(this.bizClient);
}

// ── 3. 预置 API 集合 — 业务项目直接 import 使用 ──
const client = new AcmeClient({ env: 'dev' });

export const userApi = {
  login: createApi<{ phone: string; code: string }, { token: string }>({
    url: '/v1/user/login',
    method: 'POST',
  }),
  getProfile: createApi<void, { id: string; name: string }>({
    url: '/v1/user/profile',
    method: 'GET',
  }),
};

export const orderApi = {
  create: createApi<{ productId: string; count: number }, { orderId: string }>({
    url: '/v1/order/create',
    method: 'POST',
  }),
  query: createApi<{ orderId: string }, { status: string; amount: number }>({
    url: '/v1/order/query',
    method: 'GET',
  }),
};

// ── 4. 业务项目中直接使用 ──
// import { userApi } from '@acme/api-sdk';
// const { token } = await userApi.login({ phone: '13800138000', code: '1234' });
// const profile = await userApi.getProfile();
```

## 架构概览

```
业务层 (Business Layer)
  → 业务协议解析、Token 注入、请求/响应转换
  → BusinessClient / createApi()
        │
核心层 (Core Layer)
  → 拦截器链、重试管理、去重管理、并发控制
  → RequestCore
        │
适配器层 (Adapter Layer)
  → HTTP 传输抽象
  → FetchAdapter / AxiosAdapter / 自定义适配器
```

## API 参考

### 适配器层

| 导出 | 说明 |
|------|------|
| `HttpAdapter` | 适配器接口，所有传输实现需遵循此契约 |
| `AdapterRequestConfig` | 平台无关的请求配置 |
| `AdapterResponse<T>` | 标准化响应结构 |

### 核心层

| 导出 | 说明 |
|------|------|
| `RequestCore` | 核心请求编排器 |
| `CoreConfig` | 核心配置（adapter, baseUrl, retry, dedup, maxConcurrent 等） |
| `RetryConfig` | 重试配置（次数、延迟、退避策略、判定条件） |
| `DedupConfig` | 去重配置（启用、策略、键生成器） |

### 业务层

| 导出 | 说明 |
|------|------|
| `BusinessClient` | 业务客户端，封装协议和 Token |
| `BizResponse<T>` | 标准业务响应结构 |
| `createApi<Req, Res>()` | API 工厂函数，输入定义输出可调用函数 |

### 错误类

| 导出 | 错误码 | 说明 |
|------|--------|------|
| `RequestLibError` | - | 基础错误类 |
| `NetworkError` | `NETWORK_ERROR` | 网络/传输层错误 |
| `HttpError` | `HTTP_ERROR` | HTTP 状态码非 2xx |
| `TimeoutError` | `TIMEOUT_ERROR` | 请求超时 |
| `CancelError` | `CANCEL_ERROR` | 请求被取消 |
| `BusinessError` | `BUSINESS_ERROR` | 业务错误（code ≠ 0） |
| `RetryExhaustedError` | `RETRY_EXHAUSTED` | 重试次数耗尽 |

### 工具函数

| 导出 | 说明 |
|------|------|
| `buildUrl(baseUrl, path)` | 拼接完整 URL |
| `mergeConfig(defaults, overrides)` | 深度合并配置 |
| `generateRequestKey(method, url, params, data)` | 生成去重请求键 |
| `sleep(ms)` | 异步延迟 |
| `isPlainObject(value)` | 判断是否为普通对象 |

## 开发

```bash
# 安装依赖
pnpm install

# 构建
pnpm build

# 类型检查
pnpm typecheck

# 运行测试
pnpm test

# 监听模式测试
pnpm test:watch
```

## 技术栈

- TypeScript 5+ (strict mode)
- ES2022 编译目标
- ESM 模块系统
- Vitest 测试框架

## 协议

MIT
