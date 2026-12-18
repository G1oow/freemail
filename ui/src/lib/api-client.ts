import { readApiErrorMessage } from "@freemail/ui/lib/utils";

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  signal?: AbortSignal;
  /** 本次请求的超时（毫秒）；不传则用客户端默认值 */
  timeoutMs?: number;
};

export type ApiResponse<T> = {
  data: T;
  headers: Headers;
};

export type ApiHttpError = Error & { status: number };

export type ApiClient = {
  get<T>(path: string, options?: ApiRequestOptions): Promise<T>;
  getWithMeta<T>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>>;
  send<T>(
    method: Exclude<ApiMethod, "GET">,
    path: string,
    body?: unknown,
    options?: ApiRequestOptions
  ): Promise<T>;
  setFetchImpl(impl: typeof fetch): void;
  setUnauthorizedHandler(handler: (() => void) | null): void;
};

export const DEFAULT_API_TIMEOUT_MS = 20_000;

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

export function isTimeoutError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "TimeoutError"
  );
}

export function getApiErrorStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

function createAbortError(): Error {
  const error = new Error("请求已取消");
  error.name = "AbortError";
  return error;
}

function createTimeoutError(timeoutMs: number): Error {
  const seconds = Math.max(1, Math.ceil(timeoutMs / 1000));
  const error = new Error(`请求超时（${seconds} 秒），请检查网络后重试`);
  error.name = "TimeoutError";
  return error;
}

/**
 * 统一 API 客户端：超时、取消、错误文案提取、401 回调都在这里收口。
 * 访问凭据走同源 HttpOnly Cookie（credentials: "include"），不读写 localStorage。
 */
export function createApiClient(options: {
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => void;
  timeoutMs?: number;
} = {}): ApiClient {
  let fetchImpl = options.fetchImpl ?? fetch;
  let unauthorizedHandler: (() => void) | null = options.onUnauthorized ?? null;
  const defaultTimeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;

  async function request<T>(
    method: ApiMethod,
    path: string,
    body?: unknown,
    requestOptions?: ApiRequestOptions
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = { "Cache-Control": "no-cache" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const controller = new AbortController();
    const external = requestOptions?.signal;
    const abortFromExternal = () => controller.abort();
    if (external) {
      if (external.aborted) controller.abort();
      else external.addEventListener("abort", abortFromExternal, { once: true });
    }

    const requestTimeoutMs = requestOptions?.timeoutMs ?? defaultTimeoutMs;
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
        reject(createTimeoutError(requestTimeoutMs));
      }, requestTimeoutMs);
    });

    try {
      const response = await Promise.race([
        fetchImpl(path, {
          method,
          headers,
          credentials: "include",
          signal: controller.signal,
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        }),
        timeoutPromise,
      ]);
      if (controller.signal.aborted && !timedOut) throw createAbortError();

      if (!response.ok) {
        if (response.status === 401) unauthorizedHandler?.();
        const error: ApiHttpError = Object.assign(
          new Error(await readApiErrorMessage(response, "请求失败")),
          { status: response.status }
        );
        throw error;
      }

      const text = await response.text();
      if (!text) return { data: undefined as T, headers: response.headers };
      try {
        return { data: JSON.parse(text) as T, headers: response.headers };
      } catch {
        throw new Error("服务器返回了无法解析的数据，请稍后重试");
      }
    } catch (error) {
      // 先判超时再判取消：超时那一下也会 abort controller
      if (timedOut) throw createTimeoutError(requestTimeoutMs);
      if (controller.signal.aborted && external?.aborted) throw createAbortError();
      throw error;
    } finally {
      clearTimeout(timer);
      external?.removeEventListener("abort", abortFromExternal);
    }
  }

  return {
    async get<T>(path: string, requestOptions?: ApiRequestOptions): Promise<T> {
      return (await request<T>("GET", path, undefined, requestOptions)).data;
    },
    getWithMeta<T>(path: string, requestOptions?: ApiRequestOptions): Promise<ApiResponse<T>> {
      return request<T>("GET", path, undefined, requestOptions);
    },
    async send<T>(
      method: Exclude<ApiMethod, "GET">,
      path: string,
      body?: unknown,
      requestOptions?: ApiRequestOptions
    ): Promise<T> {
      return (await request<T>(method, path, body, requestOptions)).data;
    },
    setFetchImpl(impl: typeof fetch) {
      fetchImpl = impl;
    },
    setUnauthorizedHandler(handler: (() => void) | null) {
      unauthorizedHandler = handler;
    },
  };
}
