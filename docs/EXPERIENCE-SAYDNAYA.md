# Direction d'expérience — « comme Saydnaya » (demande utilisateur, prioritaire)

> **Demande de l'utilisateur** : « je veux que le site suive la même expérience que ce site avec une animation 3D : https://saydnaya.amnesty.org/ ».
> Ce document **complète** `docs/BRIEF.md` et `docs/CONTRACT.md`. En cas de conflit sur **l'interaction et la mise en scène 3D**, ce document l'emporte.
> Le **contenu**, la **palette** (sable, ivoire, indigo, vert patiné, laiton ; vert vif = sélection/focus seulement), les **polices** (Spectral + Source Sans 3), les règles d'**honnêteté** (« Scénario imaginé »…) et d'**accessibilité** du brief ne changent pas.

## 1. Ce que fait le site de référence (observé le 03/12/2026 : page chargée en navigateur et code public lu)

*Saydnaya : Inside a Syrian torture prison* (Amnesty International × Forensic Architecture, 2016) est un **documentaire interactif construit autour d'une maquette 3D d'architecture** (Three.js + OrbitControls). Ce n'est pas un long scroll : c'est une appli plein écran à **états**, avec URL profonde (`?kind=video&id=08`).

| État | Ce que voit et fait le visiteur |
|---|---|
| **Intro** | Fond gris clair uni. Le bâtiment, **dessiné au trait fin** (arêtes noires à ~30 %, faces translucides), **tourne lentement** derrière un titre en **blocs rectangulaires noir / blanc**. Deux **gros boutons carrés** : « Intro » et « Explore ». Mention de langue. |
| **Explore** | Barre noire en haut. **Colonne gauche** : titre, **deux onglets** (« Explore by location » / « Explore by witness ») puis une **liste-accordéon** (`+`) de lieux ou de témoins ; chaque entrée se déplie en ses témoignages. À droite, la **maquette en coupe** : la coque du bâtiment est translucide, on voit les pièces à l'intérieur. **Étiquettes** (petits blocs noirs, capitales blanches) ancrées sur chaque pièce avec un **trait de rappel** ; leur opacité baisse avec la distance. **Curseur « − ▭ + » de transparence** de la coque (en haut à droite). Caméra **OrbitControls** : glisser pour tourner (angle polaire borné), molette/pincement pour zoomer (distance bornée), **auto-rotation très lente**, amortissement, pas de déplacement latéral ; la maquette est **décalée** pour laisser la place au panneau. **Survol** d'une pièce ou d'une étiquette : pièce surlignée, étiquette agrandie (×1,1), curseur « main ». Un clic compte seulement s'il **n'a pas été précédé d'un glissement**. |
| **Aide (1re visite)** | Petite fenêtre noire centrée : « Clic et glisser pour déplacer la caméra. Meilleure expérience avec un casque. » Fermée, elle ne revient plus ; la coque passe alors à ~40 % d'opacité. |
| **Pièce (360°)** | On se tient **à l'intérieur** d'une pièce, caméra quasi fixe ; on **regarde autour** en glissant (pas de zoom). Des **objets cliquables** sont mis en valeur au survol, avec étiquette. |
| **Témoignage** | Plein écran : titre, témoin · lieu, **précédent / suivant libellés avec le titre du témoignage voisin**, bouton de sortie, appel à l'action, partage. |
| **Son** | Son d'ambiance dans Explore (coupé quand une fenêtre s'ouvre), son propre à chaque pièce, conseil « casque ». |

À **ne pas** reprendre : ni leur code, ni leurs modèles, ni leurs textes, ni leur sujet. On reprend la **grammaire d'interaction**.

## 2. Les dix règles à appliquer partout

1. **Le musée est une maquette 3D d'architecture dessinée au trait** (arêtes encre, faces translucides, sol uni clair), **toujours visible** à l'accueil et dans le plan.
2. **Auto-rotation lente** de la maquette tant que le visiteur n'y touche pas (arrêtée si `prefers-reduced-motion`).
3. **Coque translucide + curseur de transparence** (« Transparence des murs ») : on voit les salles et leur objet-repère à l'intérieur.
4. **OrbitControls bornés** : glisser = tourner (polaire ~0,7–1,15 rad), molette/pincement = zoom (distance bornée), pas de pan, amortissement, **un clic n'est valide que s'il n'a pas été précédé d'un glissement**.
5. **Étiquettes DOM ancrées sur la 3D** (blocs encre à capitales, trait de rappel), opacité selon la profondeur, **×1,1 + curseur main au survol**, vraie `<button>` focalisable.
6. **Deux routes d'entrée vers les mêmes pièces** : « Par salle » (le lieu) et « Par époque » (documenté 2006–2021 / imaginé 2029–2046) — équivalent de « by location / by witness ». Même liste en panneau accordéon `+`, utilisable au clavier et sur mobile.
7. **Aide à la première visite** : « Cliquez et faites glisser pour déplacer la caméra. Meilleure expérience avec des écouteurs. » (se ferme, ne revient plus).
8. **Du plan à la salle, puis à la pièce = changements d'état par vol de caméra**, pas par coupure : la caméra file vers l'aile, la route change à l'arrivée ; bouton **Sortir** qui revient.
9. **Précédent / Suivant portent le titre de la pièce voisine** (fiche, salle, visite).
10. **Son seulement à la demande** : interrupteur « Son d'ambiance » (désactivé par défaut) + narration vocale à la demande ; l'ambiance baisse quand la narration parle.

