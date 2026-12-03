import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-top container" style={{ minHeight: "70svh" }}>
      <p className="eyebrow">Salle introuvable</p>
      <h1 style={{ fontSize: "var(--fs-h1)", margin: "0.5rem 0 1rem" }}>Cette salle n&rsquo;existe pas (encore).</h1>
      <p className="lede">Ce souvenir s&rsquo;est peut-être effacé. Revenez au hall pour reprendre la visite.</p>
      <p style={{ marginTop: "1.6rem" }}>
        <Link className="btn btn--primary" href="/">
          Retour à l&rsquo;accueil
        </Link>
      </p>
    </div>
  );
}
