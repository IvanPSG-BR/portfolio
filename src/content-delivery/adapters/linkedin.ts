import type {
  ConvertedPost,
  DistributorAdapter,
  RemotePostRef,
} from "./types.ts";
import { RetryableError, TerminalError } from "./types.ts";
import { DISTRIBUTION_TAGS } from "../routes.ts";

const DEFAULT_API_BASE = "https://api.linkedin.com";
export const LINKEDIN_VERSION = "202611";
export const MAX_COMMENTARY = 3000;
export const DEFAULT_RETRY_DELAYS_MS = [10_000, 60_000, 300_000];

const MAX_ERROR_BODY = 500;

export interface LinkedInAdapterOptions {
  apiBase?: string;
  version?: string;
  retryDelaysMs?: number[];
  logger?: (line: string) => void;
  sleep?: (ms: number) => Promise<void>;
}

type LogLevel = "info" | "warn" | "error";

export class LinkedInAdapter implements DistributorAdapter {
  readonly rede = DISTRIBUTION_TAGS.linkedin;

  readonly #token: string;
  readonly #apiBase: string;
  readonly #version: string;
  readonly #retryDelaysMs: number[];
  readonly #logger: (line: string) => void;
  readonly #sleep: (ms: number) => Promise<void>;

  #authorUrn?: string;

  constructor(token: string, options: LinkedInAdapterOptions = {}) {
    this.#token = token;
    this.#apiBase = (options.apiBase ?? DEFAULT_API_BASE).replace(/\/$/, "");
    this.#version = options.version ?? LINKEDIN_VERSION;
    this.#retryDelaysMs = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
    this.#logger = options.logger ?? ((line) => console.log(line));
    this.#sleep = options.sleep ??
      ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  serialize(post: ConvertedPost): string {
    const parts = [post.title.trim(), post.bodyText.trim()];
    if (post.hashtags.length) parts.push(post.hashtags.join(" "));
    return parts.filter(Boolean).join("\n\n");
  }

  async health(): Promise<boolean> {
    try {
      const response = await fetch(`${this.#apiBase}/v2/userinfo`, {
        headers: { Authorization: `Bearer ${this.#token}` },
        signal: AbortSignal.timeout(10_000),
      });

      if (response.status !== 200) return false;

      const body = await response.json() as { sub?: unknown };
      if (typeof body.sub !== "string" || !body.sub) return false;

      this.#authorUrn = `urn:li:person:${body.sub}`;
      return true;
    } catch {
      return false;
    }
  }

  async publish(text: string): Promise<RemotePostRef> {
    if (text.length > MAX_COMMENTARY) {
      throw new TerminalError(
        `LinkedIn: ${text.length}/${MAX_COMMENTARY} caracteres`,
      );
    }

    const author = await this.#ensureAuthor();
    let lastError: RetryableError | undefined;

    for (
      let attempt = 0;
      attempt <= this.#retryDelaysMs.length;
      attempt++
    ) {
      try {
        return await this.#attemptPublish(text, author, attempt + 1);
      } catch (err) {
        if (!(err instanceof RetryableError)) throw err;
        lastError = err;
        if (attempt === this.#retryDelaysMs.length) break;

        const delay = Math.max(
          this.#retryDelaysMs[attempt],
          err.retryAfterMs ?? 0,
        );
        this.#log("warn", "linkedin_retry", {
          attempt: attempt + 1,
          delayMs: delay,
          reason: err.message,
        });
        await this.#sleep(delay);
      }
    }

    throw new TerminalError(
      `LinkedIn: falha após ${
        this.#retryDelaysMs.length + 1
      } tentativas — ${lastError?.message}`,
    );
  }

  async #ensureAuthor(): Promise<string> {
    if (!this.#authorUrn) {
      const healthy = await this.health();
      if (!healthy || !this.#authorUrn) {
        throw new TerminalError(
          "LinkedIn: token inválido/expirado — renove LINKEDIN_ACCESS_TOKEN pelo fluxo 3-legged",
        );
      }
    }
    return this.#authorUrn;
  }

  async #attemptPublish(
    text: string,
    author: string,
    attempt: number,
  ): Promise<RemotePostRef> {
    const startedAt = Date.now();
    let response: Response;

    try {
      response = await fetch(`${this.#apiBase}/rest/posts`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.#token}`,
          "Content-Type": "application/json",
          "Linkedin-Version": this.#version,
          "X-Restli-Protocol-Version": "2.0.0",
        },
        body: JSON.stringify({
          author,
          commentary: text,
          visibility: "PUBLIC",
          distribution: {
            feedDistribution: "MAIN_FEED",
            targetEntities: [],
            thirdPartyDistributionChannels: [],
          },
          lifecycleState: "PUBLISHED",
          isReshareDisabledByAuthor: false,
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      const durationMs = Date.now() - startedAt;
      const reason = err instanceof Error ? err.message : String(err);
      this.#log("warn", "linkedin_attempt", {
        attempt,
        status: null,
        durationMs,
        reason,
      });
      throw new RetryableError(`LinkedIn: falha de rede (${reason})`);
    }

    const durationMs = Date.now() - startedAt;

    if (response.status === 201) {
      const postId = response.headers.get("x-restli-id");
      if (!postId) {
        this.#log("error", "linkedin_attempt", {
          attempt,
          status: response.status,
          durationMs,
          reason: "x-restli-id ausente",
        });
        throw new TerminalError(
          "LinkedIn: resposta 201 sem o header x-restli-id",
        );
      }

      const ref: RemotePostRef = {
        postId,
        url: `https://www.linkedin.com/feed/update/${postId}`,
        deliveredAt: new Date().toISOString(),
      };
      this.#log("info", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
        postId,
      });
      return ref;
    }

    const body = await response.text().catch(() => "");
    const details = body.slice(0, MAX_ERROR_BODY);

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after"),
      );
      this.#log("warn", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
        retryAfterMs,
      });
      throw new RetryableError(
        `LinkedIn: 429 Too Many Requests${details ? ` — ${details}` : ""}`,
        retryAfterMs,
      );
    }

    if (response.status === 401) {
      this.#log("error", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
      });
      throw new TerminalError(
        "LinkedIn: 401 Unauthorized — renove LINKEDIN_ACCESS_TOKEN pelo fluxo 3-legged",
      );
    }

    if (response.status === 403) {
      this.#log("error", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
      });
      throw new TerminalError(
        "LinkedIn: 403 Forbidden — verifique o escopo `w_member_social` e o autor do token",
      );
    }

    if (response.status >= 500) {
      this.#log("warn", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
        reason: details,
      });
      throw new RetryableError(
        `LinkedIn: ${response.status} — ${details || "erro do servidor"}`,
      );
    }

    if (response.status === 409) {
      this.#log("warn", "linkedin_attempt", {
        attempt,
        status: response.status,
        durationMs,
        reason: details,
      });
      throw new RetryableError(
        `LinkedIn: 409 Conflict — ${details || "conflito temporário"}`,
      );
    }

    this.#log("error", "linkedin_attempt", {
      attempt,
      status: response.status,
      durationMs,
      reason: details,
    });
    throw new TerminalError(
      `LinkedIn: ${response.status} — ${details || "requisição recusada"}`,
    );
  }

  #log(level: LogLevel, event: string, details: Record<string, unknown>): void {
    this.#logger(
      JSON.stringify({
        ts: new Date().toISOString(),
        level,
        event,
        ...details,
      }),
    );
  }
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);

  const date = Date.parse(value);
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now());

  return undefined;
}
