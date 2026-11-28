import { Schema, model, models, type Model } from "mongoose";

export type AbandonedCheckoutStatus = "abandoned" | "recovered";
export type AbandonedCheckoutShape = {
  checkoutId: string;
  customer: { name: string; phone: string; email: string; address: string; city: string; postalCode: string; notes: string };
  items: { productId: string; name: string; slug: string; image: string; price: number; quantity: number }[];
  subtotal: number;
  promoCode: string;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  status: AbandonedCheckoutStatus;
  startedAt: Date;
  lastUpdatedAt: Date;
  recoveryEmailSentAt: Date | null;
  recoveredOrderNumber: string;
};

const AbandonedCheckoutSchema = new Schema<AbandonedCheckoutShape>({
  checkoutId: { type: String, required: true, unique: true, index: true },
  customer: {
    name: { type: String, default: "", trim: true }, phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true, lowercase: true, index: true },
    address: { type: String, default: "", trim: true }, city: { type: String, default: "", trim: true },
    postalCode: { type: String, default: "", trim: true }, notes: { type: String, default: "", trim: true },
  },
  items: [{ productId: String, name: String, slug: String, image: String, price: Number, quantity: Number }],
  subtotal: { type: Number, default: 0 }, promoCode: { type: String, default: "" },
  discountAmount: { type: Number, default: 0 }, deliveryFee: { type: Number, default: 0 }, total: { type: Number, default: 0 },
  status: { type: String, enum: ["abandoned", "recovered"], default: "abandoned", index: true },
  startedAt: { type: Date, default: Date.now, index: true }, lastUpdatedAt: { type: Date, default: Date.now },
  recoveryEmailSentAt: { type: Date, default: null }, recoveredOrderNumber: { type: String, default: "" },
}, { timestamps: true });

AbandonedCheckoutSchema.index({ status: 1, recoveryEmailSentAt: 1, startedAt: 1 });
export const AbandonedCheckout = (models.AbandonedCheckout as Model<AbandonedCheckoutShape>) || model<AbandonedCheckoutShape>("AbandonedCheckout", AbandonedCheckoutSchema);