## 3. Traduction écran par écran

| Écran | Rôle dans l'expérience | À faire (en plus de ce qui est déjà prévu) |
|---|---|---|
| **1. Accueil** `/` | **État Intro**, puis scrollytelling | **Hero** = maquette du musée au trait qui tourne lentement ; **blocs titre** noir/ivoire (« MÉMOIRES DE 2046 » + sous-titre) ; **deux gros boutons carrés** : « Suivre l'histoire de la clé » (→ `/visite`) et « Explorer le musée » (→ `/plan`). **Le portrait de la gardienne ouvre toujours la page** (vu dès le 1er écran : visage, main, serrure préservés sur mobile, texte dessous si besoin) avec la citation signée « La gardienne » + « Nouakchott, 2046 · Récit imaginé » + phrase du voyage. Ensuite **le défilement plonge la caméra** par la porte verte dans la galerie (portrait → clé → trois salles → appels à l'action). |
| **2. Plan** `/plan` | **État Explore** (cœur du dispositif) | Panneau gauche (titre, onglets « Par salle » / « Par époque », accordéon `+`) ; maquette en coupe (hall + 3 ailes, objet-repère dans chaque aile) ; étiquettes à trait de rappel ; curseur de transparence ; OrbitControls bornés + auto-rotation ; survol/clic ; aide 1re visite ; interrupteur son ; **clic = vol de caméra vers l'aile puis `/salle/<slug>`**. Sur mobile : le panneau devient une feuille repliable sous la maquette (liste = mêmes destinations). |
| **3. Chronologie** | Route « Par époque » développée | Garder la frise de 2006 à 2046 (charnière 2026). Entrées en **blocs-étiquettes encre** (capitales), onglets de filtre par salle ; clic → fiche. |
| **4. Salle** `/salle/[slug]` | **État Pièce (360°)** | Le visiteur se tient **au centre de la salle** (caméra quasi fixe) : **glisser pour regarder autour**, pièces disposées **en arc** sur leurs socles, étiquettes + trait de rappel, survol = mise en valeur (anneau vert vif **uniquement** sur la pièce sélectionnée), clic = cartel (titre, date, statut, « Observer la pièce »). Boutons **Précédent / Suivant** (titre de la pièce voisine) qui tournent la caméra ; **Sortir** → `/plan` (caméra qui recule). Même liste de pièces en DOM. |
| **5. Fiche** `/piece/[slug]` | **État Témoignage** | Objet 3D de la pièce à gauche, cartel à droite + **Précédent / Suivant avec le titre de la pièce voisine** (ordre de la salle) + **Sortir** (retour contextuel `from`). |
| **6. Souvenir** | Fin du récit | Inchangé (croquis → lumière). Les trois repères adoptent le style **étiquette encre + trait de rappel**. |
| **7. Visite** `/visite` | **Témoignage guidé** | Quatre étapes, progression, **Précédent / Suivant avec le titre de l'étape voisine**, transcription + narration vocale **à la demande** ; la **maquette du musée en fond vole** vers le lieu de chaque étape (façade/porte verte → hall/clé → aile Énergie/centrale → cour 2046). |
| **8. Carnet** | Mémoire du visiteur | Inchangé. |

## 4. Kit partagé (propriétaires et API)

Chemins en `src/…`. **Lire le fichier réel avant d'utiliser** : l'API ci-dessous est le contrat.

