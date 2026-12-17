// Creates a Stripe Checkout Session for ONE Vita di Lusso product.
// Same pattern as The Crystal Camellia. Env var required in Vercel project
// settings: STRIPE_SECRET_KEY (WunderBar EuroShop Stripe account key).
const Stripe = require("stripe");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    res.status(500).json({ error: "Checkout is not configured yet." });
    return;
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  const name = String((body && body.name) || "").slice(0, 200);
  const priceCents = Math.round(Number(body && body.price_cents));
  const sku = String((body && body.sku) || "").slice(0, 80);
  if (!name || !priceCents || priceCents < 50 || priceCents > 1000000) {
    res.status(400).json({ error: "Bad product." });
    return;
  }
  const origin = (req.headers.origin || "https://vita-di-lusso.vercel.app").replace(/\/$/, "");
  try {
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: origin + "/?paid=1",
      cancel_url: origin + "/?cancelled=1",
      shipping_address_collection: { allowed_countries: ["US"] },
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name, metadata: sku ? { sku } : {} },
            unit_amount: priceCents,
          },
          quantity: 1,
        },
      ],
    });
    res.status(200).json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: "Checkout failed. Please try again." });
  }
};
