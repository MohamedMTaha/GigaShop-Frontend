import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { getProductImage, unwrapData } from "../../lib/normalize";

const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

export default function AdminOrderDetail() {
	const { id } = useParams();
	const [order, setOrder] = useState(null);
	const [error, setError] = useState("");
	const [paymentStatus, setPaymentStatus] = useState("");

	useEffect(() => {
		api
			.get(`/orders/${id}`)
			.then((r) => setOrder(unwrapData(r)))
			.catch((e) => setError(e.message));
	}, [id]);

	if (error) {
		return (
			<div className="page container">
				<div className="banner banner-error">{error}</div>
			</div>
		);
	}

	if (!order) return <Spinner />;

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

	return (
		<div className="page container">
			<Link to="/admin/orders" className="back-link">
				← All Orders
			</Link>

			<h1 className="page-title">Order</h1>

			<div className="checkout-layout">
				<div className="card card-pad">
					<h3>Products</h3>

					{(order.orderItems || []).map((item) => (
						<div className="order-item-row" key={item.id}>
							{getProductImage(item) ?
								<img src={getProductImage(item)} alt="" />
							:	<div className="product-card-placeholder small">No Image</div>}

							<div className="order-item-info">
								<p>{item.productName}</p>

								<p className="order-row-date">
									{Number(item.priceAtPurchase).toLocaleString("en-US", {
										minimumFractionDigits: 2,
										maximumFractionDigits: 2,
									})}{" "}
									EGP × {item.quantity}
								</p>
							</div>

							<strong>
								{(Number(item.priceAtPurchase) * item.quantity).toLocaleString(
									"en-US",
									{
										minimumFractionDigits: 2,
										maximumFractionDigits: 2,
									},
								)}{" "}
								EGP
							</strong>
						</div>
					))}

					<h3 style={{ marginTop: 24 }}>Shipping Information</h3>

					<p>
						{order.shippingName} — {order.shippingPhone}
					</p>

					<p>
						{order.shippingAddressLine}, {order.shippingCity},{" "}
						{order.shippingGovernorate}
					</p>
				</div>

				<div className="cart-summary card card-pad">
					<h3>Status</h3>

					<div className="cart-summary-row">
						<span>Order</span>
						<strong>{order.orderStatus}</strong>
					</div>

					<div className="cart-summary-row">
						<span>Payment</span>
						<strong>{order.paymentStatus}</strong>
					</div>

					<div className="cart-summary-row">
						<span>Payment Method</span>
						<strong>{order.paymentMethod}</strong>
					</div>

					<div className="field admin-payment-field">
						<label>Update Payment Status</label>

						<select
							value={paymentStatus}
							onChange={(e) => setPaymentStatus(e.target.value)}>
							<option value="">Select status</option>

							{PAYMENT_STATUSES.map((s) => (
								<option key={s} value={s}>
									{s}
								</option>
							))}
						</select>

						<button
							className="btn btn-outline btn-sm"
							disabled={!paymentStatus}
							onClick={updatePaymentStatus}>
							Update Payment
						</button>
					</div>

					<div className="cart-summary-row cart-summary-total">
						<span>Total</span>

						<span>
							{(
								Number(order.subtotalAmount) + Number(order.shippingFee)
							).toLocaleString("en-US", {
								minimumFractionDigits: 2,
								maximumFractionDigits: 2,
							})}{" "}
							EGP
						</span>
					</div>
				</div>
			</div>
		</div>
	);
}
