import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { getProductImage } from "../lib/normalize";

function formatPrice(price) {
	return Number(price).toLocaleString(undefined, {
		maximumFractionDigits: 0,
	});
}

export default function Cart() {
	const { t } = useLanguage();

	const {
		items,
		subtotal,
		loading,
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

	// if (loading) {
	// 	return <div className="page container">{t("جاري تحميل السلة...")}</div>;
	// }

	if (items.length === 0) {
		return (
			<div className="page container">
				<div className="empty-state">
					<h3>{"فاضية سلتك"}</h3>

					<p>{t("تصفح المنتجات وابدأ التسوق")}</p>

					<Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
						{t("تصفح المنتجات")}
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="page container">
			<h1 className="page-title">{t("سلة التسوق")}</h1>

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
									{getProductImage(item) ?
										<img src={getProductImage(item)} alt={item.name} />
									:	<div className="product-card-placeholder small">
											{t("لا صورة")}
										</div>
									}
								</div>

								<div className="cart-item-info">
									<p className="cart-item-name">{item.name}</p>

									<p className="cart-item-price">
										{formatPrice(item.price)} {t("ج.م")}
									</p>

									{isDeleted && (
										<p className="msg-error">{t("هذا المنتج لم يعد متاحًا")}</p>
									)}

									{!isDeleted && overStock && (
										<p className="msg-error">
											{t("الكمية المطلوبة أكبر من المتاح")} ({item.stock})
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

                  {/* <span>{item.quantity}</span>*/}

                  <input
									type="number"
									min="1"
									value={item.quantity}
									onChange={(e) =>
										handleQtyChange(
                      item.productId,
                      e.target.value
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
									{formatPrice(item.subtotal)} {t("ج.م")}
								</p>

								<button
									type="button"
									className="btn btn-ghost btn-sm"
									disabled={busyId === item.productId}
									onClick={() => handleRemove(item.productId)}>
									{t("حذف")}
								</button>
							</div>
						);
					})}

					<button
						type="button"
						className="btn btn-ghost btn-sm"
						disabled={clearing}
						onClick={async () => {
							if (!window.confirm(t("هل تريد إفراغ السلة؟"))) {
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
						{clearing ? t("جاري الإفراغ...") : t("إفراغ السلة")}
					</button>
				</div>

				<div className="cart-summary card card-pad">
					<h3>{t("ملخص الطلب")}</h3>

					<div className="cart-summary-row">
						<span>{t("المجموع الفرعي")}</span>

						<span>
							{formatPrice(subtotal)} {t("ج.م")}
						</span>
					</div>

					<p className="cart-summary-note">
						{t("رسوم الشحن هتتحدد في صفحة الدفع حسب المحافظة")}
					</p>

					<button
						type="button"
						className="btn btn-primary btn-block"
						onClick={() => navigate("/checkout")}>
						{t("إتمام الشراء")}
					</button>
				</div>
			</div>
		</div>
	);
}
