import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";
import Spinner from "../components/Spinner";
import { useLanguage } from "../context/LanguageContext";
import { unwrapList, productImageUrl } from "../lib/normalize";

export default function Home() {
	const { t } = useLanguage();
	const [searchParams, setSearchParams] = useSearchParams();
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	const search = searchParams.get("search") || "";
	const categoryId = searchParams.get("categoryId") || "";

	useEffect(() => {
		api
			.get("/categories", { requiresAuth: false })
			.then((res) => setCategories(unwrapList(res)))
			.catch(() => setCategories([]));
	}, []);

	useEffect(() => {
		setLoading(true);
		setError("");

		const query = new URLSearchParams();

		if (search) {
			query.set("search", search);
		}

		if (categoryId) {
			query.set("categoryId", categoryId);
		}

		api
			.get(`/products?${query.toString()}`, {
				requiresAuth: false,
			})
			.then(async (res) => {
				const list = unwrapList(res);

				const withImages = await Promise.all(
					list.map(async (product) => {
						try {
							const imgRes = await api.get(
								`/products/${product.id}/images`,
								{
									requiresAuth: false,
								},
							);

							const imgs = unwrapList(imgRes);

							return {
								...product,
								imageUrl: productImageUrl(product, imgs),
								categoryName:
									categories.find(
										(category) =>
											String(category.id) ===
											String(product.categoryId),
									)?.name || null,
							};
						} catch {
							return {
								...product,
								imageUrl: null,
								categoryName:
									categories.find(
										(category) =>
											String(category.id) ===
											String(product.categoryId),
									)?.name || null,
							};
						}
					}),
				);

				setProducts(withImages);
			})
			.catch((err) => setError(err.message))
			.finally(() => setLoading(false));
	}, [search, categoryId, categories]);

	const activeProducts = useMemo(
		() => products.filter((product) => !product.deletedAt),
		[products],
	);

	function selectCategory(id) {
		const params = {};

		if (search) {
			params.search = search;
		}

		if (id) {
			params.categoryId = id;
		}

		setSearchParams(params);
	}

	return (
		<div className="page">
			<section className="hero container">
				<div className="hero-eyebrow">أهلاً بيك في GigaShop</div>

				<h1>كل اللي محتاجه، في مكان واحد</h1>

				<p className="hero-sub">
					تصفح أحدث المنتجات بأسعار واضحة وتوصيل لكل المحافظات
				</p>
			</section>

			<div className="container">
				<div className="category-pills">
					<button
						className={`pill ${
							!categoryId ? "pill-active" : ""
						}`}
						onClick={() => selectCategory("")}
					>
						الكل
					</button>

					{categories.map((cat) => (
						<button
							key={cat.id}
							className={`pill ${
								String(categoryId) === String(cat.id)
									? "pill-active"
									: ""
							}`}
							onClick={() => selectCategory(cat.id)}
						>
							{cat.name}
						</button>
					))}
				</div>

				{search && (
					<p className="search-result-label">
						نتائج البحث عن: <strong>{search}</strong>
					</p>
				)}

				{loading && <Spinner />}

				{!loading && error && (
					<div className="banner banner-error">{error}</div>
				)}

				{!loading &&
					!error &&
					activeProducts.length === 0 && (
						<div className="empty-state">
							<h3>مفيش منتجات هنا</h3>

							<p>
								جرّب تغيّر الفلتر أو ابحث عن حاجة تانية
							</p>
						</div>
					)}

				{!loading &&
					!error &&
					activeProducts.length > 0 && (
						<div className="product-grid">
							{activeProducts.map((product) => (
								<ProductCard
									key={product.id}
									product={product}
								/>
							))}
						</div>
					)}
			</div>
		</div>
	);
}
