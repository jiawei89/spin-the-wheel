import type { ReactNode } from "react";
import { Atkinson_Hyperlegible, Fredoka } from "next/font/google";
import { absoluteSiteUrl, isPreviewDeployment, type Route, siteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { shareCard } from "@/lib/share-card";
import { uiStringsFor } from "@/lib/ui-strings";
import { latestCheckedAt } from "@/lib/page-schema";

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

/** True when a JSON-LD value (object, array or @graph) declares the type. */
function declaresType(value: unknown, type: string): boolean {
  if (Array.isArray(value)) return value.some((item) => declaresType(item, type));
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const nodeType = record["@type"];
  const types = Array.isArray(nodeType) ? nodeType : [nodeType];
  if (types.includes(type)) return true;
  return Object.values(record).some((nested) => declaresType(nested, type));
}

/** The approved FAQ entries, mirrored into a declared FAQPage node. */
function withFaqSchema(schema: unknown, entries: PageContent["faq"]): unknown {
  if (!entries?.length) return schema;
  const mainEntity = entries.map((entry) => ({
    "@type": "Question",
    name: entry.question,
    acceptedAnswer: { "@type": "Answer", text: entry.answer },
  }));
  // An existing FAQPage is synchronized, not duplicated: its questions and
  // answers become the page's approved ones.
  const rewrite = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(rewrite);
    if (!value || typeof value !== "object") return value;
    const record = { ...(value as Record<string, unknown>) };
    const nodeType = record["@type"];
    const types = Array.isArray(nodeType) ? nodeType : [nodeType];
    if (types.includes("FAQPage")) record.mainEntity = mainEntity;
    const graph = record["@graph"];
    if (Array.isArray(graph)) record["@graph"] = graph.map(rewrite);
    return record;
  };
  const synced = rewrite(schema);
  if (declaresType(synced, "FAQPage")) return synced;
  const faqPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
  if (Array.isArray(synced)) return [...synced, faqPage];
  if (synced && typeof synced === "object") {
    const record = synced as Record<string, unknown>;
    if (Array.isArray(record["@graph"])) return { ...record, "@graph": [...record["@graph"], faqPage] };
    return { "@context": "https://schema.org", "@graph": [synced, faqPage] };
  }
  return faqPage;
}

/** A plain WebPage node so every page carries a freshness home (dateModified). */
function withPageNode(schema: unknown, title: string, url: string): unknown {
  if (declaresType(schema, "WebPage")) return schema;
  const webPage = { "@type": "WebPage", name: title, url };
  if (Array.isArray(schema)) return [...schema, webPage];
  if (schema && typeof schema === "object") {
    const record = schema as Record<string, unknown>;
    if (Array.isArray(record["@graph"])) return { ...record, "@graph": [...record["@graph"], webPage] };
    return { "@context": "https://schema.org", "@graph": [schema, webPage] };
  }
  return webPage;
}

/** Stamp author and dates onto Article/WebPage nodes the way PageRenderer does. */
function completeSchema(value: unknown, ctx: { date: string | null; author: string | null }): unknown {
  if (Array.isArray(value)) return value.map((item) => completeSchema(item, ctx));
  if (!value || typeof value !== "object") return value;
  const record = { ...(value as Record<string, unknown>) };
  const nodeType = record["@type"];
  const types = Array.isArray(nodeType) ? nodeType : [nodeType];
  if (types.includes("Article")) {
    if (ctx.author) record.author = { "@type": "Organization", name: ctx.author };
    if (ctx.date) {
      record.datePublished = ctx.date;
      record.dateModified = ctx.date;
    }
  }
  if (types.includes("WebPage") || types.includes("ContactPage") || types.includes("AboutPage")) {
    if (ctx.author && !record.author) record.author = { "@type": "Organization", name: ctx.author };
    if (ctx.date) record.dateModified = ctx.date;
  }
  const graph = record["@graph"];
  if (Array.isArray(graph)) record["@graph"] = graph.map((item) => completeSchema(item, ctx));
  return record;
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
  // Freshness and completion: the page's own latest date (or the route's
  // lastModified), a WebPage node to carry it, the FAQ mirrored into schema,
  // and author/date stamps — the same rules the template renderer applies.
  const pageDate = latestCheckedAt(content) ?? (route as Route & { lastModified?: string }).lastModified ?? null;
  const schemaAuthor = siteConfig.brandName || null;
  let schema: unknown = content.schema ?? null;
  schema = withFaqSchema(schema, content.faq);
  schema = withPageNode(schema, title, canonical);
  const jsonLd = schema
    ? JSON.stringify(completeSchema(rewriteSchemaUrls(schema), { date: pageDate, author: schemaAuthor }))
    : null;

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
        {pageDate ? <meta property="article:modified_time" content={pageDate} /> : null}
        {ogImage ? <meta property="og:image" content={absoluteSiteUrl(ogImage)} /> : null}
        <meta name="twitter:card" content={ogImage ? "summary_large_image" : "summary"} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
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
      </body>
    </html>
  );
}
