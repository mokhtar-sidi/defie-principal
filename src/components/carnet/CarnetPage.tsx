"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getPiece } from "@/data/collection";
import { useCarnet } from "@/lib/carnet";
import { useQuality } from "@/lib/quality";
import { PageBlanche, PageVide } from "./CarnetVide";
import { Livre } from "./Livre";
import { MesureurPages } from "./MesureurPages";
import { PageCarnet, PageSquelette, type Cote } from "./PageCarnet";
import { Pagination } from "./Pagination";
import { PanneauCollection, type LigneCollection } from "./PanneauCollection";
import { construireCarnet, indexDeDoublePage, ordreDesPieces, type DoublePageCarnet } from "./doublesPages";
import { NOM_FICHIER, composerMarkdown, telecharger } from "./exporter";
import { useMediaQuery } from "./useMediaQuery";
import styles from "./CarnetPage.module.css";

/** Durée du tourne-page (doit correspondre à Livre.module.css). */
const DUREE_TOURNE_MS = 950;
/** Temps laissé pour annuler un retrait. */
const DUREE_ANNULATION_MS = 9000;

interface Tourne {
  de: DoublePageCarnet;
  vers: DoublePageCarnet;
  sens: "suivant" | "precedent";
}

interface Retrait {
  slug: string;
  titre: string;
  /** Pièces qui précédaient / suivaient celle-ci : permet de la remettre exactement à sa place. */
  avant: string[];
  apres: string[];
}

/** Double page demandée dans l'adresse (?piece=<clé ou slug>), pour retrouver sa place après actualisation. */
function lireCleDemandee(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("piece") || null;
}

