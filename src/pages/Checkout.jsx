import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { unwrapList } from "../lib/normalize";
import { createStripeCardElement } from "../lib/stripe";

function formatPrice(price) {
	return Number(price).toLocaleString("en-EG", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

export default function Checkout() {
	const { t } = useLanguage();
	const { items, subtotal, refreshCart } = useCart();
	const navigate = useNavigate();

	const [shippingRates, setShippingRates] = useState([]);
	const [form, setForm] = useState({
		paymentMethod: "cash",
		shippingName: "",
		shippingPhone: "",
		shippingGovernorate: "",
		shippingCity: "",
		shippingAddressLine: "",
	});
	const [error, setError] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [stripeReady, setStripeReady] = useState(false);
	const stripeRef = useRef(null);
	const cardRef = useRef(null);
	const cardMountRef = useRef(null);

	useEffect(() => {
		api
			.get("/shipping", { requiresAuth: false })
			.then((res) => setShippingRates(unwrapList(res)))
			.catch((err) => setError(err.message));
	}, []);

	useEffect(() => {
		let mounted = true;

		if (form.paymentMethod !== "card" || !cardMountRef.current) {
			setStripeReady(false);
			return undefined;
		}

		let card;

		createStripeCardElement()
			.then(({ stripe, card: stripeCard }) => {
				if (!mounted || !cardMountRef.current) {
					stripeCard.destroy();
					return;
				}

				stripeRef.current = stripe;
				cardRef.current = stripeCard;
				card = stripeCard;

				stripeCard.mount(cardMountRef.current);
				setStripeReady(true);
			})
			.catch((err) => {
				if (mounted) {
					setStripeReady(false);
					setError(err.message);
				}
			});

		return () => {
			mounted = false;

			if (card) {
				card.destroy();
			}

			stripeRef.current = null;
			cardRef.current = null;
		};
	}, [form.paymentMethod]);

	const selectedRate = shippingRates.find(
		(rate) => rate.governorateName === form.shippingGovernorate,
	);

	const shippingFee = selectedRate ? Number(selectedRate.shippingFee) : 0;
	const total = subtotal + shippingFee;

	function update(field, value) {
		setForm((current) => ({
			...current,
			[field]: value,
		}));
	}

	async function handleSubmit(e) {
		e.preventDefault();
		setError("");

		if (!selectedRate) {
			setError(t("Please select an available shipping governorate."));
			return;
		}

		if (form.paymentMethod === "card" && !stripeRef.current) {
			setError(t("Stripe is not ready."));
			return;
		}

		setSubmitting(true);

		try {
			const res = await api.post("/checkout", form);
			const order = res?.data ?? res;

			if (form.paymentMethod === "card") {
				if (!order.clientSecret) {
					throw new Error("The backend did not return a Stripe client secret.");
				}

				const result = await stripeRef.current.confirmCardPayment(
					order.clientSecret,
					{
						payment_method: {
							card: cardRef.current,
							billing_details: {
								name: form.shippingName,
								phone: form.shippingPhone,
							},
						},
					},
				);

				if (result.error) {
					throw new Error(result.error.message || "Card payment failed.");
				}
			}

			await refreshCart().catch(() => {});

			navigate(`/orders/${order.id}`, {
				state: { justPlaced: true },
			});
		} catch (err) {
			setError(err.message);
		} finally {
			setSubmitting(false);
		}
	}

	if (items.length === 0) {
		return (
			<div className="page container">
				<div className="empty-state">
					<h3>{t("Your cart is empty")}</h3>

					<p>{t("You cannot checkout without products in your cart.")}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="page container">
			<h1 className="page-title">{t("Place Order")}</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="checkout-layout">
				<form className="card card-pad" onSubmit={handleSubmit}>
					<h3>{t("Shipping information")}</h3>

					<div className="form-row">
						<div className="field">
							<label htmlFor="shippingName">{t("Full name")}</label>

							<input
								id="shippingName"
								required
								value={form.shippingName}
								onChange={(e) => update("shippingName", e.target.value)}
							/>
						</div>

						<div className="field">
							<label htmlFor="shippingPhone">{t("Phone Number")}</label>

							<input
								id="shippingPhone"
								required
								inputMode="tel"
								placeholder="01xxxxxxxxx"
								value={form.shippingPhone}
								onChange={(e) => update("shippingPhone", e.target.value)}
							/>
						</div>
					</div>

					<div className="form-row">
						<div className="field">
							<label htmlFor="shippingGovernorate">{t("Governorate")}</label>

							<select
								id="shippingGovernorate"
								required
								value={form.shippingGovernorate}
								onChange={(e) => update("shippingGovernorate", e.target.value)}>
								<option value="">{t("Choose governorate")}</option>

								{shippingRates.map((rate) => (
									<option key={rate.id} value={rate.governorateName}>
										{rate.governorateName} — {formatPrice(rate.shippingFee)} EGP
									</option>
								))}
							</select>
						</div>

						<div className="field">
							<label htmlFor="shippingCity">{t("City")}</label>

							<input
								id="shippingCity"
								required
								value={form.shippingCity}
								onChange={(e) => update("shippingCity", e.target.value)}
							/>
						</div>
					</div>

					<div className="field">
						<label htmlFor="shippingAddressLine">{t("Detailed Address")}</label>

						<textarea
							id="shippingAddressLine"
							required
							rows={3}
							value={form.shippingAddressLine}
							onChange={(e) => update("shippingAddressLine", e.target.value)}
						/>
					</div>

					<h3>{t("Payment method")}</h3>

					<div className="payment-options">
						<label
							className={`payment-option ${
								form.paymentMethod === "cash" ? "payment-option-active" : ""
							}`}>
							<input
								type="radio"
								name="paymentMethod"
								value="cash"
								checked={form.paymentMethod === "cash"}
								onChange={(e) => update("paymentMethod", e.target.value)}
							/>

							{t("Cash on delivery")}
						</label>

						<label
							className={`payment-option ${
								form.paymentMethod === "card" ? "payment-option-active" : ""
							}`}>
							<input
								type="radio"
								name="paymentMethod"
								value="card"
								checked={form.paymentMethod === "card"}
								onChange={(e) => update("paymentMethod", e.target.value)}
							/>

							{t("Card payment")}
						</label>
					</div>

					{form.paymentMethod === "card" && (
						<div className="field stripe-card-field">
							<label>{t("Card details")}</label>

							<div ref={cardMountRef} className="stripe-card-element" />

							{!stripeReady && (
								<small className="auth-sub">
									{t("Enter your card details to continue.")}
								</small>
							)}
						</div>
					)}

					<button
						className="btn btn-primary btn-block"
						disabled={
							submitting || (form.paymentMethod === "card" && !stripeReady)
						}>
						{submitting ? t("Placing order...") : t("Place order")}
					</button>
				</form>

				<div className="cart-summary card card-pad">
					<h3>{t("Order summary")}</h3>

					{items.map((item) => (
						<div className="cart-summary-row" key={item.productId}>
							<span>
								{item.name} × {item.quantity}
							</span>

							<span>{formatPrice(item.subtotal)} EGP</span>
						</div>
					))}

					<hr />

					<div className="cart-summary-row">
						<span>{t("Subtotal")}</span>

						<span>{formatPrice(subtotal)} EGP</span>
					</div>

					<div className="cart-summary-row">
						<span>{t("Shipping")}</span>

						<span>
							{selectedRate ? `${formatPrice(shippingFee)} EGP` : "—"}
						</span>
					</div>

					<div className="cart-summary-row cart-summary-total">
						<span>{t("Total")}</span>

						<span>{formatPrice(total)} EGP</span>
					</div>
				</div>
			</div>
		</div>
	);
}
