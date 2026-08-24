import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import Spinner from "../components/Spinner";
import { unwrapList } from "../lib/normalize";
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

export default function Orders() {
  const { t, language } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function action(id, type) {
    setError("");
    try {
      await api.post(`/orders/user/${id}/${type}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function load() {
    api
      .get("/orders/my")
      .then((res) => setOrders(unwrapList(res)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="page container">
      <h1 className="page-title">{t("orders.myOrders")}</h1>

      {error && <div className="banner banner-error">{error}</div>}

      {!error && orders.length === 0 && (
        <div className="empty-state">
          <h3>{t("orders.noOrders")}</h3>

          <Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
            {t("orders.browseProducts")}
          </Link>
        </div>
      )}

      <div className="order-list">
        {orders.map((order) => (
          <Link
            to={`/orders/${order.id}`}
            key={order.id}
            className="order-row card"
          >
            <div>
              <strong>{t("orders.orderNumber", { id: order.id })}</strong>

              <p className="order-row-date">
                {formatDate(order.createdAt, language)}
              </p>
            </div>

            <span className={`badge badge-status-${order.orderStatus}`}>
              {t(`orders.status.${order.orderStatus}`) || order.orderStatus}
            </span>

            {["pending", "confirmed"].includes(order.orderStatus) && (
              <button
                className="btn btn-danger btn-sm"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  action(order.id, "cancel");
                }}
              >
                {t("orders.cancelOrder")}
              </button>
            )}

            <p className="order-row-total">
              {formatPrice(
                Number(order.subtotalAmount) + Number(order.shippingFee),
                language
              )}{" "}
              {t("common.currency")}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
