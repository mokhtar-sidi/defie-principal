"use client";

/**
 * Maquette 3D du musée, dessinée au trait (arêtes encre, faces translucides, pièces visibles à l'intérieur).
 * Inspiration d'expérience : saydnaya.amnesty.org (voir docs/EXPERIENCE-SAYDNAYA.md) — ni code ni modèle repris.
 *
 * Implémentation : `src/components/plan/model/` (agent « plan ») ; ce fichier garde l'API publique figée,
 * importée par l'accueil, le plan et la visite. Les positions viennent de ./museumLayout (source unique).
 *
 * Usage (dans un <Canvas>, ex. via SceneCanvas) :
 *   <MuseumBuilding shellOpacity={0.4} hovered={hover} active={active} onHover={setHover} onSelect={(s) => …} />
 *   - accueil : autoRotate={0.08} (rad/s), PAS d'OrbitControls (ils bloquent le défilement tactile)
 *   - plan    : <CameraRig …/> (OrbitControls bornés) + <ModelLabel …/> par lieu
 * Règle d'or : le survol et la sélection surlignent la salle à SA teinte ; le vert vif est réservé au focus clavier
 * et à l'anneau de sélection d'une pièce en salle.
 */
export { MuseumAtmosphere, MuseumBuilding, MuseumGround, type MuseumBuildingProps } from "../plan/model/MuseumModel";
