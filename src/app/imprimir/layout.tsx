import { redirect } from "next/navigation";
import { type ReactNode } from "react";

import { PrintSettingsProvider } from "~/app/imprimir/print-settings";
import { api } from "~/trpc/server";

/**
 * Printable documents (DEC-053): factura and comprobante de abono. They live
 * outside the app shell (no side menu) and are always black on white, also when
 * the app uses the dark theme. They still need a session.
 *
 * DEC-072: business data, paper and logo come from Ajustes, read here once.
 */
export const dynamic = "force-dynamic";

export default async function PrintLayout({ children }: { children: ReactNode }) {
  const me = await api.auth.me();
  if (!me) redirect("/login");
  const printing = await api.settings.printing();
  return (
    <div className="print-page min-h-screen bg-[#e9ebee] py-6 text-[#111] print:bg-white print:py-0">
      <PrintSettingsProvider value={printing}>{children}</PrintSettingsProvider>
    </div>
  );
}
