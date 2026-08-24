import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../lib/api";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { unwrapList } from "../lib/normalize";
import { createStripeCardElement } from "../lib/stripe";

function formatPrice(price, language) {
  return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export default function Checkout() {
  const { t, language } = useLanguage();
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
      setError(t("checkout.unableToLoadAccount"));
      return;
    }

    if (!selectedRate) {
      setError(t("checkout.selectAvailableGovernorate"));
      return;
    }

    if (
      form.paymentMethod === "card" &&
      (!stripeRef.current || !cardNumberRef.current)
    ) {
      setError(t("checkout.stripeNotReady"));
      return;
    }

    setSubmitting(true);

    try {
      const checkoutData = {
        paymentMethod: form.paymentMethod,
        shippingPhone: form.shippingPhone,
        shippingGovernorate: form.shippingGovernorate,
        shippingCity: form.shippingCity,
        shippingAddressLine: form.shippingAddressLine,
      };

      const res = await api.post("/checkout", checkoutData);
      const data = res?.data ?? res;

      if (form.paymentMethod === "cash") {
        await refreshCart().catch(() => {});

        navigate(`/orders/${data.id}`, {
          state: {
            justPlaced: true,
          },
        });

        return;
      }

      if (!data.clientSecret) {
        throw new Error(
          t("checkout.noClientSecret"),
        );
      }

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
        throw new Error(result.error.message || t("checkout.cardPaymentFailed"));
      }

      if (result.paymentIntent?.status !== "succeeded") {
        throw new Error(t("checkout.paymentNotCompleted"));
      }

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
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="page container">
        <div className="empty-state">
          <h3>{t("cart.emptyCartTitle")}</h3>

          <p>{t("checkout.emptyCartError")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1 className="page-title">{t("checkout.title")}</h1>

      {error && <div className="banner banner-error">{error}</div>}

      <div className="checkout-layout">
        <form className="card card-pad" onSubmit={handleSubmit}>
          <h3>{t("checkout.shippingInfo")}</h3>

          <div className="form-row">
            <div className="field">
              <label htmlFor="shippingName">{t("checkout.fullName")}</label>

              <input
                id="shippingName"
                value={user ? `${user.firstName} ${user.lastName}` : ""}
                readOnly
              />
            </div>

            <div className="field">
              <label htmlFor="shippingPhone">{t("checkout.phoneNumber")}</label>

              <input
                id="shippingPhone"
                required
                inputMode="tel"
                placeholder={t("checkout.phonePlaceholder")}
                value={form.shippingPhone}
                onChange={(e) => update("shippingPhone", e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="shippingGovernorate">{t("checkout.governorate")}</label>

              <select
                id="shippingGovernorate"
                required
                value={form.shippingGovernorate}
                onChange={(e) => update("shippingGovernorate", e.target.value)}
              >
                <option value="">{t("checkout.chooseGovernorate")}</option>

                {shippingRates.map((rate) => (
                  <option key={rate.id} value={rate.governorateName}>
                    {rate.governorateName} — {formatPrice(rate.shippingFee, language)} {t("common.currency")}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="shippingCity">{t("checkout.city")}</label>

              <input
                id="shippingCity"
                required
                value={form.shippingCity}
                onChange={(e) => update("shippingCity", e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="shippingAddressLine">{t("checkout.detailedAddress")}</label>

            <textarea
              id="shippingAddressLine"
              required
              rows={3}
              value={form.shippingAddressLine}
              onChange={(e) => update("shippingAddressLine", e.target.value)}
            />
          </div>

          <h3>{t("checkout.paymentMethod")}</h3>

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

              {t("checkout.cashOnDelivery")}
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

              {t("checkout.cardPayment")}
            </label>
          </div>

          {form.paymentMethod === "card" && (
            <div className="field stripe-card-field">
              <label>{t("checkout.cardDetails")}</label>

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
                  {t("checkout.enterCardDetails")}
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
            {submitting ? t("checkout.placingOrder") : t("checkout.placeOrder")}
          </button>
        </form>

        <div className="cart-summary card card-pad">
          <h3>{t("checkout.orderSummary")}</h3>

          {items.map((item) => (
            <div className="cart-summary-row" key={item.productId}>
              <span>
                {item.name} × {item.quantity}
              </span>

              <span>{formatPrice(item.subtotal, language)} {t("common.currency")}</span>
            </div>
          ))}

          <hr />

          <div className="cart-summary-row">
            <span>{t("checkout.subtotal")}</span>

            <span>{formatPrice(subtotal, language)} {t("common.currency")}</span>
          </div>

          <div className="cart-summary-row">
            <span>{t("checkout.shipping")}</span>

            <span>
              {selectedRate ? `${formatPrice(shippingFee, language)} ${t("common.currency")}` : "—"}
            </span>
          </div>

          <div className="cart-summary-row cart-summary-total">
            <span>{t("checkout.total")}</span>

            <span>{formatPrice(total, language)} {t("common.currency")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
