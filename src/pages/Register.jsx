import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Register() {
	const { register } = useAuth();
	const navigate = useNavigate();

	const [form, setForm] = useState({
		firstName: "",
		lastName: "",
		email: "",
		password: "",
	});

	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);

	const { t } = useLanguage();

	function update(field, value) {
		setForm((f) => ({ ...f, [field]: value }));
	}

	async function handleSubmit(e) {
		e.preventDefault();
		setError("");

		if (form.password.length < 8) {
			setError(t("auth.passwordMinLength"));
			return;
		}

		setLoading(true);

		try {
			await register(
				form.firstName,
				form.lastName,
				form.email,
				form.password
			);

			navigate("/", { replace: true });
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="container page auth-page">
			<div className="card card-pad auth-card">
				<h1>{t("auth.registerTitle")}</h1>

				<p className="auth-sub">
					{t("auth.registerSub")}
				</p>

				{error && (
					<div className="banner banner-error">
						{error}
					</div>
				)}

				<form onSubmit={handleSubmit}>
					<div className="form-row">
						<div className="field">
							<label htmlFor="firstName">
								{t("auth.firstName")}
							</label>

							<input
								id="firstName"
								required
								value={form.firstName}
								onChange={(e) =>
									update(
										"firstName",
										e.target.value
									)
								}
							/>
						</div>

						<div className="field">
							<label htmlFor="lastName">
								{t("auth.lastName")}
							</label>

							<input
								id="lastName"
								required
								value={form.lastName}
								onChange={(e) =>
									update(
										"lastName",
										e.target.value
									)
								}
							/>
						</div>
					</div>

					<div className="field">
						<label htmlFor="email">
							{t("auth.email")}
						</label>

						<input
							id="email"
							type="email"
							required
							value={form.email}
							onChange={(e) =>
								update("email", e.target.value)
							}
						/>
					</div>

					<div className="field">
						<label htmlFor="password">
							{t("auth.password")}
						</label>

						<div className="password-input">
							<input
								id="password"
								type={
									showPassword
										? "text"
										: "password"
								}
								required
								value={form.password}
								onChange={(e) =>
									update(
										"password",
										e.target.value
									)
								}
								placeholder={t("auth.passwordPlaceholder")}
							/>

							<button
								type="button"
								className="password-toggle"
								onClick={() =>
									setShowPassword(!showPassword)
								}
							>
								{showPassword
									? t("auth.hide")
									: t("auth.show")}
							</button>
						</div>
					</div>

					<button
						className="btn btn-primary btn-block"
						disabled={loading}
					>
						{loading
							? t("auth.creatingAccount")
							: t("auth.register")}
					</button>
				</form>

				<p className="auth-switch">
					{t("auth.haveAccount")}{" "}
					<Link to="/login">{t("auth.login")}</Link>
				</p>
			</div>
		</div>
	);
}
