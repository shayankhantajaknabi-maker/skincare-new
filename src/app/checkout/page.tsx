import { getDeliverySettings } from "@/lib/delivery-settings";
import CheckoutClient from "./checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  return <CheckoutClient settings={await getDeliverySettings()} />;
}
