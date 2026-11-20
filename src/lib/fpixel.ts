export const FB_PIXEL_ID =
  process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "1487645619958330";

type FbqFunction = {
  (action: "init", pixelId: string): void;
  (action: "track", event: string, params?: Record<string, unknown>): void;
  (action: "trackCustom", event: string, params?: Record<string, unknown>): void;
};

declare global {
  interface Window {
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
}

export const pageview = () => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "PageView");
  }
};

export const event = (name: string, options: Record<string, unknown> = {}) => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", name, options);
  }
};

export const trackViewContent = ({
  id,
  name,
  price,
  currency = "PKR",
}: {
  id?: string;
  name: string;
  price: number;
  currency?: string;
}) => {
  event("ViewContent", {
    content_name: name,
    content_ids: id ? [id] : undefined,
    content_type: "product",
    value: price,
    currency,
  });
};

export const trackAddToCart = ({
  id,
  name,
  price,
  quantity = 1,
  currency = "PKR",
}: {
  id?: string;
  name: string;
  price: number;
  quantity?: number;
  currency?: string;
}) => {
  event("AddToCart", {
    content_name: name,
    content_ids: id ? [id] : undefined,
    content_type: "product",
    value: price * quantity,
    currency,
  });
};

export const trackInitiateCheckout = ({
  ids = [],
  numItems = 1,
  total,
  currency = "PKR",
}: {
  ids?: string[];
  numItems?: number;
  total: number;
  currency?: string;
}) => {
  event("InitiateCheckout", {
    content_ids: ids,
    content_type: "product",
    num_items: numItems,
    value: total,
    currency,
  });
};

export const trackPurchase = ({
  orderId,
  total,
  currency = "PKR",
  numItems = 1,
  contentIds = [],
}: {
  orderId?: string;
  total: number;
  currency?: string;
  numItems?: number;
  contentIds?: string[];
}) => {
  event("Purchase", {
    order_id: orderId,
    content_ids: contentIds,
    content_type: "product",
    num_items: numItems,
    value: total,
    currency,
  });
};

export const trackContact = (method = "WhatsApp") => {
  event("Contact", {
    contact_method: method,
  });
};
