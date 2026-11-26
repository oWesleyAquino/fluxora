import type { Metadata } from "next";
import "./globals.css";
import "./creative.css";
import { DemoSessionProvider } from "@/components/providers/demo-session-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ClinicDataProvider } from "@/components/providers/clinic-data-provider";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: {
    default: "Fluxora — gestão clínica",
    template: "%s | Fluxora",
  },
  description:
    "Uma experiência demonstrativa de gestão clínica multidisciplinar. Todo o conteúdo é fictício.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <DemoSessionProvider><ClinicDataProvider><ToastProvider>{children}</ToastProvider></ClinicDataProvider></DemoSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
