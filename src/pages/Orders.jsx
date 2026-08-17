import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import Spinner from "../components/Spinner";
import { unwrapList } from "../lib/normalize";

const STATUS_LABELS = {
	pending: "Pending",
	confirmed: "Confirmed",
	shipped: "Shipped",
	delivered: "Delivered",
	cancelled: "Cancelled",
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

export default function Orders() {
	const [orders, setOrders] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		api
			.get("/orders/my")
			.then((res) => setOrders(unwrapList(res)))
			.catch((err) => setError(err.message))
			.finally(() => setLoading(false));
	}, []);

	if (loading) return <Spinner />;

	return (
		<div className="page container">
			<h1 className="page-title">My Orders</h1>

			{error && <div className="banner banner-error">{error}</div>}

			{!error && orders.length === 0 && (
				<div className="empty-state">
					<h3>You haven't placed any orders yet.</h3>

					<Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
						Browse Products
					</Link>
				</div>
			)}

			<div className="order-list">
				{orders.map((order) => (
					<Link
						to={`/orders/${order.id}`}
						key={order.id}
						className="order-row card">
						<div>
							<p className="order-row-date">{formatDate(order.createdAt)}</p>
						</div>

						<span className={`badge badge-status-${order.orderStatus}`}>
							{STATUS_LABELS[order.orderStatus] || order.orderStatus}
						</span>

						<p className="order-row-total">
							{formatPrice(
								Number(order.subtotalAmount) + Number(order.shippingFee),
							)}{" "}
							EGP
						</p>
					</Link>
				))}
			</div>
		</div>
	);
}
