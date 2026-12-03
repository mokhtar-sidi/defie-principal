"use client";

/**
 * Textures de la reconstitution (public/key/*.webp, générées par scripts/key/build_key_assets.py).
 * Chargement unique pour toute l'application ; aucun réseau externe.
 *  - albédo en sRGB ; normale / ORM (R = occlusion, G = rugosité, B = métal) en linéaire.
 */
import { useEffect, useState } from "react";
import * as THREE from "three";

export interface MaterialMaps {
  map: THREE.Texture;
  normal: THREE.Texture;
  orm: THREE.Texture;
}

export interface KeyTextures {
  brass: MaterialMaps;
  ivory: MaterialMaps;
  linenMap: THREE.Texture;
  linenNormal: THREE.Texture;
}

const BASE = "/key/";
let cached: KeyTextures | null = null;
let pending: Promise<KeyTextures> | null = null;

function load(loader: THREE.TextureLoader, file: string, srgb: boolean, repeat = false): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      BASE + file,
      (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 8;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
        else t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        resolve(t);
      },
      undefined,
      reject,
    );
  });
}

export function loadKeyTextures(): Promise<KeyTextures> {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;
  const loader = new THREE.TextureLoader();
  pending = Promise.all([
    load(loader, "brass-albedo.webp", true),
    load(loader, "brass-normal.webp", false),
    load(loader, "brass-orm.webp", false),
    load(loader, "ivory-albedo.webp", true),
    load(loader, "ivory-normal.webp", false),
    load(loader, "ivory-orm.webp", false),
    load(loader, "linen-albedo.webp", true, true),
    load(loader, "linen-normal.webp", false, true),
  ]).then(([bm, bn, bo, im, in_, io, lm, ln]) => {
    cached = {
      brass: { map: bm, normal: bn, orm: bo },
      ivory: { map: im, normal: in_, orm: io },
      linenMap: lm,
      linenNormal: ln,
    };
    return cached;
  });
  pending.catch(() => {
    pending = null;
  });
  return pending;
}

/** Textures de la clé : `null` tant qu'elles se chargent (la scène affiche alors des matières unies). */
export function useKeyTextures(): KeyTextures | null {
  const [tex, setTex] = useState<KeyTextures | null>(cached);
  useEffect(() => {
    if (cached) {
      setTex(cached);
      return;
    }
    let alive = true;
    loadKeyTextures()
      .then((t) => alive && setTex(t))
      .catch((e) => console.warn("[KeyModel] textures indisponibles, matières unies :", e));
    return () => {
      alive = false;
    };
  }, []);
  return tex;
}
