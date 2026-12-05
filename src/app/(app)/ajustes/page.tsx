"use client";

import { AJUSTES_OPTIONS } from "~/app/(app)/ajustes/options";
import { OwnersOnly, SaveButton, SettingsSection, useCanManageSettings, useDraft } from "~/app/(app)/ajustes/parts";
import { OptionGroup } from "~/app/_components/option-cards";
import { Alert, cleanNumber, Field, Input, PageTitle } from "~/app/_components/ui";
import { errorMessage } from "~/lib/errors";
import { api, type RouterOutputs } from "~/trpc/react";

type All = RouterOutputs["settings"]["get"];

/**
 * DEC-070 — Ajustes del negocio. Solo dueños. Cada sección se guarda por
 * separado, pide la contraseña de quien guarda y dice quién la cambió por
 * última vez. Sin cambios, todo funciona con los valores de fábrica
 * (src/server/domain/settings.ts).
 *
 * NO está aquí, a propósito: los días para anular una factura (3) siguen fijos
 * en la base.
 */
export default function SettingsPage() {
  const { loading, can } = useCanManageSettings();
  const all = api.settings.get.useQuery(undefined, { enabled: can });

  return (
    <>
      <PageTitle title="Ajustes del negocio" subtitle="Lo que un dueño puede cambiar sin tocar el programa. Cada sección se guarda por separado y pide su contraseña." />
      {loading ? null : !can ? (
        <OwnersOnly />
      ) : all.error ? (
        <Alert>{errorMessage(all.error)}</Alert>
      ) : !all.data ? (
        <p className="text-neutral-400">Cargando los ajustes…</p>
      ) : (
        <div className="max-w-4xl space-y-6">
          <BusinessSection data={all.data.negocio} />
          <PaymentsSection data={all.data.cobros} />
          <WorkshopSection data={all.data.taller} />
          <InventorySection data={all.data.inventario} />
          <div id="acceso" className="scroll-mt-6">
            <OptionGroup
              title="Usuarios y acceso"
              hint="Quién entra al sistema y qué puede hacer cada perfil."
              options={AJUSTES_OPTIONS.filter((o) => o.href !== "/ajustes/impresion")}
            />
          </div>
          <div id="impresion" className="scroll-mt-6">
            <OptionGroup
              title="Impresión de comprobantes"
              hint="Papel, letra, logo y qué sale en la factura, el recibo y el abono."
              options={AJUSTES_OPTIONS.filter((o) => o.href === "/ajustes/impresion")}
            />
          </div>
        </div>
      )}
    </>
  );
}

function useSave() {
  const utils = api.useUtils();
  return api.settings.save.useMutation({
    onSuccess: () => {
      void utils.settings.invalidate();
      void utils.staff.invalidate();
    },
  });
}

const big = "h-12 text-base";

function BusinessSection({ data }: { data: All["negocio"] }) {
  const save = useSave();
  const [d, setD, dirty] = useDraft(data.values);
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  return (
    <SettingsSection
      id="negocio"
      title="1. Datos del negocio"
      explain="Salen arriba y al pie de la factura, del recibo y del comprobante de abono."
      changed={data.changed}
      footer={
        <SaveButton
          what="los datos del negocio"
          dirty={dirty}
          disabled={!d.nombre.trim()}
          onSave={(confirmPassword) => save.mutateAsync({ section: "negocio", values: d, confirmPassword })}
        />
      }
    >
      <Field label="Nombre del negocio" error={!d.nombre.trim() ? "Escriba el nombre" : undefined}>
        <Input className={big} maxLength={80} value={d.nombre} onChange={set("nombre")} />
      </Field>
      <Field label="Qué vende (sale debajo del nombre)" hint="Puede dejarlo vacío.">
        <Input className={big} maxLength={120} value={d.descripcion} onChange={set("descripcion")} />
      </Field>
      <Field label="Dirección">
        <Input className={big} maxLength={150} value={d.direccion} onChange={set("direccion")} />
      </Field>
      <Field label="Teléfonos" hint="Escríbalos como quiere que salgan, por ejemplo: 2250-0000 · 8888-0000">
        <Input className={big} maxLength={80} value={d.telefonos} onChange={set("telefonos")} />
      </Field>
      <Field label="Mensaje al pie de lo impreso" hint="Por ejemplo: ¡Gracias por su preferencia!">
        <Input className={big} maxLength={150} value={d.mensajePie} onChange={set("mensajePie")} />
      </Field>
    </SettingsSection>
  );
}

