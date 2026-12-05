"use client";

import { type ChangeEvent, useRef, useState } from "react";

import { BIG, ChangedLine, OwnersOnly, PasswordDialog, SaveButton, SettingsSection, useCanManageSettings, useDraft } from "~/app/(app)/ajustes/parts";
import { printDocument } from "~/app/_components/print-frame";
import { Alert, BackBar, Button, cleanNumber, cx, Field, Input, PageTitle, Segmented } from "~/app/_components/ui";
import { errorMessage } from "~/lib/errors";
import { api, type RouterOutputs } from "~/trpc/react";

type All = RouterOutputs["settings"]["get"];
type Print = All["impresion"]["values"];
type Letra = Print["letra"];
type Ver = Print["ver"];

/**
 * DEC-072 — Impresión de comprobantes (factura, recibo y abono): papel, letra,
 * qué se muestra y el logo, con una vista previa del comprobante de ejemplo y
 * «Imprimir prueba» para probar con la impresora ANTES de guardar.
 */
export default function PrintSettingsPage() {
  const { loading, can } = useCanManageSettings();
  const all = api.settings.get.useQuery(undefined, { enabled: can });
  return (
    <>
      <BackBar crumbs={[{ label: "Ajustes", href: "/ajustes" }, { label: "Impresión de comprobantes" }]} back={{ href: "/ajustes", label: "Volver a Ajustes" }} />
      <PageTitle title="Impresión de comprobantes" subtitle="Cómo salen en papel la factura, el recibo y el comprobante de abono." />
      {loading ? null : !can ? (
        <OwnersOnly />
      ) : all.error ? (
        <Alert>{errorMessage(all.error)}</Alert>
      ) : !all.data ? (
        <p className="text-neutral-400">Cargando…</p>
      ) : (
        <PrintForm data={all.data.impresion} logo={all.data.logo} />
      )}
    </>
  );
}

/** Lo que se edita: los números como texto, para poder borrarlos y escribirlos. */
type Form = { ancho: string; largoAuto: boolean; largo: string; margen: string; letra: Letra; ver: Ver };

const toForm = (v: Print): Form => ({
  ancho: String(v.anchoMm),
  largoAuto: v.largoMm === null,
  largo: String(v.largoMm ?? 279),
  margen: String(v.margenMm),
  letra: v.letra,
  ver: v.ver,
});

const PRESETS = [
  { key: "58", label: "Térmica 58 mm", hint: "Rollo angosto", ancho: 58, largo: null, margen: 2 },
  { key: "80", label: "Térmica 80 mm", hint: "Rollo ancho", ancho: 80, largo: null, margen: 3 },
  { key: "carta", label: "Hoja carta", hint: "216 × 279 mm", ancho: 216, largo: 279, margen: 12 },
] as const;

const SHOW: [keyof Ver, string][] = [
  ["logo", "Logo"],
  ["nombre", "Nombre del negocio"],
  ["direccion", "Dirección"],
  ["telefonos", "Teléfonos"],
  ["cliente", "Datos del cliente"],
  ["atendio", "Quién atendió"],
  ["pie", "Mensaje al pie"],
];

const intIn = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v !== "" && Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** El formulario hecho valores, o el primer problema que tiene. */
function check(f: Form): { ok: true; values: Print } | { ok: false; error: string } {
  const ancho = intIn(f.ancho, 40, 300);
  if (ancho === null) return { ok: false, error: "El ancho debe ser de 40 a 300 mm." };
  const largo = f.largoAuto ? null : intIn(f.largo, 50, 2000);
  if (!f.largoAuto && largo === null) return { ok: false, error: "El largo debe ser de 50 a 2000 mm." };
  const margen = intIn(f.margen, 0, 30);
  if (margen === null) return { ok: false, error: "El margen debe ser de 0 a 30 mm." };
  if (ancho - 2 * margen < 30) return { ok: false, error: "Con esos márgenes no queda espacio para escribir (deje al menos 30 mm)." };
  return { ok: true, values: { anchoMm: ancho, largoMm: largo, margenMm: margen, letra: f.letra, ver: f.ver } };
}

