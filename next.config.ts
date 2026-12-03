import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // Les photos sont déjà dimensionnées : pas d'optimiseur d'images côté serveur.
  images: { unoptimized: true },
  transpilePackages: ["three"],
};

export default config;
