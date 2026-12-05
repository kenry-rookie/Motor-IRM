"use client";

import { useState } from "react";

import { Alert, Badge, Button, Card, Dialog, Field, Input, PageTitle, PhoneInput, Select, Table } from "~/app/_components/ui";
import { errorMessage } from "~/lib/errors";
import { LABELS, STAFF_KINDS, type StaffKind } from "~/server/domain/constants";
import { api, type RouterOutputs } from "~/trpc/react";

export default function PeoplePage() {
  const me = api.auth.me.useQuery();
  return (
    <>
      <PageTitle title="Personas del negocio" subtitle="Dueños, mecánicos y encargado. Nadie se borra: se desactiva." />
      <div className="space-y-4">
        <CommissionMin canEdit={!!me.data?.permissions.includes("admin.usuarios")} />
        <People canEdit={!!me.data?.permissions.includes("admin.usuarios")} />
      </div>
    </>
  );
}

type Person = RouterOutputs["staff"]["list"][number];

const pct = (rate: string) => `${Number((Number(rate) * 100).toFixed(2))} %`;

/** «60 % de mano de obra», «Al 100 % (no se paga por el sistema)», «Sin comisión». */
function payLabel(p: Person) {
  if (p.fullRate) return "Al 100 % (no se paga por el sistema)";
  if (p.commissionRate) return `${pct(p.commissionRate.toString())} de mano de obra`;
  return "Sin comisión";
}

/**
 * DEC-069 (Kenry, 02-dic): ningún mecánico con comisión puede tener menos del mínimo
 * (20 %, por si es aprendiz). El dueño lo cambia aquí; vale para lo que se guarde desde ahora.
 */
