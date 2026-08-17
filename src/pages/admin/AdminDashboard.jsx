import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";

const cards = [
	["products", "المنتجات", "إضافة وتعديل المنتجات والصور", "/admin/products"],
	["categories", "التصنيفات", "إدارة التصنيفات", "/admin/categories"],
	["orders", "الطلبات", "متابعة حالات الطلبات والدفع", "/admin/orders"],
	["users", "المستخدمون", "عرض حسابات العملاء والبحث عنهم", "/admin/users"],
	["shipping", "الشحن", "إدارة أسعار الشحن للمحافظات", "/admin/shipping"],
];

export default function AdminDashboard() {
	const { t } = useLanguage();
	return (
		<div className="page container">
			<div className="admin-heading">
				<div>
					<p className="hero-eyebrow">GigaShop Admin</p>
					<h1 className="page-title">{t("لوحة التحكم")}</h1>
				</div>
			</div>
			<div className="admin-grid">
				{cards.map((card) => (
					<Link className="card admin-card" to={card[3]} key={card[0]}>
						<h3>{card[1]}</h3>
						<p>{card[2]}</p>
						<span>فتح القسم ←</span>
					</Link>
				))}
			</div>
		</div>
	);
}
