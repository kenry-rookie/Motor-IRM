"use client";

import { useParams } from "next/navigation";

import { InfoGrid, PrintToolbar, Sheet, SheetFooter, SheetHeader, Signatures, useAutoPrint } from "~/app/imprimir/print-kit";
import { usePrinting } from "~/app/imprimir/print-settings";
import { invoiceNo } from "~/lib/business";
import { errorMessage } from "~/lib/errors";
import { dec, formatDateTime, formatDay, money } from "~/lib/format";
import { api, type RouterOutputs } from "~/trpc/react";

type Invoice = RouterOutputs["sales"]["getInvoice"];

/**
 * DEC-053 — The invoice on paper: business header, customer (and motorcycle for a
 * workshop bill), lines, totals and, on credit, the due date, balance and the
 * customer's signature. Opened from Caja after charging, or from the invoice.
 * DEC-072: paper and what is shown come from Ajustes → Impresión.
 */
export default function PrintInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const inv = api.sales.getInvoice.useQuery({ id: Number(id) });
  useAutoPrint(!!inv.data, inv.error ? errorMessage(inv.error) : null);

  if (inv.error) return <p className="p-8 text-center text-[#a3161f]">{errorMessage(inv.error)}</p>;
  const d = inv.data;
  if (!d) return <p className="p-8 text-center text-[#555]">Cargando la factura…</p>;

  return (
    <>
      <PrintToolbar backHref={`/ventas/${d.id}`} backLabel="Volver a la factura" />
      <InvoiceSheet d={d} />
    </>
  );
}

