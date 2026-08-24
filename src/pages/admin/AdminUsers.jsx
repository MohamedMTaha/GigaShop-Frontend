import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapList, unwrapData } from "../../lib/normalize";
import { useLanguage } from "../../context/LanguageContext";
import "./AdminUsers.css";

export default function AdminUsers() {
	const { t } = useLanguage();
	const [users, setUsers] = useState([]);
	const [email, setEmail] = useState("");
	const [result, setResult] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [filter, setFilter] = useState(
		() => localStorage.getItem("adminUsersFilter") || "all",
	);

	useEffect(() => {
		localStorage.setItem("adminUsersFilter", filter);
	}, [filter]);

	useEffect(() => {
		api
			.get("/users")
			.then((r) => setUsers(unwrapList(r)))
			.catch((e) => setError(e.message))
			.finally(() => setLoading(false));
	}, []);

	async function search() {
		setError("");
		setResult(null);

		const query = email.trim();

		if (!query) return;

		try {
			let r;

			if (/^\d+$/.test(query)) {
				r = await api.get(`/users/${query}`);
			} else {
				r = await api.get(
					`/users/search?email=${encodeURIComponent(query)}`,
				);
			}

			setResult(unwrapData(r));
		} catch (e) {
			setError(e.message);
		}
	}

	const filteredUsers = users.filter((user) => {
		if (filter === "active") {
			return user.deletedAt === null;
		}

		if (filter === "deleted") {
			return user.deletedAt !== null;
		}

		return true;
	});

	if (loading) return <Spinner />;

	return (
		<div className="page container">
			<h1 className="page-title">{t("admin.users.title")}</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="card card-pad search-admin">
				<div className="field">
					<label>{t("admin.users.searchLabel")}</label>

					<input
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder={t("admin.users.searchPlaceholder")}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								search();
							}
						}}
					/>
				</div>

				<button className="btn btn-primary" onClick={search}>
					{t("admin.users.searchBtn")}
				</button>

				{result && (
					<div className="search-result">
						<div className="search-result-info">
							<div className="search-result-item">
								<span className="search-result-label">
									{t("common.id")}
								</span>

								<strong>{result.id}</strong>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									{t("admin.users.name")}
								</span>

								<strong>
									{result.firstName} {result.lastName}
								</strong>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									{t("admin.users.email")}
								</span>

								<span>{result.email}</span>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									{t("admin.users.role")}
								</span>

								<span className="badge">
									{t(`common.${result.role}`) || result.role}
								</span>
							</div>
						</div>

						<Link
							className="btn btn-ghost btn-sm"
							to={`/admin/users/${result.id}`}>
							{t("common.details")}
						</Link>
					</div>
				)}
			</div>

			<div className="users-filter">
				<button
					className={`users-filter-btn ${
						filter === "all" ? "active" : ""
					}`}
					onClick={() => setFilter("all")}>
					{t("admin.users.all")}
				</button>

				<button
					className={`users-filter-btn ${
						filter === "active" ? "active" : ""
					}`}
					onClick={() => setFilter("active")}>
					{t("admin.users.active")}
				</button>

				<button
					className={`users-filter-btn ${
						filter === "deleted" ? "active" : ""
					}`}
					onClick={() => setFilter("deleted")}>
					{t("admin.users.deleted")}
				</button>
			</div>

			<div className="admin-list">
				{filteredUsers.length === 0 ? (
					<div className="card card-pad">
						{t("admin.users.noUsers")}
					</div>
				) : (
					filteredUsers.map((u) => (
						<div
							className="card admin-list-row"
							key={u.id}>
							<div>
								<strong>
									{u.firstName} {u.lastName}
								</strong>

								<small>
									{t("common.id")}: {u.id} — {u.email}
								</small>
							</div>

							<span className="badge">
								{t(`common.${u.role}`) || u.role}
							</span>

							{u.deletedAt !== null && (
								<span className="badge badge-deleted">
									{t("common.deleted")}
								</span>
							)}

							<Link
								className="btn btn-ghost btn-sm"
								to={`/admin/users/${u.id}`}>
								{t("common.details")}
							</Link>
						</div>
					))
				)}
			</div>
		</div>
	);
}
