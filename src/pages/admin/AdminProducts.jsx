import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Spinner from "../../components/Spinner";
import { api } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import {
	unwrapList,
	getProductImage,
} from "../../lib/normalize";

function formatPrice(price, language) {
	return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

const empty = {
	name: "",
	description: "",
	price: "",
	categoryId: "",
	stock: "",
};

export default function AdminProducts() {
	const { t, language } = useLanguage();

	const [searchParams, setSearchParams] = useSearchParams();

	const categoryId = searchParams.get("categoryId") || "";
	const fromCategory = searchParams.get("fromCategory") === "true";
	const restoreCategoryId = searchParams.get("restoreCategoryId") || "";

	const [products, setProducts] = useState([]);
	const [deletedProducts, setDeletedProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [images, setImages] = useState({});
	const [form, setForm] = useState(empty);
	const [editing, setEditing] = useState(null);
	const [imageFiles, setImageFiles] = useState([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	const [search, setSearch] = useState("");

	const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());

	const selectedCategory =
		categories.find(
			(c) => String(c.id) === String(categoryId),
		) || null;

	async function load() {
		setLoading(true);
		setError("");

		try {
			const [
				productsRes,
				activeCategoriesRes,
				deletedCategoriesRes,
			] = await Promise.all([
				api.get("/products/admin?status=all", {
					requiresAuth: true,
				}),
				api.get("/categories", {
					requiresAuth: true,
				}),
				api.get("/categories?status=deleted", {
					requiresAuth: true,
				}),
			]);

			const allProducts = unwrapList(productsRes);
			const activeCategories = unwrapList(activeCategoriesRes);
			const deletedCategories = unwrapList(deletedCategoriesRes);
			const allCategories = [
				...activeCategories,
				...deletedCategories,
			];

			setProducts(
				allProducts.filter(
					(product) => !product.deletedAt,
				),
			);

			setDeletedProducts(
				allProducts.filter(
					(product) => product.deletedAt,
				),
			);

			setCategories(allCategories);

			const entries = await Promise.all(
				allProducts.map(async (product) => {
					try {
						const r = await api.get(
							`/products/${product.id}/images`,
							{
								requiresAuth: false,
							},
						);
						return [product.id, unwrapList(r)];
					} catch {
						return [product.id, []];
					}
				}),
			);

			setImages(Object.fromEntries(entries));
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, []);

	useEffect(() => {
		if (fromCategory && categoryId) {
			setForm((current) => ({
				...current,
				categoryId,
			}));
		}
	}, [fromCategory, categoryId]);

	function startEdit(p) {
		setEditing(p.id);

		setForm({
			name: p.name || "",
			description: p.description || "",
			price: p.price ?? "",
			categoryId: p.categoryId ?? p.category_id ?? "",
			stock: p.stock ?? "",
		});

		setMessage("");

		window.scrollTo({
			top: 0,
			behavior: "smooth",
		});
	}

	function reset() {
		setEditing(null);
		setImageFiles([]);

		setForm({
			...empty,
			categoryId: fromCategory && categoryId ? categoryId : "",
		});
	}

	function toggleDescription(productId) {
		setExpandedDescriptions((current) => {
			const next = new Set(current);
			if (next.has(productId)) {
				next.delete(productId);
			} else {
				next.add(productId);
			}
			return next;
		});
	}

	async function save(e) {
		e.preventDefault();

		setBusy(true);
		setError("");
		setMessage("");

		try {
			let productId = editing;

			if (editing) {
				await api.patch(`/products/${editing}`, {
					name: form.name,
					description: form.description,
					price: Number(form.price),
					categoryId: Number(form.categoryId),
				});

				await api.patch(`/products/${editing}/stock`, {
					stock: Number(form.stock),
				});

				setMessage(t("admin.products.updatedSuccess"));
			} else {
				const res = await api.post("/products", {
					name: form.name,
					description: form.description,
					price: Number(form.price),
					categoryId: Number(form.categoryId),
					stock: Number(form.stock),
				});

				productId = res.data?.id ?? res.id;
				setMessage(t("admin.products.createdSuccess"));
			}

			if (imageFiles.length && productId) {
				const fd = new FormData();
				imageFiles.forEach((file) => {
					fd.append("images", file);
				});

				await api.post(`/products/${productId}/images`, fd, {
					isFormData: true,
				});
			}

			reset();
			await load();
		} catch (err) {
			setError(err.message);
		} finally {
			setBusy(false);
		}
	}

	async function removeProduct(id) {
		if (!window.confirm(t("admin.products.confirmDeleteProduct"))) {
			return;
		}

		try {
			setError("");
			setMessage("");

			await api.delete(`/products/${id}`, {
				requiresAuth: true,
			});

			setMessage(t("admin.products.deletedSuccess"));
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function restoreProduct(id) {
		try {
			setError("");
			setMessage("");

			await api.patch(`/products/${id}/restore`, undefined, {
				requiresAuth: true,
			});

			setMessage(t("admin.products.restoredSuccess"));
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function deleteImage(productId, imageId) {
		if (!window.confirm(t("admin.products.confirmDeleteImage"))) {
			return;
		}

		try {
			await api.delete(`/products/${productId}/images/${imageId}`);

			const r = await api.get(`/products/${productId}/images`, {
				requiresAuth: false,
			});

			setImages((x) => ({
				...x,
				[productId]: unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	async function replaceImages(productId, files) {
		if (!files?.length) return;

		const fd = new FormData();
		Array.from(files).forEach((file) => {
			fd.append("images", file);
		});

		try {
			await api.patch(`/products/${productId}/images`, fd, {
				isFormData: true,
			});

			const r = await api.get(`/products/${productId}/images`, {
				requiresAuth: false,
			});

			setImages((x) => ({
				...x,
				[productId]: unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	async function addImages(productId, files) {
		if (!files?.length) return;

		const fd = new FormData();
		Array.from(files).forEach((file) => {
			fd.append("images", file);
		});

		try {
			await api.post(`/products/${productId}/images`, fd, {
				isFormData: true,
			});

			const r = await api.get(`/products/${productId}/images`, {
				requiresAuth: false,
			});

			setImages((x) => ({
				...x,
				[productId]: unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	function handleCategoryChange(value) {
		const params = new URLSearchParams(searchParams);
		if (value) {
			params.set("categoryId", value);
		} else {
			params.delete("categoryId");
		}
		params.delete("fromCategory");
		setSearchParams(params);
	}

	function handleRestoreCategoryChange(value) {
		const params = new URLSearchParams(searchParams);
		if (value) {
			params.set("restoreCategoryId", value);
		} else {
			params.delete("restoreCategoryId");
		}
		setSearchParams(params);
	}

	const getCategory = (product) => {
		const id = product.categoryId ?? product.category_id;
		return (
			categories.find(
				(category) => String(category.id) === String(id),
			) || null
		);
	};

	const matchesSearch = (product) => {
		const query = search.trim();
		if (!query) return true;
		if (String(product.id) === query) return true;
		return String(product.name || "")
			.toLowerCase()
			.includes(query.toLowerCase());
	};

	const activeProducts = products.filter((product) => {
		if (!matchesSearch(product)) return false;
		if (!categoryId) return true;
		return (
			String(product.categoryId ?? product.category_id) ===
			String(categoryId)
		);
	});

	const filteredDeletedProducts = deletedProducts.filter((product) => {
		if (!matchesSearch(product)) return false;
		if (fromCategory && categoryId) {
			return (
				String(product.categoryId ?? product.category_id) ===
				String(categoryId)
			);
		}
		if (!restoreCategoryId) return true;
		return (
			String(product.categoryId ?? product.category_id) ===
			String(restoreCategoryId)
		);
	});

	if (loading) return <Spinner />;

	return (
		<div className="page container">
			<div className="admin-topbar">
				<div>
					<h1 className="page-title">
						{editing
							? t("admin.products.editProduct")
							: t("admin.products.management")}
					</h1>

					{fromCategory && selectedCategory && (
						<p className="auth-sub">
							{t("admin.products.category")}:{" "}
							<strong>{selectedCategory.name}</strong>
						</p>
					)}
				</div>

				{editing && (
					<button className="btn btn-ghost" onClick={reset}>
						{t("admin.products.cancelEdit")}
					</button>
				)}
			</div>

			{error && <div className="banner banner-error">{error}</div>}

			{message && (
				<div className="banner banner-success">{message}</div>
			)}

			<form className="card card-pad admin-form" onSubmit={save}>
				<h3>
					{editing
						? t("admin.products.productDetails")
						: t("admin.products.addNewProduct")}
				</h3>

				<div className="form-row">
					<div className="field">
						<label>{t("admin.products.productName")}</label>

						<input
							required
							value={form.name}
							onChange={(e) =>
								setForm({
									...form,
									name: e.target.value,
								})
							}
						/>
					</div>

					<div className="field">
						<label>{t("admin.products.category")}</label>

						<select
							required
							value={form.categoryId}
							disabled={fromCategory && !editing}
							onChange={(e) =>
								setForm({
									...form,
									categoryId: e.target.value,
								})
							}
						>
							<option value="">{t("admin.products.chooseCategory")}</option>

							{categories
								.filter((c) => !c.deletedAt)
								.map((c) => (
									<option key={c.id} value={c.id}>
										{c.name}
									</option>
								))}
						</select>
					</div>
				</div>

				<div className="field">
					<label>{t("admin.products.description")}</label>

					<textarea
						required
						rows={3}
						value={form.description}
						onChange={(e) =>
							setForm({
								...form,
								description: e.target.value,
							})
						}
					/>
				</div>

				<div className="form-row">
					<div className="field">
						<label>{t("admin.products.price")}</label>

						<input
							type="number"
							min="0"
							step="0.01"
							required
							value={form.price}
							onChange={(e) =>
								setForm({
									...form,
									price: e.target.value,
								})
							}
						/>
					</div>

					<div className="field">
						<label>{t("admin.products.stock")}</label>

						<input
							className="stock-input"
							type="number"
							min="0"
							required
							value={form.stock}
							onChange={(e) =>
								setForm({
									...form,
									stock: e.target.value,
								})
							}
						/>
					</div>
				</div>

				<div className="field">
					<label>
						{t("admin.products.productImages")}{" "}
						{editing ? t("admin.products.optionalAddImages") : ""}
					</label>

					<input
						type="file"
						accept="image/*"
						multiple
						onChange={(e) =>
							setImageFiles(Array.from(e.target.files || []))
						}
					/>
				</div>

				<button className="btn btn-primary" disabled={busy}>
					{busy
						? t("common.saving")
						: editing
							? t("common.saveChanges")
							: t("admin.products.addNewProduct")}
				</button>
			</form>

			<div
				className="field"
				style={{
					marginTop: 24,
					marginBottom: 20,
					maxWidth: 420,
				}}
			>
				<label>{t("admin.products.searchLabel")}</label>

				<input
					type="text"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder={t("admin.products.searchPlaceholder")}
				/>
			</div>

			<div className="card card-pad restore-product-box">
				<div className="admin-topbar">
					<div>
						<h3>{t("admin.products.restoreDeleted")}</h3>

						{fromCategory && selectedCategory && (
							<p className="auth-sub">
								{t("admin.products.category")}:{" "}
								<strong>{selectedCategory.name}</strong>
							</p>
						)}
					</div>

					{!fromCategory && (
						<div className="field">
							<label>{t("admin.products.category")}</label>

							<select
								value={restoreCategoryId}
								onChange={(e) =>
									handleRestoreCategoryChange(e.target.value)
								}
							>
								<option value="">{t("admin.products.allCategories")}</option>

								{categories.map((c) => (
									<option key={c.id} value={c.id}>
										{c.name}
										{c.deletedAt ? ` — ${t("common.deleted")}` : ""}
									</option>
								))}
							</select>
						</div>
					)}
				</div>

				{filteredDeletedProducts.length === 0 ? (
					<p className="auth-sub">
						{search.trim()
							? t("admin.products.noProductsMatching")
							: fromCategory || restoreCategoryId
								? t("admin.products.noDeletedInCategory")
								: t("admin.products.noDeletedProducts")}
					</p>
				) : (
					<div className="admin-product-list">
						{filteredDeletedProducts.map((p) => {
							const category = getCategory(p);
							const isDescriptionExpanded =
								expandedDescriptions.has(p.id);

							return (
								<div
									className="card admin-product-card"
									key={p.id}
								>
									<div className="admin-product-main">
										<Link
											to={`/products/${p.id}`}
											className="admin-product-name"
										>
											<strong>{p.name}</strong>
										</Link>

										<div className="admin-product-meta restore-meta">
											<span className="product-meta-info">
												{t("common.id")}: {p.id}
											</span>

											<span className="product-meta-info">
												{t("admin.products.category")}:{" "}
												{category?.name ||
													t("admin.products.uncategorized")}
											</span>

											<span className="product-status deleted">
												{t("admin.products.productStatus")}:{" "}
												{t("common.deleted")}
											</span>

											<span
												className={`category-status ${
													category?.deletedAt
														? "deleted"
														: "active"
												}`}
											>
												{t("admin.products.categoryStatus")}:{" "}
												{category?.deletedAt
													? t("common.deleted")
													: t("common.active")}
											</span>

											<span className="product-price">
												{t("admin.products.price")}:{" "}
												<strong>
													{formatPrice(p.price, language)}{" "}
													{t("common.currency")}
												</strong>
											</span>

											<span className="product-meta-info">
												{t("admin.products.stock")}: {p.stock}
											</span>
										</div>

										<div className="admin-product-description-wrapper">
											<p
												className={`admin-product-description ${
													isDescriptionExpanded
														? "expanded"
														: ""
												}`}
											>
												{p.description}
											</p>

											<button
												type="button"
												className="description-toggle"
												onClick={() =>
													toggleDescription(p.id)
												}
											>
												{isDescriptionExpanded
													? t("admin.products.showLess")
													: t("admin.products.showMore")}
											</button>
										</div>

										<div className="admin-actions">
											<button
												type="button"
												className="btn btn-outline btn-sm"
												onClick={() =>
													restoreProduct(p.id)
												}
											>
												{t("common.restore")}
											</button>
										</div>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>

			<div className="admin-section">
				<div className="admin-topbar">
					<div>
						<h2>{t("admin.products.activeProducts")}</h2>

						{fromCategory && selectedCategory && (
							<p className="auth-sub">
								{t("admin.products.category")}:{" "}
								<strong>{selectedCategory.name}</strong>
							</p>
						)}
					</div>

					{!fromCategory && (
						<div className="field">
							<label>{t("admin.products.category")}</label>

							<select
								value={categoryId}
								onChange={(e) =>
									handleCategoryChange(e.target.value)
								}
							>
								<option value="">{t("admin.products.allCategories")}</option>

								{categories.map((c) => (
									<option key={c.id} value={c.id}>
										{c.name}
										{c.deletedAt ? ` — ${t("common.deleted")}` : ""}
									</option>
								))}
							</select>
						</div>
					)}
				</div>

				<div className="admin-product-list">
					{activeProducts.length === 0 ? (
						<p className="auth-sub">
							{search.trim()
								? t("admin.products.noProductsMatching")
								: t("admin.products.noProducts")}
						</p>
					) : (
						activeProducts.map((p) => {
							const category = getCategory(p);
							const categoryDeleted = Boolean(
								category?.deletedAt,
							);

							return (
								<div
									className="card admin-product-card"
									key={p.id}
								>
									<div className="admin-product-image">
										{getProductImage(
											images[p.id]?.[0],
										) ? (
											<img
												src={getProductImage(
													images[p.id][0],
												)}
												alt={p.name}
											/>
										) : (
											<div className="product-card-placeholder">
												{t("common.noImage")}
											</div>
										)}
									</div>

									<div className="admin-product-main">
										<Link
											to={`/products/${p.id}`}
											className="admin-product-name"
										>
											<strong>{p.name}</strong>
										</Link>

										<div className="admin-product-meta active-meta">
											<span className="product-meta-info">
												{t("common.id")}: {p.id}
											</span>

											<span className="product-meta-info">
												{t("admin.products.category")}:{" "}
												{category?.name ||
													t("admin.products.uncategorized")}
											</span>

											<span className="product-status active">
												{t("admin.products.productStatus")}:{" "}
												{t("common.active")}
											</span>

											<span
												className={`category-status ${
													categoryDeleted
														? "deleted"
														: "active"
												}`}
											>
												{t("admin.products.categoryStatus")}:{" "}
												{categoryDeleted
													? t("common.deleted")
													: t("common.active")}
											</span>

											<span className="product-price">
												{t("admin.products.price")}:{" "}
												<strong>
													{formatPrice(p.price, language)}{" "}
													{t("common.currency")}
												</strong>
											</span>

											<span className="product-meta-info">
												{t("admin.products.stock")}: {p.stock}
											</span>
										</div>

										<p className="admin-product-description">
											{p.description}
										</p>

										<div className="admin-actions">
											<button
												type="button"
												className="btn btn-outline btn-sm"
												onClick={() =>
													startEdit(p)
												}
											>
												{t("common.edit")}
											</button>

											<button
												type="button"
												className="btn btn-danger btn-sm"
												onClick={() =>
													removeProduct(p.id)
												}
											>
												{t("common.delete")}
											</button>

											<label className="btn btn-ghost btn-sm file-button">
												{t("admin.products.addImages")}

												<input
													hidden
													type="file"
													accept="image/*"
													multiple
													onChange={(e) =>
														addImages(
															p.id,
															e.target.files,
														)
													}
												/>
											</label>

											<label className="btn btn-ghost btn-sm file-button">
												{t("admin.products.replaceImages")}

												<input
													hidden
													type="file"
													accept="image/*"
													multiple
													onChange={(e) =>
														replaceImages(
															p.id,
															e.target.files,
														)
													}
												/>
											</label>
										</div>

										<div className="image-manager">
											{(images[p.id] || []).map((img) => (
												<div
													className="image-manager-item"
													key={img.id}
												>
													<img
														src={getProductImage(img)}
														alt=""
													/>

													<button
														type="button"
														className="image-delete"
														onClick={() =>
															deleteImage(
																p.id,
																img.id,
															)
														}
													>
														×
													</button>
												</div>
											))}
										</div>
									</div>
								</div>
							);
						})
					)}
				</div>
			</div>
		</div>
	);
}
