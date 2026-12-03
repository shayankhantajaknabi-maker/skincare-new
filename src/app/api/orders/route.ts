import { NextResponse } from "next/server";
import { type ClientSession } from "mongoose";
import { z } from "zod";
import { getDeliverySettings } from "@/lib/delivery-settings";
import { calculateOrderTotals, type DeliverySettings, type OrderQuote } from "@/lib/order-totals";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { PromoCode } from "@/models/PromoCode";
import { sendOrderPlacedEmail } from "@/lib/order-emails";

const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().min(2).max(100),
    phone: z.string().min(8).max(25),
    email: z
      .string()
      .email()
      .optional()
      .or(z.literal("")),
    address: z.string().min(5).max(300),
    city: z.string().min(2).max(100),
    postalCode: z
      .string()
      .max(20)
      .optional()
      .or(z.literal("")),
    notes: z
      .string()
      .max(500)
      .optional()
      .or(z.literal("")),
  }),

  promoCode: z
    .string()
    .max(30)
    .optional()
    .or(z.literal("")),

  quotedDeliveryFee: z.number().nonnegative().optional(),

  items: z
    .array(
      z.object({
        productId: z.string().length(24),
        quantity: z.coerce
          .number()
          .int()
          .min(1)
          .max(20),
        packSize: z.coerce
          .number()
          .int()
          .min(1)
          .max(3)
          .optional(),
      })
    )
    .min(1),
});

class DeliveryQuoteChanged extends Error {
  constructor(readonly settings: DeliverySettings, readonly quote: OrderQuote) {
    super("Shipping has changed. Review the updated total and place your order again.");
  }
}

type CreatedOrder = {
  orderNumber: string;
  total: number;
  status: string;
  customerName: string;
  customerEmail: string;
  items: {
    name: string;
    price: number;
    quantity: number;
  }[];
};

function createOrderNumber() {
  const time = Date.now()
    .toString()
    .slice(-8);

  const random = Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase();

  return `ORI-${time}-${random}`;
}

