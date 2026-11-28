
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { AbandonedCheckout } from "@/models/AbandonedCheckout";

const schema = z.object({
  checkoutId: z.string().min(16).max(80),
  customer: z.object({
    name: z.string().max(100).default(""),
    phone: z.string().max(25).default(""),
    email: z.string().max(254).default(""),
    address: z.string().max(300).default(""),
    city: z.string().max(100).default(""),
    postalCode: z.string().max(20).default(""),
    notes: z.string().max(500).default(""),
  }),
  items: z.array(
    z.object({
      productId: z.string().max(40),
      name: z.string().max(160),
      slug: z.string().max(180),
      image: z.string().max(1000),
      price: z.number().nonnegative(),
      quantity: z.number().int().min(1).max(20),
    })
  ).max(50),
  promoCode: z.string().max(30).default(""),
  subtotal: z.number().nonnegative(),
  discountAmount: z.number().nonnegative(),
  deliveryFee: z.number().nonnegative(),
  total: z.number().nonnegative(),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());

    if (!parsed.success) {
      console.error("Validation error:", parsed.error.flatten());
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const data = parsed.data;
    const email = data.customer.email.trim().toLowerCase();

    if (
      !data.items.length ||
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json({ success: true, skipped: true });
    }

    await connectToDatabase();

    const now = new Date();

    await AbandonedCheckout.findOneAndUpdate(
      {
        checkoutId: data.checkoutId,
        status: { $ne: "recovered" },
      },
      {
        $set: {
          checkoutId: data.checkoutId,
          customer: {
            name: data.customer.name,
            phone: data.customer.phone,
            email,
            address: data.customer.address,
            city: data.customer.city,
            postalCode: data.customer.postalCode,
            notes: data.customer.notes,
          },
          items: data.items,
          promoCode: data.promoCode,
          subtotal: data.subtotal,
          discountAmount: data.discountAmount,
          deliveryFee: data.deliveryFee,
          total: data.total,
          lastUpdatedAt: now,
        },
        $setOnInsert: {
          startedAt: now,
          recoveryEmailSentAt: null,
          status: "abandoned",
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Abandoned checkout capture failed:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    if (
      typeof body.checkoutId !== "string" ||
      body.checkoutId.length < 16 ||
      typeof body.orderNumber !== "string"
    ) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    await connectToDatabase();

    await AbandonedCheckout.updateOne(
      { checkoutId: body.checkoutId },
      {
        $set: {
          status: "recovered",
          recoveredOrderNumber: body.orderNumber,
        },
      }
    );

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Abandoned checkout recovery failed:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
