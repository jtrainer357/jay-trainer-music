const PUBLIC_SITE_URL = "https://jaytrainermusic.com";

import { CATALOG as PRODUCT_CATALOG, printfulItem } from "../_lib/merch.js";

// The pre-Printful poster and shirt. Old carts may still hold them; refuse rather than sell
// something nobody will print.
const RETIRED_PRICE_IDS = new Set(["price_1TbO6UEOkdyXiRRF5ltDX7zV", "price_1TbO6VEOkdyXiRRFLlIK8ABn"]);

const SHIPPING_CENTS = 599;
const FREE_SHIPPING_FROM_CENTS = 5000;

const PHYSICAL_PRICE_IDS = new Set(
  Object.entries(PRODUCT_CATALOG)
    .filter(([, item]) => item.type === "physical")
    .map(([priceId]) => priceId)
);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const resolveImageUrl = (image) => {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return `${PUBLIC_SITE_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getOptionSummary = (options = {}) =>
  Object.entries(options)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key[0].toUpperCase()}${key.slice(1)}: ${value}`)
    .join(" / ");

const appendParam = (params, key, value) => {
  if (value !== undefined && value !== null && value !== "") {
    params.append(key, String(value));
  }
};

const MAX_QTY = 10; // matches MAX_QTY in src/js/cart.js

// Whole number from 1 to MAX_QTY; a download (album or discography) is always 1.
const cleanQuantity = (item) => {
  if (item.type === "music" || PRODUCT_CATALOG[item.priceId]?.type === "digital") return 1;
  const n = Math.floor(Number(item.quantity));
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), MAX_QTY) : 1;
};

// Only same-site paths like /music/the-waking-hours/ are accepted as the cancel destination.
const cleanReturnPath = (path) =>
  typeof path === "string" && /^\/[\w\-\/]*$/.test(path) && !path.startsWith("//") ? path : "/music/";