| Fichier | Propriétaire | État |
|---|---|---|
| `components/three/museumLayout.ts` — `DIM`, `LIEUX`, `ORDRE_LIEUX`, `POSES` (caméras `hero`, `ensemble`, `entree`, `hall`, `numerique`, `espace`, `sante`, `energie`), `LIMITES_ORBITE`, `fitPoseToAspect`, `MAQUETTE` (couleurs). Plan en **croix à 45°** (hall central r = 8 m avec le « cadran 2006 → 2046 », quatre ailes : numérique 135°, espace 225°, santé 315°, énergie 45° ; entrée +Z dans le creux entre les deux ailes avant) ; géométrie détaillée dans `components/plan/layout.ts` | lead → géométrie reprise par l'agent plan | **fourni** |
| `components/three/MuseumBuilding.tsx` — maquette au trait (props : `shellOpacity`, `hovered`, `active`, `autoRotate`, `onHover`, `onSelect`) | lead (stub) → **agent plan** remplace | **stub fonctionnel fourni** |
| `components/three/ModelLabel.tsx` — étiquette DOM ancrée + trait de rappel (dans un `<Canvas>`) | lead | **fourni** |
| `components/three/CameraRig.tsx` — vol de caméra vers une `CameraPose` (+ OrbitControls bornés, auto-rotation, détection clic/glissement) | lead | **fourni** |
| `components/ui/HelpHint.tsx` — aide 1re visite (`<HelpHint id onClose?/>`, `resetHelp(id?)`) | agent kit | **fourni** |
| `components/ui/OpacitySlider.tsx` — « Transparence des murs » (`value` 0–1, `onChange`) | agent kit | **fourni** |
| `lib/ambient.ts` (`useAmbient()`, `duck(active)`) + `components/ui/SoundToggle.tsx` (dans l'en-tête) — ambiance synthétique, désactivée par défaut | agent kit | **fourni** |
| `components/plan/ExplorePanel.tsx` — panneau gauche (onglets + accordéon) | **agent plan** | à écrire |

Règle : **n'importez pas un fichier « à venir » tant qu'il n'existe pas** ; en attendant, codez l'écran sans lui (ou avec un repli local) puis branchez-le quand il apparaît (`ls` pour vérifier).

### Mode d'emploi du kit 3D (fichiers fournis et vérifiés : voir `/dev/maquette` pour un exemple complet qui marche)

```tsx
const labels = useRef<HTMLDivElement>(null);
const rig = useRef<CameraRigHandle>(null);
<div style={{ position: "relative" }}>                       {/* parent positionné */}
  <SceneCanvas poster={…} camera={{ position: POSES.ensemble.position, fov: POSES.ensemble.fov, near: 0.1, far: 300 }}>
    <MuseumBuilding shellOpacity={0.4} hovered={hover} active={active} onHover={setHover} onSelect={(s) => rig.current?.flyTo(POSES[s]).then(() => router.push(…))} />
    <CameraRig ref={rig} initial={POSES.ensemble} autoRotate />
    {ORDRE_LIEUX.map((s) => <ModelLabel key={s} portal={labels} position={LIEUX[s].ancre} offset={LIEUX[s].decalage} hovered={hover === s} active={active === s} onHover={(o) => setHover(o ? s : null)} onSelect={() => …}>{LIEUX[s].label}</ModelLabel>)}
  </SceneCanvas>
  <LabelsLayer ref={labels} />                                {/* calque DOM des étiquettes, HORS du canvas aria-hidden */}
</div>
```
- `MuseumBuilding` inclut sol, quadrillage, fond ivoire et brume (`ground`, `atmosphere`) ; `autoRotate={0.08}` fait tourner la maquette elle-même (accueil).
- `CameraRig` : `mode="orbit"` (plan) ou `mode="look"` (intérieur d'une salle : cible ≈ 0,6 m devant la caméra) ; `flyTo(pose)` renvoie une Promise ; réduction des animations = saut instantané. `fitPoseToAspect(pose, aspect)` éloigne la caméra en portrait. **Pas d'OrbitControls sur l'accueil** (ils bloquent le défilement tactile).
- Un clic n'est valide que si `e.delta <= 4` (R3F) : `isDrag(e)`.
- Les étiquettes sont `aria-hidden` par défaut (repère visuel redondant, la liste DOM porte le clavier) ; `tabbable` + `label` les rend focalisables.
- Le vert vif n'apparaît qu'en contour de l'étiquette **active** (sélection) et au focus clavier.

## 5. Rendu « maquette au trait » (à respecter pour que tous les écrans se ressemblent)

- Sol/fond : ivoire chaud uni (`#ece5d4` → `#f4efe2`), pas de HDR.
- Faces : ivoire translucide (`opacity` pilotée), **arêtes encre** (`#14141b`, ~0,3–0,35 d'opacité, `EdgesGeometry` à seuil ~30°), toit de l'aile Énergie en dents de scie, verrière pour Santé, galerie à faîtage pour Communication ; **porte verte patinée** à l'entrée, laiton aux huisseries.
- Surlignage d'une salle : remplissage de la couleur de sa salle (`SALLES[x].teinte`) + arêtes plus marquées. **Jamais** de vert vif pour le survol : réservé à la sélection et au focus clavier.
- Étiquettes : bloc encre (`#14141b`), capitales Source Sans 3 (graisse 600, `letter-spacing: .04em`), texte ivoire ; actif/survol : ×1,1.
- Mobile / `tier: "low"` : mêmes arêtes, moins de faces, pas de reflets, pas de post-traitement.

## 6. Rythme

Aucun fichier n'était écrit au moment de cette directive : **écrivez vite une première version qui fonctionne** (route qui répond 200, 0 erreur console), puis polissez. Un écran fini et vérifié vaut mieux que deux écrans ambitieux.
