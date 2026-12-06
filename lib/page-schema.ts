// The JSON-LD completion the document wrapper applies to every native page:
// the same rules the template renderer applies (page-type completion, FAQ
// sync, brand author, dates), kept beside PageDocument so both render paths
// produce alike structured data.
import type { Route } from "./site-config";
import { normalizeRoutePath } from "./site-config";
import type { PageContent } from "./content";

const HOWTO_ONLY_FIELDS = ["step", "supply", "tool", "totalTime", "estimatedCost", "yield", "prepTime", "performTime"];

function breadcrumbListItem(name: string, url: string, position: number) {
  return {
    "@type": "ListItem",
    position,
    name,
    item: { "@type": "WebPage", "@id": url, name, url },
  };
}

/** True when a JSON-LD value (object, array or @graph) declares the type anywhere. */
export function jsonLdDeclares(value: unknown, type: string): boolean {
  if (Array.isArray(value)) return value.some((item) => jsonLdDeclares(item, type));
  if (!value || typeof value !== "object") return false;
  const node = value as Record<string, unknown>;
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  if (types.includes(type)) return true;
  return Object.values(node).some((child) => jsonLdDeclares(child, type));
}

/** An About, Contact or legal page is not an Article: name its real page type. */
export function routePageType(route: Route): "AboutPage" | "ContactPage" | "WebPage" | null {
  const path = normalizeRoutePath(route.path);
  if (path === "/about") return "AboutPage";
  if (path === "/contact") return "ContactPage";
  if (route.routeArchetype === "legal") return "WebPage";
  return null;
}

function sameName(a: unknown, b: string | null): boolean {
  return typeof a === "string" && Boolean(b) && a.trim().toLowerCase() === String(b).trim().toLowerCase();
}

export function latestCheckedAt(content: PageContent): string | null {
  // Any date the page's own copy carries, latest first — the freshness the
  // document vouches for.
  const matches = JSON.stringify(content).match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  if (!matches.length) return null;
  matches.sort();
  return matches[matches.length - 1];
}

// Copy edits update content.faq independently of the originally authored
// schema. Keep its FAQ entities current, including @graph/array forms, and
// retain their IDs so other graph nodes keep resolving to the same entity.
export function synchronizeFaqJsonLd(schema: unknown, entries: PageContent["faq"]) {
  let hasFaq = false;
  const mainEntity = (entries ?? []).map((entry) => ({
    "@type": "Question", name: entry.question,
    acceptedAnswer: { "@type": "Answer", text: entry.answer },
  }));
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(visit);
    if (!value || typeof value !== "object") return value;
    const node = { ...(value as Record<string, unknown>) };
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    if (types.includes("FAQPage")) {
      if (mainEntity.length) {
        node.mainEntity = mainEntity;
        hasFaq = true;
      } else {
        // No visible FAQ remains. Retain the page identity and other types,
        // but never leave the old hidden questions in the document.
        const remaining = types.filter((type) => type !== "FAQPage");
        node["@type"] = remaining.length ? (remaining.length === 1 ? remaining[0] : remaining) : "WebPage";
        delete node.mainEntity;
      }
    }
    for (const [key, child] of Object.entries(node)) node[key] = visit(child);
    return node;
  };
  const value = visit(schema);
  return { value, hasFaq };
}

export function completeJsonLd(
  value: unknown,
  ctx: { title: string; h1: string; url: string; date: string | null; author: string | null; homeUrl: string; pageType: "AboutPage" | "ContactPage" | "WebPage" | null },
): unknown {
  if (Array.isArray(value)) {
    // A HowTo beside the page's own Article describes the same page twice;
    // turned into an Article it would be a second Article for one page, so it
    // goes and the Article stands. A HowTo alone becomes the Article below.
    const declaresAny = (item: unknown, list: readonly string[]) => Boolean(item) && typeof item === "object"
      && ([] as unknown[]).concat((item as Record<string, unknown>)["@type"]).some((type) => typeof type === "string" && list.includes(type));
    const ownArticle = value.some((item) => declaresAny(item, ["Article", "NewsArticle", "BlogPosting"]) && !declaresAny(item, ["HowTo"]));
    const kept = ownArticle ? value.filter((item) => !declaresAny(item, ["HowTo"])) : value;
    return kept.map((item) => completeJsonLd(item, ctx));
  }
  if (!value || typeof value !== "object") return value;
  const node = { ...(value as Record<string, unknown>) };
  const rawTypes = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  let types = rawTypes.filter((entry): entry is string => typeof entry === "string");
  const retype = (from: readonly string[], to: string) => {
    if (!types.some((type) => from.includes(type))) return;
    types = [...new Set(types.map((type) => (from.includes(type) ? to : type)))];
    node["@type"] = types.length === 1 ? types[0] : types;
  };
  if (types.includes("HowTo")) {
    retype(["HowTo"], "Article");
    for (const field of HOWTO_ONLY_FIELDS) delete node[field];
  }
  // The site is its brand, not a person named after it: a Person carrying the
  // brand name beside an Organization with the same name is two entities for
  // one site. A real named author keeps its Person.
  if (types.includes("Person") && sameName(node.name, ctx.author)) {
    retype(["Person"], "Organization");
    delete node.worksFor;
    delete node.jobTitle;
    if (!node.url) node.url = ctx.homeUrl;
  }
  if (ctx.pageType) retype(["Article", "NewsArticle", "BlogPosting"], ctx.pageType);
  if (types.includes("BreadcrumbList") && Array.isArray(node.itemListElement)) {
    node.itemListElement = node.itemListElement.map((element, index) => {
      if (!element || typeof element !== "object") return element;
      const item = element as Record<string, unknown>;
      const name = typeof item.name === "string" && item.name.trim() ? item.name : ctx.title;
      const rawItem = item.item;
      const url = typeof rawItem === "string" ? rawItem
        : rawItem && typeof rawItem === "object" && typeof (rawItem as Record<string, unknown>)["@id"] === "string"
          ? String((rawItem as Record<string, unknown>)["@id"])
          : ctx.url;
      const position = typeof item.position === "number" ? item.position : index + 1;
      // Breadcrumb items are absolute URLs; the copy wrote "/guide/".
      let absolute = url;
      try { absolute = new URL(url, ctx.homeUrl).toString(); } catch { /* keep as written */ }
      return breadcrumbListItem(name, absolute, position);
    });
  }
  const brandAuthor = ctx.author ? { "@type": "Organization", name: ctx.author, url: ctx.homeUrl } : null;
  if (types.includes("Article") || types.includes("NewsArticle") || types.includes("BlogPosting")) {
    if (!node.author && brandAuthor) node.author = brandAuthor;
    if (!node.datePublished && ctx.date) node.datePublished = ctx.date;
    if (!node.dateModified && ctx.date) node.dateModified = ctx.date;
    node.headline = ctx.h1;
    // Article without a date is invalid structured data. Prefer WebPage over
    // an undated Article.
    if (typeof node.datePublished !== "string" && typeof node.dateModified !== "string") {
      node["@type"] = types.length === 1
        ? "WebPage"
        : types.map((type) => (type === "Article" || type === "NewsArticle" || type === "BlogPosting" ? "WebPage" : type));
    }
  }
  if (types.includes("WebPage") && !node.author && brandAuthor) {
    node.author = brandAuthor;
  }
  if (types.includes("WebPage") && !node.dateModified && ctx.date) node.dateModified = ctx.date;
  for (const [key, child] of Object.entries(node)) {
    if (key === "itemListElement") continue;
    node[key] = completeJsonLd(child, ctx);
  }
  return node;
}