export async function POST(
  request: Request
) {
  let session: ClientSession | null =
    null;

  try {
    const body = await request.json();

    const parsed =
      checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide valid checkout information.",
        },
        {
          status: 400,
        }
      );
    }

    const deliverySettings = await getDeliverySettings();

    session =
      await Product.startSession();

    let createdOrder:
      | CreatedOrder
      | null = null;

    await session.withTransaction(
      async () => {
        const orderItems: {
          productId: string;
          name: string;
          price: number;
          quantity: number;
          image: string;
        }[] = [];

        let subtotal = 0;

        for (const item of parsed.data
          .items) {
          const product =
            await Product.findOne({
              _id: item.productId,
              isActive: true,
            }).session(session);

          if (!product) {
            throw new Error(
              "One of the products is no longer available."
            );
          }

          const requestedPackSize =
            item.packSize &&
            (item.packSize === 2 ||
              item.packSize === 3)
              ? item.packSize
              : 1;

          const matchedPack =
            requestedPackSize > 1 &&
            Array.isArray(
              product.packOptions
            )
              ? product.packOptions.find(
                  (opt: {
                    packSize: number;
                    enabled?: boolean;
                    price?: number;
                    label?: string;
                    image?: string;
                  }) =>
                    opt.packSize ===
                      requestedPackSize &&
                    opt.enabled
                )
              : null;

          if (
            requestedPackSize > 1 &&
            !matchedPack
          ) {
            throw new Error(
              `${product.name} (${requestedPackSize}-bottle pack) is no longer available.`
            );
          }

          const stockNeeded =
            matchedPack
              ? item.quantity *
                requestedPackSize
              : item.quantity;

          if (
            product.stock <
            stockNeeded
          ) {
            throw new Error(
              `${product.name} does not have enough stock.`
            );
          }

          product.stock -=
            stockNeeded;

          await product.save({
            session,
          });

          const unitPrice =
            matchedPack
              ? Number(
                  matchedPack.price || 0
                )
              : product.price;

          const itemLabel = matchedPack
            ? `${product.name} (${
                matchedPack.label?.trim() ||
                `${requestedPackSize} Bottles`
              })`
            : product.name;

          const itemImage =
            matchedPack?.image?.trim() ||
            product.images?.[0] ||
            "";

          subtotal +=
            unitPrice *
            item.quantity;

          orderItems.push({
            productId:
              product._id.toString(),

            name: itemLabel,

            price: unitPrice,

            quantity:
              item.quantity,

            image: itemImage,
          });
        }

        const promoCode = (
          parsed.data.promoCode ?? ""
        )
          .trim()
          .toUpperCase();

        let discountPercent = 0;

        if (promoCode) {
          const promo =
            await PromoCode.findOne({
              code: promoCode,
              isActive: true,
            }).session(session);

          if (!promo) {
            throw new Error(
              "This promo code is invalid or inactive."
            );
          }

          if (
            promo.expiresAt &&
            new Date(
              promo.expiresAt
            ) < new Date()
          ) {
            throw new Error(
              "This promo code has expired."
            );
          }

          if (
            subtotal <
            promo.minimumOrderAmount
          ) {
            throw new Error(
              `This promo code requires a minimum order of Rs. ${promo.minimumOrderAmount.toLocaleString()}.`
            );
          }

          discountPercent = promo.discountPercent;
        }

        const quote = calculateOrderTotals(subtotal, discountPercent, deliverySettings);
        const { discountAmount, deliveryFee, grandTotal: total } = quote;

        if (parsed.data.quotedDeliveryFee !== undefined && parsed.data.quotedDeliveryFee !== deliveryFee) {
          throw new DeliveryQuoteChanged(deliverySettings, quote);
        }

        const orders =
          await Order.create(
            [
              {
                orderNumber:
                  createOrderNumber(),

                customer:
                  parsed.data.customer,

                items:
                  orderItems,

                subtotal,

                promoCode,

                discountAmount,

                deliveryFee,

                total,

                paymentMethod:
                  "cod",

                paymentStatus:
                  "pending",

                status:
                  "pending",
              },
            ],
            {
              session,
            }
          );

        const savedOrder =
          orders[0];

        createdOrder = {
          orderNumber:
            savedOrder.orderNumber,

          total:
            savedOrder.total,

          status:
            savedOrder.status,

          customerName:
            parsed.data.customer
              .name,

          customerEmail:
            parsed.data.customer
              .email || "",

          items:
            orderItems.map(
              (item) => ({
                name: item.name,
                price: item.price,
                quantity:
                  item.quantity,
              })
            ),
        };
      }
    );

    if (!createdOrder) {
      throw new Error(
        "Order could not be created."
      );
    }

    const finalOrder =
      createdOrder as CreatedOrder;

    /*
      IMPORTANT:
      Email failure must NOT cancel
      a successfully created order.
    */

    if (
      finalOrder.customerEmail
    ) {
      try {
        await sendOrderPlacedEmail({
          orderNumber:
            finalOrder.orderNumber,

          customerName:
            finalOrder.customerName,

          customerEmail:
            finalOrder.customerEmail,

          total:
            finalOrder.total,

          items:
            finalOrder.items,
        });
      } catch (emailError) {
        console.error(
          "Order confirmation email failed:",
          emailError
        );
      }
    }

    return NextResponse.json(
      {
        success: true,

        message:
          "Order placed successfully.",

        order: {
          orderNumber:
            finalOrder.orderNumber,

          total:
            finalOrder.total,

          status:
            finalOrder.status,
        },
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    if (error instanceof DeliveryQuoteChanged) {
      return NextResponse.json(
        { success: false, message: error.message, deliverySettings: error.settings, quote: error.quote },
        { status: 409 }
      );
    }
    console.error(error);

    return NextResponse.json(
      {
        success: false,

        message:
          error instanceof Error
            ? error.message
            : "Unable to place order. Please try again.",
      },
      {
        status: 400,
      }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}