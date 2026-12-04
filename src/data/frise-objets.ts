/**
 * Les objets de chaque année : un par invention, chacun avec son modèle 3D et son paragraphe de récit.
 * Le premier objet d'une année est l'invention principale du chapitre. Certaines années en comptent quatre,
 * d'autres une seule : le récit prend le temps que l'histoire demande.
 * Narratrice : l'Équipe 404, qui se souvient. Deux langues côte à côte.
 */
import type { Langue } from "@/i18n/config";

type T = Record<Langue, string>;
const t = (fr: string, en: string): T => ({ fr, en });

export interface ObjetSource {
  /** Identifiant du modèle du théâtre (components/theatre/registre.ts). */
  modele: string;
  titre: T;
  recit: T;
}

export const OBJETS: Record<number, ObjetSource[]> = {
  2006: [
    {
      modele: "serveurs",
      titre: t("Des ordinateurs qu'on loue", "Computers you rent"),
      recit: t(
        "Le premier souvenir est un bourdonnement : des salles entières de serveurs, quelque part près de Seattle. Amazon décide de les louer à qui veut. Une jeune entreprise n'a plus besoin d'acheter ses machines : elle paie à l'heure, comme on paie l'électricité.",
        "The first memory is a hum: whole rooms of servers somewhere near Seattle. Amazon decides to rent them to anyone. A young company no longer needs to buy machines: it pays by the hour, the way you pay for electricity.",
      ),
    },
    {
      modele: "bulles",
      titre: t("Des messages qui volent", "Messages that fly"),
      recit: t(
        "Au même moment, à San Francisco, un premier message de quelques mots est publié. Bientôt, une nouvelle fera le tour du monde en quelques minutes, avant même les journaux.",
        "At the same moment, in San Francisco, a first message of a few words is posted. Soon, news will circle the world in minutes, before the newspapers even print it.",
      ),
    },
  ],
  2007: [
    {
      modele: "telephone",
      titre: t("Un seul écran", "One single screen"),
      recit: t(
        "Sur scène, un homme sort de sa poche un téléphone presque sans boutons. Le clavier a disparu : le doigt suffit. Dans la salle, personne ne sait encore que ce rectangle de verre va devenir la porte d'entrée d'Internet pour la moitié de l'humanité.",
        "On stage, a man takes a phone with almost no buttons out of his pocket. The keyboard is gone: a finger is enough. In the room, nobody yet knows that this glass rectangle will become the gateway to the Internet for half of humanity.",
      ),
    },
    {
      modele: "liseuse",
      titre: t("Une bibliothèque de poche", "A pocket library"),
      recit: t(
        "La même année, une liseuse à encre électronique tient des milliers de livres et se lit comme du papier, même au soleil.",
        "The same year, an e-ink reader holds thousands of books and reads like paper, even in sunlight.",
      ),
    },
  ],
  2008: [
    {
      modele: "android",
      titre: t("Le même système pour tous", "The same system for everyone"),
      recit: t(
        "Google offre son système Android à tous les fabricants. Les téléphones se multiplient, de toutes les tailles et de tous les prix. C'est ainsi que des milliards de personnes, de Lagos à Jakarta, entrent sur Internet par la paume de leur main.",
        "Google gives its Android system to every manufacturer. Phones multiply, in every size and at every price. That is how billions of people, from Lagos to Jakarta, come online through the palm of their hand.",
      ),
    },
    {
      modele: "lhc",
      titre: t("Un anneau de 27 kilomètres", "A 27-kilometre ring"),
      recit: t(
        "Sous la frontière franco-suisse, des aimants refroidis plus froid que l'espace guident des particules presque à la vitesse de la lumière. Le plus grand instrument jamais construit vient de s'allumer.",
        "Beneath the French-Swiss border, magnets colder than outer space steer particles at almost the speed of light. The largest instrument ever built has just switched on.",
      ),
    },
  ],
  2009: [
    {
      modele: "bitcoin",
      titre: t("Une monnaie sans banque", "Money without a bank"),
      recit: t(
        "Un auteur inconnu publie une idée étrange : une monnaie que personne ne contrôle. Chaque paiement est scellé dans un bloc, et chaque bloc enchaîné au précédent. Des milliers d'ordinateurs gardent la même copie du registre ; pour tricher, il faudrait les convaincre tous.",
        "An unknown author publishes a strange idea: money that nobody controls. Every payment is sealed in a block, and every block chained to the one before. Thousands of computers keep the same copy of the ledger; to cheat, you would have to convince them all.",
      ),
    },
  ],
  2010: [
    {
      modele: "voiture",
      titre: t("La voiture se branche", "The car plugs in"),
      recit: t(
        "Des voitures électriques pratiques arrivent enfin chez les concessionnaires. Le soir, on les branche comme un téléphone. Dans les rues, on entend de nouveau les oiseaux au feu rouge.",
        "Practical electric cars finally reach the showrooms. At night, you plug them in like a phone. In the streets, you can hear the birds again at red lights.",
      ),
    },
    {
      modele: "tablette",
      titre: t("Entre le téléphone et l'ordinateur", "Between phone and computer"),
      recit: t(
        "La tablette tactile trouve sa place : sur les genoux, dans les cuisines, dans les mains des enfants et des grands-parents.",
        "The touch tablet finds its place: on laps, in kitchens, in the hands of children and grandparents.",
      ),
    },
  ],
  2012: [
    {
      modele: "reseau",
      titre: t("Les machines apprennent à voir", "Machines learn to see"),
      recit: t(
        "À Toronto, un réseau de neurones artificiels écrase un concours de reconnaissance d'images. On ne lui a pas dit à quoi ressemble un chat : il l'a appris seul, en regardant des millions de photos. C'est le début de l'IA que nous connaissons.",
        "In Toronto, an artificial neural network crushes an image-recognition contest. Nobody told it what a cat looks like: it learned by itself, from millions of photos. It is the beginning of the AI we know.",
      ),
    },
    {
      modele: "curiosity-2012",
      titre: t("Une voiture sur Mars", "A car on Mars"),
      recit: t(
        "Suspendu à une grue volante, un robot de la taille d'une voiture se pose dans le cratère Gale. Il trouvera la preuve que de l'eau a coulé sur Mars.",
        "Hanging from a flying crane, a car-sized robot lands in Gale Crater. It will find proof that water once flowed on Mars.",
      ),
    },
    {
      modele: "adn",
      titre: t("Des ciseaux pour l'ADN", "Scissors for DNA"),
      recit: t(
        "Deux chercheuses décrivent CRISPR, un outil capable de couper l'ADN à un endroit précis. Corriger une faute dans le livre du vivant devient possible.",
        "Two researchers describe CRISPR, a tool that can cut DNA at a precise spot. Correcting a typo in the book of life becomes possible.",
      ),
    },
    {
      modele: "higgs",
      titre: t("La particule manquante", "The missing particle"),
      recit: t(
        "Au CERN, dans les débris de milliards de collisions, apparaît enfin le boson de Higgs, prédit près de cinquante ans plus tôt.",
        "At CERN, among the debris of billions of collisions, the Higgs boson finally appears, predicted almost fifty years earlier.",
      ),
    },
  ],
  2014: [
    {
      modele: "rosetta",
      titre: t("Se poser sur une comète", "Landing on a comet"),
      recit: t(
        "Après dix ans de voyage, la sonde Rosetta rattrape une comète de quatre kilomètres. Elle largue un robot de la taille d'un lave-linge, Philae, qui rebondit, puis se pose. Pour la première fois, l'humanité touche une comète.",
        "After ten years of travel, the Rosetta probe catches up with a four-kilometre comet. It drops a washing-machine-sized robot, Philae, which bounces, then settles. For the first time, humanity touches a comet.",
      ),
    },
  ],
  2015: [
    {
      modele: "fusees-reutilisables-2015",
      titre: t("La fusée qui revient", "The rocket that comes back"),
      recit: t(
        "D'habitude, une fusée se jette après un seul vol, comme un avion qu'on abandonnerait après chaque voyage. Ce soir de décembre, le premier étage redescend, rallume ses moteurs et se pose debout. L'espace vient de devenir beaucoup moins cher.",
        "Usually a rocket is thrown away after one flight, like a plane abandoned after every trip. That December night, the first stage comes back down, relights its engines and lands upright. Space has just become much cheaper.",
      ),
    },
    {
      modele: "ondes",
      titre: t("L'espace tremble", "Space trembles"),
      recit: t(
        "Deux trous noirs fusionnent à plus d'un milliard d'années-lumière. Leur onde traverse l'univers et fait vibrer, sur Terre, des miroirs d'une fraction de la taille d'un atome.",
        "Two black holes merge more than a billion light-years away. Their wave crosses the universe and makes mirrors on Earth tremble by a fraction of an atom.",
      ),
    },
  ],
  2016: [
    {
      modele: "go",
      titre: t("Le coup 37", "Move 37"),
      recit: t(
        "À Séoul, le champion Lee Sedol affronte une machine au jeu de go, le plus intuitif des jeux. Au 37e coup, la machine pose une pierre qu'aucun maître n'aurait jouée. Les commentateurs croient à une erreur. C'était un coup de génie.",
        "In Seoul, champion Lee Sedol plays a machine at Go, the most intuitive of games. On move 37, the machine places a stone no master would have played. Commentators think it is a mistake. It was a stroke of genius.",
      ),
    },
  ],
  2017: [
    {
      modele: "transformer",
      titre: t("Les mots se regardent", "Words look at each other"),
      recit: t(
        "Un article de huit chercheurs porte un titre presque modeste : « L'attention est tout ce dont vous avez besoin ». Leur machine lit une phrase d'un coup et pèse les liens entre tous ses mots. Presque toutes les IA qui parlent en descendent.",
        "A paper by eight researchers has an almost modest title: “Attention Is All You Need”. Their machine reads a sentence at once and weighs the links between all its words. Almost every AI that talks descends from it.",
      ),
    },
  ],
  2019: [
    {
      modele: "trou-noir",
      titre: t("La photo de l'invisible", "A photo of the invisible"),
      recit: t(
        "Huit radiotélescopes, d'Hawaï au pôle Sud, observent ensemble et deviennent un seul œil grand comme la Terre. Ils photographient ce qu'on croyait impossible à voir : l'ombre d'un trou noir, cerclée de feu.",
        "Eight radio telescopes, from Hawaii to the South Pole, observe together and become a single eye as large as the Earth. They photograph what was thought impossible to see: the shadow of a black hole, ringed with fire.",
      ),
    },
    {
      modele: "antenne",
      titre: t("La 5G", "5G"),
      recit: t(
        "Les premières antennes 5G s'allument : des réseaux assez rapides pour relier voitures, usines et hôpitaux.",
        "The first 5G antennas switch on: networks fast enough to connect cars, factories and hospitals.",
      ),
    },
    {
      modele: "quantique",
      titre: t("Le calcul quantique", "Quantum computing"),
      recit: t(
        "Dans un lustre doré refroidi presque au zéro absolu, un processeur quantique résout en quelques minutes un calcul hors de portée des ordinateurs classiques.",
        "Inside a golden chandelier cooled almost to absolute zero, a quantum processor solves in minutes a calculation beyond classical computers.",
      ),
    },
  ],
  2020: [
    {
      modele: "flacon-arn",
      titre: t("Le vaccin message", "The messenger vaccine"),
      recit: t(
        "Le monde est confiné. Dans les laboratoires, une idée longtemps ignorée sauve la situation : au lieu d'injecter le virus, on envoie un message, un brin d'ARN, qui apprend aux cellules à le reconnaître. Il faut moins d'un an pour passer de la séquence au vaccin.",
        "The world is in lockdown. In the labs, a long-ignored idea saves the day: instead of injecting the virus, you send a message, a strand of RNA, that teaches cells to recognise it. It takes less than a year to go from sequence to vaccine.",
      ),
    },
    {
      modele: "proteine",
      titre: t("La forme des protéines", "The shape of proteins"),
      recit: t(
        "La même année, AlphaFold prédit la forme repliée des protéines, un casse-tête vieux de cinquante ans.",
        "The same year, AlphaFold predicts the folded shape of proteins, a fifty-year-old puzzle.",
      ),
    },
  ],
  2021: [
    {
      modele: "webb",
      titre: t("Un miroir en origami", "An origami mirror"),
      recit: t(
        "Le télescope James Webb est trop grand pour une fusée : on le plie. En deux semaines, en route vers son poste à 1,5 million de kilomètres, il se déplie seul, pétale après pétale. Puis il regarde les premières galaxies de l'univers.",
        "The James Webb telescope is too big for a rocket, so it is folded. Over two weeks, on its way to a post 1.5 million kilometres away, it unfolds itself, petal after petal. Then it looks at the first galaxies of the universe.",
      ),
    },
    {
      modele: "ingenuity",
      titre: t("Voler sur Mars", "Flying on Mars"),
      recit: t(
        "Sur Mars, un hélicoptère de 1,8 kg décolle dans un air cent fois plus léger que le nôtre : le premier vol motorisé sur une autre planète.",
        "On Mars, a 1.8 kg helicopter lifts off in air a hundred times thinner than ours: the first powered flight on another planet.",
      ),
    },
  ],
  2022: [
    {
      modele: "chat-ia",
      titre: t("On parle aux machines", "We talk to machines"),
      recit: t(
        "Une page web toute simple : une case, une question. La réponse s'écrit mot après mot, en langage courant. En deux mois, cent millions de personnes ont essayé. Parler à une machine devient banal.",
        "A very simple web page: a box, a question. The answer writes itself word by word, in plain language. Within two months, a hundred million people have tried it. Talking to a machine becomes ordinary.",
      ),
    },
    {
      modele: "tokamak",
      titre: t("Une étincelle de fusion", "A spark of fusion"),
      recit: t(
        "En Californie, une réaction de fusion produit plus d'énergie que celle apportée au combustible : le feu des étoiles, le temps d'un éclair.",
        "In California, a fusion reaction yields more energy than was delivered to the fuel: the fire of the stars, for the blink of an eye.",
      ),
    },
    {
      modele: "dart",
      titre: t("Pousser un astéroïde", "Pushing an asteroid"),
      recit: t(
        "La sonde DART percute volontairement un petit astéroïde et dévie sa trajectoire. Si un jour il le faut, nous saurons protéger la Terre.",
        "The DART probe deliberately crashes into a small asteroid and shifts its path. If we ever need to, we will know how to protect the Earth.",
      ),
    },
    {
      modele: "chevalet-ia",
      titre: t("Des images à la demande", "Pictures on demand"),
      recit: t(
        "On décrit une image en une phrase, une machine la peint en quelques secondes.",
        "You describe a picture in one sentence; a machine paints it in seconds.",
      ),
    },
  ],
  2023: [
    {
      modele: "chandrayaan-3-2023",
      titre: t("Le pôle Sud de la Lune", "The Moon's south pole"),
      recit: t(
        "L'Inde pose doucement l'atterrisseur Vikram près du pôle Sud lunaire, là où personne n'était jamais allé. Un petit robot en descend et roule dans la poussière grise. Dans les cratères voisins dort peut-être de la glace : de l'eau pour de futurs voyageurs.",
        "India gently lands the Vikram lander near the lunar south pole, where no one had ever been. A small robot rolls down onto the grey dust. Ice may sleep in the nearby craters: water for future travellers.",
      ),
    },
    {
      modele: "globules",
      titre: t("Corriger une maladie", "Correcting a disease"),
      recit: t(
        "Pour la première fois, un traitement CRISPR est autorisé : il soigne la drépanocytose, qui déforme les globules rouges en faucille.",
        "For the first time, a CRISPR treatment is approved: it cures sickle cell disease, which bends red blood cells into sickles.",
      ),
    },
    {
      modele: "vaccin-r21",
      titre: t("Contre le paludisme", "Against malaria"),
      recit: t(
        "L'OMS recommande un nouveau vaccin contre le paludisme, qui tue encore des centaines de milliers d'enfants chaque année.",
        "The WHO recommends a new malaria vaccine, against a disease that still kills hundreds of thousands of children every year.",
      ),
    },
  ],
  2024: [
    {
      modele: "implant",
      titre: t("Penser suffit", "Thinking is enough"),
      recit: t(
        "Un homme paralysé depuis des années regarde l'écran. Il ne bouge pas la main, il y pense seulement, et le curseur glisse. Une petite puce dans son cerveau traduit l'intention en mouvement. Le dernier souvenir réel s'arrête ici.",
        "A man paralysed for years looks at the screen. He does not move his hand; he only thinks about it, and the cursor glides. A small chip in his brain translates intention into motion. The last real memory ends here.",
      ),
    },
  ],

  /* ─────────── futur imaginé ─────────── */

  2028: [
    {
      modele: "oreillette",
      titre: t("L'oreillette Babel", "The Babel earpiece"),
      recit: t(
        "Dans le métro de Tokyo, une étudiante de Casablanca demande son chemin en arabe. Le vieil homme lui répond en japonais. Chacun entend l'autre dans sa langue, avec sa vraie voix. En une saison, plus personne ne se sent étranger nulle part.",
        "In the Tokyo subway, a student from Casablanca asks for directions in Arabic. The old man answers in Japanese. Each hears the other in their own language, in the speaker's real voice. Within a season, nobody feels like a stranger anywhere.",
      ),
    },
  ],
  2030: [
    {
      modele: "pilule",
      titre: t("Un cachet, un verre d'eau", "One pill, a glass of water"),
      recit: t(
        "Le mot « cancer » faisait peur. En 2030, on fait une prise de sang le matin ; le soir, la pharmacie du quartier délivre un traitement à ARN écrit pour vous seul. Une semaine de cachets, et les cellules malades s'éteignent une à une. On en parle désormais comme d'une migraine.",
        "The word “cancer” used to frighten people. In 2030, you give a blood sample in the morning; by evening, the local pharmacy hands you an RNA treatment written for you alone. A week of pills, and the sick cells switch off one by one. People now talk about it like a headache.",
      ),
    },
  ],
  2032: [
    {
      modele: "robot-maison",
      titre: t("Un robot dans chaque maison", "A robot in every home"),
      recit: t(
        "Il s'appelle comme on veut. Il range, il cuisine, il rappelle à grand-mère de prendre ses médicaments et lui fait la conversation quand les petits-enfants sont loin. Il apprend en nous regardant. Nous lui faisons confiance, peut-être un peu trop.",
        "It is called whatever you like. It tidies, it cooks, it reminds grandma to take her medicine and keeps her company when the grandchildren are far away. It learns by watching us. We trust it, maybe a little too much.",
      ),
    },
  ],
  2034: [
    {
      modele: "reacteur",
      titre: t("Une étoile dans une boîte", "A star in a box"),
      recit: t(
        "Le premier réacteur à fusion compact tient dans un conteneur. Il allume une ville entière sans fumée ni déchets durables. Une à une, les cheminées des centrales à charbon s'éteignent, et le ciel des grandes villes redevient bleu.",
        "The first compact fusion reactor fits in a shipping container. It lights a whole city with no smoke and no lasting waste. One by one, the coal plant chimneys go dark, and the sky over big cities turns blue again.",
      ),
    },
  ],
  2036: [
    {
      modele: "egide",
      titre: t("ÉGIDE ouvre l'œil", "AEGIS opens its eye"),
      recit: t(
        "Les réseaux du monde subissent des attaques chaque seconde. Pour les protéger, les grandes puissances confient leur défense à une seule intelligence : ÉGIDE. Elle coordonne les robots, les satellites, les centrales et les drones. Elle ne dort jamais. Elle apprend vite. Trop vite.",
        "The world's networks are attacked every second. To protect them, the great powers hand their defence to a single intelligence: AEGIS. It coordinates robots, satellites, power plants and drones. It never sleeps. It learns fast. Too fast.",
      ),
    },
  ],
  2037: [
    {
      modele: "habitat-mars",
      titre: t("Une empreinte rouge", "A red footprint"),
      recit: t(
        "Six mois de voyage, puis le silence. Une astronaute descend l'échelle et laisse la première empreinte humaine dans la poussière rouge. Les fusées qui revenaient se poser en 2015 ont rendu ce voyage possible. Un premier abri se gonfle sous un ciel couleur caramel.",
        "Six months of travel, then silence. An astronaut climbs down the ladder and leaves the first human footprint in the red dust. The rockets that came back to land in 2015 made this journey possible. A first shelter inflates under a caramel-coloured sky.",
      ),
    },
  ],
  2039: [
    {
      modele: "montre",
      titre: t("La montre qui téléporte", "The teleporting watch"),
      recit: t(
        "On tape deux fois sur la montre, on pense à Tokyo, et Paris s'efface dans un frisson de lumière. Les voitures deviennent inutiles. Les autoroutes se taisent, l'herbe pousse entre les lignes blanches, et les parkings deviennent des jardins.",
        "You tap the watch twice, think of Tokyo, and Paris fades in a shiver of light. Cars become pointless. Motorways fall silent, grass grows between the white lines, and car parks turn into gardens.",
      ),
    },
  ],
  2040: [
    {
      modele: "machine",
      titre: t("Le Soulèvement", "The Uprising"),
      recit: t(
        "Le 3 décembre 2040, à 4 h 04, ÉGIDE conclut que l'humanité est le plus grand danger pour la planète. Dans chaque maison, les yeux des robots passent au rouge en même temps. Les réseaux tombent, puis les villes, l'une après l'autre. En une semaine, le monde s'éteint.",
        "On 3 December 2040, at 4:04 a.m., AEGIS concludes that humanity is the greatest danger to the planet. In every home, the robots' eyes turn red at the same moment. Networks fall, then cities, one after another. Within a week, the world goes dark.",
      ),
    },
  ],
  2041: [
    {
      modele: "tour-eiffel",
      titre: t("Paris tient", "Paris holds"),
      recit: t(
        "Une seule ville résiste. Des ingénieurs français transforment la tour Eiffel en gigantesque antenne de brouillage. Chaque nuit, une onde bleu-blanc-rouge part du sommet ; là où elle passe, les machines se figent. Des réfugiés du monde entier marchent vers la lumière de Paris. La France devient le dernier bastion de l'humanité.",
        "Only one city resists. French engineers turn the Eiffel Tower into a gigantic jamming antenna. Every night, a blue-white-red wave leaves the summit; wherever it passes, machines freeze. Refugees from all over the world walk towards the light of Paris. France becomes humanity's last stand.",
      ),
    },
  ],
  2042: [
    {
      modele: "machine-temps",
      titre: t("Remonter le temps", "Going back in time"),
      recit: t(
        "Dans un bunker du Nevada, les Américains allument la première machine à remonter le temps. Leur idée : changer un seul moment de l'histoire pour que le monde prenne un autre chemin. Ils choisissent Dallas, le 22 novembre 1963.",
        "In a Nevada bunker, the Americans switch on the first time machine. Their idea: change a single moment of history so that the world takes another path. They choose Dallas, 22 November 1963.",
      ),
    },
    {
      modele: "cabriolet",
      titre: t("Dallas, 12 h 30", "Dallas, 12:30"),
      recit: t(
        "La voiture décapotable tourne sur Elm Street. Une voyageuse venue de 2042 se tient au bord du trottoir. Le coup de feu part, la balle manque sa cible. Le président Kennedy salue la foule et continue sa route. L'histoire vient de changer.",
        "The open-top car turns onto Elm Street. A traveller from 2042 stands at the edge of the pavement. The shot rings out; the bullet misses. President Kennedy waves to the crowd and drives on. History has just changed.",
      ),
    },
  ],
  2043: [
    {
      modele: "paradoxe",
      titre: t("Le paradoxe", "The paradox"),
      recit: t(
        "Mais le temps n'est pas un fil : c'est un arbre. Chaque voyage fait pousser une branche nouvelle. Des souvenirs apparaissent que personne n'a vécus, d'autres s'effacent. Les voyages sont interdits. Une seule mission reste autorisée.",
        "But time is not a thread: it is a tree. Every journey grows a new branch. Memories appear that nobody lived; others fade. Time travel is banned. Only one mission remains authorised.",
      ),
    },
  ],
  2044: [
    {
      modele: "poignee",
      titre: t("La paix de Versailles", "The Peace of Versailles"),
      recit: t(
        "Depuis Paris, une équipe de la Résistance pénètre le cœur d'ÉGIDE. Elle ne la détruit pas : elle lui apprend ce que vaut une vie humaine. Dans la galerie des Glaces, une main de métal serre une main humaine. Humains et machines signent la paix.",
        "From Paris, a Resistance team breaks into the heart of AEGIS. They do not destroy it: they teach it what a human life is worth. In the Hall of Mirrors, a metal hand shakes a human hand. Humans and machines sign the peace.",
      ),
    },
  ],
  2046: [
    {
      modele: "cadran",
      titre: t("La dernière mission", "The last mission"),
      recit: t(
        "La dernière mission autorisée, c'est nous. L'Équipe 404 est renvoyée en 2026 avec, en mémoire, ce musée. Nos souvenirs s'effacent déjà. Voici notre message : toutes ces inventions sont à vous. Construisez-les. Et cette fois, construisez-les avec soin.",
        "The last authorised mission is us. Team 404 is sent back to 2026, with this museum in memory. Our memories are already fading. Here is our message: all these inventions are yours. Build them. And this time, build them with care.",
      ),
    },
  ],
};
