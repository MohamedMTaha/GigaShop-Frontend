import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { unwrapList } from "../../lib/normalize";

export default function AdminCategories() {
	const { t } = useLanguage();
	const navigate = useNavigate();

	const [categories, setCategories] = useState([]);
	const [deleted, setDeleted] = useState([]);
	const [name, setName] = useState("");
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");

	async function load() {
		setLoading(true);
		setError("");

		try {
			const [activeRes, deletedRes] = await Promise.all([
				api.get("/categories", {
					requiresAuth: true,
				}),
				api.get("/categories?status=deleted", {
					requiresAuth: true,
				}),
			]);

			setCategories(unwrapList(activeRes));
			setDeleted(unwrapList(deletedRes));
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, []);

	async function create(e) {
		e.preventDefault();

		setError("");
		setMessage("");

		try {
			await api.post("/categories", {
				name: name.trim(),
			});

			setName("");
			setMessage(t("admin.categories.createdSuccess"));

			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function remove(id) {
		if (!window.confirm(t("admin.categories.confirmDelete"))) {
			return;
		}

		try {
			await api.delete(`/categories/${id}`);
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	async function restore(id) {
		try {
			await api.patch(`/categories/${id}/restore`);
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	function openCategoryProducts(id) {
		navigate(`/admin/products?categoryId=${id}&fromCategory=true`);
	}

	const searchQuery = search.trim().toLowerCase();

	const filteredCategories = categories.filter((category) =>
		category.name.toLowerCase().includes(searchQuery),
	);

	const filteredDeleted = deleted.filter((category) =>
		category.name.toLowerCase().includes(searchQuery),
	);

	if (loading) {
		return <Spinner />;
	}

	return (
		<div className="page container">
			<h1 className="page-title">
				{t("admin.categories.title")}
			</h1>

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
				className="card card-pad inline-form"
				onSubmit={create}
			>
				<div className="field">
					<label>{t("admin.categories.newCategoryName")}</label>

					<input
						required
						value={name}
						onChange={(e) => setName(e.target.value)}
					/>
				</div>

				<button className="btn btn-primary">
					{t("admin.categories.addCategory")}
				</button>
			</form>

			<div
				className="field"
				style={{
					maxWidth: "300px",
					marginTop: "24px",
				}}
			>
				<label>{t("admin.categories.searchByName")}</label>

				<input
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder={t("admin.categories.categoryName")}
				/>
			</div>

			<div className="admin-two-col">
				<section>
					<h2>{t("admin.categories.allCategories")}</h2>

					<div className="admin-list">
						{filteredCategories.length === 0 && (
							<div className="empty-state compact">
								{t("admin.categories.noCategories")}
							</div>
						)}

						{filteredCategories.map((category) => (
							<div
								className="card admin-list-row"
								key={category.id}
							>
								<div
									onClick={() =>
										openCategoryProducts(
											category.id,
										)
									}
									style={{ cursor: "pointer" }}
								>
									<strong>{category.name}</strong>

									<small>
										{t("common.id")}: {category.id}
									</small>

									<small>
										{t("common.status")}:{" "}
										{t("common.active")}
									</small>
								</div>

								<button
									className="btn btn-danger btn-sm"
									onClick={() =>
										remove(category.id)
									}
								>
									{t("common.delete")}
								</button>
							</div>
						))}
					</div>
				</section>

				<section>
					<h2>{t("admin.categories.deletedCategories")}</h2>

					<div className="admin-list">
						{filteredDeleted.length === 0 && (
							<div className="empty-state compact">
								{t("admin.categories.noDeletedCategories")}
							</div>
						)}

						{filteredDeleted.map((category) => (
							<div
								className="card admin-list-row"
								key={category.id}
							>
								<div
									onClick={() =>
										openCategoryProducts(
											category.id,
										)
									}
									style={{ cursor: "pointer" }}
								>
									<strong>{category.name}</strong>

									<small>
										{t("common.id")}: {category.id}
									</small>

									<small>
										{t("common.status")}:{" "}
										{t("common.deleted")}
									</small>
								</div>

								<button
									className="btn btn-outline btn-sm"
									onClick={() =>
										restore(category.id)
									}
								>
									{t("common.restore")}
								</button>
							</div>
						))}
					</div>
				</section>
			</div>
		</div>
	);
}
