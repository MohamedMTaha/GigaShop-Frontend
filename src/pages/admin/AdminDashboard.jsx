import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";

const cardKeys = [
	["products", "admin.cards.products.title", "admin.cards.products.desc", "/admin/products"],
	["categories", "admin.cards.categories.title", "admin.cards.categories.desc", "/admin/categories"],
	["orders", "admin.cards.orders.title", "admin.cards.orders.desc", "/admin/orders"],
	["users", "admin.cards.users.title", "admin.cards.users.desc", "/admin/users"],
	["shipping", "admin.cards.shipping.title", "admin.cards.shipping.desc", "/admin/shipping"],
];

export default function AdminDashboard() {
	const { t } = useLanguage();
	return (
		<div className="page container">
			<div className="admin-heading">
				<div>
					<p className="hero-eyebrow">{t("common.appName")} {t("common.admin")}</p>
					<h1 className="page-title">{t("admin.dashboard")}</h1>
				</div>
			</div>
			<div className="admin-grid">
				{cardKeys.map((card) => (
					<Link className="card admin-card" to={card[3]} key={card[0]}>
						<h3>{t(card[1])}</h3>
						<p>{t(card[2])}</p>
						<span>{t("admin.openSection")}</span>
					</Link>
				))}
			</div>
		</div>
	);
}
