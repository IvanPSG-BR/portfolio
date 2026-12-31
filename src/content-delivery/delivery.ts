import {
  buildConvertedPost,
  contentDeliveryTagsOf,
  parseFrontmatter,
  type PostFrontmatter,
  shouldDistribute,
} from "./convert.ts";
import { isDelivered, markDelivered, readIndex, writeIndex } from "./index.ts";
import { LinkedInAdapter } from "./adapters/linkedin.ts";
import type { DistributorAdapter } from "./adapters/types.ts";
import { TerminalError } from "./adapters/types.ts";
import type { ContentDeliveryTag } from "./routes.ts";
import { WEBSITE } from "../data.ts";
import { BLOG_DIR, BLOG_DIST_DIR, DRY_RUN_DIR } from "../lib/paths.ts";

type LogLevel = "info" | "warn" | "error";

interface SummaryRow {
  slug: string;
  rede: string;
  status: string;
  detail: string;
}

interface EligiblePost {
  slug: string;
  data: PostFrontmatter;
  redes: ContentDeliveryTag[];
}

interface RunResult {
  rows: SummaryRow[];
  failed: boolean;
}

type Adapters = Partial<Record<ContentDeliveryTag, DistributorAdapter>>;

function log(
  level: LogLevel,
  event: string,
  fields: Record<string, unknown> = {},
): void {
  console.log(JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...fields,
  }));
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function resolveSiteUrl(raw?: string): string {
  const domain = raw?.trim() || WEBSITE.domains[0];
  const base = /^https?:\/\//.test(domain) ? domain : `https://${domain}`;
  return base.replace(/\/+$/, "");
}

function parseRetryDelays(raw?: string): number[] | undefined {
  if (!raw?.trim()) return undefined;

  const values = raw.split(",").map((value) => Number(value.trim()));
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new TerminalError(
      `RETRY_DELAYS_MS inválido: "${raw}" (use números separados por vírgula)`,
    );
  }
  return values;
}

export function postSourcePath(slug: string, blogDir = BLOG_DIR): string {
  return `${blogDir}/${slug}/index.mdx`;
}

export async function listCandidateSlugs(
  slugInput?: string,
  blogDir = BLOG_DIR,
): Promise<string[]> {
  const slug = slugInput?.trim().replace(/\.mdx$/i, "");

  if (slug) {
    if (slug.includes("/") || slug.includes("\\") || slug.includes("..")) {
      throw new TerminalError(`Slug inválido: "${slug}"`);
    }
    const path = postSourcePath(slug, blogDir);
    try {
      const stat = await Deno.stat(path);
      if (!stat.isFile) throw new Deno.errors.NotFound(path);
    } catch (err) {
      if (err instanceof Deno.errors.NotFound) {
        throw new TerminalError(`Post não encontrado: ${path}`);
      }
      throw err;
    }
    return [slug];
  }

  const slugs: string[] = [];
  for await (const entry of Deno.readDir(blogDir)) {
    if (!entry.isDirectory) continue;
    try {
      const stat = await Deno.stat(postSourcePath(entry.name, blogDir));
      if (stat.isFile) slugs.push(entry.name);
    } catch (err) {
      if (!(err instanceof Deno.errors.NotFound)) throw err;
    }
  }
  return slugs.sort();
}

async function loadEligiblePosts(
  slugs: string[],
  adapters: Adapters,
): Promise<EligiblePost[]> {
  const eligible: EligiblePost[] = [];

  for (const slug of slugs) {
    const source = await Deno.readTextFile(postSourcePath(slug));
    const { data } = parseFrontmatter(source);

    if (!shouldDistribute(data)) {
      log("info", "skip", { slug, reason: "gate" });
      continue;
    }

    const redes = contentDeliveryTagsOf(data.tags ?? []).filter((rede) => {
      if (adapters[rede]) return true;
      log("warn", "skip", { slug, rede, reason: "sem adaptador" });
      return false;
    });

    if (redes.length) eligible.push({ slug, data, redes });
  }

  return eligible;
}

