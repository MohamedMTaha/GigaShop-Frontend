import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { unwrapList } from "../../lib/normalize";

const labels = {
	pending: "Pending",
	confirmed: "Confirmed",
	shipped: "Shipped",
	delivered: "Delivered",
	cancelled: "Cancelled",
};

function formatDate(date) {
	return new Date(date).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

function formatPrice(price) {
	return Number(price).toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

export default function AdminOrders() {
	const [orders, setOrders] = useState([]);
	const [status, setStatus] = useState(() => localStorage.getItem("order_status") || "");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

  useEffect(() => {
    localStorage.setItem("order_status", status);
	}, [status])

	async function load() {
		setLoading(true);

		try {
			const res =
				status ?
					await api.get(`/orders/status/${status}`)
				:	await api.get("/orders");

			setOrders(unwrapList(res));
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, [status]);

	async function action(id, type) {
		setError("");

		try {
			await api.post(`/orders/${id}/${type}`);
			await load();
		} catch (err) {
			setError(err.message);
		}
	}

	if (loading) return <Spinner />;

	return (
		<div className="page container">
			<h1 className="page-title">Order Management</h1>

			{error && <div className="banner banner-error">{error}</div>}

			<div className="filter-row">
				<button
					className={`pill ${!status ? "pill-active" : ""}`}
					onClick={() => setStatus("")}>
					All
				</button>

				{Object.keys(labels).map((s) => (
					<button
						key={s}
						className={`pill ${status === s ? "pill-active" : ""}`}
						onClick={() => setStatus(s)}>
						{labels[s]}
					</button>
				))}
			</div>

			<div className="admin-list">
				{orders.map((o) => (
					<div className="card admin-list-row order-admin-row" key={o.id}>
						<div>
							<strong>Order</strong>

							<small>
								Customer #{o.userId} — {formatDate(o.createdAt)}
							</small>
						</div>

						<span className={`badge badge-status-${o.orderStatus}`}>
							{labels[o.orderStatus] || o.orderStatus}
						</span>

						<div>
							<small>
								Payment:{" "}
								{o.paymentStatus ?
									o.paymentStatus.charAt(0).toUpperCase() +
									o.paymentStatus.slice(1)
								:	"Unknown"}
							</small>

							<br />

							<strong>
								{formatPrice(Number(o.subtotalAmount) + Number(o.shippingFee))}{" "}
								EGP
							</strong>
						</div>

						<div className="admin-actions">
							{/*
								Confirm is available for both
								Cash and Card orders.
							*/}
							{o.orderStatus === "pending" && (
								<button
									className="btn btn-outline btn-sm"
									onClick={() => action(o.id, "confirm")}>
									Confirm
								</button>
							)}

							{o.orderStatus === "confirmed" && (
								<button
									className="btn btn-outline btn-sm"
									onClick={() => action(o.id, "ship")}>
									Ship
								</button>
							)}

							{o.orderStatus === "shipped" && (
								<button
									className="btn btn-outline btn-sm"
									onClick={() => action(o.id, "deliver")}>
									Deliver
								</button>
							)}

							{["pending", "confirmed"].includes(o.orderStatus)  && (
									<button
										className="btn btn-danger btn-sm"
										onClick={() => action(o.id, "cancel")}>
										Cancel
									</button>
								)}

							<Link
								className="btn btn-ghost btn-sm"
								to={`/admin/orders/${o.id}`}>
								Details
							</Link>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
