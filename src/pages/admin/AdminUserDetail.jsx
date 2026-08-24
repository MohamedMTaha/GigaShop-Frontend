import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapData, unwrapList } from "../../lib/normalize";
import { useLanguage } from "../../context/LanguageContext";

const labels = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function AdminUserDetail() {
  const { id } = useParams();

  const { t } = useLanguage();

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
      console.log(unwrapData(userResponse));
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
    console.log("DELETE ACCOUNT", id);
    if (!window.confirm(t("هل تريد حقا حذف الحساب؟"))) return;
    try {
      await api.delete(`/users/${id}`);
      await load();
    } catch (err) {
      window.alert(err);
    }
  }

  async function action(id, type) {
    setError("");
    try {
      await api.post(`/orders/${id}/${type}`);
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
        ← All Users
      </Link>

      <div className="card card-pad profile-card">
        <h1>
          {user.firstName} {user.lastName}
        </h1>

        <div className="profile-info-grid">
          <div>
            <small>ID</small>
            <strong>{user.id}</strong>
          </div>

          <div>
            <small>Email</small>
            <strong>{user.email}</strong>
          </div>

          <div>
            <small>Role</small>
            <strong>{user.role}</strong>
          </div>

          <div>
            <small>Created At</small>
            <strong>
              {user.createdAt
                ? new Date(user.createdAt).toLocaleDateString("en-US")
                : "—"}
            </strong>
          </div>
          {user.deletedAt && (
            <div>
              <small>Deleted At</small>
              <strong>
                {user.createdAt
                  ? new Date(user.deletedAt).toLocaleDateString("en-US")
                  : "—"}
              </strong>
            </div>
          )}
          {!user.deletedAt && (
            <button className="btn btn-danger" onClick={deleteAccount}>
              حذف الحساب
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <h2 className="page-title">User Orders</h2>

        <div className="filter-row">
          <button
            className={`pill ${!status ? "pill-active" : ""}`}
            onClick={() => setStatus("")}
          >
            All
          </button>

          {Object.keys(labels).map((s) => (
            <button
              key={s}
              className={`pill ${status === s ? "pill-active" : ""}`}
              onClick={() => setStatus(s)}
            >
              {labels[s]}
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="card card-pad">No orders found for this user.</div>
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
                    <strong>Order #{order.id}</strong>

                    <small>
                      {new Date(order.createdAt).toLocaleDateString("en-US")}
                    </small>
                  </div>

                  <span className={`badge badge-status-${order.orderStatus}`}>
                    {labels[order.orderStatus] || order.orderStatus}
                  </span>

                  <div>
                    <small>Payment: {order.paymentStatus}</small>

                    <br />

                    <strong>
                      {(
                        Number(order.subtotalAmount) + Number(order.shippingFee)
                      ).toLocaleString("en-US")}{" "}
                      EGP
                    </strong>
                  </div>

                  <div className="admin-actions">
                    {/*
				Confirm is available for both
				Cash and Card orders.
			*/}
                    {order.orderStatus === "pending" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "confirm")}
                      >
                        Confirm
                      </button>
                    )}

                    {order.orderStatus === "confirmed" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "ship")}
                      >
                        Ship
                      </button>
                    )}

                    {order.orderStatus === "shipped" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => action(order.id, "deliver")}
                      >
                        Deliver
                      </button>
                    )}

                    {["pending", "confirmed"].includes(order.orderStatus) && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => action(order.id, "cancel")}
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <Link
                    className="btn btn-ghost btn-sm"
                    to={`/admin/orders/${order.id}`}
                  >
                    Details
                  </Link>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
