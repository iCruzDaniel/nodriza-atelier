import type { Metadata } from "next";
import { Scissors } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { hasAdminCredentials, isSafeReturnPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Acceso | Nodriza Atelier",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string; next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error, next } = await searchParams;
  const returnPath = isSafeReturnPath(next);
  const isConfigured = hasAdminCredentials();

  return (
    <main className="login-page min-h-full overflow-y-auto">
      <div className="login-sheet">
        <section className="login-story" aria-labelledby="login-title">
          <div className="login-brand" aria-label="Nodriza Atelier">
            <span className="login-mark" aria-hidden="true">
              <Scissors className="h-5 w-5 -rotate-45" />
            </span>
            <span>Nodriza Atelier</span>
          </div>

          <div className="login-story-copy">
            <p className="login-eyebrow">Gestión de atelier</p>
            <h1 id="login-title">El cuidado del trabajo empieza aquí.</h1>
            <p className="login-intro">
              Todo lo que hace avanzar un encargo: la historia de cada cliente,
              los detalles de confección y la fecha acordada.
            </p>
            <ul className="login-module-list" aria-label="Módulos del atelier">
              <li>Clientes</li>
              <li>Pedidos</li>
              <li>Calendario</li>
              <li>Financiera</li>
            </ul>
          </div>
        </section>

        <section className="login-entry" aria-labelledby="sign-in-heading">
          <div className="login-form-wrap">
            <h2 id="sign-in-heading">Bienvenida/o</h2>
            <p className="login-form-description">
              Ingresa con tu cuenta de administración.
            </p>

            {!isConfigured ? (
              <div className="login-message" role="alert">
                El acceso de administración aún no está configurado. Define
                <code> AUTH_SECRET </code> y <code> ADMIN_PASSWORD_HASH </code>
                en el entorno del servidor para habilitar el inicio de sesión.
              </div>
            ) : (
              <LoginForm nextPath={returnPath} initialError={error} />
            )}

            <p className="login-privacy">
              Acceso privado para la dueña/o y el personal autorizado.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
