import { Link } from "react-router-dom";

export default function NotFound() {
	return (
		<div className="page container">
			<div className="empty-state">
				<h3>الصفحة غير موجودة</h3>
				<p>الرابط اللي فتحته مش موجود</p>
				<Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
					الرجوع للرئيسية
				</Link>
			</div>
		</div>
	);
}
