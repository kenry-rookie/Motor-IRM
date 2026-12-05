"use client";

import { ADMIN_GROUPS } from "~/app/(app)/admin/options";
import { OptionGroup } from "~/app/_components/option-cards";
import { PageTitle } from "~/app/_components/ui";
import { api } from "~/trpc/react";

/**
 * CLI-015 — Administración: each subject is its own option, grouped in
 * «Personas» and «Catálogos» (DEC-073). The shop's settings are in Ajustes.
 */
export default function AdminHome() {
  const me = api.auth.me.useQuery();
  const perms = me.data?.permissions ?? [];
  const groups = ADMIN_GROUPS.map((g) => ({ ...g, options: g.options.filter((o) => o.perms.some((p) => perms.includes(p))) }));
  const none = groups.every((g) => g.options.length === 0);
  return (
    <>
      <PageTitle title="Administración" subtitle="Elija qué quiere administrar" />
      {me.data && none && (
        <p className="text-neutral-400">Su perfil no administra nada del sistema. Si necesita cambiar algo, pídaselo a un dueño.</p>
      )}
      {groups.map((g) => (
        <OptionGroup key={g.title} title={g.title} hint={g.hint} options={g.options} />
      ))}
    </>
  );
}
