import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { unwrapList } from "../../lib/normalize";

function formatShippingFee(fee, language) {
	return Number(fee).toLocaleString(
		language === "en" ? "en-US" : "ar-EG",
		{
			maximumFractionDigits: 2,
		},
	);
}

export default function AdminShipping() {
	const { t, language } = useLanguage();

	const [rates, setRates] = useState([]);
	const [form, setForm] = useState({
		governorateName: "",
		shippingFee: "",
	});
	const [editing, setEditing] = useState(null);
	const [search, setSearch] = useState("");
	const [error, setError] = useState("");

	async function load() {
		try {
			const r = await api.get("/shipping", {
				requiresAuth: false,
			});

			setRates(unwrapList(r));
		} catch (e) {
			setError(e.message);
		}
	}

	useEffect(() => {
		load();
	}, []);

	async function save(e) {
		e.preventDefault();
		setError("");

		try {
			if (editing) {
				await api.patch(`/shipping/${editing}`, {
					shippingFee: Number(form.shippingFee),
				});
			} else {
				await api.post("/shipping", {
					governorateName: form.governorateName,
					shippingFee: Number(form.shippingFee),
				});
			}

			setForm({
				governorateName: "",
				shippingFee: "",
			});

			setEditing(null);

			await load();
		} catch (e) {
			setError(e.message);
		}
	}

	async function remove(id) {
		if (!window.confirm(t("admin.shipping.confirmDelete"))) return;

		try {
			await api.delete(`/shipping/${id}`);
			await load();
		} catch (e) {
			setError(e.message);
		}
	}

	const searchQuery = search.trim().toLowerCase();

	const filteredRates = rates.filter((rate) =>
		rate.governorateName.toLowerCase().includes(searchQuery),
	);

	return (
		<div className="page container">
			<h1 className="page-title">{t("admin.shipping.title")}</h1>

			{error && (
				<div className="banner banner-error">
					{error}
				</div>
			)}

			<form
				className="card card-pad inline-form"
				onSubmit={save}>
				<div className="field">
					<label>{t("admin.shipping.governorate")}</label>

					<input
						disabled={!!editing}
						required
						value={form.governorateName}
						onChange={(e) =>
							setForm({
								...form,
								governorateName: e.target.value,
							})
						}
					/>
				</div>

				<div className="field">
					<label>{t("admin.shipping.shippingFee")}</label>

					<input
						type="number"
						min="0"
						step="0.01"
						required
						value={form.shippingFee}
						onChange={(e) =>
							setForm({
								...form,
								shippingFee: e.target.value,
							})
						}
					/>
				</div>

				<button className="btn btn-primary">
					{editing ? t("common.save") : t("common.add")}
				</button>

				{editing && (
					<button
						type="button"
						className="btn btn-ghost"
						onClick={() => {
							setEditing(null);

							setForm({
								governorateName: "",
								shippingFee: "",
							});
						}}>
						{t("common.cancel")}
					</button>
				)}
			</form>

			<div
				className="field"
				style={{
					maxWidth: "300px",
					marginTop: "24px",
				}}>
				<label>{t("admin.shipping.searchByGovernorate")}</label>

				<input
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder={t("admin.shipping.governoratePlaceholder")}
				/>
			</div>

			<div className="admin-list">
				{filteredRates.map((r) => (
					<div
						className="card admin-list-row"
						key={r.id}>
						<div>
							<strong>{r.governorateName}</strong>

							<small>
								{formatShippingFee(r.shippingFee, language)}{" "}
								{t("common.currency")}
							</small>
						</div>

						<div className="admin-actions">
							<button
								className="btn btn-outline btn-sm"
								onClick={() => {
									setEditing(r.id);

									setForm({
										governorateName:
											r.governorateName,
										shippingFee:
											r.shippingFee,
									});
								}}>
								{t("common.edit")}
							</button>

							<button
								className="btn btn-danger btn-sm"
								onClick={() => remove(r.id)}>
								{t("common.delete")}
							</button>
						</div>
					</div>
				))}

				{filteredRates.length === 0 && (
					<div className="empty-state compact">
						{t("admin.shipping.noRates")}
					</div>
				)}
			</div>
		</div>
	);
}