function PaymentsSection({ data }: { data: All["cobros"] }) {
  const save = useSave();
  const [d, setD, dirty] = useDraft(data.values);
  const bad = d.tipoCambio !== "" && !(Number(d.tipoCambio) >= 1 && Number(d.tipoCambio) <= 1000);
  return (
    <SettingsSection
      id="cobros"
      title="2. Cobros"
      explain="El tipo de cambio que aparece escrito al cobrar en dólares. En cada cobro se puede cambiar, y cada cobro guarda el suyo."
      changed={data.changed}
      footer={
        <SaveButton
          what="el tipo de cambio"
          dirty={dirty}
          disabled={bad}
          onSave={(confirmPassword) => save.mutateAsync({ section: "cobros", values: { tipoCambio: d.tipoCambio.trim() }, confirmPassword })}
        />
      }
    >
      <Field
        label="Tipo de cambio sugerido del día (córdobas por dólar)"
        error={bad ? "Escriba un número entre 1 y 1000, por ejemplo 36.62" : undefined}
        hint="Si lo deja vacío, cada computadora sugiere el último tipo de cambio que se escribió en ella."
      >
        <Input className={`${big} max-w-48`} inputMode="decimal" placeholder="36.62" value={d.tipoCambio} onChange={(e) => setD({ tipoCambio: cleanNumber(e.target.value, "decimal") })} />
      </Field>
    </SettingsSection>
  );
}

const toPercent = (rate: string) => String(Number((Number(rate) * 100).toFixed(2)));

function WorkshopSection({ data }: { data: All["taller"] }) {
  const save = useSave();
  const [pct, setPct, dirty] = useDraft(toPercent(data.values.comisionMinima));
  const n = Number(pct);
  const bad = pct === "" || !(n >= 0 && n < 100);
  return (
    <SettingsSection
      id="taller"
      title="3. Taller"
      explain="Lo menos que gana de la mano de obra un mecánico con comisión. Vale para lo que se guarde desde ahora: quien ya tenía menos lo conserva hasta que lo editen."
      changed={data.changed}
      footer={
        <SaveButton
          what="la comisión mínima"
          dirty={dirty}
          disabled={bad}
          onSave={(confirmPassword) => save.mutateAsync({ section: "taller", values: { comisionMinima: (n / 100).toFixed(4) }, confirmPassword })}
        />
      }
    >
      <Field label="Comisión mínima del mecánico (%)" error={bad ? "Escriba un porcentaje de 0 a 99" : undefined} hint="Los mecánicos «al 100 %» no cuentan: a ellos no se les paga por el sistema.">
        <div className="flex items-center gap-2">
          <Input className={`${big} max-w-32`} inputMode="decimal" value={pct} onChange={(e) => setPct(cleanNumber(e.target.value, "decimal"))} />
          <span className="text-lg text-neutral-300">%</span>
        </div>
      </Field>
    </SettingsSection>
  );
}

function InventorySection({ data }: { data: All["inventario"] }) {
  const save = useSave();
  const [units, setUnits, dirty] = useDraft(String(data.values.pocoStock));
  const n = Number(units);
  const bad = !(Number.isInteger(n) && n >= 1 && n <= 999);
  return (
    <SettingsSection
      id="inventario"
      title="4. Inventario"
      explain="Cuántas unidades o menos cuentan como «poco stock»: así se marcan en Inventario, en el Resumen y en los avisos."
      changed={data.changed}
      footer={
        <SaveButton
          what="el poco stock"
          dirty={dirty}
          disabled={bad}
          onSave={(confirmPassword) => save.mutateAsync({ section: "inventario", values: { pocoStock: n }, confirmPassword })}
        />
      }
    >
      <Field label="Poco stock: de 1 hasta" error={bad ? "Escriba un número entero de 1 a 999" : undefined}>
        <div className="flex items-center gap-2">
          <Input className={`${big} max-w-32`} inputMode="numeric" value={units} onChange={(e) => setUnits(cleanNumber(e.target.value, "numeric"))} />
          <span className="text-lg text-neutral-300">unidades</span>
        </div>
      </Field>
    </SettingsSection>
  );
}
