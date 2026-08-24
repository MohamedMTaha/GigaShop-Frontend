import { useEffect, useState } from "react";
import {
	useParams,
	useNavigate,
	useLocation,
	Link,
} from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Spinner from "../components/Spinner";
import { useLanguage } from "../context/LanguageContext";
import {
	unwrapData,
	unwrapList,
	getProductImage,
	productImageUrl,
} from "../lib/normalize";

function formatPrice(price) {
	return Number(price).toLocaleString("en-US", {
		maximumFractionDigits: 0,
	});
}

export default function ProductDetail() {
	const { t } = useLanguage();
	const { id } = useParams();
	const navigate = useNavigate();
	const location = useLocation();

	const { user } = useAuth();
	const { addItem } = useCart();

	const [product, setProduct] = useState(null);
	const [images, setImages] = useState([]);
	const [activeImage, setActiveImage] = useState(0);
	const [quantity, setQuantity] = useState(1);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [adding, setAdding] = useState(false);
	const [message, setMessage] = useState("");

	const isAdminProduct =
		location.pathname.startsWith(
			"/products/admin/",
		);

	useEffect(() => {
		setLoading(true);
		setError("");

		const productEndpoint = isAdminProduct
			? `/products/admin/${id}`
			: `/products/${id}`;

		Promise.all([
			api.get(productEndpoint, {
				requiresAuth: isAdminProduct,
			}),

			api.get(`/products/${id}/images`, {
				requiresAuth: false,
			}),
		])
			.then(([productRes, imagesRes]) => {
				const productData =
					unwrapData(productRes);

				const imagesData =
					unwrapList(imagesRes);

				setProduct(productData);
				setImages(imagesData);
				setActiveImage(0);
			})
			.catch((err) => {
				setError(err.message);
			})
			.finally(() => {
				setLoading(false);
			});
	}, [id, isAdminProduct]);

	async function handleAddToCart() {
		if (!user) {
			navigate("/login", {
				state: {
					from: {
						pathname: `/products/${id}`,
					},
				},
			});

			return;
		}

		setAdding(true);
		setMessage("");

		try {
			await addItem(product.id, quantity);

			setMessage(
				t("تمت إضافة المنتج للسلة"),
			);
		} catch (err) {
			setMessage(err.message);
		} finally {
			setAdding(false);
		}
	}

	if (loading) {
		return <Spinner />;
	}

	if (error) {
		return (
			<div className="container page">
				<div className="banner banner-error">
					{error}
				</div>
			</div>
		);
	}

	if (!product) {
		return null;
	}

	const outOfStock = product.stock <= 0;

	const currentImage =
		getProductImage(images[activeImage]) ||
		productImageUrl(product, images);

	return (
		<div className="container page">
			<Link
				to={
					isAdminProduct
						? "/admin/products"
						: "/"
				}
				className="back-link"
			>
				&larr; {t("رجوع للمنتجات")}
			</Link>

			<div className="product-detail">
				<div className="product-gallery">
					<div className="product-gallery-main">
						{currentImage ? (
							<img
								src={currentImage}
								alt={product.name}
								onError={(e) => {
									e.currentTarget.style.display =
										"none";
								}}
							/>
						) : (
							<div className="product-card-placeholder">
								{t("لا توجد صورة")}
							</div>
						)}
					</div>

					{images.length > 1 && (
						<div className="product-gallery-thumbs">
							{images.map((img, i) => {
								const imageUrl =
									getProductImage(
										img,
									);

								return (
									<button
										key={img.id}
										type="button"
										className={`thumb ${
											i ===
											activeImage
												? "thumb-active"
												: ""
										}`}
										onClick={() =>
											setActiveImage(
												i,
											)
										}
									>
										{imageUrl ? (
											<img
												src={
													imageUrl
												}
												alt=""
												onError={(
													e,
												) => {
													e.currentTarget.style.display =
														"none";
												}}
											/>
										) : (
											<span>
												{t(
													"لا صورة",
												)}
											</span>
										)}
									</button>
								);
							})}
						</div>
					)}
				</div>

				<div className="product-info">
					<h1>{product.name}</h1>

					<div className="price-tag price-tag-lg">
						{formatPrice(
							product.price,
						)}{" "}
						{t("ج.م")}
					</div>

					<p className="product-description">
						{product.description}
					</p>

					<p
						className={`stock-line ${
							outOfStock
								? "stock-out"
								: "stock-ok"
						}`}
					>
						{outOfStock
							? t(
									"نفدت الكمية حاليًا",
								)
							: `${t(
									"متاح في المخزون",
								)}: ${
									product.stock
								} ${t("قطعة")}`}
					</p>

					{!outOfStock && (
						<div className="qty-row">
							<label htmlFor="qty">
								{t("الكمية")}
							</label>

							<div className="qty-stepper">
								<button
									type="button"
									onClick={() =>
										setQuantity(
											(q) =>
												Math.max(
													1,
													q -
														1,
												),
										)
									}
								>
									−
								</button>

								<input
									id="qty"
									type="number"
									min="1"
									max={
										product.stock
									}
									value={
										quantity
									}
									onChange={(
										e,
									) =>
										setQuantity(
											Math.min(
												product.stock,
												Math.max(
													1,
													Number(
														e
															.target
															.value,
													) ||
														1,
												),
											),
										)
									}
								/>

								<button
									type="button"
									onClick={() =>
										setQuantity(
											(q) =>
												Math.min(
													product.stock,
													q +
														1,
												),
										)
									}
								>
									+
								</button>
							</div>
						</div>
					)}

					<button
						className="btn btn-primary btn-block"
						disabled={
							outOfStock || adding
						}
						onClick={
							handleAddToCart
						}
					>
						{adding
							? t("جاري الإضافة...")
							: outOfStock
								? t("غير متاح")
								: t(
										"أضف إلى السلة",
									)}
					</button>

					{message && (
						<p
							className={
								message.includes(
									t("تمت"),
								)
									? "msg-success"
									: "msg-error"
							}
						>
							{message}
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
