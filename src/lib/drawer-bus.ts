import { type Mutation } from "@tanstack/react-query";

/**
 * DEC-067 — Puente entre el QueryClient (que ve TODOS los errores de las mutaciones)
 * y la ventana «No alcanza el efectivo» (DrawerCoverHost, montada una sola vez en el Shell).
 *
 * Cuando una operación responde `data.drawerShort`, el QueryClient avisa aquí con la
 * mutación y sus datos. La ventana pide la clave del dueño y vuelve a ejecutar ESA
 * MISMA mutación con `drawerCover`: así ninguna pantalla tuvo que cambiar.
 */
export type DrawerShortInfo = {
  currency: "NIO" | "USD";
  available: string;
  needed: string;
  missing: string;
  purpose: string;
};

export type DrawerShortEvent = {
  info: DrawerShortInfo;
  variables: unknown;
  mutation: Mutation<unknown, unknown, unknown>;
};

type Listener = (e: DrawerShortEvent) => void;
const listeners = new Set<Listener>();

export function onDrawerShort(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Llamado por el MutationCache. Devuelve true si alguien (la ventana) lo atendió. */
export function reportDrawerShort(error: unknown, variables: unknown, mutation: Mutation<unknown, unknown, unknown>) {
  const info = (error as { data?: { drawerShort?: DrawerShortInfo | null } } | null)?.data?.drawerShort;
  if (!info || listeners.size === 0) return false;
  for (const fn of listeners) fn({ info, variables, mutation });
  return true;
}
