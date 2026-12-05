"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { AJUSTES_PERMISSION } from "~/app/(app)/ajustes/options";
import { Alert, Button, Dialog, Field, Input } from "~/app/_components/ui";
import { errorMessage, isWrongPassword } from "~/lib/errors";
import { formatDateTime } from "~/lib/format";
import { api } from "~/trpc/react";

/**
 * Piezas de la pantalla Ajustes (DEC-070): pensadas para quien sabe poco de
 * computadoras — secciones con título y una línea de explicación, botones
 * grandes, y cada sección con su propio «Guardar cambios».
 */

export const BIG = "h-12 px-6 text-base";

/** Solo los dueños: a los demás se les dice, sin pantalla rota. */
export function useCanManageSettings() {
  const me = api.auth.me.useQuery();
  return { loading: me.isLoading, can: !!me.data?.permissions.includes(AJUSTES_PERMISSION) };
}

export function OwnersOnly() {
  return (
    <p className="rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-6 text-center text-neutral-300">
      Los ajustes del negocio solo los ve y los cambia un dueño.
    </p>
  );
}

type Changed = { at: Date | string; by: string | null } | null;

/** «Último cambio: 05-dic-2026 3:40 p. m., por admin.» */
export function ChangedLine({ changed }: { changed: Changed | undefined }) {
  if (changed === undefined) return null;
  return (
    <p className="text-xs text-neutral-500">
      {changed ? `Último cambio: ${formatDateTime(changed.at)}${changed.by ? `, por ${changed.by}` : ""}.` : "Nadie lo ha cambiado: se usan los valores de fábrica."}
    </p>
  );
}

/** Una sección: título, una línea que explica para qué sirve, el contenido y su botón Guardar. */
export function SettingsSection({
  id,
  title,
  explain,
  changed,
  children,
  footer,
}: {
  id: string;
  title: string;
  explain: string;
  changed?: Changed;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 rounded-xl border border-neutral-800 bg-neutral-900">
      <header className="border-b border-neutral-800 px-5 py-4">
        <h2 className="font-display text-xl font-semibold text-neutral-50">{title}</h2>
        <p className="mt-0.5 text-sm text-neutral-400">{explain}</p>
      </header>
      <div className="space-y-4 px-5 py-5">{children}</div>
      {(footer ?? changed !== undefined) && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800 px-5 py-4">
          <ChangedLine changed={changed} />
          {footer}
        </footer>
      )}
    </section>
  );
}

/**
 * Pide la contraseña de quien guarda (como «Permisos por perfil», DEC-050) y
 * llama a `onConfirm` con ella. Si falla, el mensaje queda en la ventana.
 */
export function PasswordDialog({
  open,
  what,
  onClose,
  onConfirm,
}: {
  open: boolean;
  /** «los datos del negocio», «el logo»… */
  what: string;
  onClose: () => void;
  onConfirm: (password: string) => Promise<unknown>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const close = () => {
    setPassword("");
    setError(null);
    onClose();
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm(password);
      close();
    } catch (err) {
      setError(errorMessage(err));
      if (isWrongPassword(err)) {
        setPassword("");
        field.current?.focus();
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={close} title="Confirme con su contraseña">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-neutral-300">Para guardar {what}, escriba SU contraseña (la de quien está guardando).</p>
        <Field label="Su contraseña">
          <Input ref={field} type="password" autoFocus autoComplete="current-password" className="h-12 text-base" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Alert>{error}</Alert>
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="secondary" className={BIG} onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" className={BIG} disabled={!password || busy}>
            {busy ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** El botón «Guardar cambios» de una sección + su ventana de contraseña + el «Guardado». */
export function SaveButton({
  what,
  disabled,
  dirty,
  onSave,
}: {
  what: string;
  disabled?: boolean;
  /** Hay algo distinto de lo guardado. */
  dirty: boolean;
  onSave: (password: string) => Promise<unknown>;
}) {
  const [asking, setAsking] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {saved && !dirty && <span className="text-ok-fg text-sm font-medium">Guardado.</span>}
      {dirty && <span className="text-warn-fg text-sm">Hay cambios sin guardar.</span>}
      <Button className={BIG} disabled={(disabled ?? false) || !dirty} onClick={() => setAsking(true)}>
        Guardar cambios
      </Button>
      <PasswordDialog
        open={asking}
        what={what}
        onClose={() => setAsking(false)}
        onConfirm={async (password) => {
          await onSave(password);
          setSaved(true);
        }}
      />
    </div>
  );
}

/**
 * Lo que se está editando en una sección, a partir de lo guardado. Cuando lo
 * guardado cambia (después de Guardar), el borrador vuelve a ser igual.
 */
export function useDraft<T>(saved: T) {
  const key = JSON.stringify(saved);
  const [draft, setDraft] = useState<T>(saved);
  useEffect(() => setDraft(JSON.parse(key) as T), [key]);
  return [draft, setDraft, JSON.stringify(draft) !== key] as const;
}
