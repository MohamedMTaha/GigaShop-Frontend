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
			setError("كلمة المرور لازم تكون 8 حروف على الأقل");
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
				<h1>حساب جديد</h1>

				<p className="auth-sub">
					أنشئ حسابك في أقل من دقيقة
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
								الاسم الأول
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
								الاسم الأخير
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
							البريد الإلكتروني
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
							كلمة المرور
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
								placeholder="8 أحرف على الأقل"
							/>

							<button
								type="button"
								className="password-toggle"
								onClick={() =>
									setShowPassword(!showPassword)
								}
							>
                {/* {showPassword ? "إخفاء" : "إظهار"}*/}
                {showPassword
									? t("إخفاء")
									: t("إظهار")}
							</button>
						</div>
					</div>

					<button
						className="btn btn-primary btn-block"
						disabled={loading}
					>
						{loading
							? "جاري الإنشاء..."
							: "إنشاء الحساب"}
					</button>
				</form>

				<p className="auth-switch">
					عندك حساب بالفعل؟{" "}
					<Link to="/login">سجّل دخولك</Link>
				</p>
			</div>
		</div>
	);
}
