# request-lib 需求设计文档

## 1. 项目概述

### 1.1 项目背景

前端 HTTP 请求库种类繁多（fetch、axios、ky 等），但在实际企业项目中，往往需要在此基础上叠加大量通用能力：统一错误处理、请求重试、重复请求去重、并发控制、业务协议适配、Token 自动注入等。这些能力散落在各个项目工具函数中，缺乏统一抽象，导致重复开发和维护成本高。

### 1.2 项目目标

构建一个**生产级、分层架构**的 HTTP 请求库，将通用能力按职责拆分为独立层级，各层可独立使用、测试和替换。对外提供简洁易用的 API，对内保证高可扩展性。

### 1.3 核心特性

| 特性 | 描述 |
|------|------|
| 分层架构 | 适配器层 → 核心层 → 业务层，职责清晰，层间松耦合 |
| 适配器模式 | 抽象 HTTP 传输接口，支持 fetch、axios 及自定义适配器 |
| 拦截器机制 | 请求/响应/错误三阶段拦截，支持异步 |
| 智能重试 | 支持固定/指数退避策略，可自定义重试条件 |
| 请求去重 | 自动检测并处理并发重复请求，支持复用或取消两种策略 |
| 并发控制 | 限制最大并发数，支持优先级队列 |
| 业务协议适配 | 内置标准 `{code, data, msg}` 协议支持，可自定义验证逻辑 |
| Token 自动注入 | 每次请求前自动获取并注入 Token |
| 类型安全 | 完整 TypeScript 类型定义，泛型支持 |
| 统一错误体系 | 网络错误、HTTP 错误、超时、取消、业务错误等分类处理 |

---

## 2. 架构设计

### 2.1 整体架构

```
┌─────────────────────────────────────────┐
│            业务层 (Business Layer)        │
│  BusinessClient / createApi              │
│  - 业务协议解析 (code/data/msg)           │
│  - Token 自动注入                         │
│  - 请求/响应转换                          │
└────────────────┬────────────────────────┘
                 │
┌────────────────▼────────────────────────┐
│             核心层 (Core Layer)            │
│  RequestCore                             │
│  - 拦截器链 (请求→响应→错误)              │
│  - 重试管理 (固定/指数退避)               │
│  - 去重管理 (复用/取消)                    │
│  - 并发控制 + 优先级队列                  │
└────────────────┬────────────────────────┘
                 │
┌────────────────▼────────────────────────┐
│           适配器层 (Adapter Layer)         │
│  HttpAdapter 接口                         │
│  - FetchAdapter (浏览器/Node 18+)         │
│  - AxiosAdapter (兼容旧项目)              │
│  - 自定义适配器 (小程序/RN 等)            │
└─────────────────────────────────────────┘
```

### 2.2 数据流

```
用户调用 API
    │
    ▼
业务层: 构建请求配置 → 注入 Token → 调用核心层
    │
    ▼
核心层: 请求拦截器 → 去重检查 → 优先级排队 → 发送请求
    │
    ▼
适配器层: 执行 HTTP 请求 → 返回标准化响应
    │
    ▼
核心层: 响应拦截器 → (失败时) 重试判定 → 返回结果
    │
    ▼
业务层: 解析业务协议 → 判断 code → 转换数据 → 返回/抛错
```

---

## 3. 模块详细设计

### 3.1 适配器层 (Adapter Layer)

**职责：封装底层 HTTP 传输，提供平台无关的统一接口。**

#### 3.1.1 HttpAdapter 接口

```typescript
interface HttpAdapter {
  readonly name: string;
  request<T = unknown>(config: AdapterRequestConfig): Promise<AdapterResponse<T>>;
}
```

每种传输实现只需满足此接口即可接入。

#### 3.1.2 请求配置 (AdapterRequestConfig)

| 字段 | 类型 | 说明 |
|------|------|------|
| url | string | 请求 URL（必填） |
| method | HttpMethod | HTTP 方法（必填） |
| headers | Record<string, string> | 请求头 |
| body | unknown | 请求体 |
| timeout | number | 超时时间（毫秒） |
| signal | AbortSignal | 取消信号 |
| [key: string] | unknown | 适配器扩展字段 |

#### 3.1.3 响应结构 (AdapterResponse)

| 字段 | 类型 | 说明 |
|------|------|------|
| data | T | 响应数据 |
| status | number | HTTP 状态码 |
| statusText | string | HTTP 状态文本 |
| headers | Record<string, string> | 响应头 |
| raw | unknown | 原始响应对象（适配器特定） |

#### 3.1.4 支持的 HTTP 方法

`GET` / `POST` / `PUT` / `DELETE` / `PATCH` / `HEAD` / `OPTIONS`

---

### 3.2 核心层 (Core Layer)

**职责：请求生命周期的完整管理，不关心业务协议和传输细节。**

#### 3.2.1 RequestCore 配置 (CoreConfig)

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| adapter | HttpAdapter | FetchAdapter | HTTP 适配器实例 |
| baseUrl | string | - | 全局基础 URL |
| defaultHeaders | Record<string, string> | - | 全局默认请求头 |
| timeout | number | - | 全局默认超时 |
| retry | RetryConfig | - | 全局重试配置 |
| dedup | DedupConfig | - | 全局去重配置 |
| maxConcurrent | number | Infinity | 最大并发数，1 表示串行 |

#### 3.2.2 拦截器

三种拦截器均支持同步/异步，按注册顺序链式执行：

```
请求拦截器 → [A] → [B] → [C] → 发送请求
响应拦截器 → [A] ← [B] ← [C] ← 收到响应
错误拦截器 → [A] → [B] → [C] → 错误处理
```

