import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getProductImage } from "../lib/normalize";
import { useLanguage } from "../context/LanguageContext";

function formatPrice(price) {
	return Number(price).toLocaleString("en-EG", {
		maximumFractionDigits: 0,
	});
}

export default function ProductCard({ product }) {
	const { user } = useAuth();
	const { addItem } = useCart();
	const { t } = useLanguage();
	const navigate = useNavigate();

	const image = product.imageUrl || getProductImage(product);
	const outOfStock = Number(product.stock) <= 0;

	async function handleAdd(e) {
		e.preventDefault();
		e.stopPropagation();

		if (!user) {
			navigate("/login");
			return;
		}

		try {
			await addItem(product.id, 1);
			window.dispatchEvent(new Event("cart-updated"));
		} catch (err) {
			window.alert(err.message);
		}
	}

	return (
		<Link
			to={`/products/${product.id}`}
			className="product-card"
			aria-label={product.name}>
			<div className="product-card-media">
				{image ?
					<img
						src={image}
						alt={product.name}
						loading="lazy"
						onError={(e) => {
							e.currentTarget.style.display = "none";
						}}
					/>
				:	<div className="product-card-placeholder">{t("لا توجد صورة")}</div>}

				{outOfStock && (
					<span className="product-card-oos">{t("نفدت الكمية")}</span>
				)}
			</div>

			<div className="product-card-body">
				<div className="product-card-name">{product.name}</div>

				{product.categoryName && (
					<span className="product-card-category">{product.categoryName}</span>
				)}

				<div className="price-tag">
					{formatPrice(product.price)} {t("ج.م")}
				</div>

				<span
					className={`product-card-stock ${
						outOfStock ? "stock-out" : "stock-ok"
					}`}>
					{outOfStock ?
						t("نفدت الكمية")
					:	`${t("متاح في المخزون")}: ${product.stock} ${t("قطعة")}`}
				</span>

				<button
					type="button"
					className="btn btn-primary btn-sm product-card-cart-btn"
					disabled={outOfStock}
					onClick={handleAdd}>
					{t("أضف للسلة")}
				</button>
			</div>
		</Link>
	);
}
