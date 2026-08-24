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

  const [user, setUser] = useState(null);
  const [shippingRates, setShippingRates] = useState([]);

  const [form, setForm] = useState({
    paymentMethod: "cash",
    shippingPhone: "",
    shippingGovernorate: "",
    shippingCity: "",
    shippingAddressLine: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [stripeReady, setStripeReady] = useState(false);

  const stripeRef = useRef(null);

  const cardNumberRef = useRef(null);
  const cardExpiryRef = useRef(null);
  const cardCvcRef = useRef(null);

  const cardNumberMountRef = useRef(null);
  const cardExpiryMountRef = useRef(null);
  const cardCvcMountRef = useRef(null);

  /*
   * Get current logged-in user's data.
   *
   * The name displayed in checkout comes from the database.
   * The user cannot edit it and it is NOT sent in checkoutData.
   */
  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => {
        setUser(res?.data ?? res);
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  /*
   * Get shipping rates.
   */
  useEffect(() => {
    api
      .get("/shipping", { requiresAuth: false })
      .then((res) => {
        setShippingRates(unwrapList(res));
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  /*
   * Initialize Stripe Card Elements
   * only when Card payment is selected.
   */
  useEffect(() => {
    let mounted = true;

    if (
      form.paymentMethod !== "card" ||
      !cardNumberMountRef.current ||
      !cardExpiryMountRef.current ||
      !cardCvcMountRef.current
    ) {
      setStripeReady(false);
      return undefined;
    }

    let cardNumber;
    let cardExpiry;
    let cardCvc;

    createStripeCardElement()
      .then(
        ({
          stripe,
          cardNumber: stripeCardNumber,
          cardExpiry: stripeCardExpiry,
          cardCvc: stripeCardCvc,
        }) => {
          if (
            !mounted ||
            !cardNumberMountRef.current ||
            !cardExpiryMountRef.current ||
            !cardCvcMountRef.current
          ) {
            stripeCardNumber.destroy();
            stripeCardExpiry.destroy();
            stripeCardCvc.destroy();
            return;
          }

          stripeRef.current = stripe;

          cardNumberRef.current = stripeCardNumber;
          cardExpiryRef.current = stripeCardExpiry;
          cardCvcRef.current = stripeCardCvc;

          cardNumber = stripeCardNumber;
          cardExpiry = stripeCardExpiry;
          cardCvc = stripeCardCvc;

          stripeCardNumber.mount(cardNumberMountRef.current);
          stripeCardExpiry.mount(cardExpiryMountRef.current);
          stripeCardCvc.mount(cardCvcMountRef.current);

          setStripeReady(true);
        },
      )
      .catch((err) => {
        if (mounted) {
          setStripeReady(false);
          setError(err.message);
        }
      });

    return () => {
      mounted = false;

      if (cardNumber) {
        cardNumber.destroy();
      }

      if (cardExpiry) {
        cardExpiry.destroy();
      }

      if (cardCvc) {
        cardCvc.destroy();
      }

      stripeRef.current = null;

      cardNumberRef.current = null;
      cardExpiryRef.current = null;
      cardCvcRef.current = null;

      setStripeReady(false);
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

    if (!user) {
      setError(t("Unable to load your account information."));
      return;
    }

    if (!selectedRate) {
      setError(t("Please select an available shipping governorate."));
      return;
    }

    if (
      form.paymentMethod === "card" &&
      (!stripeRef.current || !cardNumberRef.current)
    ) {
      setError(t("Stripe is not ready."));
      return;
    }

    setSubmitting(true);

    try {
      /*
       * The name is intentionally NOT included here.
       *
       * Backend gets the user from req.user.id
       * and retrieves the real name from the database.
       */
      const checkoutData = {
        paymentMethod: form.paymentMethod,
        shippingPhone: form.shippingPhone,
        shippingGovernorate: form.shippingGovernorate,
        shippingCity: form.shippingCity,
        shippingAddressLine: form.shippingAddressLine,
      };

      const res = await api.post("/checkout", checkoutData);

      const data = res?.data ?? res;

      /*
       * CASH
       *
       * Backend creates the order immediately with:
       *
       * order_status = pending
       * payment_status = pending
       *
       * Stock is decreased inside the backend transaction.
       */
      if (form.paymentMethod === "cash") {
        await refreshCart().catch(() => {});

        navigate(`/orders/${data.id}`, {
          state: {
            justPlaced: true,
          },
        });

        return;
      }

      /*
       * CARD
       *
       * Backend returns a Stripe client secret.
       */
      if (!data.clientSecret) {
        throw new Error(
          t("The backend did not return a Stripe client secret."),
        );
      }

      // const result = await stripeRef.current.confirmCardPayment(
      // 	data.clientSecret,
      // 	{
      // 		payment_method: {
      // 			card: cardNumberRef.current,

      // 			billing_details: {
      // 				name: `${user.firstName} ${user.lastName}`,
      // 				phone: form.shippingPhone,
      // 				email: user.email,
      // 			},
      // 		},
      // 	},
      // );

      // /*
      //  * Payment failed.
      //  *
      //  * No order is created.
      //  * No stock is decreased.
      //  * Cart remains untouched.
      //  */
      // if (result.error) {
      // 	throw new Error(result.error.message || t("Card payment failed."));
      // }
      //
      //
      const result = await stripeRef.current.confirmCardPayment(
        data.clientSecret,
        {
          payment_method: {
            card: cardNumberRef.current,
            billing_details: {
              name: `${user.firstName} ${user.lastName}`,
              phone: form.shippingPhone,
              email: user.email,
            },
          },
        },
      );

      if (result.error) {
        throw new Error(result.error.message || t("Card payment failed."));
      }

      if (result.paymentIntent?.status !== "succeeded") {
        throw new Error(t("Payment was not completed successfully."));
      }


      /*
       * Payment succeeded.
       *
       * Stripe webhook creates the order with:
       *
       * order_status = pending
       * payment_status = paid
       *
       * The webhook also decreases the stock
       * inside the same database transaction.
       *
       * The Admin will review the order later.
       */
      await refreshCart().catch((error) => {
        console.error(error);
      });

      navigate("/orders", {
        state: {
          justPlaced: true,
          orderPending: true,
        },
      });
    } catch (err) {
      setError(err.message);
      console.log(err)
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
                value={user ? `${user.firstName} ${user.lastName}` : ""}
                readOnly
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
                onChange={(e) => update("shippingGovernorate", e.target.value)}
              >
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
              }`}
            >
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
              }`}
            >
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

              <div className="stripe-card-fields">
                <div
                  ref={cardNumberMountRef}
                  className="stripe-card-element stripe-card-number"
                />

                <div
                  ref={cardExpiryMountRef}
                  className="stripe-card-element stripe-card-expiry"
                />

                <div
                  ref={cardCvcMountRef}
                  className="stripe-card-element stripe-card-cvc"
                />
              </div>

              {!stripeReady && (
                <small className="auth-sub">
                  {t("Enter your card details to continue.")}
                </small>
              )}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={
              submitting ||
              !user ||
              (form.paymentMethod === "card" && !stripeReady)
            }
          >
            {submitting ? t("جاري تأكيد الطلب...") : t("Place order")}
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
