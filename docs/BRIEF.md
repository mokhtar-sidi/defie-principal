# Brief complet — « Mémoires de 2046 » (source de vérité)

> Texte du brief fourni par l'utilisateur, **verbatim**, suivi de ses demandes complémentaires.
> Les 12 images jointes (`inspiring desing/` : 4 photos, 8 maquettes) ont été **retirées du projet** à la demande de l'utilisateur.

> ⚠️ **Décisions de l'utilisateur du 3 décembre 2026 — elles priment sur le brief verbatim ci-dessous :**
> 1. Les pièces du musée sont **exactement les 50 réussites** du document `Musee des reussites 2006-2046 (FR).pdf` (33 réelles 2006 → 2024, 17 imaginées 2028 → 2046), et **seulement elles**.
> 2. Le projet n'a **aucune relation avec la Mauritanie** : tout ce que le brief ci-dessous situe à Nouakchott (gardienne, clé de la salle de lecture, cour, centrale Cheikh Zayed, câble ACE) est abandonné.
> 3. **Aucune photographie** : dessins (pictogrammes, SVG au trait) et 3D uniquement.
> 4. Pas de pastille « Scénario imaginé » posée sur une image ; la mention d'honnêteté reste, en texte.
> Le fil rouge devient « La route de la Lune » : *Pourquoi une base sur la Lune en 2046 ?* (Curiosity 2012 → fusées réutilisables 2015 → Chandrayaan-3 2023 → base lunaire 2046, souvenir de 2046).

## Demandes complémentaires de l'utilisateur
- **Next.js + Three.js** (React Three Fiber) pour la 3D.
- Le site prend la **forme d'un musée**. **La page d'accueil est toujours en 3D.**
- Design **animé avec du scrollytelling**.
- **S'inspirer de sites 3D** existants (voir `docs/inspirations-3d.md`).
- Il faut aller **vite** ; le résultat doit être un prototype navigable, soigné, qui se présente en 3 minutes.

---

Crée un prototype web navigable en français pour « Mémoires de 2046 », le musée numérique des réussites humaines de l’Équipe 404 pour la Nuit de l’Info 2026. Conçois huit écrans responsive et relie-les entre eux. Le parcours principal doit pouvoir être présenté en trois minutes sur ordinateur ou sur téléphone.

## INTENTION

En 2026, l’Équipe 404 revient d’un voyage en 2046. Ses souvenirs commencent à s’effacer. L’équipe ouvre un musée pour raconter les réussites humaines observées entre 2006 et 2046. Le visiteur découvre ces histoires à travers des personnes, des lieux et des objets ordinaires.

Le premier parcours commence à Nouakchott. Une gardienne conserve la clé d’une salle de lecture. Un soir de coupure, l’énergie stockée pendant la journée permet à des élèves du quartier de préparer leur examen. La question qui traverse la visite est simple : « Pourquoi avons-nous rapporté cette clé de 2046 ? »

## UTILISATION DES IMAGES JOINTES

• Portrait de la gardienne en melhafa indigo, devant la porte verte : visuel d’ouverture. Sur mobile, préserver le visage, la main et la serrure. Placer le texte sous la photo si la superposition masque son geste.
• Clé en laiton avec porte-clés ivoire sur tissu sombre : référence exacte de la première pièce du musée. Respecter sa silhouette, son usure et ses proportions.
• Cour de l’école à la tombée du jour, fenêtres éclairées : souvenir retrouvé. C’est l’image finale du parcours.
• Même cour partiellement dessinée au crayon : souvenir incomplet. Aligner les deux vues sur la porte verte et utiliser un fondu doux pour révéler la lumière et les élèves. Prévoir un changement instantané si la réduction des animations est activée.
• Si des maquettes d’interface sont jointes, reprendre leur organisation et leur carte des salles. Pour raconter la scène de Nouakchott, garder l’architecture et les personnages des quatre images narratives.

## DIRECTION ARTISTIQUE

Donner l’impression d’une exposition préparée par un scénographe et un photographe. Prendre les couleurs dans les images : sable des murs, ivoire du papier, indigo du vêtement, vert patiné de la porte et laiton de la clé. Réserver le vert vif de l’Équipe 404 à la sélection et au focus clavier. Choisir une paire typographique éditoriale, par exemple Spectral pour les titres et Source Sans 3 pour la lecture.

Sur chaque écran, donner la priorité à une pièce, une question et une action principale. Employer des légendes courtes, comme dans un musée. Composer avec des formats variés : portrait, cartel, plan architectural, frise et carnet. Garder les photographies libres de texte incrusté. Toute parole attribuée à la gardienne appartient explicitement au récit fictif.

## LES HUIT ÉCRANS

**1. ACCUEIL — « Mémoires de 2046 »**
Ouvrir sur le portrait de la gardienne. Afficher « Nouakchott, 2046 · Récit imaginé » et cette phrase : « Ce soir-là, j’ai rouvert la salle. Demain, ils avaient un examen. » Signer « La gardienne ». Présenter en une phrase le voyage de l’Équipe 404. Le bouton « Suivre l’histoire de la clé » lance la visite guidée ; « Explorer le musée » ouvre le plan.

**2. PLAN DU MUSÉE — « Choisissez une salle »**
Dessiner un plan en coupe avec trois ailes reliées à un hall : Énergie, Santé, Communication. Placer un objet reconnaissable dans chaque aile : panneau solaire, colis médical, câble sous-marin. Cliquer sur une salle ouvre sa collection. Proposer les mêmes destinations sous forme de liste, utilisable au clavier et sur petit écran.

