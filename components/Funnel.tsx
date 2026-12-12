"use client";

import { initShipsiteFunnel } from "@/lib/funnel";

/** Installs the selling-funnel delegate at module load, before any effect or
 *  mark can render: it measures paywall cards' shown moments and checkout
 *  clicks on every page that renders them (the wheel tool's entry-offer
 *  card, the pricing page's buy controls). Mounted once per page
 *  (app/layout.tsx); the install itself is guarded, so however many copies
 *  load, one watches. */
if (typeof window !== "undefined") initShipsiteFunnel();

export default function Funnel() {
  return null;
}
