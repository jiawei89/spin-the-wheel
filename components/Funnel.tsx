"use client";

import { useEffect } from "react";
import { initShipsiteFunnel } from "@/lib/funnel";

/** Mounts once per page (app/layout.tsx): installs the selling-funnel
 *  delegate, which measures paywall cards' shown moments and checkout
 *  clicks on every page that renders them (the wheel tool's entry-offer
 *  card, the pricing page's buy controls). */
export default function Funnel() {
  useEffect(() => {
    initShipsiteFunnel();
  }, []);
  return null;
}
