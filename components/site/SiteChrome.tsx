"use client";

// The shared chrome: header (brand, nav, the wheel-title entry the owner's
// P28 rule asks for) and footer (config groups, note). Pages pass the site
// config in as a prop — a client component never imports lib/site-config at
// run time (the type import below is erased at build).

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "@/lib/site-config";

const sameRoute = (href: string, pathname: string) => {
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
  return norm(href) === norm(pathname);
};

import RecoveryOffer from "@/components/RecoveryOffer";

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const pathname = usePathname();
  const activePath = currentPath ?? pathname ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openTitle = useCallback(() => {
    let current = "";
    try {
      current = localStorage.getItem("stw:title") ?? "";
    } catch {
      current = "";
    }
    setTitleDraft(current);
    setMenuOpen(false);
    dialogRef.current?.showModal();
  }, []);

  // The title lives above the wheel: saved locally, then announced to the
  // page's wheel through a window event (WheelTool listens for it).
  const commitTitle = useCallback((value: string) => {
    const v = value.trim().slice(0, 80);
    try {
      if (v) localStorage.setItem("stw:title", v);
      else localStorage.removeItem("stw:title");
    } catch {
      /* private mode: the title still shows for this visit */
    }
    window.dispatchEvent(new CustomEvent<string>("stw:title", { detail: v }));
    dialogRef.current?.close();
  }, []);

  const navLinks = config.nav
    .filter((item) => item.href !== "/")
    .map((item) => (
    <a
      key={item.href}
      href={item.href}
      aria-current={sameRoute(item.href, activePath) ? "page" : undefined}
    >
      {item.label}
    </a>
  ));

  return (
    <header className="site-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="wrap">
      <a className="brand" href="/">
        {config.brandLogo ? (
          <img className="brand-logo" src={config.brandLogo} width={30} height={30} alt="" />
        ) : null}
        {config.brandName}
      </a>
      <nav className="site-nav" aria-label={config.brandName}>
        {navLinks}
      </nav>
      <div className="header-actions">
        <button className="title-set" type="button" onClick={openTitle}>
          Name this wheel
        </button>
        <AccountArea />
      </div>
      <button
        className="menu-btn"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="mobileNav"
        onClick={() => setMenuOpen((v) => !v)}
      >
        {menuOpen ? "Close" : "Menu"}
      </button>
      <div className={menuOpen ? "mobile-nav open" : "mobile-nav"} id="mobileNav">
        {navLinks}
        <AccountArea layout="list" />
        <button className="title-set" type="button" onClick={openTitle}>
          Name this wheel
        </button>
      </div>
      </div>

      <dialog
        className="dialog"
        ref={dialogRef}
        aria-labelledby="wheelTitleDialogHeading"
        onClose={() => setMenuOpen(false)}
      >
        <h2 id="wheelTitleDialogHeading">Name this wheel</h2>
        <div className="setting">
          <label htmlFor="wheelTitleInput">Wheel title</label>
          <input
            id="wheelTitleInput"
            type="text"
            value={titleDraft}
            maxLength={80}
            placeholder="Friday raffle, Period 3, Game night…"
            onChange={(e) => setTitleDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitTitle(titleDraft);
              }
            }}
          />
        </div>
        <div className="dialogkeys">
          <button className="btn-secondary" type="button" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button className="btn-primary" type="button" onClick={() => commitTitle(titleDraft)}>
            Save title
          </button>
        </div>
      </dialog>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <>
    <RecoveryOffer />
    <footer className="site-footer">
      <div className="wrap">
      <div className="footerwrap">
        {(config.footerGroups ?? []).map((group) => (
          <div className="footergroup" key={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="footernote">{config.footerNote ?? ""}</p>
        {config.contactEmail ? (
          <p className="footernote">
            Contact:{" "}
            <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>
          </p>
        ) : null}
      </div>
      </div>
    </footer>
    </>
  );
}
