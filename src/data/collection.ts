/**
 * Collection de départ — « Mémoires de 2046 »
 * Source de vérité unique : salles, pièces, sources, associations pour le carnet.
 * Les récits de 2027-2046 sont IMAGINÉS ; seules les pièces « documente » portent une source.
 */

export type SalleSlug = "energie" | "sante" | "communication";
export type Statut = "documente" | "imagine";

export interface Source {
  organisme: string;
  titre: string;
  url: string;
}

export interface Salle {
  slug: SalleSlug;
  numero: "01" | "02" | "03";
  nom: string;
  titre: string;
  /** Légende courte, comme dans un musée. */
  accroche: string;
  /** Objet reconnaissable placé dans l'aile du plan. */
  objetDuPlan: string;
  /** Icône (nom dans components/ui/Icon). */
  icone: "sun" | "heart-pulse" | "antenna";
  /** Teinte d'aile utilisée dans le plan et les scènes 3D (hex). */
  teinte: string;
}

export interface Piece {
  slug: string;
  salle: SalleSlug;
  annee: number;
  lieu: string;
  /** Titre complet de la fiche. */
  titre: string;
  /** Intitulé court (plaque de socle, listes). */
  titreCourt: string;
  /** Événement précis, une phrase. */
  evenement: string;
  statut: Statut;
  /** Obligatoire pour les pièces documentées. */
  source?: Source;
  /** Sources complémentaires vérifiées (lieu, date précise…). */
  sourcesComplementaires?: Source[];
  /** Précision sur ce que désigne la date, si utile. */
  noteDate?: string;
  /** Trois phrases courtes maximum pour la fiche. */
  resume: string[];
  /** Taille réelle de l'objet exposé (pour l'échelle crédible). */
  tailleReelle: string;
  /** Pièce associée (réalisation historique ↔ futur imaginé) : double page du carnet. */
  associeA: string;
  /** Légende de page dans le carnet. */
  libelleCarnet: string;
  /** Image d'illustration légère (fallback sans 3D, vignettes). */
  image?: string;
}

export const SALLES: Salle[] = [
  {
    slug: "energie",
    numero: "01",
    nom: "Énergie",
    titre: "Salle Énergie",
    accroche: "De la lumière du jour à la lampe du soir.",
    objetDuPlan: "Panneau solaire",
    icone: "sun",
    teinte: "#c79d48",
  },
  {
    slug: "sante",
    numero: "02",
    nom: "Santé",
    titre: "Salle Santé",
    accroche: "Soigner, même quand la route est longue.",
    objetDuPlan: "Colis médical",
    icone: "heart-pulse",
    teinte: "#6f9f8a",
  },
  {
    slug: "communication",
    numero: "03",
    nom: "Communication",
    titre: "Salle Communication",
    accroche: "Faire circuler la parole, pour tous.",
    objetDuPlan: "Câble sous-marin",
    icone: "antenna",
    teinte: "#4a4f9a",
  },
];

