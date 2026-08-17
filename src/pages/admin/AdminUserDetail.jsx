import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapData, unwrapList } from "../../lib/normalize";

const labels = {
	pending: "Pending",
	confirmed: "Confirmed",
	shipped: "Shipped",
	delivered: "Delivered",
	cancelled: "Cancelled",
};

export default function AdminUserDetail() {
	const { id } = useParams();

	const [user, setUser] = useState(null);
	const [orders, setOrders] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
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

		load();
	}, [id]);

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
							{user.createdAt ?
								new Date(user.createdAt).toLocaleDateString("en-US")
							:	"—"}
						</strong>
					</div>
				</div>
			</div>

			<div style={{ marginTop: 24 }}>
				<h2 className="page-title">User Orders</h2>

				{orders.length === 0 ?
					<div className="card card-pad">No orders found for this user.</div>
				:	<div className="admin-list">
						{orders.map((order) => (
							<div
								className="card admin-list-row order-admin-row"
								key={order.id}>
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

								<Link
									className="btn btn-ghost btn-sm"
									to={`/admin/orders/${order.id}`}>
									Details
								</Link>
							</div>
						))}
					</div>
				}
			</div>
		</div>
	);
}
