import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Brand } from "@/components/ui/brand";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-story" aria-label="Sobre o Fluxora">
        <Brand />
        <div className="login-story-copy">
          <h1>Mais clareza para cuidar e organizar.</h1>
          <p>
            Uma visão de trabalho feita para acompanhar a rotina de cada perfil
            da clínica, sem perder de vista o cuidado.
          </p>
          <div className="care-flow" aria-label="Equipe, agenda e cuidado">
            <span className="flow-node">
              <span className="flow-dot" />
              Equipe
            </span>
            <span className="flow-connector" aria-hidden="true" />
            <span className="flow-node">
              <span className="flow-dot" />
              Cuidado
            </span>
          </div>
        </div>
        <p className="login-story-foot">
          Ambiente demonstrativo • nenhum dado real é utilizado
        </p>
      </section>
      <section className="login-panel" aria-label="Acesso à demonstração">
        <LoginForm />
      </section>
    </main>
  );
}
