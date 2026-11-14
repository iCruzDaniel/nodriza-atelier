import Link from "next/link";
import { Scissors } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-content">
        <div className="login-brand" aria-label="Nodriza Atelier">
          <span className="login-mark" aria-hidden="true">
            <Scissors className="h-5 w-5 -rotate-45" />
          </span>
          <span>Nodriza Atelier</span>
        </div>
        <p className="not-found-code">Error 404</p>
        <h1>Esta página no está disponible.</h1>
        <p>
          La dirección puede haber cambiado o no existir. Vuelve al taller para
          continuar.
        </p>
        <Link className="not-found-link" href="/">
          Volver al taller
        </Link>
      </div>
    </main>
  );
}
