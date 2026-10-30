import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-content">
        <h1>Esta página não existe</h1>
        <p>
          O endereço não corresponde a uma experiência disponível nesta etapa.
        </p>
        <Button asChild>
          <Link href="/login">Voltar ao Fluxora</Link>
        </Button>
      </div>
    </main>
  );
}
