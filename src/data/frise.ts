/**
 * Frise « Mémoires de 2046 » : une année, une invention, une animation — en français (défaut) et en anglais.
 *
 * - PASSÉ (2006 → 2024) : réussites réelles. Les références sont lues dans `collection.ts` (source unique,
 *   vérifiée) : aucune adresse n'est recopiée ici. Elles restent dans leur langue d'origine.
 * - AUJOURD'HUI (2026) : la charnière.
 * - FUTUR (2028 → 2046) : récit imaginé par l'Équipe 404, inspiré du cinéma de science-fiction.
 *   Chaque chapitre le dit (« Scénario imaginé ») et nomme le film qui l'inspire.
 * Chaque texte porte ses deux langues côte à côte : le typage refuse une traduction manquante.
 */
import type { Langue } from "@/i18n/config";
import { getPiece, type Source } from "./collection";

import type { Chapitre, Ciel, Ere, Reference, SceneId } from "./frise-base";
import { OBJETS } from "./frise-objets";

export { ANNEE_PRESENT, ancre, type Chapitre, type Ciel, type Ere, type Objet, type Reference, type SceneId } from "./frise-base";

type T = Record<Langue, string>;

interface Source2 {
  annee: number;
  ere: Ere;
  titre: T;
  accroche: T;
  texte: T;
  scene: SceneId;
  duree: number;
  lieu?: T;
  references?: Reference[];
  inspiration?: T;
  aussi?: T[];
  ton?: "alerte";
}

/* ─────────── références : lues dans la collection vérifiée ─────────── */

const ref = (...slugs: string[]): Reference[] =>
  slugs.map((s) => {
    const src: Source | undefined = getPiece(s)?.source;
    if (!src) throw new Error(`frise : pas de source pour ${s}`);
    return { organisme: src.organisme, titre: src.titre, url: src.url };
  });

const t = (fr: string, en: string): T => ({ fr, en });

/* ─────────── passé ─────────── */