export default function CarnetPage() {
  const carnet = useCarnet();
  const { add, remove, setReflexion, setMotFinal } = carnet;
  const { reducedMotion } = useQuality();
  const ouvert = useMediaQuery("(min-width: 820px)"); // livre ouvert (2 pages) ou feuilles empilées
  const animer = ouvert && !reducedMotion;

  // Une double page par réalisation gardée (plusieurs peuvent montrer le même futur) ; chaque pièce gardée a sa ligne et sa double page
  const { doubles, cleDePiece } = useMemo(() => construireCarnet(carnet.entries), [carnet.entries]);
  const lignes = useMemo<LigneCollection[]>(
    () =>
      ordreDesPieces(carnet.entries).flatMap((slug) => {
        const piece = getPiece(slug);
        const cleDouble = cleDePiece.get(slug);
        return piece && cleDouble ? [{ slug, piece, cleDouble }] : [];
      }),
    [carnet.entries, cleDePiece],
  );

  const [cle, setCle] = useState<string | null>(lireCleDemandee);
  const [tourne, setTourne] = useState<Tourne | null>(null);
  const [retrait, setRetrait] = useState<Retrait | null>(null);
  const [hauteurPage, setHauteurPage] = useState<number | undefined>(undefined);
  const [annonce, setAnnonce] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const dernierIndex = useRef(0);
  const aNavigue = useRef(false);
  const focusApres = useRef<string | null>(null);
  const livreRef = useRef<HTMLElement>(null);
  const minuteurTourne = useRef<number | undefined>(undefined);
  const minuteurAnnulation = useRef<number | undefined>(undefined);
  const minuteurConfirmation = useRef<number | undefined>(undefined);

  // Double page courante : retrouvée par sa clé (stable quand on ajoute ou retire d'autres pièces)
  const indexCle = indexDeDoublePage(doubles, cle);
  const index = doubles.length === 0 ? 0 : indexCle >= 0 ? indexCle : Math.min(dernierIndex.current, doubles.length - 1);
  const courante = doubles[index] ?? null;

  useEffect(() => {
    dernierIndex.current = index;
    if (courante && courante.cle !== cle && !tourne) setCle(courante.cle);
  }, [index, courante, cle, tourne]);

  useEffect(
    () => () => {
      window.clearTimeout(minuteurTourne.current);
      window.clearTimeout(minuteurAnnulation.current);
      window.clearTimeout(minuteurConfirmation.current);
    },
    [],
  );

  // Pendant le tourne-page, l'indicateur et le panneau montrent déjà la double page d'arrivée
  const affichee = tourne ? tourne.vers : courante;
  const indexAffiche = affichee ? doubles.findIndex((d) => d.cle === affichee.cle) : 0;

  // L'adresse garde la double page ouverte (?piece=…) : l'actualisation retombe sur la même page
  useEffect(() => {
    if (!aNavigue.current || !affichee) return;
    const url = new URL(window.location.href);
    url.searchParams.set("piece", affichee.cle);
    window.history.replaceState(window.history.state, "", url);
  }, [affichee]);

  // Focus rendu après un ajout / un retrait (l'élément qui l'avait a disparu)
  useEffect(() => {
    const selecteur = focusApres.current;
    if (!selecteur) return;
    const el = document.querySelector<HTMLElement>(selecteur);
    if (el) {
      focusApres.current = null;
      el.focus();
    }
  }, [doubles, lignes]);

  /** Ramène le haut du livre à l'écran (téléphone : la page suivante commence en haut). */
  const montrerLivre = useCallback(() => {
    const el = livreRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < 72) el.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
  }, [reducedMotion]);

  const aller = useCallback(
    (cible: string) => {
      if (tourne) return;
      const j = doubles.findIndex((d) => d.cle === cible);
      if (j < 0 || j === index) {
        montrerLivre();
        return;
      }
      aNavigue.current = true;
      if (animer) {
        setTourne({ de: doubles[index], vers: doubles[j], sens: j > index ? "suivant" : "precedent" });
        minuteurTourne.current = window.setTimeout(() => {
          setCle(cible);
          setTourne(null);
        }, DUREE_TOURNE_MS + 60);
      } else {
        setCle(cible);
      }
      montrerLivre();
    },
    [animer, doubles, index, montrerLivre, tourne],
  );

  const precedent = useCallback(() => index > 0 && aller(doubles[index - 1].cle), [aller, doubles, index]);
  const suivant = useCallback(() => index < doubles.length - 1 && aller(doubles[index + 1].cle), [aller, doubles, index]);

  const ajouter = useCallback(
    (slug: string) => {
      add(slug);
      focusApres.current = `#carnet-titre-${slug}`;
      setAnnonce(`Pièce ajoutée à votre carnet : ${getPiece(slug)?.libelleCarnet ?? ""}.`);
    },
    [add],
  );

  const retirer = useCallback(
    (slug: string) => {
      const piece = getPiece(slug);
      if (!piece) return;
      const ordre = ordreDesPieces(carnet.entries);
      const i = ordre.indexOf(slug);
      const avant = ordre.slice(0, i);
      const apres = ordre.slice(i + 1);
      const voisin = apres[0] ?? avant[avant.length - 1];
      remove(slug);
      window.clearTimeout(minuteurAnnulation.current);
      setRetrait({ slug, titre: piece.titreCourt, avant, apres });
      focusApres.current = voisin ? `[data-ligne="${voisin}"]` : "#collection-titre";
      minuteurAnnulation.current = window.setTimeout(() => setRetrait(null), DUREE_ANNULATION_MS);
    },
    [carnet.entries, remove],
  );

  const annuler = useCallback(() => {
    if (!retrait) return;
    // Remet la pièce à sa place : on repousse derrière elle tout ce qui la suivait
    const actuel = ordreDesPieces(carnet.entries);
    const aRepousser = actuel.filter((s) => retrait.apres.includes(s) || !retrait.avant.includes(s));
    aRepousser.forEach((s) => remove(s));
    add(retrait.slug);
    aRepousser.forEach((s) => add(s));
    setCle(retrait.slug); // une réalisation ou un futur : retrouvé par `indexDeDoublePage` au prochain rendu
    focusApres.current = `[data-ligne="${retrait.slug}"]`;
    window.clearTimeout(minuteurAnnulation.current);
    setRetrait(null);
    setAnnonce("Pièce rétablie dans votre carnet.");
  }, [add, carnet.entries, remove, retrait]);

  /** Tant que le visiteur est sur « Annuler » (souris ou clavier), le décompte s'arrête. */
  const survolAnnulation = useCallback((actif: boolean) => {
    window.clearTimeout(minuteurAnnulation.current);
    if (!actif) minuteurAnnulation.current = window.setTimeout(() => setRetrait(null), 4500);
  }, []);

  const exporter = useCallback(() => {
    telecharger(NOM_FICHIER, composerMarkdown({ doubles, reflexion: carnet.reflexion, motFinal: carnet.motFinal }));
    setConfirmation(`Carnet téléchargé : ${NOM_FICHIER}.`);
    window.clearTimeout(minuteurConfirmation.current);
    minuteurConfirmation.current = window.setTimeout(() => setConfirmation(""), 7000);
  }, [carnet.reflexion, carnet.motFinal, doubles]);

  const pret = carnet.ready;
  const vide = pret && doubles.length === 0;
  // Pièces gardées qu'on voit sur la double page affichée (surlignées dans le panneau, même si leur « chez-soi » est ailleurs)
  const piecesVisibles = [affichee?.gardeHistorique ? affichee.historique.slug : "", affichee?.gardeImagine ? affichee.imagine.slug : ""].filter(Boolean);

  const page = (cote: Cote, double: DoublePageCarnet, figee = false, pourMesure = false) => (
    <PageCarnet
      cote={cote}
      double={double}
      reflexion={pourMesure ? "" : carnet.reflexion(double.cleReflexion)}
      onReflexion={(texte) => setReflexion(double.cleReflexion, texte)}
      onAjouter={ajouter}
      figee={figee}
    />
  );

  // Livre ouvert : on mesure la plus haute des pages pour que le livre garde la même taille à chaque tourne-page
  const mesure =
    ouvert && pret && !vide ? (
      <MesureurPages doubles={doubles} rendre={(cote, double) => page(cote, double, true, true)} onHauteur={setHauteurPage} />
    ) : undefined;

  let livre;
  if (!pret) {
    livre = <Livre chargement gauche={<PageSquelette cote="gauche" />} droite={<PageSquelette cote="droite" />} />;
  } else if (vide || !courante) {
    livre = <Livre vide gauche={<PageBlanche />} droite={<PageVide />} />;
  } else if (tourne) {
    const suivantSens = tourne.sens === "suivant";
    livre = (
      <Livre
        gauche={page("gauche", suivantSens ? tourne.de : tourne.vers)}
        droite={page("droite", suivantSens ? tourne.vers : tourne.de)}
        feuille={{
          sens: tourne.sens,
          recto: page(suivantSens ? "droite" : "gauche", tourne.de, true),
          verso: page(suivantSens ? "gauche" : "droite", tourne.vers, true),
        }}
        hauteurPage={hauteurPage}
        mesure={mesure}
      />
    );
  } else {
    livre = (
      <Livre
        cleEntree={ouvert ? undefined : courante.cle}
        gauche={page("gauche", courante)}
        droite={page("droite", courante)}
        hauteurPage={hauteurPage}
        mesure={mesure}
      />
    );
  }

  return (
    <div className={styles.scene}>
      <div className={styles.mur} aria-hidden="true" />
      <div className={styles.reflets} aria-hidden="true" />
      <div className={styles.pierre} aria-hidden="true" />

      <div className={styles.contenu}>
        <header className={styles.entete}>
          <div className={styles.titreBloc}>
            <p className="eyebrow">Collection personnelle</p>
            <h1 className={styles.titre}>Mon carnet de visite</h1>
            <span className="rule" aria-hidden="true" />
          </div>
          <div className={styles.noteBloc}>
            <p className={styles.note}>
              <Icon name="info" size={20} />
              <span>Votre carnet reste sur cet appareil : rien n’est envoyé.</span>
            </p>
          </div>
        </header>

        <div className={styles.grille}>
          <section ref={livreRef} className={styles.zoneLivre} aria-label="Livre du carnet" aria-busy={!pret}>
            {pret && affichee && !vide && (
              <p className={styles.reperes} aria-hidden="true">
                Double page {indexAffiche + 1} sur {doubles.length}
              </p>
            )}
            {livre}
            <noscript>
              <p className={styles.sansScript}>Le carnet a besoin de JavaScript pour s’afficher et se souvenir de vos pièces.</p>
            </noscript>
          </section>

          {/* Écran large : la pagination se place en haut du panneau, à côté du livre (toujours visible sans défiler) */}
          {pret && affichee && !vide && (
            <div className={styles.zonePagination}>
              <Pagination
                index={indexAffiche}
                total={doubles.length}
                titre={`${affichee.historique.libelleCarnet}${affichee.gardeHistorique ? "" : " (à associer)"} et ${affichee.imagine.libelleCarnet}${affichee.gardeImagine ? "" : " (à associer)"}`}
                onPrecedent={precedent}
                onSuivant={suivant}
              />
            </div>
          )}

          <div className={styles.zonePanneau}>
            <PanneauCollection
              pret={pret}
              lignes={lignes}
              visibles={piecesVisibles}
              onAller={aller}
              onRetirer={retirer}
              retire={retrait}
              onAnnuler={annuler}
              onSurvolAnnulation={survolAnnulation}
              motFinal={carnet.motFinal}
              onMotFinal={setMotFinal}
              onTelecharger={exporter}
              confirmation={confirmation}
            />
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {annonce}
      </p>
    </div>
  );
}
