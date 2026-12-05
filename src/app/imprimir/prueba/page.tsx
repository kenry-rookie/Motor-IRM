"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { InfoGrid, PrintToolbar, Sheet, SheetFooter, SheetHeader, Signatures, useAutoPrint } from "~/app/imprimir/print-kit";
import { type Printing, PrintSettingsProvider, usePrinting } from "~/app/imprimir/print-settings";
import { docNo } from "~/lib/business";
import { formatDateTime, money } from "~/lib/format";

/**
 * DEC-072 — Comprobante de ejemplo de Ajustes → Impresión: la vista previa (dentro
 * de la pantalla) y el botón «Imprimir prueba». Los datos del negocio y el logo son
 * los guardados; el papel puede venir en la dirección, para probar SIN guardar:
 *   ?ancho=80&largo=auto&margen=3&letra=normal&ver=logo,nombre,…
 */
export default function PrintSamplePage() {
  return (
    <Suspense>
      <WithDraft />
    </Suspense>
  );
}

const SHOW_KEYS = ["logo", "nombre", "direccion", "telefonos", "cliente", "atendio", "pie"] as const;

function intIn(v: string | null, min: number, max: number) {
  const n = Number(v);
  return v !== null && v !== "" && Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

function WithDraft() {
  const saved = usePrinting();
  const q = useSearchParams();
  const ancho = intIn(q.get("ancho"), 40, 300) ?? saved.print.anchoMm;
  const largoRaw = q.get("largo");
  const largo = largoRaw === "auto" ? null : (intIn(largoRaw, 50, 2000) ?? saved.print.largoMm);
  const margen = intIn(q.get("margen"), 0, 30) ?? saved.print.margenMm;
  const letraRaw = q.get("letra");
  const letra = letraRaw === "pequena" || letraRaw === "normal" || letraRaw === "grande" ? letraRaw : saved.print.letra;
  const verRaw = q.get("ver");
  const shown = verRaw === null ? null : new Set(verRaw.split(","));
  const ver = shown ? (Object.fromEntries(SHOW_KEYS.map((k) => [k, shown.has(k)])) as Printing["print"]["ver"]) : saved.print.ver;
  const value: Printing = {
    business: saved.business,
    logo: saved.logo,
    print: { anchoMm: ancho, largoMm: largo, margenMm: ancho - 2 * margen >= 30 ? margen : 0, letra, ver },
  };
  const embedded = q.get("vista") === "1";
  return (
    <PrintSettingsProvider value={value}>
      {!embedded && <PrintToolbar backHref="/ajustes/impresion" backLabel="Volver a Ajustes de impresión" />}
      <SampleSheet />
    </PrintSettingsProvider>
  );
}

const LINES = [
  { name: "Aceite 20W-50 de 1 litro", qty: 2, price: "250.00" },
  { name: "Bujía NGK C7HSA", qty: 1, price: "120.00" },
  { name: "Cambio de aceite (mano de obra)", qty: 1, price: "150.00" },
];

function SampleSheet() {
  const { print, narrow } = usePrinting();
  useAutoPrint(true);
  const total = LINES.reduce((a, l) => a + l.qty * Number(l.price), 0);

  return (
    <Sheet>
      <SheetHeader
        title="Comprobante de venta"
        number={docNo("factura", 123)}
        rows={[
          ["Fecha", formatDateTime(new Date())],
          ["Condición", "CONTADO"],
        ]}
      />
      {print.ver.cliente && (
        <InfoGrid
          items={[
            ["Cliente", "Cliente de ejemplo"],
            ["Teléfono", "8888-8888"],
          ]}
        />
      )}

      {narrow ? (
        <div className="mt-2">
          {LINES.map((l) => (
            <div key={l.name} className="border-b border-dotted border-[#999] py-1">
              <p>{l.name}</p>
              <div className="flex justify-between gap-2 tabular-nums">
                <span className="text-[#444]">
                  {l.qty} × {money(l.price)}
                </span>
                <span className="font-medium">{money(String(l.qty * Number(l.price)))}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <table className="mt-5 w-full border-collapse">
          <thead>
            <tr className="border-y-2 border-[#111] text-left text-xs uppercase">
              <th className="w-14 py-1.5 text-center">Cant.</th>
              <th className="py-1.5">Descripción</th>
              <th className="w-28 py-1.5 text-right">P. unitario</th>
              <th className="w-28 py-1.5 text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {LINES.map((l) => (
              <tr key={l.name} className="border-b border-[#dde1e6]">
                <td className="py-1.5 text-center tabular-nums">{l.qty}</td>
                <td className="py-1.5">{l.name}</td>
                <td className="py-1.5 text-right tabular-nums">{money(l.price)}</td>
                <td className="py-1.5 text-right font-medium tabular-nums">{money(String(l.qty * Number(l.price)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className={narrow ? "mt-2" : "mt-4 flex justify-between gap-8"}>
        <div className="text-xs text-[#444]">
          <p>Pagado con: Efectivo</p>
          {print.ver.atendio && <p>Atendió: usuario de ejemplo</p>}
        </div>
        <div className={`flex justify-between border-y-2 border-[#111] py-1.5 font-bold ${narrow ? "mt-2 text-base" : "w-64 text-lg"}`}>
          <span>TOTAL</span>
          <span className="tabular-nums">{money(String(total))}</span>
        </div>
      </div>

      <Signatures left="Recibí conforme" right="Entregado por" />
      <SheetFooter>
        <p>Comprobante de PRUEBA: no es una venta.</p>
      </SheetFooter>
    </Sheet>
  );
}
