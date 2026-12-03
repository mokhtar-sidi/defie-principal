"use client";

/**
 * Panneau « Explorer » (colonne gauche du plan, feuille repliable sous la maquette sur mobile).
 * Deux routes vers les mêmes pièces — « Par salle » (le lieu) et « Par époque » (documenté / imaginé) — en onglets WAI-ARIA,
 * chaque entrée est un accordéon « + » qui se déplie en pièces. Tout est utilisable au clavier : c'est l'équivalent complet
 * de la maquette 3D (qui reste un repère visuel et souris).
 *
 * Règle d'or : le vert vif ne marque ici que la SÉLECTION (ligne dépliée) ; le survol reprend la teinte de la salle.
 */
import Link from "next/link";
import { useId, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { StatusChip } from "@/components/ui/StatusChip";
import { PIECES, PIECE_CLE, SALLES, getSalle, lienPiece, piecesDeSalle, type Piece, type SalleSlug, type Statut } from "@/data/collection";
import type { LieuSlug } from "@/components/three/museumLayout";
import styles from "./ExplorePanel.module.css";

export type EnterTarget = SalleSlug | "hall" | "entree";

export interface ExplorePanelProps {
  /** Lieu survolé dans la maquette, sur une étiquette ou dans la liste : la ligne correspondante s'illumine. */
  hover: LieuSlug | null;
  onHover: (slug: SalleSlug | null) => void;
  /** Salle sélectionnée (ligne dépliée) ; reflétée en surbrillance forte dans la maquette. */
  selected: SalleSlug | null;
  onSelect: (slug: SalleSlug | null) => void;
  /** Entrer dans une salle : le parent peut neutraliser le lien pour jouer le vol de caméra avant de naviguer. */
  onEnter: (target: EnterTarget, e: MouseEvent<HTMLElement>) => void;
}

type TabId = "salle" | "epoque";
const TABS: { id: TabId; label: string }[] = [
  { id: "salle", label: "Par salle" },
  { id: "epoque", label: "Par époque" },
];

interface Epoque {
  statut: Statut;
  titre: string;
  icone: "landmark" | "sparkle";
  de: number;
  a: number;
  pieces: Piece[];
}

const EPOQUES: Epoque[] = (["documente", "imagine"] as const).map((statut) => {
  const pieces = PIECES.filter((p) => p.statut === statut).sort((a, b) => a.annee - b.annee);
  return {
    statut,
    titre: statut === "documente" ? "Histoire documentée" : "Scénario imaginé",
    icone: statut === "documente" ? "landmark" : "sparkle",
    de: pieces[0].annee,
    a: pieces[pieces.length - 1].annee,
    pieces,
  };
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" className={styles.chevron}>
      <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Pieces({ pieces, onHover, withSalle = false }: { pieces: Piece[]; onHover: (slug: SalleSlug | null) => void; withSalle?: boolean }) {
  return (
    <ul className={styles.pieces}>
      {pieces.map((p) => {
        const salle = getSalle(p.salle);
        return (
          <li key={p.slug}>
            <Link
              href={lienPiece(p.slug, "plan")}
              className={styles.piece}
              style={{ "--teinte": salle?.teinte } as CSSProperties}
              onPointerEnter={() => onHover(p.salle)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(p.salle)}
              onBlur={() => onHover(null)}
            >
              <span className={styles.year}>{p.annee}</span>
              <span className={styles.pieceBody}>
                <span className={styles.pieceTitle}>{p.titreCourt}</span>
                <span className={styles.pieceMeta}>
                  {withSalle && (
                    <span className={styles.salleTag}>
                      <i aria-hidden="true" /> {salle?.nom}
                    </span>
                  )}
                  <StatusChip statut={p.statut} />
                </span>
              </span>
              <Icon name="arrow-right" size={16} className={styles.go} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ExplorePanel({ hover, onHover, selected, onSelect, onEnter }: ExplorePanelProps) {
  const uid = useId();
  const [tab, setTab] = useState<TabId>("salle");
  const [open, setOpen] = useState(true); // feuille mobile
  const [epoques, setEpoques] = useState<Statut[]>([]);

  const cible = getSalle(selected ?? "energie")!;
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let n = i;
    if (e.key === "ArrowRight") n = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") n = (i + TABS.length - 1) % TABS.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = TABS.length - 1;
    else return;
    e.preventDefault();
    setTab(TABS[n].id);
    document.getElementById(`${uid}-tab-${TABS[n].id}`)?.focus();
  };

  return (
    <section className={styles.panel} aria-labelledby={`${uid}-titre`} data-collapsed={!open || undefined}>
      <div className={styles.head}>
        <Reveal delay={0.05} y={14}>
          <p className="eyebrow">Répertoire spatial</p>
          <h1 id={`${uid}-titre`} className={styles.title}>
            Choisissez une salle
          </h1>
        </Reveal>
        <button type="button" className={styles.sheetToggle} aria-expanded={open} aria-controls={`${uid}-corps`} onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">{open ? "Replier la liste des salles" : "Déplier la liste des salles"}</span>
          <Chevron />
        </button>
      </div>

      <div id={`${uid}-corps`} className={styles.body}>
        <Reveal delay={0.12} y={14}>
          <p className={styles.lede}>Le musée est une maquette : faites-la tourner, rendez ses murs transparents, puis entrez par l’aile de votre choix.</p>
        </Reveal>

        <Reveal delay={0.18} y={14}>
          <div role="tablist" aria-label="Parcourir le musée" className={styles.tabs}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`${uid}-panneau-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                className={styles.tab}
                onClick={() => setTab(t.id)}
                onKeyDown={onTabKey}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Reveal>

        {/* ── Par salle ── */}
        <div role="tabpanel" id={`${uid}-panneau-salle`} aria-labelledby={`${uid}-tab-salle`} hidden={tab !== "salle"} className={styles.tabpanel}>
          <ul className={styles.list}>
            {SALLES.map((s, i) => {
              const ouvert = selected === s.slug;
              const pieces = piecesDeSalle(s.slug);
              const idBtn = `${uid}-b-${s.slug}`;
              const idReg = `${uid}-r-${s.slug}`;
              return (
                <Reveal as="li" key={s.slug} delay={0.24 + i * 0.07} y={16} className={styles.item}>
                  <div className={styles.itemInner} data-open={ouvert || undefined} data-hover={(hover === s.slug && !ouvert) || undefined} style={{ "--teinte": s.teinte } as CSSProperties}>
                    <h2 className={styles.itemHead}>
                      <button
                        type="button"
                        id={idBtn}
                        className={styles.row}
                        aria-expanded={ouvert}
                        aria-controls={idReg}
                        onClick={() => onSelect(ouvert ? null : s.slug)}
                        onPointerEnter={() => onHover(s.slug)}
                        onPointerLeave={() => onHover(null)}
                        onFocus={() => onHover(s.slug)}
                        onBlur={() => onHover(null)}
                      >
                        <span className={styles.num} aria-hidden="true">
                          {s.numero}
                        </span>
                        <Icon name={s.icone} size={22} className={styles.rowIcon} />
                        <span className={styles.rowText}>
                          <span className={styles.rowTitle}>{s.titre}</span>
                          <span className={styles.rowSub}>{s.accroche}</span>
                        </span>
                        <span className={styles.plus} aria-hidden="true" />
                      </button>
                    </h2>
                    <div className={styles.fold} data-open={ouvert || undefined}>
                      <div id={idReg} role="region" aria-labelledby={idBtn} inert={!ouvert} className={styles.foldInner}>
                        <Link
                          href={`/salle/${s.slug}`}
                          className={styles.enter}
                          onClick={(e) => onEnter(s.slug, e)}
                          onPointerEnter={() => onHover(s.slug)}
                          onPointerLeave={() => onHover(null)}
                        >
                          Entrer dans la salle {s.nom}
                          <Icon name="arrow-right" size={16} />
                        </Link>
                        <p className={styles.nb}>
                          {pieces.length}&nbsp;pièces à découvrir, de {pieces[0].annee} à {pieces[pieces.length - 1].annee}
                        </p>
                        <Pieces pieces={pieces} onHover={onHover} />
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </div>

        {/* ── Par époque ── */}
        <div role="tabpanel" id={`${uid}-panneau-epoque`} aria-labelledby={`${uid}-tab-epoque`} hidden={tab !== "epoque"} className={styles.tabpanel}>
          <ul className={styles.list}>
            {EPOQUES.map((ep) => {
              const ouvert = epoques.includes(ep.statut);
              const idBtn = `${uid}-be-${ep.statut}`;
              const idReg = `${uid}-re-${ep.statut}`;
              return (
                <li key={ep.statut} className={styles.item}>
                  <div className={styles.itemInner} data-open={ouvert || undefined} data-statut={ep.statut}>
                    <h2 className={styles.itemHead}>
                      <button
                        type="button"
                        id={idBtn}
                        className={`${styles.row} ${styles.rowEp}`}
                        aria-expanded={ouvert}
                        aria-controls={idReg}
                        onClick={() => setEpoques((l) => (l.includes(ep.statut) ? l.filter((x) => x !== ep.statut) : [...l, ep.statut]))}
                      >
                        <span className={styles.num} aria-hidden="true">
                          <Icon name={ep.icone} size={18} />
                        </span>
                        <span className={styles.rowText}>
                          <span className={styles.rowTitle}>{ep.titre}</span>
                          <span className={styles.rowSub}>
                            {ep.de}–{ep.a} · {ep.pieces.length}&nbsp;pièces
                          </span>
                        </span>
                        <span className={styles.plus} aria-hidden="true" />
                      </button>
                    </h2>
                    <div className={styles.fold} data-open={ouvert || undefined}>
                      <div id={idReg} role="region" aria-labelledby={idBtn} inert={!ouvert} className={styles.foldInner}>
                        <Pieces pieces={ep.pieces} onHover={onHover} withSalle />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.primaryWrap}>
          {tab === "salle" ? (
            <Link href={`/salle/${cible.slug}`} className={`btn btn--primary ${styles.primary}`} onClick={(e) => onEnter(cible.slug, e)}>
              Entrer dans la salle {cible.nom}
              <Icon name="arrow-right" size={18} />
            </Link>
          ) : (
            <Link href="/chronologie" className={`btn btn--primary ${styles.primary}`}>
              Ouvrir la chronologie
              <Icon name="arrow-right" size={18} />
            </Link>
          )}
        </div>
        <Link href={lienPiece(PIECE_CLE, "plan")} className={styles.keyLink} onClick={(e) => onEnter("hall", e)}>
          <Icon name="key" size={18} />
          <span>Commencer par la pièce n°&nbsp;1&nbsp;: la clé</span>
        </Link>
      </div>
    </section>
  );
}
