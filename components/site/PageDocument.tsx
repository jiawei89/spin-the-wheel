import type { ReactNode } from "react";
import { Atkinson_Hyperlegible, Fredoka } from "next/font/google";
import { absoluteSiteUrl, isPreviewDeployment, type Route, siteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { shareCard } from "@/lib/share-card";
import { uiStringsFor } from "@/lib/ui-strings";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});
const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

const EXAMPLE_ORIGIN = "https://site.example/";

/** The approved schema's placeholder origin becomes this site's own. */
function rewriteSchemaUrls(value: unknown): unknown {
  if (typeof value === "string") {
    return value.startsWith(EXAMPLE_ORIGIN) ? absoluteSiteUrl("/") + value.slice(EXAMPLE_ORIGIN.length) : value;
  }
  if (Array.isArray(value)) return value.map(rewriteSchemaUrls);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewriteSchemaUrls(v)]));
  }
  return value;
}

/** "2026-12-06" renders as "December 6, 2026" (UTC, so build and page agree). */
function formatUpdated(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/**
 * The shared document shell: one head (canonical, SERP fields, og card,
 * JSON-LD, preview noindex), the self-hosted fonts, the preview notice and
 * the skip link. Every page renders its chrome and main inside it.
 */
export default function PageDocument({
  route,
  content,
  children,
}: {
  route: Route;
  content: PageContent;
  children: ReactNode;
}) {
  const t = uiStringsFor(siteConfig.language || "en");
  const preview = isPreviewDeployment();
  const canonicalPath = siteConfig.routes.find((r) => r.path === route.path)?.canonical ?? route.path;
  const canonical = absoluteSiteUrl(canonicalPath);
  const title = content.title ?? route.title;
  const description = content.description ?? route.description;
  const ogCard = shareCard(content.hero?.src) ?? shareCard(siteConfig.ogImage) ?? shareCard(siteConfig.brandLogo);
  const ogImage = ogCard?.src ?? siteConfig.brandLogo ?? null;
  // The head's entities stay in step with the page: the copy's questions
  // (content.faq) render as the page's FAQ, so the JSON-LD declares the
  // matching FAQPage entity when the approved schema does not; and the page's
  // freshness (a dateModified authored with the copy) travels into the head
  // and into the visible "Last updated" line at the page's end.
  const schema = content.schema ? (rewriteSchemaUrls(content.schema) as Record<string, unknown>) : null;
  const graph = Array.isArray(schema?.["@graph"])
    ? (schema["@graph"] as Record<string, unknown>[]).filter((n) => !!n && typeof n === "object")
    : schema && typeof schema === "object"
      ? [schema]
      : [];
  const declared = new Set(
    graph.flatMap((n) => {
      const raw = n["@type"];
      return Array.isArray(raw) ? raw.map(String) : typeof raw === "string" ? [raw] : [];
    }),
  );
  const additions: Record<string, unknown>[] = [];
  if (content.faq?.length && !declared.has("FAQPage")) {
    additions.push({
      "@type": "FAQPage",
      mainEntity: content.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          // Markdown links become their label: the JSON-LD carries plain text.
          text: f.answer.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"),
        },
      })),
    });
  }
  const updated =
    graph.map((n) => (typeof n.dateModified === "string" ? n.dateModified : null)).find(Boolean) ?? null;
  const merged = additions.length
    ? {
        "@context": (schema?.["@context"] as string) ?? "https://schema.org",
        "@graph": [
          ...(Array.isArray(schema?.["@graph"]) ? (schema["@graph"] as unknown[]) : schema ? [schema] : []),
          ...additions,
        ],
      }
    : schema;
  const jsonLd = merged ? JSON.stringify(merged) : null;

  return (
    <html lang={siteConfig.language || "en"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#14231c" />
        {/* The deploy's version marker: PageRenderer stamps it for the routes
            it wraps, and the native pages that render this document shell
            (the home route) need the same marker so every route reports the
            build that is actually being served. */}
        <meta name="shipsite-version" content={process.env.NEXT_PUBLIC_SHIPSITE_VERSION_ID ?? "unversioned"} />
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta
          name="robots"
          content={preview ? "noindex, nofollow" : route.index ? "index, follow" : "noindex, follow"}
        />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta property="og:site_name" content={siteConfig.brandName} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonical} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        {ogImage ? <meta property="og:image" content={absoluteSiteUrl(ogImage)} /> : null}
        <meta name="twitter:card" content={ogImage ? "summary_large_image" : "summary"} />
        {ogImage ? <meta name="twitter:image" content={absoluteSiteUrl(ogImage)} /> : null}
        {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /> : null}
      </head>
      <body className={`${fredoka.variable} ${atkinson.variable}`}>
        {preview ? (
          <p className="preview-note" data-shipsite-preview role="note">
            {t.previewNotice}
          </p>
        ) : null}
        <a className="skip-link" href="#main">
          {t.skipToContent}
        </a>
        {children}
        {updated ? (
          <p
            className="page-updated"
            style={{ textAlign: "center", color: "#C9C4B2", fontSize: "0.85rem", margin: 0, padding: "0 16px 28px" }}
          >
            {t.pageUpdated} <time dateTime={updated}>{formatUpdated(updated)}</time>
          </p>
        ) : null}
      </body>
    </html>
  );
}
