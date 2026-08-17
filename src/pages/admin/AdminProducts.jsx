import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { unwrapList, getProductImage } from "../../lib/normalize";

const empty = {
	name: "",
	description: "",
	price: "",
	categoryId: "",
	stock: "",
};

export default function AdminProducts() {
	const { t } = useLanguage();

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

	async function load() {
		setLoading(true);
		setError("");

		try {
			const [p, c, d] = await Promise.all([
				api.get("/products", { requiresAuth: false }),
				api.get("/categories", { requiresAuth: false }),
				api.get("/products?status=deleted", {
					requiresAuth: false,
				}),
			]);

			const list = unwrapList(p);
			const deletedList = unwrapList(d);

			setProducts(list);
			setDeletedProducts(deletedList);
			setCategories(unwrapList(c));

			const entries = await Promise.all(
				list.map(async (product) => {
					try {
						const r = await api.get(`/products/${product.id}/images`, {
							requiresAuth: false,
						});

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
		setForm(empty);
		setImageFiles([]);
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

				setMessage(t("تم تحديث المنتج"));
			} else {
				const res = await api.post("/products", {
					name: form.name,
					description: form.description,
					price: Number(form.price),
					categoryId: Number(form.categoryId),
					stock: Number(form.stock),
				});

				productId = res.data?.id ?? res.id;

				setMessage(t("تم إنشاء المنتج"));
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
		if (!window.confirm(t("حذف المنتج؟"))) {
			return;
		}

		try {
			await api.delete(`/products/${id}`);
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function restoreProduct(id) {
		try {
			setError("");
			setMessage("");

			await api.patch(`/products/${id}/restore`);

			setMessage(t("تم استرجاع المنتج بنجاح"));

			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function deleteImage(productId, imageId) {
		if (!window.confirm(t("حذف الصورة؟"))) {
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
			await api.post(`/products/${productId}/images`, fd, { isFormData: true });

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

	if (loading) {
		return <Spinner />;
	}

	return (
		<div className="page container">
			<div className="admin-topbar">
				<h1 className="page-title">
					{editing ? t("تعديل المنتج") : t("إدارة المنتجات")}
				</h1>

				{editing && (
					<button className="btn btn-ghost" onClick={reset}>
						{t("إلغاء التعديل")}
					</button>
				)}
			</div>

			{error && <div className="banner banner-error">{error}</div>}

			{message && <div className="banner banner-success">{message}</div>}

			<form className="card card-pad admin-form" onSubmit={save}>
				<h3>{editing ? t("بيانات المنتج") : t("إضافة منتج جديد")}</h3>

				<div className="form-row">
					<div className="field">
						<label>{t("اسم المنتج")}</label>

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
						<label>{t("التصنيف")}</label>

						<select
							required
							value={form.categoryId}
							onChange={(e) =>
								setForm({
									...form,
									categoryId: e.target.value,
								})
							}>
							<option value="">{t("اختر التصنيف")}</option>

							{categories.map((c) => (
								<option key={c.id} value={c.id}>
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
								description: e.target.value,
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
						<label>{t("المخزون")}</label>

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
						{t("صور المنتج")} {editing ? t("(اختياري لإضافة صور)") : ""}
					</label>

					<input
						type="file"
						accept="image/*"
						multiple
						onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
					/>
				</div>

				<button className="btn btn-primary" disabled={busy}>
					{busy ?
						t("جاري الحفظ...")
					: editing ?
						t("حفظ التعديلات")
					:	t("إضافة المنتج")}
				</button>
			</form>

			<div className="card card-pad restore-product-box">
				<h3>{t("استرجاع المنتجات المحذوفة")}</h3>

				{deletedProducts.length === 0 ?
					<p className="auth-sub">{t("لا توجد منتجات محذوفة.")}</p>
				:	<div className="admin-product-list">
						{deletedProducts.map((p) => (
							<div className="card admin-product-card" key={p.id}>
								<div className="admin-product-main">
									<strong className="admin-product-name">{p.name}</strong>

									<div className="admin-product-meta">
										<span>
											{t("ID")}: {p.id}
										</span>

										<span>{Number(p.price).toLocaleString("en-EG")} EGP</span>

										<span>
											{t("المخزون:")} {p.stock}
										</span>
									</div>

									<p>{p.description}</p>

									<div className="admin-actions">
										<button
											type="button"
											className="btn btn-outline btn-sm"
											onClick={() => restoreProduct(p.id)}>
											{t("استرجاع")}
										</button>
									</div>
								</div>
							</div>
						))}
					</div>
				}
			</div>

			<div className="admin-section">
				<h2>{t("المنتجات")}</h2>

				<div className="admin-product-list">
					{products.map((p) => (
						<div className="card admin-product-card" key={p.id}>
							<div className="admin-product-image">
								{getProductImage(images[p.id]?.[0]) ?
									<img src={getProductImage(images[p.id][0])} alt={p.name} />
								:	<div className="product-card-placeholder">{t("لا صورة")}</div>}
							</div>

							<div className="admin-product-main">
								<strong className="admin-product-name">{p.name}</strong>

								<div className="admin-product-meta">
									<span>
										{p.categoryName ||
											p.category_name ||
											categories.find(
												(c) =>
													String(c.id) ===
													String(p.categoryId ?? p.category_id),
											)?.name ||
											t("بدون تصنيف")}
									</span>

									<span>{Number(p.price).toLocaleString("en-EG")} EGP</span>

									<span>
										{t("المخزون:")} {p.stock}
									</span>
								</div>

								<p>{p.description}</p>

								<div className="admin-actions">
									<button
										className="btn btn-outline btn-sm"
										onClick={() => startEdit(p)}>
										{t("تعديل")}
									</button>

									<button
										className="btn btn-danger btn-sm"
										onClick={() => removeProduct(p.id)}>
										{t("حذف")}
									</button>

									<label className="btn btn-ghost btn-sm file-button">
										{t("إضافة صور")}

										<input
											hidden
											type="file"
											accept="image/*"
											multiple
											onChange={(e) => addImages(p.id, e.target.files)}
										/>
									</label>

									<label className="btn btn-ghost btn-sm file-button">
										{t("استبدال الصور")}

										<input
											hidden
											type="file"
											accept="image/*"
											multiple
											onChange={(e) => replaceImages(p.id, e.target.files)}
										/>
									</label>
								</div>

								<div className="image-manager">
									{(images[p.id] || []).map((img) => (
										<div className="image-manager-item" key={img.id}>
											<img src={getProductImage(img)} alt="" />

											<button
												className="image-delete"
												onClick={() => deleteImage(p.id, img.id)}>
												×
											</button>
										</div>
									))}
								</div>
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
