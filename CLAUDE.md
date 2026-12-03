# Mémoires de 2046 — musée numérique (Équipe 404, Nuit de l'Info 2026)

Prototype web en français : Next.js 16 (App Router) + React Three Fiber + GSAP (scrollytelling).
Huit écrans : accueil 3D, plan du musée, chronologie, salle thématique, fiche de pièce, souvenir de 2046, visite guidée, carnet.

- Brief complet : `docs/BRIEF.md` · Contrat d'architecture et API partagée : `docs/CONTRACT.md` · Inspirations 3D : `docs/inspirations-3d.md`.
- **Expérience de référence (demande de l'utilisateur)** : le site suit l'expérience de saydnaya.amnesty.org — maquette 3D du musée dessinée au trait, explorable (OrbitControls bornés, auto-rotation lente, curseur de transparence), panneau « par salle / par époque », étiquettes ancrées avec trait de rappel, vol de caméra entre états, précédent/suivant titrés, son à la demande. Détail et kit partagé : `docs/EXPERIENCE-SAYDNAYA.md` (prioritaire sur le contrat pour l'interaction 3D).
- Commandes : `npm run dev` (port 3000), `npm run typecheck`, `node scripts/shot.mjs --url … --out .shots/x.png` (capture WebGL headless).
- Règle d'or visuelle : le vert vif `--lime-404` n'est utilisé que pour la **sélection** et le **focus clavier**.
- **Contenu (décision utilisateur, 3 déc. 2026)** : les pièces sont EXACTEMENT les 50 réussites de `Musee des reussites 2006-2046 (FR).pdf` (33 réelles 2006-2024, 17 imaginées 2028-2046 ; 4 salles numerique / espace / sante / energie) ; **aucun lien avec la Mauritanie** ; **aucune photo** (pictogrammes `src/data/pictos/` + 3D). Détail : bandeau en tête de `docs/BRIEF.md` et `docs/CONTRACT.md`.
- Tout récit de 2027-2046 est **imaginé** et doit le dire (« Scénario imaginé » / « Récit imaginé »), en texte — jamais en pastille posée sur une image.
- Aucune ressource réseau à l'exécution (polices auto-hébergées, environnement 3D procédural).
