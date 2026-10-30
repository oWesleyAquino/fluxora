"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Button } from "@/components/ui/button";

export function SignOutButton({ expanded = false }: { expanded?: boolean }) {
  const { signOut } = useDemoSession();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  return <><Button className={expanded ? "sidebar-reset" : undefined} size={expanded ? "sm" : "icon"} variant="ghost" aria-label="Sair da demonstração" title="Sair da demonstração" onClick={() => {
    if (signOut()) router.push("/login");
    else setFailed(true);
  }}><LogOut size={18} aria-hidden="true" />{expanded && <span>Sair da demonstração</span>}</Button>{failed && <span role="alert">Não foi possível encerrar a sessão. Verifique o armazenamento do navegador.</span>}</>;
}