**3. CHRONOLOGIE — « De 2006 à 2046 »**
Faire de 2026 la charnière entre « Histoire documentée » et « Futurs imaginés ». Chaque entrée affiche l’année, le lieu et l’événement précis. Un clic ouvre sa fiche. Sur téléphone, transformer la frise en liste chronologique verticale. Permettre de filtrer par salle.

**4. SALLE THÉMATIQUE — « Salle Énergie »**
Présenter les objets comme des pièces exposées, à une échelle crédible : la maquette d’une centrale solaire, une section d’aile de Solar Impulse 2, puis la clé de la salle de lecture. Au clic, montrer le titre, la date, le statut historique ou fictif et « Observer la pièce ». Réutiliser ce modèle pour Santé et Communication avec leurs propres collections.

**5. FICHE D’UNE PIÈCE — « La clé de la salle de lecture »**
Placer la clé à gauche et son cartel à droite. Le visiteur peut en observer les deux faces si un véritable modèle 3D est disponible. Avec la photographie fournie, proposer une loupe et deux détails cliquables : le laiton usé et le porte-clés ivoire. Chaque commande affichée doit produire un effet réel.
Raconter en trois phrases à qui appartient la clé et ce qu’elle ouvre. Ajouter un lien « Comprendre l’origine de cette histoire » vers la centrale solaire de Nouakchott en 2013, et un bouton principal « Retrouver le souvenir ». Les fiches historiques portent un lien vers leur source. Toutes les fiches proposent « Garder dans mon carnet ».

**6. SOUVENIR DE 2046 — « La lumière est restée »**
Commencer par la cour partiellement dessinée. Au clic sur « Retrouver le souvenir », faire apparaître la cour éclairée. Trois repères accessibles racontent le trajet de l’énergie : les panneaux de l’auvent captent la lumière ; une batterie située dans le local technique la conserve ; les lampes éclairent les cahiers après le coucher du soleil. Pour la batterie, ouvrir un petit schéma depuis le repère du local. Finir sur les élèves et la décision de la gardienne. Garder visible « Scénario imaginé ».

**7. VISITE GUIDÉE — « Sur les traces de la clé »**
Construire un parcours en quatre étapes : rencontrer la gardienne, examiner la clé, découvrir la centrale de 2013, retrouver la salle éclairée en 2046. Afficher la progression et permettre de revenir à l’étape précédente. Proposer la lecture du récit à chaque étape. Si une narration audio est disponible, ajouter lecture, pause et transcription. Le son démarre uniquement à la demande.

**8. CARNET — « Mon carnet de visite »**
Enregistrer les pièces choisies par le visiteur sur son appareil. Associer une réalisation historique à un futur imaginé sur une double page, par exemple « Nouakchott, 2013 » et « La salle de lecture, 2046 ». Permettre d’ajouter une courte réflexion, de retirer une pièce et de retrouver le carnet après actualisation. Pour un carnet vide, proposer « Choisir ma première pièce ».

## COLLECTION DE DÉPART

Énergie :
• 2013, Nouakchott — inauguration de la centrale solaire Cheikh Zayed de 15 MW. Source : Masdar. La date désigne l’inauguration de cette centrale.
• 2016 — Solar Impulse 2 achève son tour du monde solaire par étapes. Source : Fédération aéronautique internationale.
• 2042, imaginé — une aile solaire aide à cartographier les routes après une crue.
• 2046, imaginé — la gardienne ouvre la salle de lecture alimentée par l’énergie solaire stockée.

Santé :
• 2019, Ghana — lancement d’un service de livraison médicale par drones. Source : OMS Afrique.
• 2021 — recommandation de l’OMS concernant le vaccin antipaludique RTS,S pour les enfants dans les zones concernées.
• 2035, imaginé — un colis médical franchit un oued après de fortes pluies.
• 2038, imaginé — une alerte de température permet à une équipe de vérifier sa glacière avant une tournée de vaccination.

Communication :
• 2006 — adoption de la Convention relative aux droits des personnes handicapées ; son article 21 traite de l’accès à l’information. Source : Nations unies.
• 2012, Nouakchott — mise en service de la station du câble sous-marin ACE. Source : Banque mondiale.
• 2029, imaginé — un billet tactile donne accès à une description sonore en hassaniya.
• 2032, imaginé — une bibliothèque conserve un récit enregistré hors ligne et le transmet au retour du réseau.

## RÉALISME 3D ET ACCESSIBILITÉ

Concentrer le travail 3D sur le plan du musée et une pièce que le visiteur peut vraiment examiner. Pour la clé, utiliser le métal brossé, une échelle de main et une ombre de contact discrète. Pour le bâtiment, respecter la continuité des portes, des fenêtres et de l’auvent entre les vues. Garder la navigation stable pendant l’exploration. Prévoir une image légère lorsque la 3D est indisponible, avec les mêmes informations et actions.

Tester à 390 px de large, au clavier et avec réduction des mouvements. Vérifier le contraste des cartels, les descriptions alternatives, le retour à la salle d’origine et la persistance du carnet. Le prototype est prêt lorsqu’un visiteur peut entrer par le portrait, suivre la clé jusqu’aux élèves, sauvegarder ce souvenir et le retrouver dans son carnet.
