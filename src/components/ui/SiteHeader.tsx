"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { ready, mode, setMode, webgl } = useQuality();
  const carnet = useCarnet();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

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

        <nav id="nav-principale" className={styles.nav} aria-label="Navigation principale">
          <ul>
            {NAV.map((item) => {
              const active = item.match.some((m) => pathname === m || pathname.startsWith(m + "/"));
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={styles.link} data-active={active}>
                    {item.label}
                    {item.href === "/carnet" && ready && carnet.count > 0 && (
                      <span className={styles.badge} aria-label={`${carnet.count} pièce${carnet.count > 1 ? "s" : ""} gardée${carnet.count > 1 ? "s" : ""}`}>
                        {carnet.count}
                      </span>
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
              <button
                type="button"
                className={styles.mode}
                aria-pressed={mode === "light"}
                onClick={() => setMode(mode === "3d" ? "light" : "3d")}
                title={mode === "3d" ? "Passer en mode léger (images, sans 3D)" : "Revenir au mode 3D"}
              >
                {mode === "3d" ? "Mode léger" : "Mode 3D"}
              </button>
            ) : (
              <span className={styles.modeInfo}>Mode léger</span>
            ))}
          <SoundToggle />
          <button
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