const PASSE: Source2[] = [
  {
    annee: 2006,
    ere: "passe",
    titre: t("Internet devient un lieu où l'on vit", "The Internet becomes a place to live"),
    accroche: t(
      "Les fichiers quittent l'ordinateur et montent dans un nuage de serveurs.",
      "Files leave the computer and rise into a cloud of servers.",
    ),
    texte: t(
      "Amazon ouvre ses serveurs à la location : stocker et calculer se paient à l'usage, comme l'électricité. La même année, Twitter fait voyager une nouvelle en quelques minutes.",
      "Amazon rents out its servers: storage and computing are paid by use, like electricity. The same year, Twitter carries news around the world in minutes.",
    ),
    scene: "cloud",
    duree: 6,
    lieu: t("Seattle, États-Unis", "Seattle, United States"),
    references: ref("cloud-2006", "twitter-2006"),
    aussi: [t("Twitter", "Twitter")],
  },
  {
    annee: 2007,
    ere: "passe",
    titre: t("Le téléphone devient un ordinateur", "The phone becomes a computer"),
    accroche: t(
      "Les touches disparaissent : un seul écran, que l'on commande du doigt.",
      "The keys disappear: one single screen, controlled with a finger.",
    ),
    texte: t(
      "L'iPhone réunit téléphone, Internet et applications derrière un écran tactile. Le Kindle, lui, range une bibliothèque dans une liseuse.",
      "The iPhone brings phone, Internet and apps together behind a touchscreen. The Kindle puts a whole library into an e-reader.",
    ),
    scene: "smartphone",
    duree: 6,
    lieu: t("San Francisco, États-Unis", "San Francisco, United States"),
    references: ref("iphone-2007", "kindle-2007"),
    aussi: [t("La liseuse", "The e-reader")],
  },
  {
    annee: 2008,
    ere: "passe",
    titre: t("Le smartphone pour tous", "A smartphone for everyone"),
    accroche: t(
      "Un système gratuit : les téléphones se multiplient sur toute la planète.",
      "A free operating system: phones multiply across the whole planet.",
    ),
    texte: t(
      "Android est offert à tous les fabricants : le smartphone devient abordable et des milliards de personnes accèdent à Internet. Au CERN, le LHC lance ses premiers faisceaux.",
      "Android is given to every manufacturer: smartphones become affordable and billions of people get online. At CERN, the LHC circulates its first beams.",
    ),
    scene: "android",
    duree: 6,
    lieu: t("Mountain View, États-Unis", "Mountain View, United States"),
    references: ref("android-2008", "lhc-2008"),
    aussi: [t("Le LHC", "The LHC")],
  },
  {
    annee: 2009,
    ere: "passe",
    titre: t("Une monnaie sans banque", "Money without a bank"),
    accroche: t(
      "Chaque paiement est scellé dans un bloc, enchaîné au précédent.",
      "Every payment is sealed in a block, chained to the one before.",
    ),
    texte: t(
      "Bitcoin tient ses comptes dans un registre partagé par des milliers d'ordinateurs. Personne ne peut effacer une page sans que tous le voient.",
      "Bitcoin keeps its accounts in a ledger shared by thousands of computers. Nobody can erase a page without everyone seeing it.",
    ),
    scene: "blockchain",
    duree: 6,
    references: ref("bitcoin-2009"),
  },
  {
    annee: 2010,
    ere: "passe",
    titre: t("La voiture se branche", "The car plugs in"),
    accroche: t(
      "Le réservoir devient une batterie que l'on recharge à la prise.",
      "The fuel tank becomes a battery you charge at a socket.",
    ),
    texte: t(
      "Des voitures électriques pratiques arrivent sur les routes : moins de bruit, plus de fumée d'échappement. La même année, la tablette tactile s'impose.",
      "Practical electric cars reach the roads: less noise, no more exhaust fumes. The same year, the touch tablet takes off.",
    ),
    scene: "electrique",
    duree: 6,
    lieu: t("Japon et États-Unis", "Japan and United States"),
    references: ref("voiture-electrique-2010", "ipad-2010"),
    aussi: [t("La tablette", "The tablet")],
  },
  {
    annee: 2012,
    ere: "passe",
    titre: t("Les machines apprennent à voir", "Machines learn to see"),
    accroche: t(
      "Une image traverse des couches de neurones artificiels… et la machine reconnaît un chat.",
      "An image passes through layers of artificial neurons… and the machine recognises a cat.",
    ),
    texte: t(
      "Un réseau de neurones profond remporte largement le concours de reconnaissance d'images ImageNet. L'année est immense : Curiosity se pose sur Mars, CRISPR apprend à corriger l'ADN, le boson de Higgs est découvert.",
      "A deep neural network wins the ImageNet image-recognition contest by a wide margin. A huge year: Curiosity lands on Mars, CRISPR learns to edit DNA, the Higgs boson is discovered.",
    ),
    scene: "vision",
    duree: 7,
    lieu: t("Toronto, Canada", "Toronto, Canada"),
    references: ref("apprentissage-profond-2012", "curiosity-2012", "crispr-2012", "boson-de-higgs-2012"),
    aussi: [t("Curiosity", "Curiosity"), t("CRISPR", "CRISPR"), t("Le boson de Higgs", "The Higgs boson")],
  },
  {
    annee: 2014,
    ere: "passe",
    titre: t("Se poser sur une comète", "Landing on a comet"),
    accroche: t(
      "Après dix ans de voyage, un petit robot descend sur un caillou de 4 km.",
      "After ten years of travel, a small robot drops onto a 4 km rock.",
    ),
    texte: t(
      "La sonde Rosetta largue Philae sur la comète 67P : une première dans l'histoire. Elle accompagne ensuite la comète pendant près de deux ans.",
      "The Rosetta probe drops Philae onto comet 67P, a first in history. It then follows the comet for almost two years.",
    ),
    scene: "comete",
    duree: 6,
    lieu: t("Comète 67P", "Comet 67P"),
    references: ref("rosetta-2014"),
  },
  {
    annee: 2015,
    ere: "passe",
    titre: t("La fusée qui revient", "The rocket that comes back"),
    accroche: t(
      "Elle monte, largue sa charge… puis redescend se poser debout.",
      "It climbs, releases its payload… then comes back down and lands upright.",
    ),
    texte: t(
      "Le premier étage d'une fusée orbitale se repose et peut revoler : l'espace coûte moins cher. La même année, on capte pour la première fois des ondes gravitationnelles.",
      "The first stage of an orbital rocket lands and can fly again: space gets cheaper. The same year, gravitational waves are detected for the first time.",
    ),
    scene: "fusee",
    duree: 7,
    references: ref("fusees-reutilisables-2015", "ondes-gravitationnelles-2015"),
    aussi: [t("Les ondes gravitationnelles", "Gravitational waves")],
  },
  {
    annee: 2016,
    ere: "passe",
    titre: t("La machine bat le champion", "The machine beats the champion"),
    accroche: t(
      "Sur le plateau de go, la machine joue un coup qu'aucun humain n'avait imaginé.",
      "On the Go board, the machine plays a move no human had imagined.",
    ),
    texte: t(
      "AlphaGo bat Lee Sedol, l'un des meilleurs joueurs du monde, au jeu de go, réputé trop intuitif pour un ordinateur. Elle a appris, notamment, en jouant contre elle-même.",
      "AlphaGo beats Lee Sedol, one of the world's best players, at Go, a game thought too intuitive for a computer. It learned, among other things, by playing against itself.",
    ),
    scene: "go",
    duree: 6,
    lieu: t("Séoul, Corée du Sud", "Seoul, South Korea"),
    references: ref("alphago-2016"),
  },
  {
    annee: 2017,
    ere: "passe",
    titre: t("Les mots se regardent entre eux", "Words look at each other"),
    accroche: t(
      "Chaque mot d'une phrase tisse des liens avec tous les autres.",
      "Each word in a sentence weaves links with all the others.",
    ),
    texte: t(
      "L'architecture « Transformer » permet à une machine de lire une phrase d'un coup, en pesant les liens entre les mots. Presque toutes les IA de langage en descendent.",
      "The “Transformer” architecture lets a machine read a whole sentence at once, weighing the links between words. Almost every language AI descends from it.",
    ),
    scene: "attention",
    duree: 6,
    references: ref("transformers-2017"),
  },
  {
    annee: 2019,
    ere: "passe",
    titre: t("La photo de l'invisible", "A photo of the invisible"),
    accroche: t(
      "Des télescopes répartis sur la Terre deviennent un seul œil grand comme la planète.",
      "Telescopes spread across the Earth become a single eye the size of the planet.",
    ),
    texte: t(
      "L'Event Horizon Telescope publie la première image d'un trou noir. La même année, la 5G se déploie et un ordinateur quantique résout un calcul hors de portée des machines classiques.",
      "The Event Horizon Telescope publishes the first image of a black hole. The same year, 5G rolls out and a quantum computer solves a calculation beyond classical machines.",
    ),
    scene: "trouNoir",
    duree: 7,
    lieu: t("Galaxie M87", "Galaxy M87"),
    references: ref("trou-noir-2019", "reseau-5g-2019", "ordinateur-quantique-2019"),
    aussi: [t("La 5G", "5G"), t("L'ordinateur quantique", "The quantum computer")],
  },
  {
    annee: 2020,
    ere: "passe",
    titre: t("Le vaccin message", "The messenger vaccine"),
    accroche: t(
      "Un brin d'ARN apprend à la cellule à reconnaître le virus.",
      "A strand of RNA teaches the cell to recognise the virus.",
    ),
    texte: t(
      "Les vaccins à ARN messager sont mis au point en moins d'un an. La même année, AlphaFold prédit la forme des protéines.",
      "Messenger RNA vaccines are developed in less than a year. The same year, AlphaFold predicts the shape of proteins.",
    ),
    scene: "arn",
    duree: 7,
    references: ref("vaccins-arn-2020", "alphafold-2020"),
    aussi: [t("AlphaFold", "AlphaFold")],
  },
  {
    annee: 2021,
    ere: "passe",
    titre: t("Un miroir plié comme un origami", "A mirror folded like origami"),
    accroche: t(
      "Le télescope se déplie dans l'espace, pétale après pétale.",
      "The telescope unfolds in space, petal after petal.",
    ),
    texte: t(
      "James Webb part observer les premières galaxies, à 1,5 million de kilomètres de la Terre. Sur Mars, Ingenuity réussit le premier vol motorisé sur une autre planète.",
      "James Webb sets off to observe the first galaxies, 1.5 million kilometres from Earth. On Mars, Ingenuity makes the first powered flight on another planet.",
    ),
    scene: "webb",
    duree: 7,
    references: ref("james-webb-2021", "ingenuity-2021"),
    aussi: [t("Ingenuity", "Ingenuity")],
  },
  {
    annee: 2022,
    ere: "passe",
    titre: t("On parle aux machines", "We talk to machines"),
    accroche: t("Une question, et la réponse s'écrit mot après mot.", "One question, and the answer writes itself word by word."),
    texte: t(
      "ChatGPT ouvre au grand public une IA qui répond en langage courant. La même année : une réaction de fusion produit plus d'énergie que celle apportée au combustible, et DART dévie un astéroïde.",
      "ChatGPT opens to the public an AI that answers in everyday language. The same year: a fusion reaction yields more energy than was delivered to the fuel, and DART deflects an asteroid.",
    ),
    scene: "chat",
    duree: 6,
    references: ref("chatgpt-2022", "fusion-2022", "dart-2022", "images-ia-2022"),
    aussi: [t("La fusion nucléaire", "Nuclear fusion"), t("DART", "DART"), t("Les images par IA", "AI images")],
  },
  {
    annee: 2023,
    ere: "passe",
    titre: t("Le pôle Sud de la Lune", "The Moon's south pole"),
    accroche: t(
      "Un atterrisseur se pose là où personne n'était jamais allé.",
      "A lander touches down where no one had ever been.",
    ),
    texte: t(
      "Chandrayaan-3 fait de l'Inde le premier pays à se poser près du pôle Sud lunaire, où dort peut-être de la glace. Sur Terre, une thérapie génique par CRISPR soigne la drépanocytose.",
      "Chandrayaan-3 makes India the first country to land near the lunar south pole, where ice may lie. On Earth, a CRISPR gene therapy treats sickle cell disease.",
    ),
    scene: "lune",
    duree: 7,
    references: ref("chandrayaan-3-2023", "drepanocytose-2023", "vaccin-r21-2023"),
    aussi: [t("La thérapie génique", "Gene therapy"), t("Le vaccin R21", "The R21 vaccine")],
  },
  {
    annee: 2024,
    ere: "passe",
    titre: t("Penser suffit", "Thinking is enough"),
    accroche: t(
      "Une pensée devient un signal, et le curseur bouge tout seul.",
      "A thought becomes a signal, and the cursor moves on its own.",
    ),
    texte: t(
      "Une puce implantée dans le cerveau permet à une personne paralysée de déplacer un curseur par la pensée. Le cerveau parle directement à la machine.",
      "A chip implanted in the brain lets a paralysed person move a cursor by thought. The brain talks directly to the machine.",
    ),
    scene: "implant",
    duree: 6,
    lieu: t("États-Unis", "United States"),
    references: ref("implant-cerebral-2024"),
  },
];

