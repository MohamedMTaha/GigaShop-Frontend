import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function NotFound() {
	const { t } = useLanguage();

	return (
		<div className="page container">
			<div className="empty-state">
				<h3>{t("common.pageNotFound")}</h3>
				<p>{t("common.pageNotFoundDesc")}</p>
				<Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>
					{t("common.backToHome")}
				</Link>
			</div>
		</div>
	);
}
