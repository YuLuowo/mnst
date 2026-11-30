const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/json,application/xhtml+xml,*/*;q=0.8",
  "Accept-Language": "zh-TW,zh;q=0.9,ja;q=0.8,en;q=0.7",
  "Cache-Control": "no-cache",
};

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 567]);

export interface FetchOptions {
  referer?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeBackoffMs(attempt: number, retryAfterHeader: string | null): number {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 30_000);
    }
  }
  const base = Math.min(1000 * 2 ** attempt, 30_000);
  const jitter = Math.floor(Math.random() * 500);
  return base + jitter;
}

async function fetchWithRetry(url: string, options: FetchOptions = {}): Promise<Response> {
  const { referer = url, timeoutMs = 30_000, maxRetries = 4 } = options;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        headers: { ...DEFAULT_HEADERS, Referer: referer },
        signal: controller.signal,
      });

      if (response.ok) return response;

      lastError = new Error(`HTTP ${response.status} ${response.statusText} (${url})`);
      if (!RETRYABLE_STATUSES.has(response.status) || attempt === maxRetries) {
        throw lastError;
      }

      const waitMs = computeBackoffMs(attempt, response.headers.get("retry-after"));
      await sleep(waitMs);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt === maxRetries) break;
      await sleep(computeBackoffMs(attempt, null));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error(`Unknown HTTP error for ${url}`);
}

export async function fetchText(url: string, options?: FetchOptions): Promise<string> {
  const response = await fetchWithRetry(url, options);
  return response.text();
}

export async function fetchJson<T>(url: string, options?: FetchOptions): Promise<T> {
  const text = await fetchText(url, options);
  return JSON.parse(text) as T;
}

export async function fetchBuffer(url: string, options?: FetchOptions): Promise<Buffer> {
  const response = await fetchWithRetry(url, options);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
  delayMs = 0,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      const item = items[currentIndex]!;
      results[currentIndex] = await worker(item, currentIndex);
      if (delayMs > 0 && nextIndex < items.length) {
        await sleep(delayMs);
      }
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}
