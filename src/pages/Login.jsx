import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
	const { login } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e) {
		e.preventDefault();
		setError("");
		setLoading(true);

		try {
			await login(email, password);
			const redirectTo = location.state?.from?.pathname || "/";
			navigate(redirectTo, { replace: true });
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="container page auth-page">
			<div className="card card-pad auth-card">
				<h1>تسجيل الدخول</h1>
				<p className="auth-sub">أهلاً بيك تاني، سجّل دخولك عشان تكمل تسوقك</p>

				{error && <div className="banner banner-error">{error}</div>}

				<form onSubmit={handleSubmit}>
					<div className="field">
						<label htmlFor="email">البريد الإلكتروني</label>
						<input
							id="email"
							type="email"
							required
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="you@example.com"
						/>
					</div>

					<div className="field">
						<label htmlFor="password">كلمة المرور</label>
						<input
							id="password"
							type="password"
							required
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder="••••••••"
						/>
					</div>

					<button className="btn btn-primary btn-block" disabled={loading}>
						{loading ? "جاري الدخول..." : "دخول"}
					</button>
				</form>

				<p className="auth-switch">
					مش عندك حساب؟ <Link to="/register">سجّل دلوقتي</Link>
				</p>
			</div>
		</div>
	);
}
