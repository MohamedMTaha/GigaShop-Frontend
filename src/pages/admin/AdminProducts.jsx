import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Spinner from "../../components/Spinner";
import { api } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import {
	unwrapList,
	getProductImage,
} from "../../lib/normalize";

const empty = {
	name: "",
	description: "",
	price: "",
	categoryId: "",
	stock: "",
};

export default function AdminProducts() {
	const { t } = useLanguage();

	const [searchParams, setSearchParams] =
		useSearchParams();

	const categoryId =
		searchParams.get("categoryId") || "";

	const fromCategory =
		searchParams.get("fromCategory") === "true";

	const restoreCategoryId =
		searchParams.get("restoreCategoryId") || "";

	const [products, setProducts] = useState([]);
	const [deletedProducts, setDeletedProducts] =
		useState([]);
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

	const [expandedDescriptions, setExpandedDescriptions] =
		useState(new Set());

	const selectedCategory =
		categories.find(
			(c) =>
				String(c.id) === String(categoryId),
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

			const allProducts =
				unwrapList(productsRes);

			const activeCategories =
				unwrapList(activeCategoriesRes);

			const deletedCategories =
				unwrapList(deletedCategoriesRes);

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

			const entries =
				await Promise.all(
					allProducts.map(
						async (product) => {
							try {
								const r =
									await api.get(
										`/products/${product.id}/images`,
										{
											requiresAuth: false,
										},
									);

								return [
									product.id,
									unwrapList(r),
								];
							} catch {
								return [
									product.id,
									[],
								];
							}
						},
					),
				);

			setImages(
				Object.fromEntries(entries),
			);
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
			categoryId:
				p.categoryId ??
				p.category_id ??
				"",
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
			categoryId:
				fromCategory && categoryId
					? categoryId
					: "",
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
				await api.patch(
					`/products/${editing}`,
					{
						name: form.name,
						description:
							form.description,
						price: Number(form.price),
						categoryId:
							Number(form.categoryId),
					},
				);

				await api.patch(
					`/products/${editing}/stock`,
					{
						stock: Number(form.stock),
					},
				);

				setMessage(
					t("تم تحديث المنتج"),
				);
			} else {
				const res = await api.post(
					"/products",
					{
						name: form.name,
						description:
							form.description,
						price: Number(form.price),
						categoryId:
							Number(form.categoryId),
						stock: Number(form.stock),
					},
				);

				productId =
					res.data?.id ??
					res.id;

				setMessage(
					t("تم إنشاء المنتج"),
				);
			}

			if (
				imageFiles.length &&
				productId
			) {
				const fd =
					new FormData();

				imageFiles.forEach(
					(file) => {
						fd.append(
							"images",
							file,
						);
					},
				);

				await api.post(
					`/products/${productId}/images`,
					fd,
					{
						isFormData: true,
					},
				);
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
		if (
			!window.confirm(
				t("حذف المنتج؟"),
			)
		) {
			return;
		}

		try {
			setError("");
			setMessage("");

			await api.delete(
				`/products/${id}`,
				{
					requiresAuth: true,
				},
			);

			setMessage(
				t("تم حذف المنتج بنجاح"),
			);

			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function restoreProduct(id) {
		try {
			setError("");
			setMessage("");

			await api.patch(
				`/products/${id}/restore`,
				undefined,
				{
					requiresAuth: true,
				},
			);

			setMessage(
				t("تم استرجاع المنتج بنجاح"),
			);

			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function deleteImage(
		productId,
		imageId,
	) {
		if (
			!window.confirm(
				t("حذف الصورة؟"),
			)
		) {
			return;
		}

		try {
			await api.delete(
				`/products/${productId}/images/${imageId}`,
			);

			const r =
				await api.get(
					`/products/${productId}/images`,
					{
						requiresAuth: false,
					},
				);

			setImages((x) => ({
				...x,
				[productId]:
					unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	async function replaceImages(
		productId,
		files,
	) {
		if (!files?.length) {
			return;
		}

		const fd = new FormData();

		Array.from(files).forEach(
			(file) => {
				fd.append(
					"images",
					file,
				);
			},
		);

		try {
			await api.patch(
				`/products/${productId}/images`,
				fd,
				{
					isFormData: true,
				},
			);

			const r =
				await api.get(
					`/products/${productId}/images`,
					{
						requiresAuth: false,
					},
				);

			setImages((x) => ({
				...x,
				[productId]:
					unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	async function addImages(
		productId,
		files,
	) {
		if (!files?.length) {
			return;
		}

		const fd = new FormData();

		Array.from(files).forEach(
			(file) => {
				fd.append(
					"images",
					file,
				);
			},
		);

		try {
			await api.post(
				`/products/${productId}/images`,
				fd,
				{
					isFormData: true,
				},
			);

			const r =
				await api.get(
					`/products/${productId}/images`,
					{
						requiresAuth: false,
					},
				);

			setImages((x) => ({
				...x,
				[productId]:
					unwrapList(r),
			}));
		} catch (err) {
			setError(err.message);
		}
	}

	function handleCategoryChange(value) {
		const params =
			new URLSearchParams(
				searchParams,
			);

		if (value) {
			params.set(
				"categoryId",
				value,
			);
		} else {
			params.delete(
				"categoryId",
			);
		}

		params.delete(
			"fromCategory",
		);

		setSearchParams(params);
	}

	function handleRestoreCategoryChange(
		value,
	) {
		const params =
			new URLSearchParams(
				searchParams,
			);

		if (value) {
			params.set(
				"restoreCategoryId",
				value,
			);
		} else {
			params.delete(
				"restoreCategoryId",
			);
		}

		setSearchParams(params);
	}

	const getCategory = (product) => {
		const id =
			product.categoryId ??
			product.category_id;

		return (
			categories.find(
				(category) =>
					String(category.id) ===
					String(id),
			) || null
		);
	};

	/*
	 * Search:
	 * - By product ID: exact match.
	 * - By product name: case-insensitive.
	 * - Applies to both active and deleted products.
	 */
	const matchesSearch = (product) => {
		const query = search.trim();

		if (!query) {
			return true;
		}

		if (String(product.id) === query) {
			return true;
		}

		return String(product.name || "")
			.toLowerCase()
			.includes(query.toLowerCase());
	};

	const activeProducts =
		products.filter(
			(product) => {
				if (!matchesSearch(product)) {
					return false;
				}

				if (!categoryId) {
					return true;
				}

				return (
					String(
						product.categoryId ??
							product.category_id,
					) ===
					String(categoryId)
				);
			},
		);

	const filteredDeletedProducts =
		deletedProducts.filter(
			(product) => {
				if (!matchesSearch(product)) {
					return false;
				}

				if (
					fromCategory &&
					categoryId
				) {
					return (
						String(
							product.categoryId ??
								product.category_id,
						) ===
						String(categoryId)
					);
				}

				if (!restoreCategoryId) {
					return true;
				}

				return (
					String(
						product.categoryId ??
							product.category_id,
					) ===
					String(
						restoreCategoryId,
					)
				);
			},
		);

	if (loading) {
		return <Spinner />;
	}

	return (
		<div className="page container">
			<div className="admin-topbar">
				<div>
					<h1 className="page-title">
						{editing
							? t("تعديل المنتج")
							: t("إدارة المنتجات")}
					</h1>

					{fromCategory &&
						selectedCategory && (
							<p className="auth-sub">
								{t("التصنيف")}:{" "}
								<strong>
									{
										selectedCategory.name
									}
								</strong>
							</p>
						)}
				</div>

				{editing && (
					<button
						className="btn btn-ghost"
						onClick={reset}
					>
						{t("إلغاء التعديل")}
					</button>
				)}
			</div>

			{error && (
				<div className="banner banner-error">
					{error}
				</div>
			)}

			{message && (
				<div className="banner banner-success">
					{message}
				</div>
			)}

			<form
				className="card card-pad admin-form"
				onSubmit={save}
			>
				<h3>
					{editing
						? t("بيانات المنتج")
						: t("إضافة منتج جديد")}
				</h3>

				<div className="form-row">
					<div className="field">
						<label>
							{t("اسم المنتج")}
						</label>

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
						<label>
							{t("التصنيف")}
						</label>

						<select
							required
							value={
								form.categoryId
							}
							disabled={
								fromCategory &&
								!editing
							}
							onChange={(e) =>
								setForm({
									...form,
									categoryId:
										e.target.value,
								})
							}
						>
							<option value="">
								{t("اختر التصنيف")}
							</option>

							{categories
								.filter(
									(c) =>
										!c.deletedAt,
								)
								.map((c) => (
									<option
										key={c.id}
										value={c.id}
									>
										{c.name}
									</option>
								))}
						</select>
					</div>
				</div>

				<div className="field">
					<label>{t("الوصف")}</label>

					<textarea
						required
						rows={3}
						value={form.description}
						onChange={(e) =>
							setForm({
								...form,
								description:
									e.target.value,
							})
						}
					/>
				</div>

				<div className="form-row">
					<div className="field">
						<label>{t("السعر")}</label>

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
						<label>
							{t("المخزون")}
						</label>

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
						{t("صور المنتج")}{" "}
						{editing
							? t(
									"(اختياري لإضافة صور)",
								)
							: ""}
					</label>

					<input
						type="file"
						accept="image/*"
						multiple
						onChange={(e) =>
							setImageFiles(
								Array.from(
									e.target.files ||
										[],
								),
							)
						}
					/>
				</div>

				<button
					className="btn btn-primary"
					disabled={busy}
				>
					{busy
						? t("جاري الحفظ...")
						: editing
							? t("حفظ التعديلات")
							: t("إضافة المنتج")}
				</button>
			</form>

			{/* Search applies to both active and deleted products */}
			<div
				className="field"
				style={{
					marginTop: 24,
					marginBottom: 20,
					maxWidth: 420,
				}}
			>
				<label>
					{t("البحث عن منتج")}
				</label>

				<input
					type="text"
					value={search}
					onChange={(e) =>
						setSearch(e.target.value)
					}
					placeholder={t(
						"ابحث بالاسم أو ID",
					)}
				/>
			</div>

			<div className="card card-pad restore-product-box">
				<div className="admin-topbar">
					<div>
						<h3>
							{t(
								"استرجاع المنتجات المحذوفة",
							)}
						</h3>

						{fromCategory &&
							selectedCategory && (
								<p className="auth-sub">
									{t("التصنيف")}:{" "}
									<strong>
										{
											selectedCategory.name
										}
									</strong>
								</p>
							)}
					</div>

					{!fromCategory && (
						<div className="field">
							<label>
								{t("التصنيف")}
							</label>

							<select
								value={
									restoreCategoryId
								}
								onChange={(e) =>
									handleRestoreCategoryChange(
										e.target.value,
									)
								}
							>
								<option value="">
									{t("كل التصنيفات")}
								</option>

								{categories.map(
									(c) => (
										<option
											key={
												c.id
											}
											value={
												c.id
											}
										>
											{c.name}
											{c.deletedAt
												? ` — ${t(
														"محذوف",
													)}`
												: ""}
										</option>
									),
								)}
							</select>
						</div>
					)}
				</div>

				{filteredDeletedProducts.length ===
				0 ? (
					<p className="auth-sub">
						{search.trim()
							? t(
									"لا توجد منتجات محذوفة تطابق البحث.",
								)
							: fromCategory &&
								selectedCategory
								? t(
										"لا توجد منتجات محذوفة في هذا التصنيف.",
									)
								: restoreCategoryId
									? t(
											"لا توجد منتجات محذوفة في هذا التصنيف.",
										)
									: t(
											"لا توجد منتجات محذوفة.",
										)}
					</p>
				) : (
					<div className="admin-product-list">
						{filteredDeletedProducts.map(
							(p) => {
								const category =
									getCategory(p);

								const isDescriptionExpanded =
									expandedDescriptions.has(
										p.id,
									);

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
												<strong>
													{p.name}
												</strong>
											</Link>

											<div className="admin-product-meta restore-meta">
												<span className="product-meta-info">
													{t("ID")}:{" "}
													{p.id}
												</span>

												<span className="product-meta-info">
													{t(
														"Category",
													)}
													:{" "}
													{category?.name ||
														t(
															"بدون تصنيف",
														)}
												</span>

												<span className="product-status deleted">
													{t(
														"حالة المنتج",
													)}
													:{" "}
													{t(
														"محذوف",
													)}
												</span>

												<span
													className={`category-status ${
														category?.deletedAt
															? "deleted"
															: "active"
													}`}
												>
													{t(
														"حالة التصنيف",
													)}
													:{" "}
													{category?.deletedAt
														? t(
																"محذوف",
															)
														: t(
																"Active",
															)}
												</span>

												<span className="product-price">
													{t("Price")}:{" "}
													<strong>
														{Number(
															p.price,
														).toLocaleString(
															"en-EG",
														)}{" "}
														EGP
													</strong>
												</span>

												<span className="product-meta-info">
													{t(
														"المخزون",
													)}
													:{" "}
													{p.stock}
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
													{
														p.description
													}
												</p>

												<button
													type="button"
													className="description-toggle"
													onClick={() =>
														toggleDescription(
															p.id,
														)
													}
												>
													{isDescriptionExpanded
														? t(
																"عرض أقل",
															)
														: t(
																"عرض المزيد",
															)}
												</button>
											</div>

											<div className="admin-actions">
												<button
													type="button"
													className="btn btn-outline btn-sm"
													onClick={() =>
														restoreProduct(
															p.id,
														)
													}
												>
													{t(
														"استرجاع",
													)}
												</button>
											</div>
										</div>
									</div>
								);
							},
						)}
					</div>
				)}
			</div>

			<div className="admin-section">
				<div className="admin-topbar">
					<div>
						<h2>{t("المنتجات")}</h2>

						{fromCategory &&
							selectedCategory && (
								<p className="auth-sub">
									{t("التصنيف")}:{" "}
									<strong>
										{
											selectedCategory.name
										}
									</strong>
								</p>
							)}
					</div>

					{!fromCategory && (
						<div className="field">
							<label>
								{t("التصنيف")}
							</label>

							<select
								value={categoryId}
								onChange={(e) =>
									handleCategoryChange(
										e.target.value,
									)
								}
							>
								<option value="">
									{t("كل التصنيفات")}
								</option>

								{categories.map(
									(c) => (
										<option
											key={
												c.id
											}
											value={
												c.id
											}
										>
											{c.name}
											{c.deletedAt
												? ` — ${t(
														"محذوف",
													)}`
												: ""}
										</option>
									),
								)}
							</select>
						</div>
					)}
				</div>

				<div className="admin-product-list">
					{activeProducts.length === 0 ? (
						<p className="auth-sub">
							{search.trim()
								? t(
										"لا توجد منتجات تطابق البحث.",
									)
								: t(
										"لا توجد منتجات.",
									)}
						</p>
					) : (
						activeProducts.map((p) => {
							const category =
								getCategory(p);

							const categoryDeleted =
								Boolean(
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
													images[
														p.id
													][0],
												)}
												alt={p.name}
											/>
										) : (
											<div className="product-card-placeholder">
												{t(
													"لا صورة",
												)}
											</div>
										)}
									</div>

									<div className="admin-product-main">
										<Link
											to={`/products/${p.id}`}
											className="admin-product-name"
										>
											<strong>
												{p.name}
											</strong>
										</Link>

										<div className="admin-product-meta active-meta">
											<span className="product-meta-info">
												{t("ID")}:{" "}
												{p.id}
											</span>

											<span className="product-meta-info">
												{t(
													"Category",
												)}
												:{" "}
												{category?.name ||
													t(
														"بدون تصنيف",
													)}
											</span>

											<span className="product-status active">
												{t(
													"حالة المنتج",
												)}
												:{" "}
												{t(
													"Active",
												)}
											</span>

											<span
												className={`category-status ${
													categoryDeleted
														? "deleted"
														: "active"
												}`}
											>
												{t(
													"حالة التصنيف",
												)}
												:{" "}
												{categoryDeleted
													? t(
															"محذوف",
														)
													: t(
															"Active",
														)}
											</span>

											<span className="product-price">
												{t("Price")}:{" "}
												<strong>
													{Number(
														p.price,
													).toLocaleString(
														"en-EG",
													)}{" "}
													EGP
												</strong>
											</span>

											<span className="product-meta-info">
												{t(
													"المخزون",
												)}
												: {p.stock}
											</span>
										</div>

										<p className="admin-product-description">
											{
												p.description
											}
										</p>

										<div className="admin-actions">
											<button
												type="button"
												className="btn btn-outline btn-sm"
												onClick={() =>
													startEdit(
														p,
													)
												}
											>
												{t(
													"تعديل",
												)}
											</button>

											<button
												type="button"
												className="btn btn-danger btn-sm"
												onClick={() =>
													removeProduct(
														p.id,
													)
												}
											>
												{t(
													"حذف",
												)}
											</button>

											<label className="btn btn-ghost btn-sm file-button">
												{t(
													"إضافة صور",
												)}

												<input
													hidden
													type="file"
													accept="image/*"
													multiple
													onChange={(e) =>
														addImages(
															p.id,
															e
																.target
																.files,
														)
													}
												/>
											</label>

											<label className="btn btn-ghost btn-sm file-button">
												{t(
													"استبدال الصور",
												)}

												<input
													hidden
													type="file"
													accept="image/*"
													multiple
													onChange={(e) =>
														replaceImages(
															p.id,
															e
																.target
																.files,
														)
													}
												/>
											</label>
										</div>

										<div className="image-manager">
											{(
												images[
													p.id
												] || []
											).map(
												(img) => (
													<div
														className="image-manager-item"
														key={
															img.id
														}
													>
														<img
															src={getProductImage(
																img,
															)}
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
												),
											)}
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
