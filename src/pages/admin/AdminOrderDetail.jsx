import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { getProductImage, unwrapData } from "../../lib/normalize";

const STATUS_LABELS = {
	pending: "Pending",
	confirmed: "Confirmed",
	shipped: "Shipped",
	delivered: "Delivered",
	cancelled: "Cancelled",
};

export default function AdminOrderDetail() {
	const { id } = useParams();
	const [order, setOrder] = useState(null);
	const [error, setError] = useState("");
	const [actionLoading, setActionLoading] = useState(false);
	const [paymentStatus, setPaymentStatus] = useState("");

	useEffect(() => {
		api
			.get(`/orders/${id}`)
			.then((r) => setOrder(unwrapData(r)))
			.catch((e) => setError(e.message));
	}, [id]);

	async function action(type) {
		setError("");
		setActionLoading(true);

		try {
			await api.post(`/orders/${id}/${type}`);

			window.location.reload();
		} catch (e) {
			setError(e.message);
			setActionLoading(false);
		}
	}

	async function updatePaymentStatus() {
		setError("");

		try {
			await api.patch(`/orders/${id}/payment-status`, {
				status: paymentStatus,
			});

			const r = await api.get(`/orders/${id}`);
			setOrder(unwrapData(r));
			setPaymentStatus("");
		} catch (e) {
			setError(e.message);
		}
	}

	if (error && !order) {
		return (
			<div className="page container">
				<div className="banner banner-error">{error}</div>
			</div>
		);
	}

	if (!order) return <Spinner />;

	return (
		<div className="page container">
			<Link to="/admin/orders" className="back-link">
				← All Orders
			</Link>

			<h1 className="page-title">Order #{order.id}</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="checkout-layout">
				<div className="card card-pad">
					<h3>Products</h3>

					{(order.orderItems || []).map((item) => (
						<div className="order-item-row" key={item.id}>
							{getProductImage(item) ? (
								<img src={getProductImage(item)} alt="" />
							) : (
								<div className="product-card-placeholder small">
									No Image
								</div>
							)}

							<div className="order-item-info">
								<p>{item.productName}</p>

								<p className="order-row-date">
									{Number(
										item.priceAtPurchase,
									).toLocaleString("en-US", {
										minimumFractionDigits: 2,
										maximumFractionDigits: 2,
									})}{" "}
									EGP × {item.quantity}
								</p>
							</div>

							<strong>
								{(
									Number(item.priceAtPurchase) *
									item.quantity
								).toLocaleString("en-US", {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}{" "}
								EGP
							</strong>
						</div>
					))}

					<h3 style={{ marginTop: 24 }}>
						Shipping Information
					</h3>

					<p>
						{order.shippingName} — {order.shippingPhone}
					</p>

					<p>
						{order.shippingAddressLine},{" "}
						{order.shippingCity},{" "}
						{order.shippingGovernorate}
					</p>

					<Link
						to={`/admin/users/${order.userId}`}
						className="btn btn-sm view-customer-btn">
						View Customer
					</Link>
				</div>

				<div>
					<div className="cart-summary card card-pad">
						<h3>Status</h3>

						<div className="cart-summary-row">
							<span>Order</span>
							<strong>
								{STATUS_LABELS[order.orderStatus] ||
									order.orderStatus}
							</strong>
						</div>

						<div className="cart-summary-row">
							<span>Payment</span>
							<strong>{order.paymentStatus}</strong>
						</div>

						<div className="cart-summary-row">
							<span>Payment Method</span>
							<strong>{order.paymentMethod}</strong>
						</div>

						<div className="cart-summary-row cart-summary-total">
							<span>Total</span>

							<span>
								{(
									Number(order.subtotalAmount) +
									Number(order.shippingFee)
								).toLocaleString("en-US", {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}{" "}
								EGP
							</span>
						</div>
					</div>

					<div
						className="admin-actions"
						style={{
							marginTop: "20px",
							gap: "12px",
						}}>
						{order.orderStatus === "pending" && (
							<>
								<button
									className="btn btn-outline"
									disabled={actionLoading}
									onClick={() => action("confirm")}>
									{actionLoading
										? "Updating..."
										: "Confirm"}
								</button>

								<button
									className="btn btn-danger"
									disabled={actionLoading}
									onClick={() => action("cancel")}>
									{actionLoading
										? "Updating..."
										: "Cancel"}
								</button>
							</>
						)}

						{order.orderStatus === "confirmed" && (
							<>
								<button
									className="btn btn-outline"
									disabled={actionLoading}
									onClick={() => action("ship")}>
									{actionLoading
										? "Updating..."
										: "Ship"}
								</button>

								<button
									className="btn btn-danger"
									disabled={actionLoading}
									onClick={() => action("cancel")}>
									{actionLoading
										? "Updating..."
										: "Cancel"}
								</button>
							</>
						)}

						{order.orderStatus === "shipped" && (
							<button
								className="btn btn-outline"
								disabled={actionLoading}
								onClick={() => action("deliver")}>
								{actionLoading
									? "Updating..."
									: "Deliver"}
							</button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
