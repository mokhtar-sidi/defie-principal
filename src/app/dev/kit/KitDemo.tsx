"use client";

import { useState } from "react";
import { HelpHint, resetHelp } from "@/components/ui/HelpHint";
import { OpacitySlider } from "@/components/ui/OpacitySlider";
import { duck, useAmbient } from "@/lib/ambient";
import styles from "./kit.module.css";

export default function KitDemo() {
  const [opacite, setOpacite] = useState(0.4);
  const [fermetures, setFermetures] = useState(0);
  const [attenue, setAttenue] = useState(false);
  const ambiance = useAmbient();

  return (
    <div className={`container page-top ${styles.page}`}>
      <p className="eyebrow">Outil de développement</p>
      <h1 className={styles.titre}>Kit partagé : aide, transparence, ambiance</h1>

      <section aria-labelledby="kit-scene" className={styles.section}>
        <h2 id="kit-scene" className={styles.h2}>
          Aide de première visite et curseur
        </h2>
        <div className={styles.stage} data-testid="stage">
          <p className={styles.stageNote}>Zone de scène simulée (parent en position relative, 70 vh).</p>
          <OpacitySlider className={styles.curseur} value={opacite} onChange={setOpacite} />
          <HelpHint id="kit" onClose={() => setFermetures((n) => n + 1)} />
        </div>
        <p className={styles.lecture}>
          Opacité des murs :{" "}
          <output id="kit-valeur" aria-live="polite">
            {Math.round(opacite * 100)}&nbsp;%
          </output>{" "}
          · Aide fermée <output id="kit-fermetures">{fermetures}</output> fois.
        </p>
        <div className={styles.actions}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => resetHelp("kit")}>
            Réafficher l’aide
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => resetHelp()}>
            Réinitialiser toutes les aides
          </button>
        </div>
      </section>

      <section aria-labelledby="kit-son" className={styles.section}>
        <h2 id="kit-son" className={styles.h2}>
          Ambiance sonore
        </h2>
        <p className={styles.lecture}>
          L’interrupteur « Son d’ambiance » est dans l’en-tête. Ici : état courant et baisse du volume pendant une narration.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-pressed={ambiance.on}
            disabled={!ambiance.supported}
            onClick={ambiance.toggle}
          >
            Ambiance : {ambiance.on ? "activée" : "coupée"}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-pressed={attenue}
            onClick={() => {
              const suivant = !attenue;
              setAttenue(suivant);
              duck(suivant);
            }}
          >
            test duck
          </button>
        </div>
        <p className={styles.lecture}>
          Web Audio : <output id="kit-supporte">{ambiance.supported ? "disponible" : "indisponible"}</output> · baisse du volume :{" "}
          <output id="kit-duck">{attenue ? "active" : "inactive"}</output>
        </p>
      </section>
    </div>
  );
}
