"use client";

import { useParams } from "next/navigation";

import { InfoGrid, PrintToolbar, Sheet, SheetFooter, SheetHeader, Signatures, useAutoPrint } from "~/app/imprimir/print-kit";
import { usePrinting } from "~/app/imprimir/print-settings";
import { docNo } from "~/lib/business";
import { errorMessage } from "~/lib/errors";
import { dec, formatDateTime, money } from "~/lib/format";
import { api, type RouterOutputs } from "~/trpc/react";

type Payment = RouterOutputs["sales"]["getPayment"];

/**
 * DEC-053 — Comprobante de abono: the customer's proof that a credit payment was
 * received — how much, how, which debts it paid and what is still owed.
 * DEC-072: paper and what is shown come from Ajustes → Impresión.
 */
export default function PrintPaymentPage() {
  const { id } = useParams<{ id: string }>();
  const p = api.sales.getPayment.useQuery({ id: Number(id) });
  useAutoPrint(!!p.data, p.error ? errorMessage(p.error) : null);

  if (p.error) return <p className="p-8 text-center text-[#a3161f]">{errorMessage(p.error)}</p>;
  const d = p.data;
  if (!d) return <p className="p-8 text-center text-[#555]">Cargando el comprobante…</p>;

  return (
    <>
      <PrintToolbar backHref={d.customer ? `/clientes/${d.customer.id}` : "/clientes"} backLabel="Volver al cliente" />
      <PaymentSheet d={d} />
    </>
  );
}

function PaymentSheet({ d }: { d: Payment }) {
  const { print, narrow } = usePrinting();
  const usd = d.currency === "USD";

  return (
    <Sheet>
      <SheetHeader
        title="Recibo de abono"
        number={docNo("recibo", d.id)}
        rows={[
          ["Fecha", formatDateTime(d.paidAt)],
          ["Forma de pago", d.method],
        ]}
      />

      {print.ver.cliente && (
        <InfoGrid
          items={[
            ["Cliente", d.customer?.name ?? "—"],
            ["Teléfono", d.customer?.phone ?? "—"],
            ...(d.customer?.nationalId ? ([["Cédula", d.customer.nationalId]] as [string, string][]) : []),
          ]}
        />
      )}

      <div className={`rounded-md border-2 border-[#111] text-center ${narrow ? "mt-3 px-2 py-2" : "mt-6 px-5 py-4"}`}>
        <p className="text-sm text-[#444]">Recibimos de {d.customer?.name ?? "el cliente"} la cantidad de</p>
        <p className={`font-display font-bold tabular-nums ${narrow ? "text-2xl" : "text-4xl"}`}>{money(d.amount, usd ? "USD" : "NIO")}</p>
        {usd && (
          <p className="text-sm text-[#444]">
            Tipo de cambio {dec(d.exchangeRate).toFixed(2)} · equivale a {money(d.amountNio)}
          </p>
        )}
        {d.cashTendered && d.changeNio && (
          <p className="text-sm text-[#444]">
            Entregó {money(d.cashTendered, "USD")} · vuelto en córdobas {money(d.changeNio)}
          </p>
        )}
        <p className="mt-1 text-sm text-[#444]">como abono a su cuenta de crédito.</p>
      </div>

      {narrow ? (
        <div className="mt-2">
          <p className="border-b border-[#111] text-xs font-semibold uppercase">Se aplicó a</p>
          {d.allocations.map((a) => (
            <div key={a.id} className="border-b border-dotted border-[#999] py-1">
              <p>{a.saleInvoiceId ? `Comprobante ${docNo("factura", a.saleInvoiceId)}` : "Saldo anterior"}</p>
              <div className="flex justify-between gap-2 tabular-nums">
                <span className="text-[#444]">Abono {money(a.amount)}</span>
                <span>Debe {a.balanceNow != null ? money(a.balanceNow) : "—"}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <table className="mt-5 w-full border-collapse">
          <thead>
            <tr className="border-y-2 border-[#111] text-left text-xs uppercase">
              <th className="py-1.5">Se aplicó a</th>
              <th className="w-36 py-1.5 text-right">Abono</th>
              <th className="w-36 py-1.5 text-right">Queda debiendo</th>
            </tr>
          </thead>
          <tbody>
            {d.allocations.map((a) => (
              <tr key={a.id} className="border-b border-[#dde1e6]">
                <td className="py-1.5">{a.saleInvoiceId ? `Comprobante ${docNo("factura", a.saleInvoiceId)}` : "Saldo anterior"}</td>
                <td className="py-1.5 text-right tabular-nums">{money(a.amount)}</td>
                <td className="py-1.5 text-right tabular-nums">{a.balanceNow != null ? money(a.balanceNow) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {d.customerBalanceNow != null && (
        <div className={`mt-4 flex justify-between border-y-2 border-[#111] py-1.5 text-base font-bold ${narrow ? "" : "ml-auto w-72"}`}>
          <span>Saldo total pendiente</span>
          <span className="tabular-nums">{money(d.customerBalanceNow)}</span>
        </div>
      )}
      <p className={`mt-2 text-xs text-[#555] ${narrow ? "" : "text-right"}`}>
        Saldo a la fecha de impresión.{print.ver.atendio && ` Recibió: ${d.receivedBy}`}
      </p>

      <Signatures left="Recibido por" right="Firma del cliente" />
      <SheetFooter>
        <p>Guarde este recibo: es su comprobante de pago.</p>
      </SheetFooter>
    </Sheet>
  );
}
