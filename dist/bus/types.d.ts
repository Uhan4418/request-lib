import type { HttpMethod, AdapterRequestConfig } from '../adapters/types.js';
import type { RequestOptions } from '../core/types.js';
/**
 * 标准业务协议响应结构。
 * 如果你的协议不同，可通过泛型覆盖。
 */
export interface BizResponse<T = unknown> {
    code: number;
    data: T;
    msg: string;
}
/** Token 提供器 – 在每次请求前调用以获取最新 token。 */
export type TokenProvider = () => string | Promise<string>;
/** 响应验证器 – 如果业务响应成功则返回 true。 */
export type BizValidator<T = unknown> = (response: BizResponse<T>) => boolean;
/** 用于构建 BusinessClient 的配置。 */
export interface BusinessClientConfig {
    /** 业务 API 的基础 URL。 */
    baseUrl: string;
    /** 协议验证器。默认：code === 0。 */
    bizValidator?: BizValidator;
    /** 用于注入 auth header 的 token 提供器。 */
    tokenProvider?: TokenProvider;
    /** 业务请求的默认 headers。 */
    defaultHeaders?: Record<string, string>;
    /** 转发到底层 RequestCore 的选项。 */
    coreOptions?: Partial<RequestOptions>;
}
/**
 * createApi() 使用的 API 定义。
 * Req：请求参数类型。Res：响应数据类型（来自服务器的原始数据）。
 */
export interface ApiDefinition<Req = unknown, Res = unknown> {
    url: string;
    method: HttpMethod;
    /** 将请求参数转换为最终的请求配置。 */
    prepareRequest?: (params: Req) => Partial<AdapterRequestConfig>;
    /** 在返回之前转换原始业务响应数据。 */
    transformResponse?: (data: Res) => Res;
}
/** createApi() 返回的可调用 API 函数。 */
export type ApiFunction<Req = unknown, Res = unknown> = (params: Req) => Promise<Res>;
/** 业务客户端内部使用的原始请求选项（在核心层处理之前）。 */
export interface BizRequestOptions extends Omit<RequestOptions, 'url' | 'method'> {
    url: string;
    method: HttpMethod;
}
//# sourceMappingURL=types.d.ts.map