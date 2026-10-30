"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="error-page">
      <div className="error-content">
        <h1>Não foi possível carregar esta página</h1>
        <p>
          Ocorreu um erro inesperado. Tente novamente ou volte ao início da
          demonstração.
        </p>
        <Button onClick={reset}>Tentar novamente</Button>
      </div>
    </main>
  );
}
