import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { api } from "../lib/api";
import Spinner from "../components/Spinner";
import { getProductImage, unwrapData } from "../lib/normalize";
import { useLanguage } from "../context/LanguageContext";

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

function formatPrice(price) {
  return Number(price).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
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

  const { t } = useLanguage();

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

  async function action(id, type) {
    setError("");
    try {
      await api.post(`/orders/user/${id}/${type}`);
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
        &larr; All Orders
      </Link>

      {justPlaced && (
        <div className="banner banner-success">
          Your order has been placed successfully! Order #{order.id}
          {order.paymentMethod === "cash" &&
            " — It will be confirmed soon and paid upon delivery"}
        </div>
      )}

      <div className="order-detail-header">
        <div>
          <h1>Order #{order.id}</h1>

          <p className="order-row-date">{formatDate(order.createdAt)}</p>
        </div>

        <span className={`badge badge-status-${order.orderStatus}`}>
          {STATUS_LABELS[order.orderStatus] || order.orderStatus}
        </span>
      </div>

      <div className="checkout-layout">
        <div className="card card-pad">
          <h3>Products</h3>

          {order.orderItems.map((item) => (
            <div className="order-item-row" key={item.id}>
              {getProductImage(item) ? (
                <img src={getProductImage(item)} alt={item.productName} />
              ) : (
                <div className="product-card-placeholder small">No image</div>
              )}

              <div className="order-item-info">
                <p>{item.productName}</p>

                <p className="order-row-date">
                  {formatPrice(item.priceAtPurchase)} EGP × {item.quantity}
                </p>
              </div>

              <p>
                {formatPrice(Number(item.priceAtPurchase) * item.quantity)} EGP
              </p>
            </div>
          ))}

          <h3 style={{ marginTop: 28 }}>Shipping Address</h3>

          <p>
            {order.shippingName} — {order.shippingPhone}
          </p>

          <p>
            {order.shippingAddressLine}, {order.shippingCity},{" "}
            {order.shippingGovernorate}
          </p>
        </div>

        <div className="cart-summary card card-pad">
          <h3>Payment Summary</h3>

          <div className="cart-summary-row">
            <span>Subtotal</span>

            <span>{formatPrice(order.subtotalAmount)} EGP</span>
          </div>

          <div className="cart-summary-row">
            <span>Shipping</span>

            <span>{formatPrice(order.shippingFee)} EGP</span>
          </div>

          <div className="cart-summary-row cart-summary-total">
            <span>{t("الإجمالي")}</span>
            <span>{formatPrice(total)} EGP</span>
          </div>

          <hr />

          <div className="cart-summary-row">
            <span>Payment Method</span>

            <span>
              {order.paymentMethod === "cash"
                ? "Cash on Delivery"
                : "Card"}
            </span>
          </div>

          <div className="cart-summary-row">
            <span>Payment Status</span>

            <span>
              {PAYMENT_STATUS_LABELS[order.paymentStatus] ||
                order.paymentStatus}
            </span>
          </div>

          {["pending", "confirmed"].includes(order.orderStatus) && (
            <div className="cart-summary-row">
              <button
                className="btn btn-danger btn-sm"
                onClick={() => action(order.id, "cancel")}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
