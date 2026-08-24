import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { getProductImage } from "../lib/normalize";

function formatPrice(price, language) {
	return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
		maximumFractionDigits: 0,
	});
}

export default function Cart() {
	const { t, language } = useLanguage();

	const {
		items,
		subtotal,
		error: cartError,
		updateQuantity,
		removeItem,
		clearCart,
	} = useCart();

	const navigate = useNavigate();

	const [busyId, setBusyId] = useState(null);
	const [error, setError] = useState("");
	const [clearing, setClearing] = useState(false);

	async function handleQtyChange(productId, quantity) {
		if (quantity < 1) return;

		setBusyId(productId);
		setError("");

		try {
			await updateQuantity(productId, quantity);
		} catch (err) {
			setError(err.message);
		} finally {
			setBusyId(null);
		}
	}

	async function handleRemove(productId) {
		setBusyId(productId);

		try {
			await removeItem(productId);
		} catch (err) {
			setError(err.message);
		} finally {
			setBusyId(null);
		}
	}

	if (items.length === 0) {
		return (
			<div className="page container">
				<div className="empty-state">
					<h3>{t("cart.emptyCartTitle")}</h3>

					<p>{t("cart.emptyCartDesc")}</p>

					<Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
						{t("cart.browseProducts")}
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="page container">
			<h1 className="page-title">{t("cart.title")}</h1>

			{(error || cartError) && (
				<div className="banner banner-error">{t(error || cartError)}</div>
			)}

			<div className="cart-layout">
				<div className="cart-items">
					{items.map((item) => {
						const isDeleted = item.status === "deleted";
						const overStock = item.quantity > item.stock;

						return (
							<div key={item.productId} className="cart-item card">
								<div className="cart-item-media">
									{getProductImage(item) ? (
										<img src={getProductImage(item)} alt={item.name} />
									) : (
										<div className="product-card-placeholder small">
											{t("common.noImage")}
										</div>
									)}
								</div>

								<div className="cart-item-info">
									<p className="cart-item-name">{item.name}</p>

									<p className="cart-item-price">
										{formatPrice(item.price, language)} {t("common.currency")}
									</p>

									{isDeleted && (
										<p className="msg-error">{t("products.itemNoLongerAvailable")}</p>
									)}

									{!isDeleted && overStock && (
										<p className="msg-error">
											{t("products.quantityExceedsStock", { stock: item.stock })}
										</p>
									)}
								</div>

								<div className="qty-stepper qty-stepper-sm">
									<button
										type="button"
										disabled={busyId === item.productId}
										onClick={() =>
											handleQtyChange(item.productId, item.quantity - 1)
										}>
										−
									</button>

									<input
										type="number"
										min="1"
										value={item.quantity}
										onChange={(e) =>
											handleQtyChange(
												item.productId,
												Number(e.target.value) || 1
											)
										}
									/>

									<button
										type="button"
										disabled={busyId === item.productId}
										onClick={() =>
											handleQtyChange(item.productId, item.quantity + 1)
										}>
										+
									</button>
								</div>

								<p className="cart-item-subtotal">
									{formatPrice(item.subtotal, language)} {t("common.currency")}
								</p>

								<button
									type="button"
									className="btn btn-ghost btn-sm"
									disabled={busyId === item.productId}
									onClick={() => handleRemove(item.productId)}>
									{t("common.remove")}
								</button>
							</div>
						);
					})}

					<button
						type="button"
						className="btn btn-ghost btn-sm"
						disabled={clearing}
						onClick={async () => {
							if (!window.confirm(t("cart.confirmClear"))) {
								return;
							}

							setClearing(true);
							setError("");

							try {
								await clearCart();
							} catch (err) {
								setError(err.message);
							} finally {
								setClearing(false);
							}
						}}>
						{clearing ? t("common.clearing") : t("cart.clearCart")}
					</button>
				</div>

				<div className="cart-summary card card-pad">
					<h3>{t("cart.orderSummary")}</h3>

					<div className="cart-summary-row">
						<span>{t("cart.subtotal")}</span>

						<span>
							{formatPrice(subtotal, language)} {t("common.currency")}
						</span>
					</div>

					<p className="cart-summary-note">
						{t("cart.shippingNote")}
					</p>

					<button
						type="button"
						className="btn btn-primary btn-block"
						onClick={() => navigate("/checkout")}>
						{t("cart.checkout")}
					</button>
				</div>
			</div>
		</div>
	);
}
