import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  experimental: {
    // La racine du site est app/[lang]/layout.tsx : la page 404 des adresses inconnues est app/global-not-found.tsx.
    globalNotFound: true,
  },
  // Français par défaut, sans préfixe : « / » et « /sante » affichent la version française…
  async rewrites() {
    return [
      { source: "/", destination: "/fr" },
      { source: "/:page(sante|technologie|espace|ia|energie|defense|atelier)", destination: "/fr/:page" },
    ];
  },
  // …et « /fr » renvoie vers « / », pour qu'une page n'ait qu'une adresse.
  async redirects() {
    return [
      { source: "/fr", destination: "/", permanent: true },
      { source: "/fr/:chemin*", destination: "/:chemin*", permanent: true },
    ];
  },
};

export default config;
