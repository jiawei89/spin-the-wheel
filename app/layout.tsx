// Importing globals.css is what pulls the Tailwind theme into Next's CSS
// pipeline (compiled, hashed, and linked into the document head). PageRenderer
// owns <html>/<head>, but Next 16 hoists imported stylesheets into the
// rendered head via React's stylesheet precedence, so the link lands beside
// the site's recipe sheet.
import "./globals.css";
import "./tool-extras.css";

import type { ReactNode } from "react";

import AnalyticsTags from "@/components/site/AnalyticsTags";

export default function RootLayout({ children }: { children: ReactNode }) {
  // Page components render the full document (html/head/body), the way this
  // template's renderer did; this layout is the passthrough that pulls in the
  // site stylesheet. Pages own their metadata. AnalyticsTags renders nothing:
  // it appends the owner's analytics tags (lib/site-config.json
  // analyticsTags) to the head on the production build only.
  return (
    <>
      {children}
      <AnalyticsTags />
    </>
  );
}