/** Dirección del comprobante de ejemplo con el papel que se está probando (sin guardar). */
function sampleUrl(v: Print, embedded: boolean) {
  const q = new URLSearchParams({
    ancho: String(v.anchoMm),
    largo: v.largoMm === null ? "auto" : String(v.largoMm),
    margen: String(v.margenMm),
    letra: v.letra,
    ver: SHOW.filter(([k]) => v.ver[k]).map(([k]) => k).join(","),
  });
  if (embedded) q.set("vista", "1");
  return `/imprimir/prueba?${q.toString()}`;
}

function PrintForm({ data, logo }: { data: All["impresion"]; logo: All["logo"] }) {
  const utils = api.useUtils();
  const save = api.settings.save.useMutation({ onSuccess: () => void utils.settings.invalidate() });
  const [f, setF, dirty] = useDraft(toForm(data.values));
  const checked = check(f);
  const preview = checked.ok ? checked.values : data.values;
  const preset = PRESETS.find((p) => f.ancho === String(p.ancho) && f.largoAuto === (p.largo === null) && (p.largo === null || f.largo === String(p.largo)));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <SettingsSection
          id="papel"
          title="Papel y letra"
          explain="Elija el papel de su impresora. Las medidas se usan de verdad al imprimir."
          changed={data.changed}
          footer={
            <SaveButton
              what="la impresión"
              dirty={dirty}
              disabled={!checked.ok}
              onSave={(confirmPassword) => {
                if (!checked.ok) return Promise.reject(new Error(checked.error));
                return save.mutateAsync({ section: "impresion", values: checked.values, confirmPassword });
              }}
            />
          }
        >
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-300">Papel</p>
            <div className="grid gap-2 sm:grid-cols-4">
              {PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setF({ ...f, ancho: String(p.ancho), largoAuto: p.largo === null, largo: String(p.largo ?? f.largo), margen: String(p.margen) })}
                  className={cx(
                    "min-h-16 rounded-lg border px-3 py-2 text-left transition-colors",
                    preset?.key === p.key ? "border-brand-500 bg-brand-600/10 text-neutral-50" : "border-neutral-700 text-neutral-300 hover:border-neutral-500",
                  )}
                >
                  <span className="block font-semibold">{p.label}</span>
                  <span className="text-xs text-neutral-400">{p.hint}</span>
                </button>
              ))}
              <div
                className={cx(
                  "min-h-16 rounded-lg border px-3 py-2",
                  !preset ? "border-brand-500 bg-brand-600/10 text-neutral-50" : "border-neutral-700 text-neutral-400",
                )}
              >
                <span className="block font-semibold">Otro tamaño</span>
                <span className="text-xs">Escriba las medidas abajo</span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Ancho del papel (mm)">
              <Input className="h-12 text-base" inputMode="numeric" value={f.ancho} onChange={(e) => setF({ ...f, ancho: cleanNumber(e.target.value, "numeric") })} />
            </Field>
            <Field label="Márgenes (mm)" hint="Los cuatro lados">
              <Input className="h-12 text-base" inputMode="numeric" value={f.margen} onChange={(e) => setF({ ...f, margen: cleanNumber(e.target.value, "numeric") })} />
            </Field>
            <Field label="Largo del papel">
              <Segmented
                label="Largo del papel"
                className="w-full [&>button]:flex-1"
                value={f.largoAuto ? "auto" : "fijo"}
                onChange={(v) => setF({ ...f, largoAuto: v === "auto" })}
                options={[
                  { value: "auto", label: "Automático" },
                  { value: "fijo", label: "Fijo" },
                ]}
              />
            </Field>
          </div>
          {f.largoAuto ? (
            <p className="text-sm text-neutral-400">Automático: para rollo térmico. El papel se corta donde termina el comprobante.</p>
          ) : (
            <Field label="Largo fijo (mm)" hint="Hoja carta: 279 mm">
              <Input className="h-12 max-w-40 text-base" inputMode="numeric" value={f.largo} onChange={(e) => setF({ ...f, largo: cleanNumber(e.target.value, "numeric") })} />
            </Field>
          )}

          <div>
            <p className="mb-2 text-sm font-medium text-neutral-300">Tamaño de la letra</p>
            <Segmented
              label="Tamaño de la letra"
              className="[&>button]:min-w-28 [&>button]:py-2.5 [&>button]:text-base"
              value={f.letra}
              onChange={(letra) => setF({ ...f, letra })}
              options={[
                { value: "pequena", label: "Pequeña" },
                { value: "normal", label: "Normal" },
                { value: "grande", label: "Grande" },
              ]}
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-neutral-300">Qué se muestra en el comprobante</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {SHOW.map(([k, label]) => (
                <label key={k} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-neutral-700 px-3 hover:border-neutral-500">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand-600)]" checked={f.ver[k]} onChange={(e) => setF({ ...f, ver: { ...f.ver, [k]: e.target.checked } })} />
                  <span className="text-base text-neutral-200">{label}</span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-neutral-500">En una venta al crédito el cliente sale siempre: es quien firma la deuda.</p>
          </div>

          {!checked.ok && <Alert>{checked.error}</Alert>}
        </SettingsSection>

        <LogoSection logo={logo} />
      </div>

      <section className="rounded-xl border border-neutral-800 bg-neutral-900 xl:sticky xl:top-4 xl:self-start">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-neutral-50">Vista previa</h2>
            <p className="text-sm text-neutral-400">Un comprobante de ejemplo con lo que está en pantalla (aunque no lo haya guardado).</p>
          </div>
          <Button variant="secondary" className={BIG} onClick={() => printDocument(sampleUrl(preview, false))}>
            Imprimir prueba
          </Button>
        </header>
        <iframe
          key={`${sampleUrl(preview, true)}#${logo.dataUrl?.length ?? 0}`}
          title="Vista previa del comprobante"
          src={sampleUrl(preview, true)}
          className="h-[70vh] w-full rounded-b-xl bg-[#e9ebee]"
        />
      </section>
    </div>
  );
}