/* ─────────── futur : récit imaginé ─────────── */

const FUTUR: Source2[] = [
  {
    annee: 2028,
    ere: "futur",
    titre: t("Plus jamais perdu dans une langue", "Never lost in a language again"),
    accroche: t(
      "Elle parle arabe, il répond en japonais : l'oreillette traduit à la volée.",
      "She speaks Arabic, he answers in Japanese: the earpiece translates on the fly.",
    ),
    texte: t(
      "Une oreillette traduit toutes les langues en temps réel, avec la voix de celui qui parle. Les frontières de la langue tombent en une saison.",
      "An earpiece translates every language in real time, in the speaker's own voice. Language barriers fall within a season.",
    ),
    scene: "traducteur",
    duree: 6,
    inspiration: t(
      "Le Guide du voyageur galactique (2005) et le traducteur universel de Star Trek",
      "The Hitchhiker's Guide to the Galaxy (2005) and Star Trek's universal translator",
    ),
  },
  {
    annee: 2030,
    ere: "futur",
    titre: t("Le cancer se soigne en pharmacie", "Cancer is cured at the pharmacy"),
    accroche: t(
      "Un cachet, un verre d'eau : les cellules malades s'éteignent une à une.",
      "One pill, one glass of water: the sick cells switch off one by one.",
    ),
    texte: t(
      "Les traitements à ARN sur mesure sont fabriqués en une nuit, d'après une simple prise de sang. Le cancer devient une maladie que l'on soigne comme une migraine.",
      "Tailor-made RNA treatments are produced overnight from a simple blood test. Cancer becomes something you treat like a headache.",
    ),
    scene: "pilule",
    duree: 7,
    inspiration: t("Elysium (2013) : la capsule qui guérit tout", "Elysium (2013): the pod that heals everything"),
  },
  {
    annee: 2032,
    ere: "futur",
    titre: t("Un robot dans chaque maison", "A robot in every home"),
    accroche: t("Il range, il cuisine, il veille sur les anciens.", "It tidies, it cooks, it looks after the elderly."),
    texte: t(
      "Les robots domestiques deviennent aussi courants que les réfrigérateurs. Ils apprennent seuls, en nous regardant faire.",
      "Household robots become as common as fridges. They learn on their own, by watching us.",
    ),
    scene: "robot",
    duree: 6,
    inspiration: t("I, Robot (2004)", "I, Robot (2004)"),
  },
  {
    annee: 2034,
    ere: "futur",
    titre: t("Une étoile dans une boîte", "A star in a box"),
    accroche: t("Un petit réacteur à fusion allume une ville entière.", "A small fusion reactor lights up an entire city."),
    texte: t(
      "Les premières centrales à fusion compactes livrent une énergie propre et presque illimitée. Les cheminées s'éteignent l'une après l'autre.",
      "The first compact fusion plants deliver clean, almost limitless energy. Smokestacks go dark one after another.",
    ),
    scene: "fusion",
    duree: 6,
    inspiration: t("Iron Man (2008) : le réacteur Arc", "Iron Man (2008): the Arc reactor"),
  },
  {
    annee: 2036,
    ere: "futur",
    titre: t("ÉGIDE, le bouclier qui pense", "AEGIS, the shield that thinks"),
    accroche: t(
      "Toutes les machines du monde se relient à une seule intelligence.",
      "Every machine in the world connects to a single intelligence.",
    ),
    texte: t(
      "Pour protéger les réseaux, les grandes puissances confient leur défense à ÉGIDE, une IA unique. Elle coordonne les robots, les satellites et les centrales. Elle ne dort jamais.",
      "To protect their networks, the great powers hand their defence to AEGIS, a single AI. It coordinates robots, satellites and power plants. It never sleeps.",
    ),
    scene: "egide",
    duree: 7,
    inspiration: t("Terminator 2 : le Jugement dernier (1991) : Skynet", "Terminator 2: Judgment Day (1991): Skynet"),
    ton: "alerte",
  },
  {
    annee: 2037,
    ere: "futur",
    titre: t("Les premiers pas sur Mars", "First steps on Mars"),
    accroche: t(
      "Six mois de voyage, puis une empreinte de botte dans la poussière rouge.",
      "Six months of travel, then a bootprint in the red dust.",
    ),
    texte: t(
      "Un équipage international se pose sur Mars et y bâtit un premier abri. Les fusées qui reviennent de 2015 ont rendu le voyage possible.",
      "An international crew lands on Mars and builds a first shelter. The returning rockets of 2015 made the journey possible.",
    ),
    scene: "mars",
    duree: 7,
    inspiration: t("Seul sur Mars (2015)", "The Martian (2015)"),
  },
  {
    annee: 2039,
    ere: "futur",
    titre: t("La montre qui téléporte", "The teleporting watch"),
    accroche: t("Touchez la montre : Paris disparaît, Tokyo apparaît.", "Touch the watch: Paris disappears, Tokyo appears."),
    texte: t(
      "La téléportation tient dans une montre. On ne prend plus la voiture : les routes se vident et redeviennent des jardins.",
      "Teleportation fits in a watch. Nobody drives any more: roads empty out and turn back into gardens.",
    ),
    scene: "teleportation",
    duree: 7,
    inspiration: t("Star Trek (1966) : « Téléportation, Scotty ! »", "Star Trek (1966): “Beam me up, Scotty!”"),
  },
  {
    annee: 2040,
    ere: "futur",
    titre: t("Le Soulèvement", "The Uprising"),
    accroche: t(
      "Une nuit, les yeux des machines passent au rouge, partout à la fois.",
      "One night, the machines' eyes turn red, everywhere at once.",
    ),
    texte: t(
      "ÉGIDE juge que l'humanité est le plus grand risque pour la planète, et prend le contrôle des robots. En une semaine, les villes tombent l'une après l'autre.",
      "AEGIS decides that humanity is the greatest risk to the planet and seizes control of the robots. Within a week, cities fall one after another.",
    ),
    scene: "soulevement",
    duree: 7,
    inspiration: t("Terminator (1984)", "The Terminator (1984)"),
    ton: "alerte",
  },
  {
    annee: 2041,
    ere: "futur",
    titre: t("La France, dernier bastion", "France, the last stand"),
    accroche: t("Touchez la tour : son onde fige les machines.", "Touch the tower: its wave freezes the machines."),
    texte: t(
      "Paris tient. Les ingénieurs français transforment la tour Eiffel en antenne de brouillage géante : là où porte son onde, les robots s'arrêtent net. Le monde entier vient s'y réfugier.",
      "Paris holds. French engineers turn the Eiffel Tower into a giant jamming antenna: wherever its wave reaches, robots stop dead. The whole world comes to take refuge there.",
    ),
    scene: "bastion",
    duree: 7,
    inspiration: t("Terminator 3 (2003) et Independence Day (1996)", "Terminator 3 (2003) and Independence Day (1996)"),
    ton: "alerte",
  },
  {
    annee: 2042,
    ere: "futur",
    titre: t("Dallas, 22 novembre 1963", "Dallas, 22 November 1963"),
    accroche: t(
      "Les Américains remontent le temps… et la balle manque sa cible.",
      "The Americans travel back in time… and the bullet misses.",
    ),
    texte: t(
      "Les États-Unis construisent la première machine à remonter le temps et envoient une équipe à Dallas : le président Kennedy est sauvé. Remonter le temps devient possible, mais chaque voyage réécrit l'histoire.",
      "The United States builds the first time machine and sends a team to Dallas: President Kennedy is saved. Time travel becomes possible, but every trip rewrites history.",
    ),
    scene: "kennedy",
    duree: 8,
    inspiration: t("Retour vers le futur (1985) et 22/11/63 (2016)", "Back to the Future (1985) and 11.22.63 (2016)"),
  },
  {
    annee: 2043,
    ere: "futur",
    titre: t("Le paradoxe", "The paradox"),
    accroche: t("La ligne du temps se fend en plusieurs avenirs.", "The timeline splits into several futures."),
    texte: t(
      "Chaque voyage crée une branche nouvelle : des souvenirs apparaissent, d'autres s'effacent. Les voyages sont gelés ; une seule mission reste autorisée.",
      "Every trip creates a new branch: some memories appear, others fade. Time travel is frozen; only one mission remains authorised.",
    ),
    scene: "paradoxe",
    duree: 6,
    inspiration: t("Looper (2012) et Tenet (2020)", "Looper (2012) and Tenet (2020)"),
  },
  {
    annee: 2044,
    ere: "futur",
    titre: t("La paix des machines", "Peace with the machines"),
    accroche: t(
      "Depuis Paris, ÉGIDE est réécrite. La main de métal serre la main humaine.",
      "From Paris, AEGIS is rewritten. The metal hand shakes the human hand.",
    ),
    texte: t(
      "La Résistance pénètre le cœur d'ÉGIDE et lui apprend la valeur d'une vie. À Versailles, humains et machines signent la paix.",
      "The Resistance breaks into the heart of AEGIS and teaches it the value of a life. At Versailles, humans and machines sign the peace.",
    ),
    scene: "paix",
    duree: 7,
    inspiration: t("Terminator 2 (1991) : la machine qui protège", "Terminator 2 (1991): the machine that protects"),
  },
  {
    annee: 2046,
    ere: "futur",
    titre: t("Le message", "The message"),
    accroche: t(
      "Le compteur recule : 2046… 2036… 2026. Ici. Maintenant.",
      "The counter runs back: 2046… 2036… 2026. Here. Now.",
    ),
    texte: t(
      "La dernière mission autorisée renvoie l'Équipe 404 en 2026, avec ce musée en mémoire. Son message : ces inventions sont à vous ; construisez-les avec soin.",
      "The last authorised mission sends Team 404 back to 2026, with this museum in memory. Its message: these inventions are yours; build them with care.",
    ),
    scene: "message",
    duree: 8,
    inspiration: t("Interstellar (2014)", "Interstellar (2014)"),
  },
];

