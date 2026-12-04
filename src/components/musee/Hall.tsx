"use client";

/**
 * Page d'entrée : la rotonde en 3D. Les six ailes sont aussi de vrais liens (sans JavaScript, au clavier, au lecteur
 * d'écran) ; avec JavaScript, choisir une aile fait marcher le visiteur jusqu'à elle avant d'ouvrir sa page.
 */
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { AILES, NOMS_AILES } from "@/data/musee";
import { adresseAile, type Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import type { Visite } from "./Rotonde";
import styles from "./Hall.module.css";

const Rotonde = dynamic(() => import("./Rotonde"), { ssr: false });

export function Hall({ langue }: { langue: Langue }) {
  const d = DICTIONNAIRES[langue].accueil;
  const router = useRouter();
  const visite = useRef<Visite>({ lacet: 0, choix: null, passer: false, reduit: false, survol: null });
  const voile = useRef<HTMLDivElement>(null);
  const [survol, setSurvol] = useState<number | null>(null);
  const [entree, setEntree] = useState(true);

  useEffect(() => {
    visite.current.reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    AILES.forEach((a) => router.prefetch(adresseAile(langue, a)));
    const fin = window.setTimeout(() => setEntree(false), 6000);
    const passer = () => {
      visite.current.passer = true;
      setEntree(false);
    };
    window.addEventListener("wheel", passer, { once: true, passive: true });
    window.addEventListener("keydown", passer, { once: true });
    return () => {
      window.clearTimeout(fin);
      window.removeEventListener("wheel", passer);
      window.removeEventListener("keydown", passer);
    };
  }, [router, langue]);

  const choisir = useCallback((i: number) => {
    if (visite.current.choix !== null) return;
    visite.current.passer = true;
    visite.current.choix = i;
    setEntree(false);
  }, []);
  const survoler = useCallback((i: number | null) => {
    visite.current.survol = i;
    setSurvol(i);
  }, []);
  const arrivee = useCallback((i: number) => router.push(adresseAile(langue, AILES[i])), [router, langue]);
  const surVoile = useCallback((o: number) => {
    if (voile.current) voile.current.style.opacity = String(o);
  }, []);

  // regarder autour de soi : glisser (souris ou doigt)
  const glisse = useRef<{ x: number; id: number } | null>(null);
  const bas = (e: React.PointerEvent) => {
    glisse.current = { x: e.clientX, id: e.pointerId };
  };
  const bouge = (e: React.PointerEvent) => {
    const g = glisse.current;
    if (!g || g.id !== e.pointerId) return;
    visite.current.lacet += ((e.clientX - g.x) / window.innerWidth) * 2.4;
    g.x = e.clientX;
  };
  const haut = () => (glisse.current = null);

  return (
    <div className={styles.hall}>
      <h1 className="sr-only">{DICTIONNAIRES[langue].ui.marque}</h1>
      <div className={styles.scene} aria-hidden="true" onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut} onPointerLeave={haut}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ fov: 58, near: 0.1, far: 80, position: [0, 1.6, 11] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
          }}
        >
          <Rotonde langue={langue} visite={visite} onChoix={choisir} onSurvol={survoler} onArrivee={arrivee} onVoile={surVoile} />
        </Canvas>
      </div>
      <div ref={voile} className={styles.voile} aria-hidden="true" />

      <div className={styles.bas}>
        <p className={styles.aide} aria-hidden="true">
          {d.aide}
        </p>
        <nav aria-label={DICTIONNAIRES[langue].ui.ailes}>
          <ol className={styles.ailes}>
            {AILES.map((a, i) => (
              <li key={a}>
                <a
                  href={adresseAile(langue, a)}
                  className={styles.aile}
                  data-actif={survol === i || undefined}
                  onMouseEnter={() => survoler(i)}
                  onMouseLeave={() => survoler(null)}
                  onFocus={() => survoler(i)}
                  onBlur={() => survoler(null)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    choisir(i);
                  }}
                >
                  <span className={styles.numero}>{String(i + 1).padStart(2, "0")}</span>
                  {NOMS_AILES[a][langue]}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {entree && (
        <button
          type="button"
          className={styles.passer}
          onClick={() => {
            visite.current.passer = true;
            setEntree(false);
          }}
        >
          {d.passer}
        </button>
      )}
    </div>
  );
}
