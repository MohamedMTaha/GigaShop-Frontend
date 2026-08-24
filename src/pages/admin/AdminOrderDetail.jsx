import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { getProductImage, unwrapData } from "../../lib/normalize";
import { useLanguage } from "../../context/LanguageContext";

function formatPrice(price, language) {
	return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
}

export default function AdminOrderDetail() {
	const { id } = useParams();
	const { t, language } = useLanguage();
	const [order, setOrder] = useState(null);
	const [error, setError] = useState("");
	const [actionLoading, setActionLoading] = useState(false);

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
			const r = await api.get(`/orders/${id}`);
			setOrder(unwrapData(r));
		} catch (e) {
			setError(e.message);
		} finally {
			setActionLoading(false);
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
				{t("orders.backToOrders")}
			</Link>

			<h1 className="page-title">{t("orders.orderNumber", { id: order.id })}</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="checkout-layout">
				<div className="card card-pad">
					<h3>{t("orders.products")}</h3>

					{(order.orderItems || []).map((item) => (
						<div className="order-item-row" key={item.id}>
							{getProductImage(item) ? (
								<img src={getProductImage(item)} alt="" />
							) : (
								<div className="product-card-placeholder small">
									{t("common.noImage")}
								</div>
							)}

							<div className="order-item-info">
								<p>{item.productName}</p>

								<p className="order-row-date">
									{formatPrice(item.priceAtPurchase, language)}{" "}
									{t("common.currency")} × {item.quantity}
								</p>
							</div>

							<strong>
								{formatPrice(
									Number(item.priceAtPurchase) * item.quantity,
									language
								)}{" "}
								{t("common.currency")}
							</strong>
						</div>
					))}

					<h3 style={{ marginTop: 24 }}>
						{t("checkout.shippingInfo")}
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
						{t("admin.orders.viewCustomer")}
					</Link>
				</div>

				<div>
					<div className="cart-summary card card-pad">
						<h3>{t("common.status")}</h3>

						<div className="cart-summary-row">
							<span>{t("admin.orders.orderStatus")}</span>
							<strong>
								{t(`orders.status.${order.orderStatus}`) || order.orderStatus}
							</strong>
						</div>

						<div className="cart-summary-row">
							<span>{t("admin.orders.payment")}</span>
							<strong>
								{t(`orders.paymentStatusLabels.${order.paymentStatus}`) || order.paymentStatus}
							</strong>
						</div>

						<div className="cart-summary-row">
							<span>{t("admin.orders.paymentMethod")}</span>
							<strong>
								{t(`orders.paymentMethodLabels.${order.paymentMethod}`) || order.paymentMethod}
							</strong>
						</div>

						<div className="cart-summary-row cart-summary-total">
							<span>{t("admin.orders.total")}</span>

							<span>
								{formatPrice(
									Number(order.subtotalAmount) + Number(order.shippingFee),
									language
								)}{" "}
								{t("common.currency")}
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
										? t("admin.orders.updating")
										: t("admin.orders.confirm")}
								</button>

								<button
									className="btn btn-danger"
									disabled={actionLoading}
									onClick={() => action("cancel")}>
									{actionLoading
										? t("admin.orders.updating")
										: t("admin.orders.cancel")}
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
										? t("admin.orders.updating")
										: t("admin.orders.ship")}
								</button>

								<button
									className="btn btn-danger"
									disabled={actionLoading}
									onClick={() => action("cancel")}>
									{actionLoading
										? t("admin.orders.updating")
										: t("admin.orders.cancel")}
								</button>
							</>
						)}

						{order.orderStatus === "shipped" && (
							<button
								className="btn btn-outline"
								disabled={actionLoading}
								onClick={() => action("deliver")}>
								{actionLoading
									? t("admin.orders.updating")
									: t("admin.orders.deliver")}
							</button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
