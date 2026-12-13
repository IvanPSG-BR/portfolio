export const DISTRIBUTION_TAGS = {
  linkedin: "linkedin",
} as const;

export type ContentDeliveryTag =
  (typeof DISTRIBUTION_TAGS)[keyof typeof DISTRIBUTION_TAGS];

export function isContentDeliveryTag(tag: string): tag is ContentDeliveryTag {
  return Object.hasOwn(DISTRIBUTION_TAGS, tag);
}
