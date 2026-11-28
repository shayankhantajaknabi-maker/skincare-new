"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

type Checkout = {
  _id: string; checkoutId: string;
  customer: { name: string; phone: string; email: string; address: string; city: string; postalCode: string; notes: string };
  items: { productId: string; name: string; slug: string; image: string; price: number; quantity: number }[];
  subtotal: number; promoCode: string; discountAmount: number; deliveryFee: number; total: number;
  status: "abandoned" | "recovered"; startedAt: string; lastUpdatedAt: string; recoveryEmailSentAt: string | null; recoveredOrderNumber: string;
};
const money = (value: number) => `Rs. ${Number(value || 0).toLocaleString("en-PK")}`;
const date = (value?: string | null) => value ? new Date(value).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function AbandonedCheckoutManager() {
  const [records, setRecords] = useState<Checkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Checkout | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/abandoned-checkouts", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load records");
      setRecords(data.checkouts || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load records"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => records.filter((record) => {
    const term = query.trim().toLowerCase();
    const matches = !term || [record.customer.name, record.customer.email, record.customer.phone, record.checkoutId].some((value) => value?.toLowerCase().includes(term));
    return matches && (status === "all" || record.status === status);
  }), [records, query, status]);

  async function remove(record: Checkout) {
    if (!window.confirm(`Delete checkout details for ${record.customer.name || record.customer.email}?`)) return;
    const response = await fetch("/api/admin/abandoned-checkouts", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: record._id }) });
    if (response.ok) { setRecords((current) => current.filter((item) => item._id !== record._id)); if (selected?._id === record._id) setSelected(null); }
    else setError("Unable to delete this checkout.");
  }

  return <div className="min-h-full bg-[#f6f7f5] p-4 text-[#17352d] sm:p-7 lg:p-9">
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#9a8754]">Store recovery</p><h1 className="mt-2 font-serif text-3xl font-semibold">Abandoned Checkouts</h1><p className="mt-2 text-sm text-[#718079]">Review incomplete checkouts and customer-provided details.</p></div>
        <button onClick={() => void load()} className="rounded-xl border border-[#dce3dd] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-[#f8faf8]">Refresh</button>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {[{ label: "Total checkouts", value: records.length }, { label: "Abandoned", value: records.filter((r) => r.status === "abandoned").length }, { label: "Recovered", value: records.filter((r) => r.status === "recovered").length }].map((card) => <div key={card.label} className="rounded-2xl border border-[#e5eae5] bg-white p-5"><p className="text-sm text-[#77827c]">{card.label}</p><p className="mt-2 text-3xl font-semibold">{card.value}</p></div>)}
      </div>
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#e5eae5] bg-white p-4 sm:flex-row">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone or checkout ID" className="min-w-0 flex-1 rounded-xl border border-[#e1e6e1] px-4 py-3 text-sm outline-none focus:border-[#557c68]" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-[#e1e6e1] px-4 py-3 text-sm"><option value="all">All statuses</option><option value="abandoned">Abandoned</option><option value="recovered">Recovered</option></select>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#e5eae5] bg-white">
        {loading ? <p className="p-8 text-center text-sm text-[#77827c]">Loading checkouts…</p> : filtered.length === 0 ? <div className="p-12 text-center"><p className="font-serif text-xl">No abandoned checkouts found</p><p className="mt-2 text-sm text-[#77827c]">Captured checkouts with a valid email will appear here.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase tracking-wide text-[#77827c]"><tr>{["Customer", "Contact", "Items", "Total", "Status", "Last activity", ""].map((h) => <th key={h} className="px-5 py-4 font-semibold">{h}</th>)}</tr></thead><tbody className="divide-y divide-[#edf0ed]">{filtered.map((r) => <tr key={r._id} className="hover:bg-[#fbfcfa]"><td className="px-5 py-4"><p className="font-semibold">{r.customer.name || "Name not provided"}</p><p className="mt-1 text-xs text-[#8a938e]">{r.customer.city || "City not provided"}</p></td><td className="px-5 py-4"><p>{r.customer.email}</p><p className="mt-1 text-xs text-[#8a938e]">{r.customer.phone || "No phone"}</p></td><td className="px-5 py-4">{r.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)</td><td className="px-5 py-4 font-semibold">{money(r.total)}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${r.status === "recovered" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{r.status}</span><p className="mt-2 text-[11px] text-[#8a938e]">{r.recoveryEmailSentAt ? "Email sent" : "Email pending"}</p></td><td className="px-5 py-4 text-xs text-[#77827c]">{date(r.lastUpdatedAt)}</td><td className="px-5 py-4"><button onClick={() => setSelected(r)} className="rounded-lg bg-[#073c31] px-3 py-2 text-xs font-semibold text-white">View details</button></td></tr>)}</tbody></table></div>}
      </div>
    </div>
    {selected && <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}><aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-8"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#9a8754]">Checkout record</p><h2 className="mt-2 font-serif text-2xl font-semibold">Customer details</h2></div><button onClick={() => setSelected(null)} className="rounded-full border px-3 py-2">✕</button></div>
      <section className="mt-7 rounded-2xl bg-[#f7f8f5] p-5"><h3 className="font-semibold">Contact & delivery</h3><div className="mt-4 grid gap-4 sm:grid-cols-2">{[["Full name",selected.customer.name],["Email",selected.customer.email],["Phone",selected.customer.phone],["City",selected.customer.city],["Address",selected.customer.address],["Postal code",selected.customer.postalCode],["Customer notes",selected.customer.notes]].map(([label,value]) => <div key={label}><p className="text-xs text-[#87918b]">{label}</p><p className="mt-1 break-words text-sm font-medium">{value || "Not provided"}</p></div>)}</div></section>
      <section className="mt-6"><h3 className="font-semibold">Products ({selected.items.length})</h3><div className="mt-3 space-y-3">{selected.items.map((item,index) => <div key={`${item.productId}-${index}`} className="flex items-center gap-3 rounded-xl border border-[#e8ece8] p-3">{item.image ? <Image src={item.image} alt={item.name} width={56} height={56} unoptimized className="h-14 w-14 rounded-lg object-cover" /> : <div className="h-14 w-14 rounded-lg bg-[#f1f3ef]"/>}<div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs text-[#87918b]">Qty {item.quantity} × {money(item.price)}</p></div><p className="text-sm font-semibold">{money(item.price * item.quantity)}</p></div>)}</div></section>
      <section className="mt-6 rounded-2xl border border-[#e8ece8] p-5"><h3 className="font-semibold">Checkout summary</h3>{[["Subtotal",money(selected.subtotal)],["Promo code",selected.promoCode || "—"],["Discount",money(selected.discountAmount)],["Delivery",selected.deliveryFee === 0 ? "FREE" : money(selected.deliveryFee)]].map(([label,value]) => <div key={label} className="mt-3 flex justify-between gap-4 text-sm"><span className="text-[#77827c]">{label}</span><span className="font-medium">{value}</span></div>)}<div className="mt-4 flex justify-between border-t pt-4 text-base font-bold"><span>Total</span><span>{money(selected.total)}</span></div></section>
      <section className="mt-6 rounded-2xl bg-[#f7f8f5] p-5 text-sm"><h3 className="font-semibold">Timeline & recovery</h3><p className="mt-3 text-[#77827c]">Checkout started: <strong className="text-[#17352d]">{date(selected.startedAt)}</strong></p><p className="mt-2 text-[#77827c]">Last activity: <strong className="text-[#17352d]">{date(selected.lastUpdatedAt)}</strong></p><p className="mt-2 text-[#77827c]">Recovery email: <strong className="text-[#17352d]">{date(selected.recoveryEmailSentAt)}</strong></p><p className="mt-2 text-[#77827c]">Status: <strong className="text-[#17352d]">{selected.status}</strong></p></section>
      <button onClick={() => void remove(selected)} className="mt-6 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50">Delete checkout record</button>
    </aside></div>}
  </div>;
}
