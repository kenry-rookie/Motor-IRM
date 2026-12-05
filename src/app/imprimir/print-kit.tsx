"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { PRINT_MESSAGE, type PrintMessage } from "~/app/_components/print-frame";
import { pageCss, usePrinting } from "~/app/imprimir/print-settings";

/**
 * Pieces shared by the printable documents (DEC-053). Fixed colors (hex), never
 * the theme's `neutral-*`, so the paper looks the same in light and dark mode.
 *
 * DEC-072: the paper (width, length, margins, font size) and what is shown come
 * from Ajustes → Impresión. Below 120 mm wide (58/80 mm thermal rolls) the same
 * pieces are laid out as a ticket: one column, centered header.
 */

/** Toolbar over the sheet; it does not print. */
export function PrintToolbar({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <div className="no-print mx-auto mb-4 flex max-w-[816px] items-center justify-between gap-2 px-4">
      <a href={backHref} className="rounded-md border border-[#c9ced5] bg-white px-3 py-2 text-sm font-medium hover:bg-[#f3f4f6]">
        ← {backLabel}
      </a>
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-md bg-[#c8202a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a31822]"
      >
        Imprimir
      </button>
    </div>
  );
}

/**
 * Opens the print dialog once, when the page was opened with ?imprimir=1.
 * Inside the hidden print iframe (printDocument), it also tells the screen that
 * opened it when printing is over, or that the document could not load.
 */
export function useAutoPrint(ready: boolean, error?: string | null) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    if (new URLSearchParams(window.location.search).get("imprimir") !== "1") return;
    const inFrame = window.parent !== window;
    const tell = (msg: PrintMessage) => {
      if (inFrame) window.parent.postMessage(msg, window.location.origin);
    };
    if (error) {
      done.current = true;
      tell({ source: PRINT_MESSAGE, kind: "error", message: error });
      return;
    }
    if (!ready) return;
    const onAfterPrint = () => tell({ source: PRINT_MESSAGE, kind: "done" });
    window.addEventListener("afterprint", onAfterPrint, { once: true });
    const t = setTimeout(() => {
      done.current = true;
      window.print();
    }, 300);
    return () => {
      clearTimeout(t);
      if (!done.current) window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [ready, error]);
}

const PX_TO_MM = 25.4 / 96;

/**
 * The sheet, as wide as the paper and with its margins, so the screen shows what
 * comes out of the printer. It also writes the @page rule of the document.
 */
export function Sheet({ children }: { children: ReactNode }) {
  const { print, narrow } = usePrinting();
  const ref = useRef<HTMLElement>(null);
  const [measuredMm, setMeasuredMm] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (print.largoMm !== null || !el) return;
    // Roll paper: the page is as long as the receipt (plus a little to tear it off).
    const measure = () => setMeasuredMm(Math.ceil(el.scrollHeight * PX_TO_MM) + 4);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [print.largoMm]);

  return (
    <>
      <style>{pageCss(print, measuredMm)}</style>
      <article
        ref={ref}
        className={`print-sheet mx-auto flex flex-col bg-white leading-snug shadow-md print:shadow-none ${narrow ? "text-[0.75rem]" : "text-[0.8125rem]"}`}
        style={{ width: `${print.anchoMm}mm`, padding: `${print.margenMm}mm`, minHeight: print.largoMm ? `${print.largoMm}mm` : undefined }}
      >
        {children}
      </article>
    </>
  );
}

