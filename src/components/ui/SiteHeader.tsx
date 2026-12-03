"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCarnet } from "@/lib/carnet";
import { useQuality } from "@/lib/quality";
import { Icon } from "./Icon";
import { SoundToggle } from "./SoundToggle";
import styles from "./SiteHeader.module.css";

const NAV = [
  { href: "/plan", label: "Explorer", match: ["/plan", "/salle", "/piece", "/souvenir"] },
  { href: "/chronologie", label: "Chronologie", match: ["/chronologie"] },
  { href: "/visite", label: "Visite guidée", match: ["/visite"] },
  { href: "/carnet", label: "Mon carnet", match: ["/carnet"] },
];

/** Régions masquées (inertes) pendant que le menu mobile couvre la page. */
const FOND_DU_MENU = "#contenu, #pied-de-page";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { ready, mode, setMode, webgl } = useQuality();
  const carnet = useCarnet();
  const navRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Menu mobile ouvert : page figée et inerte, focus sur le premier lien, Échap rend le focus au bouton.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const fond = Array.from(document.querySelectorAll<HTMLElement>(FOND_DU_MENU));
    const bureau = window.matchMedia("(min-width: 961px)");
    const fermer = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      burgerRef.current?.focus();
    };
    html.style.overflow = "hidden";
    fond.forEach((el) => (el.inert = true));
    navRef.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    document.addEventListener("keydown", onKey);
    bureau.addEventListener("change", fermer); // passage en largeur bureau : le menu n'a plus lieu d'être
    return () => {
      html.style.overflow = "";
      fond.forEach((el) => (el.inert = false));
      document.removeEventListener("keydown", onKey);
      bureau.removeEventListener("change", fermer);
    };
  }, [open]);

  const nbGardees = ready ? carnet.count : 0;

  return (
    <header className={styles.header} data-scrolled={scrolled} data-open={open}>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <div className={styles.bar}>
        <Link href="/" className={styles.brand} aria-label="Mémoires de 2046 — accueil">
          <span className={styles.mono} aria-hidden="true">
            M<i>/</i>46
          </span>
          <span className={styles.brandName}>Mémoires de 2046</span>
        </Link>

        <nav ref={navRef} id="nav-principale" className={styles.nav} aria-label="Navigation principale">
          <ul>
            {NAV.map((item) => {
              const active = item.match.some((m) => pathname === m || pathname.startsWith(m + "/"));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={styles.link}
                    data-active={active}
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                    {item.href === "/carnet" && nbGardees > 0 && (
                      <>
                        <span className={styles.badge} aria-hidden="true">
                          {nbGardees}
                        </span>
                        <span className="sr-only">
                          {` (${nbGardees} pièce${nbGardees > 1 ? "s" : ""} gardée${nbGardees > 1 ? "s" : ""})`}
                        </span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className={styles.navFoot}>
            <span className={styles.team}>Équipe 404</span>
          </div>
        </nav>

        <div className={styles.right}>
          <span className={styles.team}>Équipe 404</span>
          {ready &&
            (webgl ? (
              // Intitulé fixe, l'état est porté par aria-pressed (comme « Son d'ambiance »)
              <button
                type="button"
                className={styles.mode}
                aria-pressed={mode === "light"}
                onClick={() => setMode(mode === "3d" ? "light" : "3d")}
                title={mode === "3d" ? "Passer en mode léger (sans 3D)" : "Revenir au mode 3D"}
              >
                Mode léger
              </button>
            ) : (
              <span className={styles.modeInfo} title="La 3D n’est pas disponible sur cet appareil">
                Mode léger
              </span>
            ))}
          <SoundToggle />
          <button
            ref={burgerRef}
            type="button"
            className={styles.burger}
            aria-expanded={open}
            aria-controls="nav-principale"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "close" : "menu"} size={24} />
          </button>
        </div>
      </div>
    </header>
  );
}
