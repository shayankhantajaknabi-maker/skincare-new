"use client";

import { useActionState, useState } from "react";
import type { DeliverySettings } from "@/lib/order-totals";
import { updateDeliverySettings } from "./actions";

const inputClass = "mt-2 w-full rounded-xl border border-[#123529]/20 px-3 py-2";

export default function SettingsForm({ settings }: { settings: DeliverySettings }) {
  const [state, action, pending] = useActionState(updateDeliverySettings, { success: false, message: "" });
  const [fee, setFee] = useState(String(settings.fee));
  const [minimum, setMinimum] = useState(String(settings.freeShippingMinimum ?? ""));

  return (
    <form action={action} className="mt-6 space-y-5">
      <label className="block text-sm font-medium">
        Delivery fee (PKR)
        <input name="fee" type="number" min="0" step="1" max="9999999" required
          value={fee} onChange={(event) => setFee(event.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Free shipping minimum (PKR)
        <input name="freeShippingMinimum" type="number" min="0" step="1" max="9999999"
          value={minimum} onChange={(event) => setMinimum(event.target.value)}
          aria-describedby="free-shipping-help" className={inputClass} />
        <span id="free-shipping-help" className="mt-2 block text-sm font-normal text-slate-600">
          Applies to the subtotal after discounts. Leave blank to disable threshold-based free shipping.
        </span>
      </label>
      <button type="submit" disabled={pending}
        className="rounded-xl bg-[#073c31] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save delivery settings"}
      </button>
      {state.message && (
        <p role={state.success ? "status" : "alert"} className={state.success ? "text-sm text-emerald-700" : "text-sm text-red-700"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
