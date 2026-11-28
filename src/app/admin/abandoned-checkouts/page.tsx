import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import AbandonedCheckoutManager from "./manager";

export default async function AbandonedCheckoutsPage() {
  if (!(await getAdminSession())) redirect("/admin/login");
  return <AbandonedCheckoutManager />;
}
