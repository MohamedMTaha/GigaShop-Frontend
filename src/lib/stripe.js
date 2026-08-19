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
		throw new Error(
			"Stripe is not configured. Set VITE_STRIPE_PUBLISHABLE_KEY in the frontend environment.",
		);
	}

	const Stripe = await loadStripeJs();
	const stripe = Stripe(publishableKey);
	const elements = stripe.elements();

	/*
	 * Stripe Elements are rendered inside an iframe,
	 * so their text color must be configured here.
	 *
	 * Light mode:
	 * dark card numbers on a white background.
	 *
	 * Dark mode:
	 * white card numbers on a dark background.
	 */
	const isDark = document.documentElement.classList.contains("dark");

	const stripeStyle = {
		base: {
			fontSize: "16px",
			color: isDark ? "#ffffff" : "#282e2c",
			fontFamily: "inherit",
			"::placeholder": {
				color: isDark ? "#adb5b1" : "#737a77",
			},
		},
	};

	const cardNumber = elements.create("cardNumber", {
		style: stripeStyle,
	});

	const cardExpiry = elements.create("cardExpiry", {
		style: stripeStyle,
	});

	const cardCvc = elements.create("cardCvc", {
		style: stripeStyle,
	});

	return {
		stripe,
		elements,
		cardNumber,
		cardExpiry,
		cardCvc,
	};
}