async function run(): Promise<RunResult> {
  const dryRun = (Deno.env.get("DRY_RUN") ?? "false").toLowerCase() === "true";
  const slugInput = Deno.env.get("SLUG");
  const token = Deno.env.get("LINKEDIN_ACCESS_TOKEN")?.trim() ?? "";
  const apiBase = Deno.env.get("LINKEDIN_API_BASE")?.trim() || undefined;
  const retryDelaysMs = parseRetryDelays(Deno.env.get("RETRY_DELAYS_MS"));
  const siteUrl = resolveSiteUrl();

  const index = await readIndex();
  const adapters: Adapters = {
    linkedin: new LinkedInAdapter(token, { apiBase, retryDelaysMs }),
  };

  const slugs = await listCandidateSlugs(slugInput);
  log("info", "start", {
    dryRun,
    slug: slugInput?.trim() || null,
    candidates: slugs.length,
  });

  const eligible = await loadEligiblePosts(slugs, adapters);
  const rows: SummaryRow[] = [];
  let failed = false;

  // Só entra no fluxo o que ainda não foi entregue. Isso evita exigir token
  // e chamar health() em runs causados por edição de post já publicado.
  const pending = eligible
    .map((post) => ({
      ...post,
      redes: post.redes.filter((rede) => {
        if (!isDelivered(index, post.slug, rede)) return true;
        log("info", "skip", {
          slug: post.slug,
          rede,
          reason: "já distribuído",
        });
        return false;
      }),
    }))
    .filter((post) => post.redes.length > 0);

  if (!pending.length) {
    log("info", "nothing_to_do", {});
    return { rows, failed };
  }

  const redesEmUso = [...new Set(pending.flatMap((post) => post.redes))];

  if (!dryRun) {
    if (!token) {
      throw new TerminalError(
        "linkedin: LINKEDIN_ACCESS_TOKEN ausente — configure o secret com um token válido",
      );
    }

    for (const rede of redesEmUso) {
      const adapter = adapters[rede];
      if (!adapter) continue;

      const healthy = await adapter.health();
      log("info", "health", { rede, ok: healthy });
      if (!healthy) {
        const hint = rede === "linkedin"
          ? " — renove LINKEDIN_ACCESS_TOKEN pelo fluxo 3-legged"
          : "";
        throw new TerminalError(`${rede}: token inválido/expirado${hint}`);
      }
    }
  }

  for (const { slug, data, redes } of pending) {
    const htmlPath = `${BLOG_DIST_DIR}/${slug}/index.html`;
    let html: string;

    try {
      html = await Deno.readTextFile(htmlPath);
    } catch (err) {
      if (!(err instanceof Deno.errors.NotFound)) throw err;

      const reason =
        `HTML não encontrado em ${htmlPath}; rode \`deno run build\` antes`;
      log("error", "html_missing", { slug, path: htmlPath });
      for (const rede of redes) {
        rows.push({ slug, rede, status: "❌ falhou", detail: reason });
      }
      failed = true;
      continue;
    }

    let converted;
    try {
      converted = buildConvertedPost(slug, data, html, siteUrl);
    } catch (err) {
      const reason = errorMessage(err);
      log("error", "convert_failed", { slug, reason });
      for (const rede of redes) {
        rows.push({ slug, rede, status: "❌ falhou", detail: reason });
      }
      failed = true;
      continue;
    }

    for (const rede of redes) {
      const adapter = adapters[rede];
      if (!adapter) continue;

      try {
        const text = adapter.serialize(converted);

        if (dryRun) {
          await Deno.mkdir(DRY_RUN_DIR, { recursive: true });
          const outputPath = `${DRY_RUN_DIR}/${slug}.${rede}.txt`;
          await Deno.writeTextFile(outputPath, text);
          log("info", "dry-run", {
            slug,
            rede,
            chars: text.length,
            path: outputPath,
          });
          rows.push({
            slug,
            rede,
            status: "🧪 dry-run",
            detail: `${outputPath} (${text.length} chars)`,
          });
          continue;
        }

        const ref = await adapter.publish(text);
        markDelivered(index, slug, rede, ref);

        try {
          await writeIndex(index);
        } catch (err) {
          const reason = errorMessage(err);
          log("error", "index_write_failed", { slug, rede, reason });
          rows.push({
            slug,
            rede,
            status: "❌ falhou",
            detail: `publicado, mas índice não salvo: ${reason} (${ref.url})`,
          });
          failed = true;
          continue;
        }

        log("info", "published", {
          slug,
          rede,
          postId: ref.postId,
          url: ref.url,
          deliveredAt: ref.deliveredAt,
        });
        rows.push({
          slug,
          rede,
          status: "✅ publicado",
          detail: ref.url,
        });
      } catch (err) {
        const reason = errorMessage(err);
        log("error", "publish_failed", { slug, rede, reason });
        rows.push({ slug, rede, status: "❌ falhou", detail: reason });
        failed = true;
      }
    }
  }

  return { rows, failed };
}

function escapeCell(value: string): string {
  return value
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .slice(0, 500);
}

function renderSummary(rows: SummaryRow[]): string {
  const lines = [
    `## Distribuição — ${new Date().toISOString()}`,
    "",
    "| Post | Rede | Status | URL / Erro |",
    "|---|---|---|---|",
  ];

  if (rows.length) {
    for (const row of rows) {
      lines.push(
        `| ${escapeCell(row.slug)} | ${escapeCell(row.rede)} | ${
          escapeCell(row.status)
        } | ${escapeCell(row.detail || "—")} |`,
      );
    }
  } else {
    lines.push("| — | — | ⏭️ nada a fazer | — |");
  }

  return `${lines.join("\n")}\n`;
}

async function writeSummary(rows: SummaryRow[]): Promise<void> {
  const markdown = renderSummary(rows);
  console.log(markdown);

  const summaryPath = Deno.env.get("GITHUB_STEP_SUMMARY");
  if (!summaryPath) return;

  try {
    await Deno.writeTextFile(summaryPath, markdown, { append: true });
  } catch (err) {
    log("warn", "summary_write_failed", { reason: errorMessage(err) });
  }
}

if (import.meta.main) {
  let rows: SummaryRow[] = [];
  let exitCode = 0;

  try {
    const result = await run();
    rows = result.rows;
    if (result.failed) exitCode = 1;
  } catch (err) {
    const reason = errorMessage(err);
    log("error", "fatal", { reason });
    rows = [{ slug: "—", rede: "—", status: "❌ falhou", detail: reason }];
    exitCode = 1;
  }

  await writeSummary(rows);
  Deno.exitCode = exitCode;
}
