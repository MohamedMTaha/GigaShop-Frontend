import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapList, unwrapData } from "../../lib/normalize";
import "./AdminUsers.css";

export default function AdminUsers() {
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
			<h1 className="page-title">Users</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="card card-pad search-admin">
				<div className="field">
					<label>Search by email or ID</label>

					<input
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder="user@example.com or user ID"
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								search();
							}
						}}
					/>
				</div>

				<button className="btn btn-primary" onClick={search}>
					Search
				</button>

				{result && (
					<div className="search-result">
						<div className="search-result-info">
							<div className="search-result-item">
								<span className="search-result-label">
									ID
								</span>

								<strong>{result.id}</strong>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									Name
								</span>

								<strong>
									{result.firstName} {result.lastName}
								</strong>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									Email
								</span>

								<span>{result.email}</span>
							</div>

							<div className="search-result-item">
								<span className="search-result-label">
									Role
								</span>

								<span className="badge">
									{result.role}
								</span>
							</div>
						</div>

						<Link
							className="btn btn-ghost btn-sm"
							to={`/admin/users/${result.id}`}>
							Details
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
					All
				</button>

				<button
					className={`users-filter-btn ${
						filter === "active" ? "active" : ""
					}`}
					onClick={() => setFilter("active")}>
					Active
				</button>

				<button
					className={`users-filter-btn ${
						filter === "deleted" ? "active" : ""
					}`}
					onClick={() => setFilter("deleted")}>
					Deleted
				</button>
			</div>

			<div className="admin-list">
				{filteredUsers.length === 0 ? (
					<div className="card card-pad">
						No users found.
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
									ID: {u.id} — {u.email}
								</small>
							</div>

							<span className="badge">{u.role}</span>

							{u.deletedAt !== null && (
								<span className="badge badge-deleted">
									Deleted
								</span>
							)}

							<Link
								className="btn btn-ghost btn-sm"
								to={`/admin/users/${u.id}`}>
								Details
							</Link>
						</div>
					))
				)}
			</div>
		</div>
	);
}
