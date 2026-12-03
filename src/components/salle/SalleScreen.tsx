"use client";

/**
 * Salle thématique = état « Pièce (360°) » : le visiteur se tient au centre de la rotonde, on regarde autour
 * en glissant, les pièces sont en arc sur leurs socles. Le DOM double la 3D : liste des pièces, étiquettes ancrées,
 * Précédent / Suivant (titre de la pièce voisine), cartel de la pièce sélectionnée, Sortir.
 * Sans 3D (mode léger, WebGL absent) : la même composition en images légères, mêmes cartels, mêmes actions.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { exhibitsDeSalle } from "@/components/exhibits/registry";
import SceneCanvas from "@/components/three/SceneCanvas";
import { Icon } from "@/components/ui/Icon";
import { PieceCartel } from "@/components/ui/PieceCartel";
import { SaveToNotebook } from "@/components/ui/SaveToNotebook";
import { StatusChip } from "@/components/ui/StatusChip";
import { getSalle, lienPiece, piecesDeSalle, type SalleSlug, type Statut } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import { AutresSalles, Collection } from "./Collection";
import { BASE_FOV, EYE_Y, computeSlots } from "./layout";
import type { Aim } from "./LookRig";
import SalleScene, { type SceneItem } from "./SalleScene";
import { SallePoster } from "./SallePoster";
import styles from "./SalleScreen.module.css";

export type Filtre = "toutes" | Statut;

const FILTRES: { id: Filtre; label: string }[] = [
  { id: "toutes", label: "Toutes" },
  { id: "documente", label: "Documentées" },
  { id: "imagine", label: "Imaginées" },
];

const STATUT_LABEL: Record<Statut, string> = { documente: "Histoire documentée", imagine: "Scénario imaginé" };

export default function SalleScreen({ slug }: { slug: SalleSlug }) {
  const router = useRouter();
  const { use3D, reducedMotion } = useQuality();
  const salle = getSalle(slug)!;

  /* ── contenu : pièces du registre, dans l'ordre chronologique ── */
  const items = useMemo<SceneItem[]>(() => {
    const bySlug = new Map(exhibitsDeSalle(slug).map((e) => [e.slug, e]));
    return piecesDeSalle(slug).flatMap((piece) => {
      const meta = bySlug.get(piece.slug);
      return meta ? [{ piece, meta }] : [];
    });
  }, [slug]);
  const slots = useMemo(() => computeSlots(items.map((i) => i.meta)), [items]);

  /* ── état ── */
  const [filter, setFilter] = useState<Filtre>("toutes");
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [aim, setAim] = useState<Aim>({ index: 0, nonce: 0 });
  const [sceneReady, setSceneReady] = useState(false);
  const [dragged, setDragged] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [composeX, setComposeX] = useState(0);

  const listRef = useRef<HTMLElement | null>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const doorLabelRef = useRef<HTMLElement | null>(null);

  const shown = useMemo(() => items.map((it) => filter === "toutes" || it.piece.statut === filter), [items, filter]);
  const visibleIdx = useMemo(() => shown.flatMap((s, i) => (s ? [i] : [])), [shown]);
  const total = items.length;
  const current = items[selected]?.piece ?? items[0]?.piece ?? null;
  const pos = visibleIdx.indexOf(selected);
  const prevIdx = pos > 0 ? visibleIdx[pos - 1] : null;
  const nextIdx = pos >= 0 && pos < visibleIdx.length - 1 ? visibleIdx[pos + 1] : null;

  const select = useCallback((i: number) => {
    setSelected(i);
    setAim((a) => ({ index: i, nonce: a.nonce + 1 }));
  }, []);

  const changeFilter = useCallback(
    (f: Filtre) => {
      setFilter(f);
      const nextShown = items.map((it) => f === "toutes" || it.piece.statut === f);
      if (!nextShown[selected]) {
        // la pièce sélectionnée sort du filtre : on passe à la plus proche qui reste
        const keep = nextShown.flatMap((s, i) => (s ? [i] : []));
        const nearest = keep.reduce((best, i) => (Math.abs(i - selected) < Math.abs(best - selected) ? i : best), keep[0] ?? 0);
        select(nearest);
      }
    },
    [items, selected, select],
  );

  // annonce vocale du changement de sélection (pas au chargement)
  const firstSel = useRef(true);
  useEffect(() => {
    if (firstSel.current) {
      firstSel.current = false;
      return;
    }
    const p = items[selected]?.piece;
    if (p) setAnnounce(`Pièce sélectionnée : ${p.titreCourt}, ${p.annee}. ${STATUT_LABEL[p.statut]}.`);
  }, [selected, items]);

  // la liste défile d'elle-même pour garder la pièce sélectionnée visible (jamais la page entière)
  useEffect(() => {
    const wrap = listRef.current;
    const el = wrap?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!wrap || !el || wrap.scrollHeight <= wrap.clientHeight + 1) return;
    const r = el.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    let dy = 0;
    if (r.top < w.top + 6) dy = r.top - w.top - 6;
    else if (r.bottom > w.bottom - 6) dy = r.bottom - w.bottom + 6;
    if (dy) wrap.scrollBy({ top: dy, behavior: reducedMotion ? "auto" : "smooth" });
  }, [selected, filter, reducedMotion]);

  // sur grand écran, le sujet est décalé vers la droite pour laisser la place au panneau de gauche
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1100px)");
    const f = () => setComposeX(mq.matches ? 0.02 : 0);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  // l'aide « glissez » disparaît d'elle-même
  useEffect(() => {
    if (!sceneReady) return;
    const t = window.setTimeout(() => setDragged(true), 14000);
    return () => window.clearTimeout(t);
  }, [sceneReady]);

  // sortie : la caméra recule, puis on rejoint le plan (la route change à l'arrivée)
  const exitTimer = useRef<number | null>(null);
  useEffect(() => () => void (exitTimer.current && window.clearTimeout(exitTimer.current)), []);
  const onExit = useCallback(
    (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (reducedMotion || !sceneReady) return; // navigation immédiate
      e.preventDefault();
      setExiting(true);
      exitTimer.current = window.setTimeout(() => router.push("/plan"), 760);
    },
    [reducedMotion, sceneReady, router],
  );

  const style = { "--teinte": salle.teinte } as CSSProperties;
  const countText = visibleIdx.length === total ? `${total} pièces` : `${visibleIdx.length} pièce${visibleIdx.length > 1 ? "s" : ""} sur ${total}`;

  return (
    <div className={styles.page} style={style}>
      <section className={styles.stage} aria-labelledby="salle-titre" data-exiting={exiting}>
        <Link href="/plan" className={styles.exit} onClick={onExit}>
          <Icon name="arrow-left" size={16} />
          Sortir
        </Link>

        {/* ── panneau : titre, filtres, liste équivalente ── */}
        <div className={styles.panel} data-salle-panel="">
          <header className={styles.head}>
            <p className="eyebrow">Salle {salle.numero}</p>
            <h1 id="salle-titre" className={styles.title}>
              {salle.titre}
            </h1>
            <span className={styles.rule} aria-hidden="true" />
            <p className={styles.lede}>{salle.accroche}</p>
          </header>

          <div className={styles.filters}>
            <div role="group" aria-label="Filtrer les pièces" className={styles.chips}>
              {FILTRES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn--ghost btn--sm ${styles.chip}`}
                  aria-pressed={filter === f.id}
                  onClick={() => changeFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className={styles.count} role="status" aria-live="polite">
              {countText}
            </p>
            <ul className={styles.legend} aria-label="Matières des reliefs">
              <li>
                <span className={styles.swatchBrass} aria-hidden="true" />
                Laiton : histoire documentée
              </li>
              <li>
                <span className={styles.swatchIvory} aria-hidden="true" />
                Porcelaine : scénario imaginé
              </li>
            </ul>
          </div>

          <nav ref={listRef} className={styles.listWrap} aria-label={`Pièces de la ${salle.titre.replace("Salle", "salle")}`}>
            <ol className={styles.list}>
              {visibleIdx.map((i) => {
                const p = items[i].piece;
                return (
                  <li key={p.slug}>
                    <button
                      type="button"
                      className={styles.entry}
                      aria-pressed={i === selected}
                      onClick={() => select(i)}
                      onMouseEnter={() => setHovered(i)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(i)}
                      onBlur={() => setHovered(null)}
                    >
                      <span className={styles.entryYear}>{p.annee}</span>
                      <span className={styles.entryName}>{p.titreCourt}</span>
                      <StatusChip statut={p.statut} className={styles.entryChip} />
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* ── la scène ── */}
        <div className={styles.scene}>
          <div className={styles.canvas}>
            <SceneCanvas
              poster={<SallePoster items={items} shown={shown} selected={selected} onSelect={select} />}
              camera={{ fov: BASE_FOV, near: 0.05, far: 60, position: [0, EYE_Y, 0.12] }}
              onReady={() => setSceneReady(true)}
            >
              <SalleScene
                salle={salle}
                items={items}
                slots={slots}
                selected={selected}
                hovered={hovered}
                shown={shown}
                aim={aim}
                composeX={composeX}
                labelRefs={labelRefs}
                doorLabelRef={doorLabelRef}
                exiting={exiting}
                onSelect={select}
                onHover={setHovered}
                onDragStart={() => setDragged(true)}
              />
            </SceneCanvas>
          </div>

          {use3D && sceneReady && (
            <div className={styles.labels}>
              {items.map(({ piece }, i) =>
                shown[i] ? (
                  <button
                    key={piece.slug}
                    type="button"
                    ref={(el) => {
                      labelRefs.current[i] = el;
                    }}
                    className={styles.label}
                    data-hover={hovered === i}
                    aria-pressed={i === selected}
                    aria-label={`${piece.titreCourt}, ${piece.annee}`}
                    onClick={() => select(i)}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(i)}
                    onBlur={() => setHovered(null)}
                  >
                    <span className={styles.labelYear}>{piece.annee}</span>
                    <span>{piece.titreCourt}</span>
                  </button>
                ) : null,
              )}
              {/* la porte verte : même sortie, en 3D (la version clavier est le lien « Sortir ») */}
              <button
                type="button"
                ref={(el) => {
                  doorLabelRef.current = el;
                }}
                className={`${styles.label} ${styles.labelDoor}`}
                aria-hidden="true"
                tabIndex={-1}
                onClick={(e) => {
                  if (reducedMotion) router.push("/plan");
                  else onExit(e);
                }}
              >
                <Icon name="arrow-left" size={14} />
                <span>Sortir</span>
              </button>
            </div>
          )}

          {use3D && sceneReady && (
            <p className={styles.hint} data-gone={dragged} aria-hidden="true">
              <Icon name="hand" size={18} />
              Faites glisser pour regarder autour de vous
            </p>
          )}
        </div>
        <div className={styles.scrim} aria-hidden="true" />

        {/* ── précédent / suivant (titre de la pièce voisine) + cartel ── */}
        <div className={styles.dock}>
          {(prevIdx !== null || nextIdx !== null) && (
          <nav className={styles.pager} aria-label="Pièces voisines">
            {prevIdx !== null ? (
              <button
                type="button"
                className={styles.pagerBtn}
                data-dir="prev"
                aria-label={`Pièce précédente : ${items[prevIdx].piece.titreCourt}`}
                onClick={() => select(prevIdx)}
              >
                <span className={styles.pagerCap}>
                  <Icon name="arrow-left" size={14} /> Précédente
                </span>
                <span className={styles.pagerTitle}>{items[prevIdx].piece.titreCourt}</span>
              </button>
            ) : null}
            {nextIdx !== null ? (
              <button
                type="button"
                className={styles.pagerBtn}
                data-dir="next"
                aria-label={`Pièce suivante : ${items[nextIdx].piece.titreCourt}`}
                onClick={() => select(nextIdx)}
              >
                <span className={styles.pagerCap}>
                  Suivante <Icon name="arrow-right" size={14} />
                </span>
                <span className={styles.pagerTitle}>{items[nextIdx].piece.titreCourt}</span>
              </button>
            ) : null}
          </nav>
          )}

          {current ? (
          <section className={styles.cartelZone} aria-label="Pièce sélectionnée">
            <PieceCartel key={current.slug} piece={current} as="h2" compact className={styles.cartel}>
              <p className="cartel__text">{current.evenement}</p>
              <p className={styles.size}>
                <strong>Taille réelle&nbsp;:</strong> {current.tailleReelle}
              </p>
              <div className={styles.actions}>
                <Link className="btn btn--primary" href={lienPiece(current.slug, "salle")}>
                  Observer la pièce
                  <Icon name="arrow-right" size={18} />
                </Link>
                <SaveToNotebook slug={current.slug} onPaper />
              </div>
            </PieceCartel>
          </section>
          ) : (
            <p className={styles.empty}>Cette salle n&apos;expose pas encore de pièce.</p>
          )}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
      </section>

      <Collection
        salle={salle}
        pieces={items.map((i) => i.piece).filter((_, i) => shown[i])}
        total={total}
        filter={filter}
        onReset={() => changeFilter("toutes")}
      />
      <AutresSalles courante={salle.slug} />
    </div>
  );
}
