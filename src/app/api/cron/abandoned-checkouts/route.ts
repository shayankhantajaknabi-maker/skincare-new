import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { AbandonedCheckout } from "@/models/AbandonedCheckout";
import { sendAbandonedCheckoutEmail } from "@/lib/order-emails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const due = await AbandonedCheckout.find({ status: "abandoned", recoveryEmailSentAt: null, lastUpdatedAt: { $lte: cutoff }, "customer.email": { $regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }, items: { $exists: true, $ne: [] } }).sort({ lastUpdatedAt: 1 }).limit(100).lean();
    let sent = 0;
    let failed = 0;
    for (const record of due) {
      // Recheck and reserve atomically so concurrent cron invocations cannot send duplicates.
      const reserved = await AbandonedCheckout.findOneAndUpdate({ _id: record._id, status: "abandoned", recoveryEmailSentAt: null, lastUpdatedAt: { $lte: cutoff } }, { $set: { recoveryEmailSentAt: new Date() } }, { new: true });
      if (!reserved) continue;
      try {
        await sendAbandonedCheckoutEmail({ _id: record._id, checkoutId: record.checkoutId, customer: record.customer, items: record.items, total: record.total });
        sent++;
      } catch (error) {
        await AbandonedCheckout.updateOne({ _id: record._id, recoveryEmailSentAt: reserved.recoveryEmailSentAt }, { $set: { recoveryEmailSentAt: null } });
        failed++;
        console.error("Abandoned checkout email error", error);
      }
    }
    return NextResponse.json({ success: true, due: due.length, sent, failed });
  } catch (error) {
    console.error("Abandoned checkout cron failed", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
