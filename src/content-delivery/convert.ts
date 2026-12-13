import matter from "gray-matter";
import * as cheerio from "cheerio";
import type { ConvertedPost } from "./adapters/types.ts";
import { type ContentDeliveryTag, isContentDeliveryTag } from "./routes.ts";

// `AnyNode` é de `domhandler`, dependência transitiva do cheerio; evitar
// import não declarado no package.json.
// deno-lint-ignore no-explicit-any
type DomNode = any;

export interface PostFrontmatter {
  title: string;
  tags: string[];
  draft?: boolean;
  placeholder?: boolean;
  [key: string]: unknown;
}

export function parseFrontmatter(source: string): {
  data: PostFrontmatter;
  content: string;
} {
  const { data, content } = matter(source);
  return { data: data as PostFrontmatter, content };
}

export function contentDeliveryTagsOf(tags: string[]): ContentDeliveryTag[] {
  return tags.filter(isContentDeliveryTag);
}

export function shouldDistribute(data: PostFrontmatter): boolean {
  return data.draft === false &&
    data.placeholder !== true &&
    contentDeliveryTagsOf(data.tags ?? []).length > 0;
}

function nodeToText(
  $: cheerio.CheerioAPI,
  node: DomNode,
  siteUrl: string,
): string {
  if (node.type === "text") return node.data;

  const tag = "tagName" in node ? node.tagName.toLowerCase() : undefined;

  if (!tag) return "";
  if (
    tag === "img" || tag === "figure" || tag === "script" || tag === "style"
  ) {
    return "";
  }
  if (tag === "br" || tag === "hr") return "\n";

  if (tag === "a") {
    const text = $(node).text().trim();
    const href = $(node).attr("href") ?? "";
    if (!href) return text;
    const url = href.startsWith("http") || href.startsWith("mailto:")
      ? href
      : `${siteUrl.replace(/\/$/, "")}/${href.replace(/^\//, "")}`;
    return `${text} (${url})`;
  }

  if (tag === "pre") {
    const code = $(node).find("code").first();
    return `${(code.length ? code.text() : $(node).text()).trim()}\n\n`;
  }

  if (tag === "code") return $(node).text();

  if (tag === "ul" || tag === "ol") {
    const items: string[] = [];
    $(node).children("li").each((i, li) => {
      const prefix = tag === "ol" ? `${i + 1}. ` : "- ";
      items.push(prefix + nodeToText($, li, siteUrl).trim());
    });
    return `${items.join("\n")}\n\n`;
  }

  if (tag === "table") {
    const rows: string[] = [];
    $(node).find("tr").each((_, tr) => {
      const cells = $(tr).find("th,td").map((_, c) => $(c).text().trim()).get();
      if (cells.length) rows.push(cells.join(" | "));
    });
    return `${rows.join("\n")}\n\n`;
  }

  const inner = $(node).contents().map((_, child) =>
    nodeToText($, child, siteUrl)
  ).get().join("");
  const block = [
    "p",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "div",
    "section",
  ].includes(tag);
  return block ? `${inner.trim()}\n\n` : inner;
}

function htmlToText($: cheerio.CheerioAPI, siteUrl: string): string {
  const root = $("article.case-content").first();
  const article = root.length ? root : $("article").first();
  const container = article.length ? article : $("main").first();

  const text = container.contents().map((_, node) =>
    nodeToText($, node, siteUrl)
  ).get().join("");

  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function buildConvertedPost(
  slug: string,
  data: PostFrontmatter,
  html: string,
  siteUrl: string,
): ConvertedPost {
  const $ = cheerio.load(html);
  const tags = data.tags ?? [];

  return {
    slug,
    title: data.title,
    bodyText: htmlToText($, siteUrl),
    hashtags: tags
      .filter((tag) => !isContentDeliveryTag(tag))
      .map((tag) => `#${tag}`),
    contentDeliveryTags: contentDeliveryTagsOf(tags),
  };
}
