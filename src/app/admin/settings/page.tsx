import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import { getDeliverySettings } from "@/lib/delivery-settings";
import AdminShell from "../admin-shell";
import SettingsForm from "./settings-form";

export default async function SettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-3xl font-semibold">Settings</h1>
      <section className="mt-6 max-w-xl rounded-2xl border border-[#123529]/10 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-semibold">Delivery</h2>
        <p className="mt-2 text-sm text-slate-600">The fee applies once to the entire checkout, regardless of item or pack quantity.</p>
        <SettingsForm settings={await getDeliverySettings()} />
      </section>
    </AdminShell>
  );
}
