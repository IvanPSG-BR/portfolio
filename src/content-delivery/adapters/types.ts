import type { ContentDeliveryTag } from "../routes.ts";

export interface RemotePostRef {
  postId: string;
  url: string;
  deliveredAt: string; // ISO-8601
}

export interface ConvertedPost {
  slug: string;
  title: string;
  bodyText: string;
  hashtags: string[];
  contentDeliveryTags: ContentDeliveryTag[];
}

export interface DistributorAdapter {
  readonly rede: ContentDeliveryTag;
  serialize(post: ConvertedPost): string;
  publish(text: string): Promise<RemotePostRef>;
  health(): Promise<boolean>;
}

/** Falha que não deve ser repetida (conteúdo, permissão, token). */
export class TerminalError extends Error {
  override name = "TerminalError";
}

/** Falha transitória; `retryAfterMs` vem do `Retry-After`, quando existir. */
export class RetryableError extends Error {
  override name = "RetryableError";
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
  }
}