/** The logo of Ajustes or, on a letter sheet without one, the «MR» mark as before. */
function Logo({ narrow, logo }: { narrow: boolean; logo: string | null }) {
  if (logo) {
    return (
      // A data: URL from the database (DEC-071): next/image adds nothing here.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt="Logo del negocio" className={narrow ? "mx-auto mb-1 max-h-16 max-w-[70%] object-contain" : "h-14 w-auto max-w-40 shrink-0 object-contain"} />
    );
  }
  if (narrow) return null;
  return (
    <div aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-[#c8202a] font-display text-xl font-bold text-white">
      MR
    </div>
  );
}

/** Business header with the document box on the right (or below, on a ticket). */
export function SheetHeader({ title, number, rows }: { title: string; number: string; rows: [string, ReactNode][] }) {
  const { business: b, print, logo, narrow } = usePrinting();
  const v = print.ver;
  const businessLines = (
    <div className={narrow ? "text-center" : undefined}>
      {v.nombre && b.nombre && (
        <p className={`font-display leading-tight font-bold tracking-tight uppercase ${narrow ? "text-base" : "text-2xl"}`}>{b.nombre}</p>
      )}
      {v.nombre && b.descripcion && <p className="text-[#444]">{b.descripcion}</p>}
      {v.direccion && b.direccion && <p className="text-[#444]">{b.direccion}</p>}
      {v.telefonos && b.telefonos && <p className="font-medium">Tel. {b.telefonos}</p>}
    </div>
  );

  if (narrow) {
    return (
      <header className="border-b-2 border-dashed border-[#111] pb-2">
        {v.logo && <Logo narrow logo={logo} />}
        {businessLines}
        <div className="mt-2 border-y border-[#111] py-1 text-center">
          <p className="font-display font-bold tracking-wider uppercase">{title}</p>
          <p className="text-base font-bold tabular-nums">N.º {number}</p>
        </div>
        <dl className="mt-1">
          {rows.map(([k, val]) => (
            <div key={k} className="flex justify-between gap-2">
              <dt className="text-[#555]">{k}</dt>
              <dd className="text-right font-medium">{val}</dd>
            </div>
          ))}
        </dl>
      </header>
    );
  }

  return (
    <header className="flex items-start justify-between gap-6 border-b-2 border-[#111] pb-4">
      <div className="flex items-start gap-3">
        {v.logo && <Logo narrow={false} logo={logo} />}
        {businessLines}
      </div>
      <div className="min-w-52 rounded-md border-2 border-[#111] text-center">
        <p className="bg-[#111] px-3 py-1 font-display text-lg font-bold tracking-widest text-white uppercase">{title}</p>
        <p className="px-3 pt-1 text-xl font-bold tabular-nums">N.º {number}</p>
        <dl className="px-3 pb-2 text-left text-xs">
          {rows.map(([k, val]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-[#555]">{k}</dt>
              <dd className="text-right font-medium">{val}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}

/** Label/value block (customer, motorcycle…). */
export function InfoGrid({ items }: { items: [string, ReactNode][] }) {
  const { narrow } = usePrinting();
  if (items.length === 0) return null;
  return (
    <dl className={narrow ? "mt-2 border-b border-dashed border-[#111] pb-2" : "mt-4 grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-[#c9ced5] px-4 py-3"}>
      {items.map(([k, v]) => (
        <div key={k} className="flex gap-2">
          <dt className={narrow ? "shrink-0 text-[#555]" : "w-24 shrink-0 text-[#555]"}>{k}{narrow ? ":" : ""}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Signatures({ left, right }: { left: string; right: string }) {
  const { narrow } = usePrinting();
  return (
    <div className={narrow ? "mt-10 grid grid-cols-1 gap-10 text-center text-xs text-[#444]" : "mt-16 grid grid-cols-2 gap-16 text-center text-xs text-[#444]"}>
      <p className="border-t border-[#111] pt-1">{left}</p>
      <p className="border-t border-[#111] pt-1">{right}</p>
    </div>
  );
}

export function SheetFooter({ children }: { children?: ReactNode }) {
  const { business, print, narrow } = usePrinting();
  return (
    <footer className={`mt-auto border-t border-[#c9ced5] text-center text-xs text-[#555] ${narrow ? "pt-2" : "pt-3"}`}>
      {children}
      {print.ver.pie && business.mensajePie && <p className="font-medium text-[#111]">{business.mensajePie}</p>}
    </footer>
  );
}
