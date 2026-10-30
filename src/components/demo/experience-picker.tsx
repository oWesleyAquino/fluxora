"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  ArrowUpRight,
  BriefcaseMedical,
  ClipboardList,
  Heart,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Brand } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { demoAccounts, type DemoRole } from "@/lib/demo-auth";

const experiences = [
  {
    role: "doctor",
    title: "Médico",
    description:
      "Acompanhe a agenda e os próximos atendimentos de Dra. Camila Nunes.",
    icon: BriefcaseMedical,
  },
  {
    role: "reception",
    title: "Recepção",
    description:
      "Organize agendamentos, confirme horários e consulte os cadastros da clínica.",
    icon: ClipboardList,
  },
  {
    role: "finance",
    title: "Financeiro",
    description:
      "Acompanhe valores recebidos e previstos a partir dos serviços agendados.",
    icon: Wallet,
  },
  {
    role: "patient",
    title: "Paciente",
    description:
      "Acesse os compromissos, contatos e o histórico de Ana Martins.",
    icon: Heart,
  },
] as const satisfies readonly {
  role: Exclude<DemoRole, "visitor">;
  title: string;
  description: string;
  icon: typeof Heart;
}[];

export function ExperiencePicker() {
  const router = useRouter();
  const { selectProfile, storageError } = useDemoSession();
  const [choosing, setChoosing] = useState<DemoRole | null>(null);
  const [pending, startTransition] = useTransition();

  function openExperience(role: Exclude<DemoRole, "visitor">) {
    setChoosing(role);
    if (!selectProfile(role, true)) {
      setChoosing(null);
      return;
    }
    startTransition(() => router.push(demoAccounts[role].destination));
  }

  return (
    <main className="demo-page">
      <header className="demo-topbar">
        <Brand />
        <ThemeToggle />
      </header>
      <div className="demo-main">
        <h1>Como você quer conhecer o Fluxora?</h1>
        <p className="demo-main-intro">
          Conheça a Clínica Aurora por diferentes perspectivas. Você
          pode voltar e trocar de perspectiva quando quiser.
        </p>
        <section
          aria-label="Experiências demonstrativas"
          className="experience-grid"
        >
          {experiences.map(({ role, title, description, icon: Icon }) => (
            <button
              aria-busy={pending && choosing === role}
              className="experience-card"
              disabled={pending}
              key={role}
              onClick={() => openExperience(role)}
              type="button"
            >
              <span className="experience-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className="experience-copy">
                <strong>{title}</strong>
                <span>{pending && choosing === role ? "Abrindo experiência…" : description}</span>
              </span>
              <ArrowUpRight
                className="experience-arrow"
                size={17}
                aria-hidden="true"
              />
            </button>
          ))}
        </section>
        {storageError && (
          <p className="storage-error" role="alert">
            {storageError}
          </p>
        )}
        <p className="demo-disclaimer">
          Todas as informações são fictícias. A troca de perfil serve apenas
          para demonstrar a interface; não representa autorização de acesso.
        </p>
        <SignOutButton />
        <Button asChild variant="ghost">
          <Link href="/login">Voltar ao login</Link>
        </Button>
      </div>
    </main>
  );
}
