import { model, models, Schema, type Model } from "mongoose";
import { connectToDatabase } from "./mongodb";
import { DEFAULT_DELIVERY_SETTINGS, type DeliverySettings } from "./order-totals";

type DeliverySettingsDocument = DeliverySettings & { _id: string };

const schema = new Schema<DeliverySettingsDocument>({
  _id: { type: String, required: true },
  fee: { type: Number, required: true, min: 0 },
  freeShippingMinimum: { type: Number, default: null, min: 0 },
});

const StoreDeliverySettings = (models.StoreDeliverySettings as Model<DeliverySettingsDocument> | undefined)
  ?? model<DeliverySettingsDocument>("StoreDeliverySettings", schema);

const settingsId = "store-delivery";

export async function getDeliverySettings(): Promise<DeliverySettings> {
  await connectToDatabase();
  const settings = await StoreDeliverySettings.findById(settingsId).lean();
  if (!settings) return DEFAULT_DELIVERY_SETTINGS;
  return { fee: settings.fee, freeShippingMinimum: settings.freeShippingMinimum ?? null };
}

export async function saveDeliverySettings(settings: DeliverySettings) {
  await connectToDatabase();
  await StoreDeliverySettings.updateOne(
    { _id: settingsId },
    { $set: settings },
    { upsert: true, runValidators: true }
  );
}
