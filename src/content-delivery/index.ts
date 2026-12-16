import type { RemotePostRef } from "./adapters/types.ts";
import { CONTENT_DELIVERY_INDEX_PATH } from "../lib/paths.ts";

export const DEFAULT_INDEX_PATH = CONTENT_DELIVERY_INDEX_PATH;

export interface ContentDeliveryIndex {
  posts: Record<string, Record<string, RemotePostRef>>;
}

export async function readIndex(
  path = DEFAULT_INDEX_PATH,
): Promise<ContentDeliveryIndex> {
  try {
    return JSON.parse(await Deno.readTextFile(path)) as ContentDeliveryIndex;
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) return { posts: {} };
    throw err;
  }
}

export async function writeIndex(
  index: ContentDeliveryIndex,
  path = DEFAULT_INDEX_PATH,
): Promise<void> {
  await Deno.writeTextFile(path, `${JSON.stringify(index, null, 2)}\n`);
}

export function isDelivered(
  index: ContentDeliveryIndex,
  slug: string,
  rede: string,
): boolean {
  return Boolean(index.posts[slug]?.[rede]?.postId);
}

export function markDelivered(
  index: ContentDeliveryIndex,
  slug: string,
  rede: string,
  ref: RemotePostRef,
): void {
  index.posts[slug] ??= {};
  index.posts[slug][rede] = ref;
}
