import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Spinner from "../../components/Spinner";
import { api } from "../../lib/api";
import { unwrapList } from "../../lib/normalize";
import { useLanguage } from "../../context/LanguageContext";

const STATUS_KEYS = [
	"pending",
	"confirmed",
	"shipped",
	"delivered",
	"cancelled",
];

function formatDate(date, language) {
	return new Date(date).toLocaleDateString(language === "en" ? "en-US" : "ar-EG", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

function formatPrice(price, language) {
	return Number(price).toLocaleString(language === "en" ? "en-US" : "ar-EG", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

export default function AdminOrders() {
	const { t, language } = useLanguage();
	const [orders, setOrders] = useState([]);
	const [governorates, setGovernorates] = useState([]);

	const [status, setStatus] = useState(
		() => localStorage.getItem("order_status") || "",
	);

	const [governorate, setGovernorate] = useState(
		() => localStorage.getItem("order_governorate") || "",
	);

	const [paymentMethod, setPaymentMethod] = useState(
		() => localStorage.getItem("order_payment_method") || "",
	);

	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		localStorage.setItem("order_status", status);
	}, [status]);

	useEffect(() => {
		localStorage.setItem("order_governorate", governorate);
	}, [governorate]);

	useEffect(() => {
		localStorage.setItem("order_payment_method", paymentMethod);
	}, [paymentMethod]);

	useEffect(() => {
		api
			.get("/shipping", { requiresAuth: false })
			.then((res) => {
				const rates = unwrapList(res);
				setGovernorates(rates);

				const savedGovernorate =
					localStorage.getItem("order_governorate");

				if (
					savedGovernorate &&
					!rates.some(
						(rate) =>
							rate.governorateName === savedGovernorate,
					)
				) {
					setGovernorate("");
					localStorage.removeItem("order_governorate");
				}
			})
			.catch(() => setGovernorates([]));
	}, []);

	async function load() {
		setLoading(true);

		try {
			const res = await api.get("/orders");
			setOrders(unwrapList(res));
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, []);

	async function action(id, type) {
		setError("");

		try {
			await api.post(`/orders/${id}/${type}`);
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	const filteredOrders = orders.filter((order) => {
		const searchQuery = search.trim();

		const matchesSearch =
			!searchQuery || String(order.id) === searchQuery;

		const matchesStatus =
			!status || order.orderStatus === status;

		const matchesGovernorate =
			!governorate ||
			order.shippingGovernorate === governorate;

		const matchesPaymentMethod =
			!paymentMethod ||
			order.paymentMethod === paymentMethod;

		return (
			matchesSearch &&
			matchesStatus &&
			matchesGovernorate &&
			matchesPaymentMethod
		);
	});

	if (loading) return <Spinner />;

	return (
		<div className="page container">
			<h1 className="page-title">{t("admin.orders.title")}</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="search-row">
				<input
					type="text"
					placeholder={t("admin.orders.searchPlaceholder")}
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
			</div>

			<div className="filter-row">
				<button
					type="button"
					className={`pill ${!status ? "pill-active" : ""}`}
					onClick={() => setStatus("")}>
					{t("admin.orders.allStatuses")}
				</button>

				{STATUS_KEYS.map((s) => (
					<button
						type="button"
						key={s}
						className={`pill ${
							status === s ? "pill-active" : ""
						}`}
						onClick={() => setStatus(s)}>
						{t(`orders.status.${s}`)}
					</button>
				))}
			</div>

			<div className="filter-row">
				<button
					className={`pill ${
						!governorate ? "pill-active" : ""
					}`}
					onClick={() => setGovernorate("")}>
					{t("admin.orders.allGovernorates")}
				</button>

				{governorates.map((rate) => (
					<button
						key={rate.id}
						className={`pill ${
							governorate === rate.governorateName
								? "pill-active"
								: ""
						}`}
						onClick={() =>
							setGovernorate(rate.governorateName)
						}>
						{rate.governorateName}
					</button>
				))}
			</div>

			<div className="filter-row">
				<button
					className={`pill ${
						!paymentMethod ? "pill-active" : ""
					}`}
					onClick={() => setPaymentMethod("")}>
					{t("admin.orders.allPaymentMethods")}
				</button>

				<button
					className={`pill ${
						paymentMethod === "cash"
							? "pill-active"
							: ""
					}`}
					onClick={() => setPaymentMethod("cash")}>
					{t("common.cash")}
				</button>

				<button
					className={`pill ${
						paymentMethod === "card"
							? "pill-active"
							: ""
					}`}
					onClick={() => setPaymentMethod("card")}>
					{t("common.card")}
				</button>
			</div>

			<div className="admin-list">
				{filteredOrders.length === 0 ? (
					<div className="card card-pad">
						{t("admin.orders.noOrders")}
					</div>
				) : (
					filteredOrders.map((o) => (
						<div
							className="card admin-list-row order-admin-row"
							key={o.id}>
							<div>
								<strong>{t("orders.orderNumber", { id: o.id })}</strong>

								<small>
									{t("orders.customerNumber", { id: o.userId })} —{" "}
									{formatDate(o.createdAt, language)}
								</small>
							</div>

							<span
								className={`badge badge-status-${o.orderStatus}`}>
								{t(`orders.status.${o.orderStatus}`) || o.orderStatus}
							</span>

							<div>
								<small>
									{t("orders.payment")}:{" "}
									{t(`orders.paymentStatusLabels.${o.paymentStatus}`) ||
										o.paymentStatus || "—"}
								</small>

								<br />

								<strong>
									{formatPrice(
										Number(o.subtotalAmount) +
											Number(o.shippingFee),
										language
									)}{" "}
									{t("common.currency")}
								</strong>
							</div>

							<div className="admin-actions">
								{o.orderStatus === "pending" && (
									<button
										className="btn btn-outline btn-sm"
										onClick={() =>
											action(o.id, "confirm")
										}>
										{t("admin.orders.confirm")}
									</button>
								)}

								{o.orderStatus === "confirmed" && (
									<button
										className="btn btn-outline btn-sm"
										onClick={() =>
											action(o.id, "ship")
										}>
										{t("admin.orders.ship")}
									</button>
								)}

								{o.orderStatus === "shipped" && (
									<button
										className="btn btn-outline btn-sm"
										onClick={() =>
											action(o.id, "deliver")
										}>
										{t("admin.orders.deliver")}
									</button>
								)}

								{["pending", "confirmed"].includes(
									o.orderStatus,
								) && (
									<button
										className="btn btn-danger btn-sm"
										onClick={() =>
											action(o.id, "cancel")
										}>
										{t("admin.orders.cancel")}
									</button>
								)}

								<Link
									className="btn btn-ghost btn-sm"
									to={`/admin/orders/${o.id}`}>
									{t("common.details")}
								</Link>
							</div>
						</div>
					))
				)}
			</div>
		</div>
	);
}
