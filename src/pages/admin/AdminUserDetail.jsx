import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapData, unwrapList } from "../../lib/normalize";
import { useLanguage } from "../../context/LanguageContext";

const STATUS_KEYS = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

function formatDate(date, language) {
  return new Date(date).toLocaleDateString(language === "en" ? "en-US" : "ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatPrice(price, language) {
  return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export default function AdminUserDetail() {
  const { id } = useParams();
  const { t, language } = useLanguage();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [status, setStatus] = useState(
    () => localStorage.getItem("admin_order_status") || "",
  );

  useEffect(() => {
    localStorage.setItem("admin_order_status", status);
  }, [status]);

  async function load() {
    try {
      setLoading(true);
      setError("");

      const [userResponse, ordersResponse] = await Promise.all([
        api.get(`/users/${id}`),
        api.get(`/orders/user/${id}`),
      ]);
      setUser(unwrapData(userResponse));
      setOrders(unwrapList(ordersResponse));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function deleteAccount() {
    if (!window.confirm(t("admin.users.confirmDelete"))) return;
    try {
      await api.delete(`/users/${id}`);
      await load();
    } catch (err) {
      window.alert(err);
    }
  }

  async function action(orderId, type) {
    setError("");
    try {
      await api.post(`/orders/${orderId}/${type}`);
      await load();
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

  if (!user) return null;

  return (
    <div className="page container">
      <Link to="/admin/users" className="back-link">
        ← {t("admin.users.title")}
      </Link>

      <div className="card card-pad profile-card">
        <h1>
          {user.firstName} {user.lastName}
        </h1>

        <div className="profile-info-grid">
          <div>
            <small>{t("common.id")}</small>
            <strong>{user.id}</strong>
          </div>

          <div>
            <small>{t("admin.users.email")}</small>
            <strong>{user.email}</strong>
          </div>

          <div>
            <small>{t("admin.users.role")}</small>
            <strong>{t(`common.${user.role}`) || user.role}</strong>
          </div>

          <div>
            <small>{t("admin.users.createdAt")}</small>
            <strong>
              {user.createdAt
                ? formatDate(user.createdAt, language)
                : "—"}
            </strong>
          </div>

          {user.deletedAt && (
            <div>
              <small>{t("admin.users.deletedAt")}</small>
              <strong>
                {formatDate(user.deletedAt, language)}
              </strong>
            </div>
          )}

          {!user.deletedAt && (
            <button className="btn btn-danger" onClick={deleteAccount}>
              {t("admin.users.deleteAccount")}
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <h2 className="page-title">{t("admin.users.userOrders")}</h2>

        <div className="filter-row">
          <button
            className={`pill ${!status ? "pill-active" : ""}`}
            onClick={() => setStatus("")}
          >
            {t("admin.users.all")}
          </button>

          {STATUS_KEYS.map((s) => (
            <button
              key={s}
              className={`pill ${status === s ? "pill-active" : ""}`}
              onClick={() => setStatus(s)}
            >
              {t(`orders.status.${s}`)}
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="card card-pad">{t("admin.users.noUserOrders")}</div>
        ) : (
          <div className="admin-list">
            {orders
              .filter((order) => order.orderStatus === status || status === "")
              .map((order) => (
                <div
                  className="card admin-list-row order-admin-row"
                  key={order.id}
                >
                  <div>
                    <strong>{t("orders.orderNumber", { id: order.id })}</strong>

                    <small>
                      {formatDate(order.createdAt, language)}
                    </small>
                  </div>

                  <span className={`badge badge-status-${order.orderStatus}`}>
                    {t(`orders.status.${order.orderStatus}`) || order.orderStatus}
                  </span>

                  <div>
                    <small>
                      {t("orders.payment")}: {t(`orders.paymentStatusLabels.${order.paymentStatus}`) || order.paymentStatus}
                    </small>

                    <br />

                    <strong>
                      {formatPrice(
                        Number(order.subtotalAmount) + Number(order.shippingFee),
                        language
                      )}{" "}
                      {t("common.currency")}
                    </strong>
                  </div>

                  <div className="admin-actions">
                    {order.orderStatus === "pending" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "confirm")}
                      >
                        {t("admin.orders.confirm")}
                      </button>
                    )}

                    {order.orderStatus === "confirmed" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "ship")}
                      >
                        {t("admin.orders.ship")}
                      </button>
                    )}

                    {order.orderStatus === "shipped" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "deliver")}
                      >
                        {t("admin.orders.deliver")}
                      </button>
                    )}

                    {["pending", "confirmed"].includes(order.orderStatus) && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => action(order.id, "cancel")}
                      >
                        {t("admin.orders.cancel")}
                      </button>
                    )}
                  </div>

                  <Link
                    className="btn btn-ghost btn-sm"
                    to={`/admin/orders/${order.id}`}
                  >
                    {t("common.details")}
                  </Link>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
