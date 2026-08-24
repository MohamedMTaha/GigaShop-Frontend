import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { api } from "../lib/api";
import Spinner from "../components/Spinner";
import { getProductImage, unwrapData } from "../lib/normalize";
import { useLanguage } from "../context/LanguageContext";

function formatPrice(price, language) {
  return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
    maximumFractionDigits: 0,
  });
}

function formatDate(date, language) {
  return new Date(date).toLocaleDateString(language === "en" ? "en-US" : "ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { t, language } = useLanguage();

  const justPlaced = location.state?.justPlaced;

  function load() {
    api
      .get(`/orders/my/${id}`)
      .then((res) => setOrder(unwrapData(res)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function action(orderId, type) {
    setError("");
    try {
      await api.post(`/orders/user/${orderId}/${type}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="page container">
        <div className="banner banner-error">{error}</div>
      </div>
    );
  }

  if (!order) return null;

  const total = Number(order.subtotalAmount) + Number(order.shippingFee);

  return (
    <div className="page container">
      <Link to="/orders" className="back-link">
        {t("orders.backToOrders")}
      </Link>

      {justPlaced && (
        <div className="banner banner-success">
          {t("orders.orderPlacedSuccess", { id: order.id })}
          {order.paymentMethod === "cash" && t("orders.cashNotice")}
        </div>
      )}

      <div className="order-detail-header">
        <div>
          <h1>{t("orders.orderNumber", { id: order.id })}</h1>

          <p className="order-row-date">{formatDate(order.createdAt, language)}</p>
        </div>

        <span className={`badge badge-status-${order.orderStatus}`}>
          {t(`orders.status.${order.orderStatus}`) || order.orderStatus}
        </span>
      </div>

      <div className="checkout-layout">
        <div className="card card-pad">
          <h3>{t("orders.products")}</h3>

          {order.orderItems.map((item) => (
            <div className="order-item-row" key={item.id}>
              {getProductImage(item) ? (
                <img src={getProductImage(item)} alt={item.productName} />
              ) : (
                <div className="product-card-placeholder small">{t("common.noImage")}</div>
              )}

              <div className="order-item-info">
                <p>{item.productName}</p>

                <p className="order-row-date">
                  {formatPrice(item.priceAtPurchase, language)} {t("common.currency")} × {item.quantity}
                </p>
              </div>

              <p>
                {formatPrice(Number(item.priceAtPurchase) * item.quantity, language)} {t("common.currency")}
              </p>
            </div>
          ))}

          <h3 style={{ marginTop: 28 }}>{t("orders.shippingAddress")}</h3>

          <p>
            {order.shippingName} — {order.shippingPhone}
          </p>

          <p>
            {order.shippingAddressLine}, {order.shippingCity},{" "}
            {order.shippingGovernorate}
          </p>
        </div>

        <div className="cart-summary card card-pad">
          <h3>{t("orders.paymentSummary")}</h3>

          <div className="cart-summary-row">
            <span>{t("orders.subtotal")}</span>

            <span>{formatPrice(order.subtotalAmount, language)} {t("common.currency")}</span>
          </div>

          <div className="cart-summary-row">
            <span>{t("orders.shippingFee")}</span>

            <span>{formatPrice(order.shippingFee, language)} {t("common.currency")}</span>
          </div>

          <div className="cart-summary-row cart-summary-total">
            <span>{t("orders.total")}</span>
            <span>{formatPrice(total, language)} {t("common.currency")}</span>
          </div>

          <hr />

          <div className="cart-summary-row">
            <span>{t("orders.payment")}</span>

            <span>
              {t(`orders.paymentMethodLabels.${order.paymentMethod}`) || order.paymentMethod}
            </span>
          </div>

          <div className="cart-summary-row">
            <span>{t("orders.paymentStatus")}</span>

            <span>
              {t(`orders.paymentStatusLabels.${order.paymentStatus}`) || order.paymentStatus}
            </span>
          </div>

          {["pending", "confirmed"].includes(order.orderStatus) && (
            <div className="cart-summary-row">
              <button
                className="btn btn-danger btn-sm"
                onClick={() => action(order.id, "cancel")}
              >
                {t("orders.cancelOrder")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
