import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";
import Spinner from "../components/Spinner";
import { useLanguage } from "../context/LanguageContext";
import { unwrapList, productImageUrl } from "../lib/normalize";

const LIMIT = 20;

export default function Home() {
	const { t } = useLanguage();
	const [searchParams, setSearchParams] = useSearchParams();
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [loading, setLoading] = useState(true);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState("");
	const [errorMore, setErrorMore] = useState("");
	const [hasMore, setHasMore] = useState(true);

	const sentinelRef = useRef(null);
	const isFetchingRef = useRef(false);
	const currentOffsetRef = useRef(0);
	const categoriesRef = useRef(categories);
	categoriesRef.current = categories;

	const search = searchParams.get("search") || "";
	const categoryId = searchParams.get("categoryId") || "";
	const minPrice = searchParams.get("minPrice") || "";
	const maxPrice = searchParams.get("maxPrice") || "";

	// Fetch categories on mount
	useEffect(() => {
		api
			.get("/categories", { requiresAuth: false })
			.then((res) => setCategories(unwrapList(res)))
			.catch(() => setCategories([]));
	}, []);

	// Helper to attach images to product items
	const enrichProductsWithImages = useCallback(async (list, cats) => {
		return Promise.all(
			list.map(async (product) => {
				try {
					const imgRes = await api.get(
						`/products/${product.id}/images`,
						{ requiresAuth: false },
					);
					const imgs = unwrapList(imgRes);
					return {
						...product,
						imageUrl: productImageUrl(product, imgs),
						categoryName:
							cats.find(
								(c) =>
									String(c.id) ===
									String(product.categoryId),
							)?.name || null,
					};
				} catch {
					return {
						...product,
						imageUrl: null,
						categoryName:
							cats.find(
								(c) =>
									String(c.id) ===
									String(product.categoryId),
							)?.name || null,
					};
				}
			}),
		);
	}, []);

	// Fetch a batch of products
	const fetchBatch = useCallback(
		async (offset, isInitial = false) => {
			if (isFetchingRef.current) return;
			isFetchingRef.current = true;

			if (isInitial) {
				setLoading(true);
				setError("");
				setErrorMore("");
			} else {
				setLoadingMore(true);
				setErrorMore("");
			}

			const query = new URLSearchParams();
			if (search) query.set("search", search);
			if (categoryId) query.set("categoryId", categoryId);
			if (minPrice) query.set("minPrice", minPrice);
			if (maxPrice) query.set("maxPrice", maxPrice);
			query.set("limit", String(LIMIT));
			query.set("offset", String(offset));

			try {
				const res = await api.get(`/products?${query.toString()}`, {
					requiresAuth: false,
				});
				const list = unwrapList(res);
				const enriched = await enrichProductsWithImages(
					list,
					categoriesRef.current,
				);

				if (isInitial) {
					setProducts(enriched);
					currentOffsetRef.current = enriched.length;
				} else {
					setProducts((prev) => {
						const updated = [...prev, ...enriched];
						currentOffsetRef.current = updated.length;
						return updated;
					});
				}

				if (list.length < LIMIT) {
					setHasMore(false);
				} else {
					setHasMore(true);
				}
			} catch (err) {
				if (isInitial) {
					setError(err.message);
				} else {
					setErrorMore(err.message);
				}
			} finally {
				isFetchingRef.current = false;
				if (isInitial) {
					setLoading(false);
				} else {
					setLoadingMore(false);
				}
			}
		},
		[search, categoryId, minPrice, maxPrice, enrichProductsWithImages],
	);

	// When search or filter changes: reset and fetch initial batch
	useEffect(() => {
		setProducts([]);
		currentOffsetRef.current = 0;
		setHasMore(true);
		fetchBatch(0, true);
	}, [search, categoryId, minPrice, maxPrice, fetchBatch]);

	// Load next batch
	const loadMore = useCallback(() => {
		if (loading || loadingMore || !hasMore || isFetchingRef.current) return;
		fetchBatch(currentOffsetRef.current, false);
	}, [loading, loadingMore, hasMore, fetchBatch]);

	// IntersectionObserver for infinite scrolling sentinel
	useEffect(() => {
		const sentinel = sentinelRef.current;
		if (!sentinel || !hasMore || loading || loadingMore) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting) {
					loadMore();
				}
			},
			{
				root: null,
				rootMargin: "250px",
				threshold: 0.1,
			},
		);

		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [hasMore, loading, loadingMore, loadMore]);

	const activeProducts = useMemo(() => {
		return products
			.filter((product) => !product.deletedAt)
			.map((product) => ({
				...product,
				categoryName:
					product.categoryName ||
					categories.find(
						(c) => String(c.id) === String(product.categoryId),
					)?.name ||
					null,
			}));
	}, [products, categories]);

	function selectCategory(id) {
		const params = {};

		if (search) {
			params.search = search;
		}

		if (id) {
			params.categoryId = id;
		}

		if (minPrice) {
			params.minPrice = minPrice;
		}

		if (maxPrice) {
			params.maxPrice = maxPrice;
		}

		setSearchParams(params);
	}

	return (
		<div className="page">
			<section className="hero container">
				<div className="hero-eyebrow">{t("home.heroEyebrow")}</div>

				<h1>{t("home.heroTitle")}</h1>

				<p className="hero-sub">{t("home.heroSub")}</p>
			</section>

			<div className="container">
				<div className="category-pills">
					<button
						className={`pill ${
							!categoryId ? "pill-active" : ""
						}`}
						onClick={() => selectCategory("")}
					>
						{t("home.allCategories")}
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
						{t("home.searchResultsFor", { query: search })}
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
							<h3>{t("home.noProducts")}</h3>

							<p>{t("home.noProductsSub")}</p>
						</div>
					)}

				{!loading && activeProducts.length > 0 && (
					<>
						<div className="product-grid">
							{activeProducts.map((product) => (
								<ProductCard
									key={product.id}
									product={product}
								/>
							))}
						</div>

						{loadingMore && <Spinner />}

						{errorMore && (
							<div
								className="banner banner-error"
								style={{
									marginTop: 20,
									display: "flex",
									alignItems: "center",
									justifyContent: "space-between",
								}}
							>
								<span>{errorMore}</span>
								<button
									type="button"
									className="btn btn-outline btn-sm"
									onClick={loadMore}
								>
									{t("common.retry")}
								</button>
							</div>
						)}

						{hasMore && !loadingMore && (
							<div
								ref={sentinelRef}
								style={{ height: "20px", margin: "10px 0" }}
								aria-hidden="true"
							/>
						)}
					</>
				)}
			</div>
		</div>
	);
}
