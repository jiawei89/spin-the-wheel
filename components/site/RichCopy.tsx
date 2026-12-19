// Renders approved copy strings, resolving the markdown-style links the
// content files use ([label](/route/)) into real anchors and the **bold**
// labels into strong elements, so copy is never shown raw.
import type { ReactNode } from "react";

export function richCopy(text: string): ReactNode {
  if (!text) return null;
  if (!text.includes("**") && !text.includes("[")) return text;
  const out: ReactNode[] = [];
  const boldParts = text.split(/\*\*([^*]+)\*\*/g);
  boldParts.forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 1) {
      out.push(<strong key={`b${i}`}>{withLinks(part, i)}</strong>);
    } else {
      out.push(withLinks(part, i));
    }
  });
  return out;
}

function withLinks(text: string, keyBase: number): ReactNode {
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/g);
  if (parts.length === 1) return text;
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(parts[i]);
    if (parts[i + 1] !== undefined) {
      const href = parts[i + 2];
      const external = /^https?:/.test(href);
      out.push(
        <a key={`${keyBase}-${i}`} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {parts[i + 1]}
        </a>,
      );
    }
  }
  return out;
}
