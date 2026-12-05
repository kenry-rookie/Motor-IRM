"use client";

import { api } from "~/trpc/react";

/**
 * Ajustes que usan las pantallas de todos los días (DEC-070): el tipo de cambio
 * sugerido y cuántas unidades son «poco stock». Se piden una vez y se guardan
 * unos minutos; si cambian en Ajustes, se refrescan al guardar.
 */
export function useGeneralSettings() {
  return api.settings.general.useQuery(undefined, { staleTime: 5 * 60_000 });
}

/** Valor por defecto mientras carga: el mismo de src/server/domain/settings.ts. */
const DEFAULT_LOW_STOCK = 2;

/** De 1 a este número de unidades es «poco stock». */
export function useLowStock() {
  return useGeneralSettings().data?.lowStock ?? DEFAULT_LOW_STOCK;
}

/** «1 unidad» / «1 a 3 unidades», para etiquetas. */
export const lowStockRange = (n: number) => (n === 1 ? "1 unidad" : `1 a ${n} unidades`);
