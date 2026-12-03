"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin-session";
import { saveDeliverySettings } from "@/lib/delivery-settings";

export type SettingsResult = { success: boolean; message: string };

const amount = z.string().trim().regex(/^\d{1,7}$/).transform(Number);
const deliverySchema = z.object({
  fee: amount,
  freeShippingMinimum: z.union([z.literal("").transform(() => null), amount]),
});

export async function updateDeliverySettings(
  _previous: SettingsResult,
  form: FormData
): Promise<SettingsResult> {
  if (!(await getAdminSession())) return { success: false, message: "Sign in to update settings." };

  const parsed = deliverySchema.safeParse({
    fee: form.get("fee"),
    freeShippingMinimum: form.get("freeShippingMinimum"),
  });
  if (!parsed.success) {
    return { success: false, message: "Enter valid non-negative amounts in whole rupees." };
  }

  try {
    await saveDeliverySettings(parsed.data);
  } catch (error) {
    console.error("Unable to save delivery settings", error);
    return { success: false, message: "Unable to save delivery settings. Please try again." };
  }

  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/admin/settings");
  return { success: true, message: "Delivery settings saved." };
}
