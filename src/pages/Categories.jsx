import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import Spinner from "../components/Spinner";
import { useLanguage } from "../context/LanguageContext";
import { unwrapList } from "../lib/normalize";

export default function Categories() {
	const { t } = useLanguage();

	const [categories, setCategories] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		api
			.get("/categories", { requiresAuth: false })
			.then((res) => setCategories(unwrapList(res)))
			.catch((err) => setError(err.message))
			.finally(() => setLoading(false));
	}, []);

	if (loading) {
		return <Spinner />;
	}

	return (
		<div className="page container">
			<h1 className="page-title">{t("categories.title")}</h1>

			{error && (
				<div className="banner banner-error">
					{error}
				</div>
			)}

			{!error && categories.length === 0 && (
				<div className="empty-state">
					{t("categories.noCategories")}
				</div>
			)}

			<div className="category-list">
				{categories.map((cat) => (
					<Link
						className="category-card card"
						key={cat.id}
						to={`/?categoryId=${cat.id}`}
					>
						<strong>{cat.name}</strong>

						<span>{t("categories.browseProducts")}</span>
					</Link>
				))}
			</div>
		</div>
	);
}
