import { useLanguage } from "../context/LanguageContext";

export default function Spinner() {
	const { t } = useLanguage();
	return (
		<div className="spinner-wrap">
			<div className="spinner" role="status" aria-label={t("common.loading")} />
		</div>
	);
}