- **RequestInterceptor**：修改请求配置（如添加签名、日志）
- **ResponseInterceptor**：修改响应数据（如数据脱壳、格式化）
- **ErrorInterceptor**：处理/转换错误（如统一错误提示）

#### 3.2.3 重试机制 (RetryConfig)

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| maxRetries | number | - | 最大重试次数 |
| retryDelay | number | - | 基础延迟（毫秒） |
| backoff | 'fixed' \| 'exponential' | 'exponential' | 退避策略 |
| maxDelay | number | - | 最大延迟上限 |
| retryCondition | (error: Error) => boolean | 网络/超时/5xx | 可重试判定 |

**退避计算公式：**

- 固定退避：`delay = retryDelay`
- 指数退避：`delay = min(retryDelay × 2^attempt, maxDelay)`

#### 3.2.4 请求去重 (DedupConfig)

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| enabled | boolean | true | 是否启用 |
| strategy | 'reuse' \| 'cancel' | 'reuse' | 去重策略 |
| keyGenerator | (config) => string | method+url+params+data | 请求标识生成 |

**两种策略行为：**

- **reuse**：后续相同请求共享第一个请求的 Promise，所有调用方收到相同结果
- **cancel**：后续相同请求直接抛出 CancelError，仅保留第一个

#### 3.2.5 请求选项 (RequestOptions)

继承 AdapterRequestConfig，扩展以下字段：

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| retry | Partial<RetryConfig> | - | 单次请求重试覆盖 |
| dedup | Partial<DedupConfig> | - | 单次请求去重覆盖 |
| requestKey | string | 自动生成 | 自定义去重键 |
| priority | number | 0 | 优先级（越小越高） |

---

### 3.3 业务层 (Business Layer)

**职责：处理业务协议，提供声明式 API 定义和类型安全。**

#### 3.3.1 业务协议 (BizResponse)

```typescript
interface BizResponse<T = unknown> {
  code: number;   // 业务状态码，0 表示成功
  data: T;        // 业务数据
  msg: string;    // 业务消息
}
```

可通过泛型覆盖为自定义协议结构。

#### 3.3.2 BusinessClient 配置

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| baseUrl | string | - | 业务 API 基础 URL |
| bizValidator | BizValidator | code === 0 | 业务成功判定 |
| tokenProvider | TokenProvider | - | Token 提供器 |
| defaultHeaders | Record<string, string> | - | 业务默认请求头 |
| coreOptions | Partial<RequestOptions> | - | 透传到核心层的选项 |

#### 3.3.3 API 定义 (createApi)

```typescript
interface ApiDefinition<Req, Res> {
  url: string;
  method: HttpMethod;
  prepareRequest?: (params: Req) => Partial<AdapterRequestConfig>;
  transformResponse?: (data: Res) => Res;
}
```

通过 `createApi(definition)` 自动生成类型安全的 `(params: Req) => Promise<Res>` 函数。

---

### 3.4 错误体系

```
RequestLibError (基础错误，code: string)
├── NetworkError       (网络/传输层错误，code: 'NETWORK_ERROR')
├── HttpError          (HTTP 状态码错误，code: 'HTTP_ERROR')
├── TimeoutError       (超时，code: 'TIMEOUT_ERROR')
├── CancelError        (取消，code: 'CANCEL_ERROR')
├── BusinessError      (业务错误，code: 'BUSINESS_ERROR')
└── RetryExhaustedError (重试耗尽，code: 'RETRY_EXHAUSTED')
```

---

## 4. 工具函数

| 函数 | 说明 |
|------|------|
| isPlainObject(value) | 判断是否为普通对象（类型守卫） |
| mergeConfig(defaults, overrides) | 深度合并两个配置对象 |
| generateRequestKey(method, url, params, data) | 生成确定性请求键（去重用） |
| sleep(ms) | 异步延迟（重试间隔用） |
| buildUrl(baseUrl, path) | 拼接完整 URL |

---

## 5. 技术选型

| 项目 | 选型 | 理由 |
|------|------|------|
| 语言 | TypeScript 5+ | 类型安全，泛型约束 |
| 模块系统 | ESM (ESNext) | 现代标准，Tree-shaking 友好 |
| 编译目标 | ES2022 | 覆盖现代浏览器和 Node 18+ |
| 测试框架 | Vitest | 快、Vite 生态、原生 ESM |
| 包管理 | pnpm | 节省磁盘，严格依赖隔离 |
| 构建工具 | tsc | 纯类型库，无需打包器 |

---

## 6. 扩展性设计

### 6.1 自定义适配器

实现 `HttpAdapter` 接口即可接入任意平台：

- 微信小程序 (`wx.request`)
- React Native (原生 fetch)
- Node.js (`undici`, `got`)
- 测试 Mock（内存适配器）

### 6.2 自定义业务协议

通过泛型参数覆盖 `BizResponse` 和 `BizValidator`，支持任意后端协议格式。

### 6.3 中间件/拦截器

拦截器链式执行模式天然支持插件化扩展：日志、埋点、缓存、降级等能力均可通过拦截器实现，无需修改核心代码。

---

## 7. 待实现清单

以下模块已定义类型接口，待实现：

- [ ] `src/adapters/fetch.ts` — 基于 fetch 的默认适配器
- [ ] `src/core/request-core.ts` — RequestCore 核心实现
- [ ] `src/bus/business-client.ts` — BusinessClient 业务客户端实现
- [ ] `src/bus/create-api.ts` — createApi 工厂函数
- [ ] `src/index.ts` — 对外统一导出
- [ ] `tests/` — 单元测试和集成测试
