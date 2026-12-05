"use client";

import { useEffect, useState } from "react";

import { Alert, Button, Dialog, Field, Input, Segmented } from "~/app/_components/ui";
import { type DrawerShortEvent, onDrawerShort } from "~/lib/drawer-bus";
import { errorMessage, isWrongPassword } from "~/lib/errors";
import { money } from "~/lib/format";

/**
 * DEC-067 — «No alcanza el efectivo de la gaveta».
 *
 * Kenry, 02-dic: «la caja estaba en cero y se dio un adelanto de 500: que avise,
 * que pida autorización a los dueños (con contraseña, aunque ya esté en el perfil
 * de un dueño) y que se especifique de dónde se pagó».
 *
 * Cualquier salida de efectivo que no alcanza abre esta ventana (una sola, en el
 * Shell). El dueño escribe su usuario y contraseña y dice de dónde sale lo que falta;
 * al confirmar se repite la MISMA operación con esa autorización: en una sola
 * transacción se registra el aporte a la caja y la salida. Si se cancela, no pasa nada.
 */
export function DrawerCoverHost() {
  const [event, setEvent] = useState<DrawerShortEvent | null>(null);
  const [f, setF] = useState({ username: "", password: "", source: "DUENO" as "DUENO" | "OTRO", notes: "" });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(
    () =>
      onDrawerShort((e) => {
        setEvent(e);
        setError(null);
        setF({ username: "", password: "", source: "DUENO", notes: "" });
      }),
    [],
  );

  const close = () => {
    if (!busy) setEvent(null);
  };

  const confirm = async () => {
    if (!event) return;
    setBusy(true);
    setError(null);
    try {
      const variables = (event.variables ?? {}) as Record<string, unknown>;
      await event.mutation.execute({
        ...variables,
        drawerCover: { username: f.username, password: f.password, source: f.source, notes: f.notes.trim() || undefined },
      });
      setEvent(null);
    } catch (err) {
      // Si volvió a faltar (otra salida al mismo tiempo), el QueryClient ya abrió la ventana con los datos nuevos.
      setError(err);
      if (isWrongPassword(err)) setF((v) => ({ ...v, password: "" }));
    } finally {
      setBusy(false);
    }
  };

  const i = event?.info;
  const cur = i?.currency === "USD" ? "USD" : "NIO";
  return (
    <Dialog open={!!event} onClose={close} title="No alcanza el efectivo de la gaveta">
      {i && (
        <div className="space-y-4">
          <dl className="space-y-1.5 text-base">
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-400">Para</dt>
              <dd className="text-right font-medium">{i.purpose}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-400">Se quiere sacar</dt>
              <dd className="text-right font-medium tabular-nums">{money(i.needed, cur)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-400">En la gaveta debería haber</dt>
              <dd className="text-right font-medium tabular-nums">{money(i.available, cur)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-neutral-800 pt-1.5">
              <dt className="text-neutral-400">Falta</dt>
              <dd className="text-bad-fg text-right text-xl font-semibold tabular-nums">{money(i.missing, cur)}</dd>
            </div>
          </dl>
          <p className="text-sm text-neutral-400">
            Para seguir, un dueño pone lo que falta en la gaveta y lo autoriza con su clave. Queda registrado como «Aporte a la caja».
            Si el dinero no va a salir de la gaveta (por ejemplo, el dueño le paga directo al proveedor), cancele y elija «Fuera de caja».
          </p>
          <div>
            <p className="mb-1 text-sm font-medium text-neutral-300">¿De dónde sale lo que falta?</p>
            <Segmented
              label="De dónde sale"
              className="w-full [&>button]:flex-1 [&>button]:py-2"
              value={f.source}
              onChange={(source) => setF({ ...f, source })}
              options={[
                { value: "DUENO", label: "De la bolsa del dueño" },
                { value: "OTRO", label: "Otro" },
              ]}
            />
          </div>
          {f.source === "OTRO" && (
            <Field label="Explique de dónde">
              <Input maxLength={200} value={f.notes} placeholder="Ej.: del dinero de la venta de ayer que estaba guardado" onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usuario del dueño">
              <Input autoComplete="off" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            </Field>
            <Field label="Contraseña">
              <Input
                type="password"
                autoComplete="off"
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void confirm();
                }}
              />
            </Field>
          </div>
          <Alert>{error ? errorMessage(error) : null}</Alert>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" className="h-11 px-5" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button
              className="h-11 px-6"
              disabled={busy || !f.username.trim() || !f.password || (f.source === "OTRO" && !f.notes.trim())}
              onClick={() => void confirm()}
            >
              {busy ? "Registrando…" : `Autorizar ${money(i.missing, cur)} y continuar`}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
