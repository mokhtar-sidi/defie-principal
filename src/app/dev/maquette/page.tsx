import { notFound } from "next/navigation";
import MaquettePreview from "./MaquettePreview";

export const metadata = { title: "Maquette — test (dev)" };

/** Page de contrôle du kit 3D (maquette au trait, étiquettes, caméra). Désactivée en production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <MaquettePreview />;
}
