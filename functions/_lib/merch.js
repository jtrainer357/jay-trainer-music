// Merch catalog for checkout and fulfillment. src/_data/merch.json is the single source:
// the merch page, the Stripe line items and the Printful order all read it.
import merch from '../../src/_data/merch.json' with { type: 'json' };

const cents = (price) => Math.round(parseFloat(String(price).replace(/[^0-9.]/g, '')) * 100);

// Keyed by the cart's priceId (item.stripePrice).
export const CATALOG = Object.fromEntries(
  merch.map((item) => [item.stripePrice, { ...item, unitAmount: cents(item.price) }])
);

// Bella+Canvas 3001 front print area: 12 x 16 in at 150 dpi.
const AREA_WIDTH = 1800;
const AREA_HEIGHT = 2400;

// The Printful order line for a print-on-demand item, or null when the item isn't printed
// or the size/color isn't one we sell (the caller treats null as "cannot fulfill").
export const printfulItem = (item, { size, color } = {}, quantity = 1) => {
  const pf = item?.printful;
  if (!pf) return null;
  if (pf.variant) return { variant_id: pf.variant, quantity, files: [{ type: 'default', id: pf.file }] };

  const shirt = pf.colors[color];
  const sizeIndex = (item.sizes || []).indexOf(size);
  if (!shirt || sizeIndex < 0 || !shirt.variants[sizeIndex]) return null;

  return {
    variant_id: shirt.variants[sizeIndex],
    quantity,
    files: [{
      type: 'front',
      id: shirt.file,
      position: {
        area_width: AREA_WIDTH,
        area_height: AREA_HEIGHT,
        width: pf.width,
        height: pf.height,
        top: pf.top,
        left: Math.round((AREA_WIDTH - pf.width) / 2),
        limit_to_print_area: true,
      },
    }],
  };
};
