let stripePromise;

export function loadStripeJs() {
  if (stripePromise) return stripePromise;

  stripePromise = new Promise((resolve, reject) => {
    if (window.Stripe) {
      resolve(window.Stripe);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://js.stripe.com/v3/";
    script.async = true;
    script.onload = () => resolve(window.Stripe);
    script.onerror = () => reject(new Error("Unable to load Stripe.js"));
    document.head.appendChild(script);
  });

  return stripePromise;
}

export async function createStripeCardElement() {
  const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  if (!publishableKey) {
    throw new Error("Stripe is not configured. Set VITE_STRIPE_PUBLISHABLE_KEY in the frontend environment.");
  }

  const Stripe = await loadStripeJs();
  const stripe = Stripe(publishableKey);
  const elements = stripe.elements();
  const card = elements.create("card", {
    style: {
      base: {
        fontSize: "16px",
        color: "#1f2a27",
        fontFamily: "inherit",
        "::placeholder": { color: "#87938f" },
      },
    },
  });

  return { stripe, elements, card };
}
