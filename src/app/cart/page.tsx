import { getDeliverySettings } from "@/lib/delivery-settings";
import CartClient from "./cart-client";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  return <CartClient settings={await getDeliverySettings()} />;
}