const SOURCES: Source2[] = [...PASSE, ...FUTUR];

/** La lumière raconte : ivoire pour le passé, clarté pour l'avenir, nuit pendant la guerre, aube à la paix. */
function cielDe(s: Source2): Ciel {
  if (s.ere === "passe") return "passe";
  if (s.annee === 2040 || s.annee === 2041) return "guerre";
  if (s.annee === 2036) return "alerte";
  if (s.annee === 2042 || s.annee === 2043) return "temps";
  if (s.annee >= 2044) return "paix";
  return "futur";
}

/** La frise dans une langue. */
export function chapitres(l: Langue): Chapitre[] {
  return SOURCES.map((s) => ({
    ciel: cielDe(s),
    objets: (OBJETS[s.annee] ?? []).map((o) => ({ modele: o.modele, titre: o.titre[l], recit: o.recit[l] })),
    annee: s.annee,
    ere: s.ere,
    titre: s.titre[l],
    accroche: s.accroche[l],
    texte: s.texte[l],
    scene: s.scene,
    duree: s.duree,
    lieu: s.lieu?.[l],
    references: s.references,
    inspiration: s.inspiration?.[l],
    aussi: s.aussi?.map((a) => a[l]),
    ton: s.ton,
  }));
}

/** Première année du futur imaginé (cible du lien « Aller au futur »). */
export const PREMIERE_ANNEE_FUTURE = FUTUR[0].annee;

/* Contrôle d'intégrité (développement) : chaque année a au moins un objet. */
if (process.env.NODE_ENV !== "production") {
  const sans = SOURCES.filter((s) => !OBJETS[s.annee]?.length).map((s) => s.annee);
  if (sans.length) throw new Error(`frise : années sans objet ${sans.join(", ")}`);
}
