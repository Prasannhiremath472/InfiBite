import React from "react";
import type { Bill } from "@/types/api";
import type { Venue } from "@/types";
import { formatDate, formatMoney, formatTime } from "@/lib/utils";

const METHOD_LABEL = { cash: "Cash", upi: "UPI", card: "Card", other: "Other" } as const;

/**
 * Receipt / GST tax invoice for one table. Prices on the menu are GST-inclusive, so the tax
 * shown (CGST + SGST) is the part already contained in the amount.
 * Sized like a 3-inch (80 mm) thermal receipt; prints fine on A4 too.
 */
export function BillSheet({ bill, venue }: { bill: Bill; venue: Pick<Venue, "name" | "nameMr" | "location" | "city" | "postcode" | "phone" | "gstin" | "fssaiNumber"> }) {
  const rates = Array.from(new Set(bill.items.map((i) => i.gstRate))).filter((r) => r > 0);
  const half = rates.length === 1 ? ` @ ${+(rates[0] * 50).toFixed(2)}%` : "";
  const isInvoice = Boolean(venue.gstin);
  const created = new Date(bill.createdAt);

  const row = "flex justify-between gap-3";

  return (
    <div className="relative mx-auto w-full max-w-[380px] bg-white text-zinc-900 text-[12px] leading-snug font-mono">
      <header className="text-center space-y-0.5 pb-3 border-b border-dashed border-zinc-400">
        <h2 className="text-base font-bold tracking-tight font-sans">{venue.name}</h2>
        {venue.nameMr && venue.nameMr !== venue.name && <p className="font-sans text-[13px]">{venue.nameMr}</p>}
        <p>
          {[venue.location, venue.city].filter(Boolean).join(", ")}
          {venue.postcode ? ` - ${venue.postcode}` : ""}
        </p>
        {venue.phone && <p>Ph: {venue.phone}</p>}
        {venue.gstin && <p>GSTIN: {venue.gstin}</p>}
        {venue.fssaiNumber && <p>FSSAI Lic. No: {venue.fssaiNumber}</p>}
        <p className="pt-1 font-bold tracking-widest">{isInvoice ? "TAX INVOICE" : "BILL"}</p>
      </header>

      <section className="py-2 border-b border-dashed border-zinc-400 space-y-0.5">
        <div className={row}>
          <span>Bill No: <b>{bill.billNumber}</b></span>
          <span>Table: <b>{bill.tableNumber}</b></span>
        </div>
        <div className={row}>
          <span>{formatDate(created)}</span>
          <span>{formatTime(created)}</span>
        </div>
      </section>

      <table className="w-full my-2 text-left">
        <thead>
          <tr className="border-b border-zinc-300">
            <th className="py-1 font-bold">Item</th>
            <th className="py-1 font-bold text-right">Qty</th>
            <th className="py-1 font-bold text-right">Rate</th>
            <th className="py-1 font-bold text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((i, idx) => (
            <tr key={`${i.name}-${idx}`} className="align-top">
              <td className="py-0.5 pr-2">
                {i.name}
                {i.gstRate > 0 && <span className="block text-[10px] text-zinc-500">GST {+(i.gstRate * 100).toFixed(2)}% incl.</span>}
              </td>
              <td className="py-0.5 text-right">{i.quantity}</td>
              <td className="py-0.5 text-right whitespace-nowrap">{formatMoney(i.unitPrice)}</td>
              <td className="py-0.5 text-right whitespace-nowrap">{formatMoney(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="py-2 border-y border-dashed border-zinc-400 space-y-0.5">
        <div className={row}><span>Sub total (incl. GST)</span><span>{formatMoney(bill.subtotal)}</span></div>
        {bill.discount > 0 && <div className={row}><span>Discount</span><span>- {formatMoney(bill.discount)}</span></div>}
        <div className={row}><span>Taxable value</span><span>{formatMoney(bill.taxableValue)}</span></div>
        <div className={row}><span>CGST{half}</span><span>{formatMoney(bill.cgst)}</span></div>
        <div className={row}><span>SGST{half}</span><span>{formatMoney(bill.sgst)}</span></div>
        {bill.roundOff !== 0 && (
          <div className={row}><span>Round off</span><span>{bill.roundOff > 0 ? "+" : "-"} {formatMoney(Math.abs(bill.roundOff))}</span></div>
        )}
      </section>

      <div className="flex justify-between items-baseline py-2 text-base font-bold font-sans">
        <span>TOTAL</span>
        <span>{formatMoney(bill.total)}</span>
      </div>

      {bill.status !== "pending" && (
        <p className="text-center font-bold tracking-widest border border-zinc-700 rounded py-1 mb-2">
          {bill.status === "paid"
            ? `PAID${bill.paymentMethod ? ` · ${METHOD_LABEL[bill.paymentMethod]}` : ""}`
            : "VOID — NOT VALID"}
        </p>
      )}
      {bill.paymentReference && <p className="text-center text-[11px]">Ref: {bill.paymentReference}</p>}
      {bill.notes && <p className="text-center text-[11px] text-zinc-600">Note: {bill.notes}</p>}

      <footer className="pt-2 text-center border-t border-dashed border-zinc-400 font-sans">
        <p className="font-semibold">धन्यवाद! पुन्हा भेट द्या.</p>
        <p className="text-[11px] text-zinc-500">Thank you! Please visit again.</p>
        <p className="text-[10px] text-zinc-400 mt-1">Prices include GST. This is a computer-generated bill.</p>
      </footer>
    </div>
  );
}
