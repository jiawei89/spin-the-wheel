// Renders approved copy strings, resolving the markdown-style links the
// content files use ([label](/route/)) into real anchors, so copy is never
// shown raw.
import type { ReactNode } from "react";

export function richCopy(text: string): ReactNode {
  if (!text) return null;
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/g);
  if (parts.length === 1) return text;
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(parts[i]);
    if (parts[i + 1] !== undefined) {
      const href = parts[i + 2];
      const external = /^https?:/.test(href);
      out.push(
        <a key={i} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {parts[i + 1]}
        </a>,
      );
    }
  }
  return out;
}