function CommissionMin({ canEdit }: { canEdit: boolean }) {
  const utils = api.useUtils();
  const min = api.staff.commissionMin.useQuery();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const save = api.staff.setCommissionMin.useMutation({
    onSuccess: () => {
      void utils.staff.invalidate();
      setEditing(false);
    },
  });
  return (
    <Card title="Comisión mínima">
      {!editing ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-neutral-300">
            Un mecánico con comisión gana al menos <span className="font-semibold">{min.data ? pct(min.data) : "…"}</span> de la mano de
            obra. Los que ya tenían menos lo conservan hasta que se editen.
          </p>
          {canEdit && min.data && (
            <Button
              variant="secondary"
              onClick={() => {
                setValue(String(Number((Number(min.data) * 100).toFixed(2))));
                setEditing(true);
              }}
            >
              Cambiar
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Comisión mínima (%)">
            <Input inputMode="decimal" autoFocus className="w-28" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} />
          </Field>
          <Button
            disabled={!value || Number(value) >= 100 || save.isPending}
            onClick={() => save.mutate({ rate: (Number(value) / 100).toFixed(4) })}
          >
            Guardar
          </Button>
          <Button variant="secondary" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
          <div className="w-full">
            <Alert>{save.error && errorMessage(save.error)}</Alert>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Who works at the shop: owners, mechanics, manager (DEC-041). Nobody is deleted, only deactivated. */
function People({ canEdit }: { canEdit: boolean }) {
  const staff = api.staff.list.useQuery({ includeInactive: true });
  const [editing, setEditing] = useState<Person | "new" | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const rows = staff.data?.filter((p) => p.active !== showInactive);
  const inactive = staff.data?.filter((p) => !p.active).length ?? 0;
  return (
    <Card
      title="Personas"
      actions={
        <div className="flex gap-2">
          <Button variant={showInactive ? "primary" : "secondary"} onClick={() => setShowInactive((v) => !v)}>
            {showInactive ? "← Volver a los activos" : `Ver desactivados (${inactive})`}
          </Button>
          {canEdit && <Button onClick={() => setEditing("new")}>+ Agregar persona</Button>}
        </div>
      }
    >
      <p className="mb-3 text-sm text-neutral-400">
        El responsable de una moto puede ser un mecánico o un dueño. Un dueño nunca cobra comisión.
      </p>
      <Table head={["Nombre", "Tipo", "Repara motos", "Comisión", "Estado", ""]} empty={rows?.length === 0}>
        {rows?.map((p) => (
          <tr key={p.id}>
            <td>
              {p.name}
              <div className="text-xs text-neutral-500">{p.phone}</div>
            </td>
            <td>{LABELS.staffKind[p.kind as StaffKind] ?? p.kind}</td>
            <td>{p.canRepair ? "Sí" : "No"}</td>
            <td>{payLabel(p)}</td>
            <td>{p.active ? <Badge tone="green">Activo</Badge> : <Badge tone="red">Inactivo</Badge>}</td>
            <td>
              {canEdit && (
                <Button variant="ghost" onClick={() => setEditing(p)}>
                  Editar
                </Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Agregar persona" : "Editar persona"}>
        {editing !== null && <PersonForm person={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </Card>
  );
}

function PersonForm({ person, onDone }: { person: Person | null; onDone: () => void }) {
  const utils = api.useUtils();
  const [f, setF] = useState({
    name: person?.name ?? "",
    phone: person?.phone ?? "",
    kind: (person?.kind ?? "MECANICO") as StaffKind,
    canRepair: person?.canRepair ?? true,
    percent: person?.commissionRate ? String(Number((Number(person.commissionRate.toString()) * 100).toFixed(2))) : "",
    fullRate: person?.fullRate ?? false,
    active: person?.active ?? true,
  });
  const min = api.staff.commissionMin.useQuery();
  const minPct = min.data ? Number((Number(min.data) * 100).toFixed(2)) : 20;
  const save = api.staff.save.useMutation({
    onSuccess: () => {
      void utils.staff.invalidate();
      onDone();
    },
  });
  const isOwner = f.kind === "DUENO";
  const isMechanic = f.kind === "MECANICO";
  const takesRate = !isOwner && !(isMechanic && f.fullRate) && (f.kind !== "ENCARGADO" || f.canRepair);
  const n = Number(f.percent);
  /** Qué falta o está mal, dicho antes de guardar (el servidor revisa lo mismo). */
  const problem = !takesRate
    ? null
    : !f.percent
      ? isMechanic
        ? "Escriba el porcentaje, o marque «Va al 100 %»."
        : null
      : n >= 100
        ? "Debe ser menor que 100. Para el 100 % marque «Va al 100 %»."
        : n < minPct
          ? `La comisión mínima es ${minPct} %.`
          : null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Nombre">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="Teléfono">
        <PhoneInput value={f.phone} onValue={(v) => setF({ ...f, phone: v })} />
      </Field>
      <Field label="Tipo">
        <Select
          value={f.kind}
          onChange={(e) => {
            const kind = e.target.value as StaffKind;
            setF({ ...f, kind, canRepair: kind !== "ENCARGADO", percent: kind === "DUENO" ? "" : f.percent, fullRate: kind === "MECANICO" && f.fullRate });
          }}
        >
          {STAFF_KINDS.map((k) => (
            <option key={k} value={k}>
              {LABELS.staffKind[k]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Comisión (% de la mano de obra)"
        hint={
          isOwner
            ? "Un dueño no cobra comisión."
            : isMechanic && f.fullRate
              ? "Va al 100 %: se queda con toda su mano de obra y no se le paga por el sistema."
              : `Mínimo ${minPct} %, menos de 100 %.`
        }
      >
        <Input
          inputMode="decimal"
          disabled={!takesRate}
          aria-invalid={!!problem && !!f.percent}
          placeholder={takesRate ? "60" : "—"}
          value={takesRate ? f.percent : ""}
          onChange={(e) => setF({ ...f, percent: e.target.value.replace(/[^\d.]/g, "") })}
        />
      </Field>
      {isMechanic && (
        <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={f.fullRate} onChange={(e) => setF({ ...f, fullRate: e.target.checked, percent: e.target.checked ? "" : f.percent })} /> Va al 100 % (se
          queda con toda la mano de obra; no aparece en Pago a mecánicos)
        </label>
      )}
      {problem && <p className="text-warn-fg text-sm sm:col-span-2">{problem}</p>}
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" checked={f.canRepair} onChange={(e) => setF({ ...f, canRepair: e.target.checked })} /> Repara motos
        (puede ser responsable de una orden)
      </label>
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Activo
      </label>
      <div className="sm:col-span-2">
        <Alert>{save.error && errorMessage(save.error)}</Alert>
      </div>
      <Button
        className="sm:col-span-2"
        disabled={!f.name.trim() || !f.phone.trim() || !!problem || save.isPending}
        onClick={() =>
          save.mutate({
            id: person?.id,
            name: f.name,
            phone: f.phone,
            kind: f.kind,
            canRepair: f.canRepair,
            commissionRate: takesRate && f.percent ? (n / 100).toFixed(4) : null,
            fullRate: isMechanic && f.fullRate,
            active: f.active,
          })
        }
      >
        Guardar
      </Button>
    </div>
  );
}