function InvoiceSheet({ d }: { d: Invoice }) {
  const { business, print, narrow } = usePrinting();
  const credit = d.paymentTerms === "CREDITO";
  const gross = d.lines.reduce((a, l) => a.plus(dec(l.unitPrice).times(l.quantity)), dec(0));
  const discounts = d.lines.reduce((a, l) => a.plus(dec(l.discountAmount)), dec(0));
  const hasDiscount = discounts.gt(0);
  const moto = d.serviceOrder?.motorcycle;
  const payments = d.paymentAllocations.map((a) => a.customerPayment);
  const lineName = (l: Invoice["lines"][number]) => (
    <>
      {l.product?.name ?? l.description ?? l.serviceType?.name}
      {l.lineType === "MANO_OBRA" && <span className="ml-1 text-xs text-[#555]">(mano de obra)</span>}
      {l.lineType === "CARGO_EXTERNO" && <span className="ml-1 text-xs text-[#555]">(trabajo externo)</span>}
    </>
  );

  const paidWith =
    !credit && payments.length > 0 ? (
      <p>
        Pagado con:{" "}
        {payments
          .map((p) => `${p.paymentMethod.name} ${p.currency === "USD" ? `${money(p.amount, "USD")} (T/C ${dec(p.exchangeRate).toFixed(2)})` : ""}`.trim())
          .join(", ")}
      </p>
    ) : null;

  const totals = (
    <dl className={narrow ? "mt-2 text-sm" : "w-64 shrink-0 text-sm"}>
      {hasDiscount && (
        <>
          <Row label="Subtotal" value={money(gross)} />
          <Row label="Descuentos" value={`−${money(discounts)}`} />
        </>
      )}
      <div className={`mt-1 flex justify-between border-y-2 border-[#111] py-1.5 font-bold ${narrow ? "text-base" : "text-lg"}`}>
        <dt>TOTAL</dt>
        <dd className="tabular-nums">{money(d.total)}</dd>
      </div>
      {dec(d.returned).gt(0) && <Row label="Devoluciones" value={`−${money(d.returned)}`} />}
      {credit && (
        <>
          <Row label="Abonado" value={money(d.paid)} />
          <div className="flex justify-between pt-1 font-bold">
            <dt>Saldo pendiente</dt>
            <dd className="tabular-nums">{money(d.balance)}</dd>
          </div>
        </>
      )}
    </dl>
  );

  const notes = (
    <div className={narrow ? "mt-2 text-xs text-[#444]" : "text-xs text-[#444]"}>
      {paidWith}
      {print.ver.atendio && <p>Atendió: {d.createdBy.username}</p>}
      {d.notes && <p>Nota: {d.notes}</p>}
    </div>
  );

  return (
    <Sheet>
      {d.void && (
        <div
          aria-label="Comprobante anulado"
          className={`pointer-events-none fixed top-1/3 left-1/2 z-10 -translate-x-1/2 -rotate-12 rounded-lg border-[#c8202a]/70 font-display font-bold tracking-widest text-[#c8202a]/70 ${narrow ? "border-4 px-3 py-1 text-3xl" : "border-8 px-10 py-3 text-7xl"}`}
        >
          ANULADA
        </div>
      )}
      {/* Kenry, 02-dic: el negocio no está inscrito en la DGI, así que el papel que se
          entrega no se llama «factura» (eso exige RUC y pie de imprenta fiscal).
          Dentro del sistema la pantalla sigue llamándose Facturas. */}
      <SheetHeader
        title="Comprobante de venta"
        number={invoiceNo(d)}
        rows={[
          ["Fecha", formatDateTime(d.createdAt)],
          ["Condición", credit ? "CRÉDITO" : "CONTADO"],
          ...(credit && d.dueDate ? ([["Vence", formatDay(d.extendedDueDate ?? d.dueDate)]] as [string, string][]) : []),
        ]}
      />

      <InfoGrid
        items={[
          // Al crédito el cliente siempre sale: es quien firma la deuda.
          ...(print.ver.cliente || credit
            ? ([
                ["Cliente", d.customer?.name ?? "Cliente de contado"],
                ["Teléfono", d.customer?.phone ?? "—"],
                ...(d.customer?.nationalId ? ([["Cédula", d.customer.nationalId]] as [string, string][]) : []),
                ...(d.customer?.address ? ([["Dirección", d.customer.address]] as [string, string][]) : []),
              ] as [string, string][])
            : []),
          ...(moto
            ? ([
                ["Moto", `${moto.model.brand.name} ${moto.model.name} ${moto.color}`],
                ["Placa", moto.plate ?? "sin placa"],
                ["Orden", `#${d.serviceOrder!.id}`],
                ...(d.serviceOrder!.odometerKm != null
                  ? ([["Kilometraje", `${d.serviceOrder!.odometerKm.toLocaleString("es-NI")} km`]] as [string, string][])
                  : []),
              ] as [string, string][])
            : []),
        ]}
      />

      {narrow ? (
        <div className="mt-2">
          {d.lines.map((l) => (
            <div key={l.id} className="border-b border-dotted border-[#999] py-1">
              <p>{lineName(l)}</p>
              <div className="flex justify-between gap-2 tabular-nums">
                <span className="text-[#444]">
                  {l.quantity} × {money(l.unitPrice)}
                  {dec(l.discountAmount).gt(0) && ` −${money(l.discountAmount)}`}
                </span>
                <span className="font-medium">{money(l.net)}</span>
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
              {hasDiscount && <th className="w-24 py-1.5 text-right">Descuento</th>}
              <th className="w-28 py-1.5 text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l) => (
              <tr key={l.id} className="border-b border-[#dde1e6] align-top">
                <td className="py-1.5 text-center tabular-nums">{l.quantity}</td>
                <td className="py-1.5">{lineName(l)}</td>
                <td className="py-1.5 text-right tabular-nums">{money(l.unitPrice)}</td>
                {hasDiscount && <td className="py-1.5 text-right tabular-nums">{dec(l.discountAmount).gt(0) ? `−${money(l.discountAmount)}` : ""}</td>}
                <td className="py-1.5 text-right font-medium tabular-nums">{money(l.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {narrow ? (
        <>
          {totals}
          {notes}
        </>
      ) : (
        <div className="mt-4 flex justify-between gap-8">
          {notes}
          {totals}
        </div>
      )}

      {credit && (
        <>
          <p className={`rounded-md border border-[#c9ced5] text-xs text-[#333] ${narrow ? "mt-3 px-2 py-1" : "mt-6 px-4 py-2"}`}>
            Recibí la mercadería y los servicios de este comprobante al crédito. Me comprometo a pagar el saldo de{" "}
            <span className="font-semibold">{money(d.balance)}</span> a {business.nombre || "este negocio"} a más tardar el{" "}
            <span className="font-semibold">{formatDay(d.extendedDueDate ?? d.dueDate)}</span>. Cada abono se entrega con su comprobante.
          </p>
          <Signatures left="Firma del cliente" right="Autorizado por" />
        </>
      )}
      {!credit && <Signatures left="Recibí conforme" right="Entregado por" />}

      {d.void && (
        <p className="mt-4 rounded-md border border-[#c8202a] px-4 py-2 text-xs text-[#a3161f]">
          Anulada el {formatDateTime(d.void.voidedAt)} por {d.void.voidedBy.username}. Motivo: {d.void.reason}.
        </p>
      )}
      <SheetFooter>
        <p>Conserve este comprobante: se pide para cualquier cambio o garantía.</p>
        <p>Documento interno del negocio. No es una factura fiscal.</p>
      </SheetFooter>
    </Sheet>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-0.5">
      <dt className="text-[#555]">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