export const PIECES: Piece[] = [
  /* ───────────── ÉNERGIE ───────────── */
  {
    slug: "centrale-nouakchott-2013",
    salle: "energie",
    annee: 2013,
    lieu: "Nouakchott, Mauritanie",
    titre: "La centrale solaire Cheikh Zayed",
    titreCourt: "Centrale solaire Cheikh Zayed",
    evenement: "Inauguration de la centrale solaire Cheikh Zayed, d'une puissance de 15 MW.",
    statut: "documente",
    source: {
      organisme: "Masdar",
      titre: "Africa's Largest Solar PV Plant in Mauritania Launched",
      url: "https://masdar.ae/en/news/newsroom/masdar-launches-africa8217s-largest-solar-pv-plant-in-mauritania",
    },
    noteDate: "La date désigne l'inauguration de cette centrale.",
    resume: [
      "En 2013, la centrale solaire Cheikh Zayed est inaugurée à Nouakchott : 15 MW de panneaux alignés face au soleil.",
      "Sa maquette montre le geste le plus simple de l'énergie solaire : transformer la lumière du jour en électricité.",
      "C'est l'origine bien réelle de l'histoire que raconte la clé de 2046.",
    ],
    tailleReelle: "Maquette d'exposition ≈ 90 cm de large",
    associeA: "cle-salle-de-lecture-2046",
    libelleCarnet: "Nouakchott, 2013",
  },
  {
    slug: "solar-impulse-2-2016",
    salle: "energie",
    annee: 2016,
    lieu: "Abu Dhabi (arrivée du tour du monde)",
    titre: "Une aile de Solar Impulse 2",
    titreCourt: "Aile de Solar Impulse 2",
    evenement: "Solar Impulse 2 achève son tour du monde solaire par étapes.",
    statut: "documente",
    source: {
      organisme: "Fédération aéronautique internationale",
      titre: "Solar Impulse 2 completes first round-the-world solar flight",
      url: "https://www-2025.fai.org/news/done-solar-impulse-2-completes-first-round-world-solar-flight-and-writes-aviation-history",
    },
    noteDate: "Arrivée à Abu Dhabi le 26 juillet 2016, après plus de 17 mois et 16 escales.",
    resume: [
      "Entre mars 2015 et juillet 2016, l'avion Solar Impulse 2 fait le tour du monde par étapes, propulsé par le seul soleil.",
      "Ses ailes sont couvertes de cellules solaires : l'énergie captée le jour recharge des batteries qui prennent le relais la nuit.",
      "La section exposée ici est un fragment de cette aile, dont l'envergure atteint 72 m.",
    ],
    tailleReelle: "Section d'aile ≈ 1,2 m (envergure réelle : 72 m)",
    associeA: "aile-cartographe-2042",
    libelleCarnet: "Solar Impulse 2, 2016",
  },
  {
    slug: "aile-cartographe-2042",
    salle: "energie",
    annee: 2042,
    lieu: "Vallée du fleuve, sud de la Mauritanie",
    titre: "L'aile cartographe",
    titreCourt: "Aile cartographe",
    evenement: "Une aile solaire aide à cartographier les routes après une crue.",
    statut: "imagine",
    resume: [
      "Scénario imaginé : après une crue, un drone à aile solaire survole les pistes et signale celles qui sont encore praticables.",
      "L'énergie du jour lui donne des heures de vol ; ses cartes aident les équipes à choisir un itinéraire sûr.",
      "Rien de tout cela n'existe encore : c'est un futur possible, inspiré de l'aile de 2016.",
    ],
    tailleReelle: "Maquette imaginée ≈ 1,4 m d'envergure",
    associeA: "solar-impulse-2-2016",
    libelleCarnet: "Une aile après la crue, 2042",
  },
  {
    slug: "cle-salle-de-lecture-2046",
    salle: "energie",
    annee: 2046,
    lieu: "Nouakchott, Mauritanie",
    titre: "La clé de la salle de lecture",
    titreCourt: "Clé de la salle de lecture",
    evenement: "La gardienne ouvre la salle de lecture, alimentée par l'énergie solaire stockée.",
    statut: "imagine",
    resume: [
      "Cette clé appartient à la gardienne d'une école de quartier, à Nouakchott.",
      "Elle ouvre la salle de lecture, la seule pièce où la lumière tient quand le courant du quartier s'arrête.",
      "Ce soir-là, grâce à l'énergie stockée pendant la journée, elle a rouvert la porte pour des élèves qui préparaient leur examen.",
    ],
    tailleReelle: "Clé ≈ 7 cm · porte-clés ≈ 4,5 cm",
    associeA: "centrale-nouakchott-2013",
    libelleCarnet: "La salle de lecture, 2046",
    image: "/images/cle.jpg",
  },

  /* ───────────── SANTÉ ───────────── */
  {
    slug: "drones-medicaux-ghana-2019",
    salle: "sante",
    annee: 2019,
    lieu: "Omenako, Ghana",
    titre: "Des drones pour livrer des soins",
    titreCourt: "Drone de livraison médicale",
    evenement: "Lancement d'un service de livraison médicale par drones.",
    statut: "documente",
    source: {
      organisme: "OMS Afrique",
      titre: "Le vice-président du Ghana lance le service de livraison par drones",
      url: "https://www.afro.who.int/countries/ghana/news/his-excellency-vice-president-republic-ghana-launches-ghanas-drone-delivery-service",
    },
    sourcesComplementaires: [
      {
        organisme: "Gavi",
        titre: "Ghana launches the world's largest vaccine drone delivery network",
        url: "https://www.gavi.org/library/news/statements/2019/ghana-launches-the-world-s-largest-vaccine-drone-delivery-network/",
      },
    ],
    noteDate: "Lancement le 24 avril 2019 ; communiqué de l'OMS Afrique publié le 29 avril 2019.",
    resume: [
      "En 2019, le Ghana lance un service qui livre des produits de santé par drones.",
      "Quand la route est longue ou coupée, le ciel devient un chemin vers les centres de santé isolés.",
      "Le musée en garde l'idée : la distance ne doit plus décider de qui reçoit des soins.",
    ],
    tailleReelle: "Maquette d'exposition ≈ 60 cm d'envergure",
    associeA: "colis-oued-2035",
    libelleCarnet: "Ghana, 2019",
  },
  {
    slug: "vaccin-rts-s-2021",
    salle: "sante",
    annee: 2021,
    lieu: "Genève, siège de l'OMS",
    titre: "Le vaccin antipaludique RTS,S",
    titreCourt: "Flacon de vaccin RTS,S",
    evenement:
      "Recommandation de l'OMS concernant le vaccin antipaludique RTS,S pour les enfants dans les zones concernées.",
    statut: "documente",
    source: {
      organisme: "Organisation mondiale de la santé",
      titre: "WHO recommends groundbreaking malaria vaccine for children at risk",
      url: "https://www.who.int/news/item/06-10-2021-who-recommends-groundbreaking-malaria-vaccine-for-children-at-risk",
    },
    resume: [
      "En octobre 2021, l'OMS recommande le vaccin RTS,S contre le paludisme pour les enfants des zones où la maladie circule le plus.",
      "Un simple flacon, conservé au froid, contribue à protéger un enfant d'une maladie qui touche encore de nombreuses familles.",
      "Elle fait suite à un programme pilote mené au Ghana, au Kenya et au Malawi, et ouvre la voie à une utilisation plus large du vaccin.",
    ],
    tailleReelle: "Flacon d'exposition ≈ 5 cm",
    associeA: "alerte-glaciere-2038",
    libelleCarnet: "OMS, 2021",
  },
  {
    slug: "colis-oued-2035",
    salle: "sante",
    annee: 2035,
    lieu: "Un oued du sud de la Mauritanie",
    titre: "Le colis qui franchit l'oued",
    titreCourt: "Colis médical",
    evenement: "Un colis médical franchit un oued après de fortes pluies.",
    statut: "imagine",
    resume: [
      "Scénario imaginé : après de fortes pluies, l'oued coupe la piste du dispensaire.",
      "Un câble léger et un petit chariot suffisent à faire passer le colis médical jusqu'à l'autre rive.",
      "Une solution simple pour que la pluie n'arrête plus les soins.",
    ],
    tailleReelle: "Colis ≈ 35 cm",
    associeA: "drones-medicaux-ghana-2019",
    libelleCarnet: "Un oued en crue, 2035",
  },
  {
    slug: "alerte-glaciere-2038",
    salle: "sante",
    annee: 2038,
    lieu: "Trarza, Mauritanie",
    titre: "L'alerte de la glacière",
    titreCourt: "Glacière connectée",
    evenement:
      "Une alerte de température permet à une équipe de vérifier sa glacière avant une tournée de vaccination.",
    statut: "imagine",
    resume: [
      "Scénario imaginé : un capteur surveille la température d'une glacière de vaccins.",
      "Quand elle monte trop, une alerte prévient l'équipe avant le départ de la tournée.",
      "Les doses sont vérifiées à temps, avant d'arriver jusqu'aux enfants.",
    ],
    tailleReelle: "Glacière ≈ 40 cm",
    associeA: "vaccin-rts-s-2021",
    libelleCarnet: "La glacière, 2038",
  },

  /* ───────────── COMMUNICATION ───────────── */
  {
    slug: "convention-handicap-2006",
    salle: "communication",
    annee: 2006,
    lieu: "New York, Nations unies",
    titre: "La Convention relative aux droits des personnes handicapées",
    titreCourt: "Convention · article 21",
    evenement:
      "Adoption de la Convention relative aux droits des personnes handicapées ; son article 21 traite de l'accès à l'information.",
    statut: "documente",
    source: {
      organisme: "Nations unies",
      titre: "Article 21 — Liberté d'expression et d'opinion et accès à l'information",
      url: "https://social.desa.un.org/issues/disability/crpd/article-21-freedom-of-expression-and-opinion-and-access-to-information",
    },
    noteDate: "Adoption le 13 décembre 2006, au siège des Nations unies à New York.",
    resume: [
      "Adoptée en 2006 par les Nations unies, la Convention reconnaît les droits des personnes handicapées.",
      "Son article 21 traite de l'accès à l'information : documents en braille, langue des signes, formats adaptés.",
      "Le musée l'expose sous la forme d'un livre en braille : l'information doit pouvoir être lue par tous.",
    ],
    tailleReelle: "Livre d'exposition ≈ 30 cm",
    associeA: "billet-tactile-2029",
    libelleCarnet: "Nations unies, 2006",
  },
  {
    slug: "cable-ace-nouakchott-2012",
    salle: "communication",
    annee: 2012,
    lieu: "Nouakchott, Mauritanie",
    titre: "Le câble sous-marin ACE",
    titreCourt: "Câble sous-marin ACE",
    evenement: "Mise en service de la station du câble sous-marin ACE à Nouakchott.",
    statut: "documente",
    source: {
      organisme: "Banque mondiale",
      titre: "Rapport d'achèvement WARCIP (Mauritanie, Togo) — câble ACE opérationnel en décembre 2012",
      url: "https://documents1.worldbank.org/curated/en/099915008262277976/pdf/BOSIB0ef45e1210300bb6f0e08fc7c02a45.pdf",
    },
    sourcesComplementaires: [
      {
        organisme: "Banque européenne d'investissement",
        titre: "Fiche du projet ACE — station d'atterrissement prévue à Nouakchott",
        url: "https://www.eib.org/en/projects/all/20100365",
      },
    ],
    noteDate: "Date : décembre 2012, d'après le rapport d'achèvement de la Banque mondiale (le câble ACE devient opérationnel en Mauritanie).",
    resume: [
      "En 2012, la station du câble sous-marin ACE entre en service à Nouakchott.",
      "Posé au fond de l'Atlantique, le câble relie la côte ouest-africaine au reste du monde.",
      "Sa coupe montre les couches qui protègent les fibres optiques : acier, cuivre et plastique autour de fils très fins.",
    ],
    tailleReelle: "Tronçon d'exposition ≈ 40 cm (diamètre réel : quelques centimètres)",
    associeA: "bibliotheque-hors-ligne-2032",
    libelleCarnet: "Nouakchott, 2012",
  },
  {
    slug: "billet-tactile-2029",
    salle: "communication",
    annee: 2029,
    lieu: "Nouakchott, Mauritanie",
    titre: "Le billet tactile",
    titreCourt: "Billet tactile",
    evenement: "Un billet tactile donne accès à une description sonore en hassaniya.",
    statut: "imagine",
    resume: [
      "Scénario imaginé : un billet de musée porte des reliefs que les doigts reconnaissent.",
      "Posé sur un lecteur, il déclenche la description sonore de la pièce en hassaniya, la langue du quotidien en Mauritanie.",
      "Un seul billet, deux façons de découvrir la même exposition.",
    ],
    tailleReelle: "Billet ≈ 12 cm",
    associeA: "convention-handicap-2006",
    libelleCarnet: "Le billet tactile, 2029",
  },
  {
    slug: "bibliotheque-hors-ligne-2032",
    salle: "communication",
    annee: 2032,
    lieu: "Chinguetti, Mauritanie",
    titre: "La bibliothèque hors ligne",
    titreCourt: "Boîtier de bibliothèque",
    evenement: "Une bibliothèque conserve un récit enregistré hors ligne et le transmet au retour du réseau.",
    statut: "imagine",
    resume: [
      "Scénario imaginé : une bibliothèque garde en mémoire un récit enregistré, sans aucune connexion.",
      "Quand le réseau revient, le récit est transmis tout seul, sans que personne ait à tout recommencer.",
      "La mémoire reste en lieu sûr, même quand la connexion s'arrête.",
    ],
    tailleReelle: "Boîtier ≈ 25 cm",
    associeA: "cable-ace-nouakchott-2012",
    libelleCarnet: "La bibliothèque hors ligne, 2032",
  },
];