function LogoSection({ logo }: { logo: All["logo"] }) {
  const utils = api.useUtils();
  const done = { onSuccess: () => void utils.settings.invalidate() };
  const upload = api.settings.saveLogo.useMutation(done);
  const remove = api.settings.removeLogo.useMutation(done);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ mimeType: "image/png" | "image/jpeg"; base64: string; name: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "image/png" && file.type !== "image/jpeg") return setError("El logo debe ser una imagen PNG o JPG.");
    if (file.size > 200 * 1024) return setError(`Esa imagen pesa ${Math.ceil(file.size / 1024)} KB. El máximo es 200 KB: achíquela y vuelva a intentar.`);
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      setPending({ mimeType: file.type as "image/png" | "image/jpeg", base64: url.slice(url.indexOf(",") + 1), name: file.name });
    };
    reader.onerror = () => setError("No se pudo leer la imagen.");
    reader.readAsDataURL(file);
  };

  return (
    <SettingsSection
      id="logo"
      title="Logo del negocio"
      explain="Imagen PNG o JPG de hasta 200 KB. Se guarda en la base de datos, así entra en los respaldos."
      footer={<ChangedLine changed={logo.changed} />}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-24 w-40 place-items-center rounded-lg border border-neutral-700 bg-white">
          {logo.dataUrl ? (
            // A data: URL from the database (DEC-071).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo.dataUrl} alt="Logo actual" className="max-h-20 max-w-36 object-contain" />
          ) : (
            <span className="text-sm text-[#555]">Sin logo</span>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={pick} />
          <Button className={BIG} onClick={() => input.current?.click()}>
            {logo.dataUrl ? "Cambiar logo" : "Subir logo"}
          </Button>
          {logo.dataUrl && (
            <Button variant="danger" className={BIG} onClick={() => setRemoving(true)}>
              Quitar logo
            </Button>
          )}
        </div>
      </div>
      {logo.dataUrl && <p className="text-xs text-neutral-500">Pesa {Math.ceil(logo.bytes / 1024)} KB.</p>}
      <Alert>{error}</Alert>
      <PasswordDialog
        open={!!pending}
        what={`el logo «${pending?.name ?? ""}»`}
        onClose={() => setPending(null)}
        onConfirm={(confirmPassword) => upload.mutateAsync({ mimeType: pending!.mimeType, base64: pending!.base64, confirmPassword })}
      />
      <PasswordDialog open={removing} what="que se quite el logo" onClose={() => setRemoving(false)} onConfirm={(confirmPassword) => remove.mutateAsync({ confirmPassword })} />
    </SettingsSection>
  );
}