const appendLineItem = (params, item, index) => {
  const catalogItem = PRODUCT_CATALOG[item.priceId];
  const optionSummary = getOptionSummary(item.options);
  const quantity = cleanQuantity(item);

  appendParam(params, `line_items[${index}][quantity]`, quantity);

  if (!catalogItem) {
    appendParam(params, `line_items[${index}][price]`, item.priceId);
    return;
  }

  const productName = optionSummary
    ? `${catalogItem.name} (${optionSummary})`
    : catalogItem.name;
  const imageUrl = resolveImageUrl(catalogItem.image);

  appendParam(params, `line_items[${index}][price_data][currency]`, "usd");
  appendParam(params, `line_items[${index}][price_data][unit_amount]`, catalogItem.unitAmount);
  appendParam(params, `line_items[${index}][price_data][product_data][name]`, productName);
  appendParam(params, `line_items[${index}][price_data][product_data][metadata][source_price_id]`, item.priceId);
  appendParam(params, `line_items[${index}][price_data][product_data][metadata][type]`, catalogItem.type);
  appendParam(params, `line_items[${index}][metadata][source_price_id]`, item.priceId);

  if (optionSummary) {
    appendParam(params, `line_items[${index}][price_data][product_data][description]`, optionSummary);
    appendParam(params, `line_items[${index}][metadata][options]`, optionSummary);
  }

  if (imageUrl) {
    appendParam(params, `line_items[${index}][price_data][product_data][images][0]`, imageUrl);
  }
};

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) {
    console.error("Missing Stripe configuration");
    return json({ error: "Checkout service not configured" }, 500);
  }

  try {
    const { items, returnPath } = await request.json();

    if (!Array.isArray(items) || !items.length || items.length > 20) {
      return json({ error: "No items provided" }, 400);
    }

    const invalidItem = items.find(
      (item) =>
        typeof item.priceId !== "string" ||
        RETIRED_PRICE_IDS.has(item.priceId) ||
        !(PRODUCT_CATALOG[item.priceId] || item.priceId.startsWith("price_"))
    );
    if (invalidItem) {
      return json({ error: "Invalid item price" }, 400);
    }

    // Printed merch must name a size and color we actually stock, or Printful can't make it.
    const unprintable = items.find(
      (item) => PRODUCT_CATALOG[item.priceId]?.printful && !printfulItem(PRODUCT_CATALOG[item.priceId], item.options)
    );
    if (unprintable) {
      return json({ error: "Pick a size and color for every shirt" }, 400);
    }

    const params = new URLSearchParams();
    appendParam(params, "mode", "payment");
    appendParam(params, "success_url", `${PUBLIC_SITE_URL}/cart/success/?session_id={CHECKOUT_SESSION_ID}`);
    appendParam(params, "cancel_url", `${PUBLIC_SITE_URL}${cleanReturnPath(returnPath)}?cart=open`);
    // The Stripe account is shared with Jay Trainer Design, so the music store brands each session itself.
    appendParam(params, "branding_settings[display_name]", "Jay Trainer Music");
    appendParam(params, "branding_settings[icon][type]", "url");
    appendParam(params, "branding_settings[icon][url]", `${PUBLIC_SITE_URL}/assets/images/apple-touch-icon.png`);
    appendParam(params, "branding_settings[button_color]", "#7c98b3");
    appendParam(params, "branding_settings[border_style]", "pill");
    appendParam(params, "branding_settings[background_color]", "#f5f0e8");
    appendParam(params, "branding_settings[font_family]", "inter");
    appendParam(params, "payment_intent_data[statement_descriptor_suffix]", "MUSIC");
    appendParam(params, "allow_promotion_codes", "true");
    appendParam(params, "metadata[source]", "jay-trainer-website");
    appendParam(
      params,
      "metadata[formats]",
      items.map((item) => `${item.priceId}:${item.format || "mp3"}`).join(",")
    );
    appendParam(
      params,
      "metadata[options]",
      items
        .filter((item) => item.options && Object.keys(item.options).length)
        .map((item) => {
          const options = Object.entries(item.options)
            .map(([key, value]) => `${key}=${value}`)
            .join("|");
          return `${item.name || item.priceId}:${options}:qty=${cleanQuantity(item)}`;
        })
        .join(",")
    );

    items.forEach((item, index) => appendLineItem(params, item, index));

    // What the webhook sends to Printful, one key per printed line: priceId|color|size|qty.
    items.forEach((item, index) => {
      if (!PRODUCT_CATALOG[item.priceId]?.printful) return;
      const { color = "", size = "" } = item.options || {};
      appendParam(params, `metadata[pf_${index}]`, [item.priceId, color, size, cleanQuantity(item)].join("|"));
    });

    const hasPhysicalItems = items.some(
      (item) => item.type === "physical" || PHYSICAL_PRICE_IDS.has(item.priceId)
    );

    if (hasPhysicalItems) {
      appendParam(params, "shipping_address_collection[allowed_countries][0]", "US");
      appendParam(params, "phone_number_collection[enabled]", "true");

      const merchCents = items.reduce(
        (sum, item) =>
          PHYSICAL_PRICE_IDS.has(item.priceId) ? sum + PRODUCT_CATALOG[item.priceId].unitAmount * cleanQuantity(item) : sum,
        0
      );
      const free = merchCents >= FREE_SHIPPING_FROM_CENTS;
      const rate = "shipping_options[0][shipping_rate_data]";
      appendParam(params, `${rate}[type]`, "fixed_amount");
      appendParam(params, `${rate}[fixed_amount][amount]`, free ? 0 : SHIPPING_CENTS);
      appendParam(params, `${rate}[fixed_amount][currency]`, "usd");
      appendParam(params, `${rate}[display_name]`, free ? "Free shipping (orders over $50)" : "Standard shipping");
      appendParam(params, `${rate}[delivery_estimate][minimum][unit]`, "business_day");
      appendParam(params, `${rate}[delivery_estimate][minimum][value]`, 5);
      appendParam(params, `${rate}[delivery_estimate][maximum][unit]`, "business_day");
      appendParam(params, `${rate}[delivery_estimate][maximum][value]`, 12);
    }

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Stripe checkout error:", data.error?.message || response.status);
      return json({ error: "Failed to create checkout session" }, 500);
    }

    return json({ url: data.url });
  } catch (err) {
    console.error("Stripe checkout error:", err.message);
    return json({ error: "Failed to create checkout session" }, 500);
  }
}

export function onRequest() {
  return json({ error: "Method not allowed" }, 405);
}
