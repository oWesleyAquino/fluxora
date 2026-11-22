"use client";

import { useClinicData } from "@/components/providers/clinic-data-provider";
import { preferredHome } from "@/lib/admin/permissions";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { demoAccounts, findDemoAccount } from "@/lib/demo-auth";

export function LoginForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { data } = useClinicData();
  const { selectProfile, storageError } = useDemoSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function fillVisitorCredentials() {
    formRef.current?.querySelectorAll("input").forEach((field) => field.setCustomValidity(""));
    setEmail(demoAccounts.visitor.email);
    setPassword(demoAccounts.visitor.password);
    setError("");
    setNotice("Credenciais públicas da conta visitante preenchidas.");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const account = findDemoAccount(email.trim().toLowerCase(), password);
    if (!account) {
      setError(
        "Não foi possível entrar. Confira o e-mail e a senha demonstrativos.",
      );
      return;
    }

    if (!selectProfile(account.role)) {
      setError(storageError ?? "Não foi possível iniciar esta sessão.");
      return;
    }

    startTransition(() => router.push(account.role==="visitor"?account.destination:preferredHome(data.admin,{role:account.role,professionalId:"pro-camila"})));
  }

  return (
    <div className="login-form-wrap">
      <div className="login-form-top">
        <div>
          <h2>Entre na sua conta</h2>
          <p className="login-intro">
            Acesse a Clínica Aurora com uma conta de demonstração.
          </p>
        </div>
        <ThemeToggle />
      </div>

      <form ref={formRef} className="login-fields" onSubmit={handleSubmit} aria-busy={pending}>
        <div>
          <label className="field-label" htmlFor="email">
            E-mail
          </label>
          <input
            autoComplete="username"
            className="field-control"
            id="email"
            name="email"
            onChange={(event) => {
              event.target.setCustomValidity("");
              setEmail(event.target.value);
              setError("");
              setNotice("");
            }}
            onInvalid={(event) => {
              const field = event.currentTarget;
              field.setCustomValidity(field.validity.valueMissing
                ? "Informe o e-mail da conta demonstrativa."
                : "Informe um e-mail válido, como visitante@crmfluxora.com.");
            }}
            placeholder="voce@clinica.com"
            required
            type="email"
            value={email}
          />
        </div>
        <div className="password-field">
          <label className="field-label" htmlFor="password">
            Senha
          </label>
          <input
            autoComplete="current-password"
            className="field-control"
            id="password"
            name="password"
            onChange={(event) => {
              event.target.setCustomValidity("");
              setPassword(event.target.value);
              setError("");
              setNotice("");
            }}
            onInvalid={(event) => event.currentTarget.setCustomValidity("Informe a senha da conta demonstrativa.")}
            placeholder="Digite sua senha"
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            className="password-toggle"
            onClick={() => setShowPassword((shown) => !shown)}
            type="button"
          >
            {showPassword ? (
              <EyeOff size={17} aria-hidden="true" />
            ) : (
              <Eye size={17} aria-hidden="true" />
            )}
          </button>
        </div>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="demo-notice" role="status">
            <KeyRound size={15} aria-hidden="true" />
            {notice}
          </p>
        )}
        {storageError && (
          <p className="storage-error" role="alert">
            {storageError}
          </p>
        )}
        <Button className="login-submit" type="submit" disabled={pending}>
          {pending ? "Abrindo demonstração…" : "Entrar na demonstração"}
        </Button>
      </form>

      <section
        aria-labelledby="visitor-demo-heading"
        className="visitor-credentials"
      >
        <div className="visitor-credentials-head">
          <div>
            <h3 id="visitor-demo-heading">Acesso visitante</h3>
            <p>Entre para escolher uma das quatro experiências.</p>
          </div>
          <Button
            onClick={fillVisitorCredentials}
            size="sm"
            variant="outline"
          >
            Preencher
          </Button>
        </div>
        <div className="visitor-credentials-code">
          <span>
            E-mail: <code>{demoAccounts.visitor.email}</code>
          </span>
          <span>
            Senha: <code>{demoAccounts.visitor.password}</code>
          </span>
        </div>
        <p>
          Conta fictícia e pública. A autenticação desta tela não protege dados
          reais.
        </p>
      </section>

      <p className="login-privacy">
        Protótipo com personagens e dados inteiramente sintéticos. Não insira
        informações reais de pacientes. O login simulado não protege dados.
      </p>
    </div>
  );
}
