"use client";

import { createContext, type ReactNode, useContext } from "react";

import { type RouterOutputs } from "~/trpc/react";

/**
 * DEC-072 — Cómo se imprimen los comprobantes: datos del negocio, forma del
 * papel y logo, tal como están en Ajustes. El layout de /imprimir los lee una
 * vez en el servidor y los pone aquí; la vista previa de Ajustes los cambia
 * (sin guardar) con un proveedor anidado.
 */
export type Printing = RouterOutputs["settings"]["printing"];

/** Por debajo de este ancho el comprobante se arma como tiquete (una columna). */
export const NARROW_MAX_MM = 120;

/** Tamaño de la letra base (rem) según el ajuste. */
export const ROOT_FONT_PX = { pequena: 14, normal: 16, grande: 18 } as const;

const Ctx = createContext<Printing | null>(null);

export function PrintSettingsProvider({ value, children }: { value: Printing; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrinting() {
  const p = useContext(Ctx);
  if (!p) throw new Error("usePrinting fuera de PrintSettingsProvider");
  return { ...p, narrow: p.print.anchoMm < NARROW_MAX_MM };
}

/** Papeles con nombre: así la impresora los reconoce en vez de un tamaño «personalizado». */
function namedSize(w: number, h: number | null) {
  if (w === 216 && h === 279) return "letter";
  if (w === 210 && h === 297) return "A4";
  return null;
}

/**
 * La regla @page de verdad: ancho y largo del papel y márgenes en milímetros.
 * Rollo térmico (largo automático): el largo es lo que mide el comprobante.
 */
export function pageCss(print: Printing["print"], measuredMm: number | null) {
  const h = print.largoMm ?? Math.max(measuredMm ?? 0, 50);
  const size = namedSize(print.anchoMm, print.largoMm) ?? `${print.anchoMm}mm ${h}mm`;
  return `
html { font-size: ${ROOT_FONT_PX[print.letra]}px; }
@media print {
  @page { size: ${size}; margin: ${print.margenMm}mm; }
  .print-sheet { width: auto !important; padding: 0 !important; min-height: 0 !important; }
}`;
}