/* ───────────── Accès ───────────── */

export const PIECE_CLE = "cle-salle-de-lecture-2046";
export const PIECE_ORIGINE = "centrale-nouakchott-2013";

export const getSalle = (slug: string): Salle | undefined => SALLES.find((s) => s.slug === slug);
export const getPiece = (slug: string): Piece | undefined => PIECES.find((p) => p.slug === slug);
export const piecesDeSalle = (salle: SalleSlug): Piece[] =>
  PIECES.filter((p) => p.salle === salle).sort((a, b) => a.annee - b.annee);
export const piecesChronologiques = (): Piece[] => [...PIECES].sort((a, b) => a.annee - b.annee);
export const lienPiece = (slug: string, origine?: string): string =>
  origine ? `/piece/${slug}?from=${origine}` : `/piece/${slug}`;

/** Double page : la réalisation historique à gauche, le futur imaginé à droite. */
export function doublePage(slug: string): { historique: Piece; imagine: Piece } | undefined {
  const p = getPiece(slug);
  if (!p) return undefined;
  const q = getPiece(p.associeA);
  if (!q) return undefined;
  return p.statut === "documente" ? { historique: p, imagine: q } : { historique: q, imagine: p };
}

/** Charnière de la chronologie. */
export const ANNEE_CHARNIERE = 2026;
export const ANNEE_DEBUT = 2006;
export const ANNEE_FIN = 2046;
