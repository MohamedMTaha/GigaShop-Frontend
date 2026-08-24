import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getProductImage } from "../lib/normalize";
import { useLanguage } from "../context/LanguageContext";

function formatPrice(price, language) {
	return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
		maximumFractionDigits: 0,
	});
}

export default function ProductCard({ product }) {
	const { user } = useAuth();
	const { addItem } = useCart();
	const { t, language } = useLanguage();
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
				{image ? (
					<img
						src={image}
						alt={product.name}
						loading="lazy"
						onError={(e) => {
							e.currentTarget.style.display = "none";
						}}
					/>
				) : (
					<div className="product-card-placeholder">{t("common.noImage")}</div>
				)}

				{outOfStock && (
					<span className="product-card-oos">{t("products.outOfStock")}</span>
				)}
			</div>

			<div className="product-card-body">
				<div className="product-card-name">{product.name}</div>

				{product.categoryName && (
					<span className="product-card-category">{product.categoryName}</span>
				)}

				<div className="price-tag">
					{formatPrice(product.price, language)} {t("common.currency")}
				</div>

				<span
					className={`product-card-stock ${
						outOfStock ? "stock-out" : "stock-ok"
					}`}>
					{outOfStock
						? t("products.outOfStock")
						: t("products.inStock", { count: product.stock })}
				</span>

				<button
					type="button"
					className="btn btn-primary btn-sm product-card-cart-btn"
					disabled={outOfStock}
					onClick={handleAdd}>
					{t("products.addToCart")}
				</button>
			</div>
		</Link>
	);
}
