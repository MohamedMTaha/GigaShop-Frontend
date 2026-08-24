import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";

export default function Navbar() {
	const { user, logout, isAdmin } = useAuth();
	const { itemCount } = useCart();
	const { language, setLanguage, t } = useLanguage();
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

	useEffect(() => {
		document.documentElement.classList.toggle("dark", dark);
		localStorage.setItem("theme", dark ? "dark" : "light");
	}, [dark]);

	function handleSearch(e) {
		e.preventDefault();
		navigate(search.trim() ? `/?search=${encodeURIComponent(search.trim())}` : "/");
	}

	function handleLogout() {
		logout();
		navigate("/");
	}

	return (
		<header className="navbar">
			<div className="container navbar-inner">
				<Link to="/" className="navbar-logo">{t("common.appName")}</Link>

				<form className="navbar-search" onSubmit={handleSearch}>
					<input
						type="text"
						placeholder={t("nav.searchPlaceholder")}
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
					<button type="submit" aria-label={t("nav.searchAria")}>🔍</button>
				</form>

				<nav className="navbar-actions">
					<Link to="/" className="navbar-link">{t("nav.shop")}</Link>
					<Link to="/categories" className="navbar-link">{t("nav.categories")}</Link>

					{user && <Link to="/orders" className="navbar-link">{t("nav.myOrders")}</Link>}

					{isAdmin && (
						<Link to="/admin" className="navbar-link">{t("nav.dashboard")}</Link>
					)}

					{user && (
						<Link to="/profile" className="navbar-link">{t("nav.profile")}</Link>
					)}

					<Link to="/cart" className="navbar-cart" aria-label={t("cart.title")}>
						🛍️
						{itemCount > 0 && <span className="navbar-cart-badge">{itemCount}</span>}
					</Link>

					<button
						type="button"
						className="language-toggle"
						onClick={() => setLanguage(language === "ar" ? "en" : "ar")}
						title={t("nav.language")}
					>
						{language === "ar" ? "EN" : "ع"}
					</button>

					<button
						type="button"
						className="theme-toggle"
						onClick={() => setDark((v) => !v)}
						title={dark ? t("nav.lightMode") : t("nav.darkMode")}
					>
						{dark ? "☀️" : "🌙"}
					</button>

					{user ? (
						<div className="navbar-user">
							<span>{t("nav.greeting", { name: `${user.firstName} ${user.lastName}` })}</span>
							<button className="btn btn-ghost btn-sm" onClick={handleLogout}>{t("nav.logout")}</button>
						</div>
					) : (
						<Link to="/login" className="btn btn-primary btn-sm">{t("nav.login")}</Link>
					)}
				</nav>
			</div>
		</header>
	);
}
