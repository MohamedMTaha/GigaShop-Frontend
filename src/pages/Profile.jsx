import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Profile() {
	const { t } = useLanguage();
	const { user, logout, refreshUser } = useAuth();
	const navigate = useNavigate();

	const [profile, setProfile] = useState({
		firstName: "",
		lastName: "",
		email: "",
	});

	const [passwords, setPasswords] = useState({
		currentPassword: "",
		newPassword: "",
	});

	const [showCurrentPassword, setShowCurrentPassword] = useState(false);
	const [showNewPassword, setShowNewPassword] = useState(false);

	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (user) {
			setProfile({
				firstName: user.firstName || "",
				lastName: user.lastName || "",
				email: user.email || "",
			});
		}
	}, [user]);

	async function saveProfile(e) {
		e.preventDefault();
		setError("");
		setMessage("");
		setSaving(true);

		try {
			await api.patch("/users/me", profile);
			await refreshUser();
			setMessage("تم تحديث بيانات الحساب بنجاح");
		} catch (err) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	}

	async function changePassword(e) {
		e.preventDefault();
		setError("");
		setMessage("");
		setSaving(true);

		try {
			await api.patch("/users/me/password", passwords);

			setPasswords({
				currentPassword: "",
				newPassword: "",
			});

			setShowCurrentPassword(false);
			setShowNewPassword(false);

			setMessage("تم تغيير كلمة المرور بنجاح");
		} catch (err) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	}

	async function deleteAccount() {
		if (!window.confirm(t("هل أنت متأكد من حذف حسابك؟"))) return;

		setError("");
		setMessage("");

		try {
			await api.delete("/users/me");
			logout();
			navigate("/", { replace: true });
		} catch (err) {
			setError(err.message);
		}
	}

	return (
		<div className="page container">
			<h1 className="page-title">{t("حسابي")}</h1>

			{message && (
				<div className="banner banner-success">
					{message}
				</div>
			)}

			{error && (
				<div className="banner banner-error">
					{error}
				</div>
			)}

			<div className="profile-grid">
				<form className="card card-pad" onSubmit={saveProfile}>
					<h3>{t("البيانات الشخصية")}</h3>

					<div className="form-row">
						<div className="field">
							<label>الاسم الأول</label>

							<input
								required
								value={profile.firstName}
								onChange={(e) =>
									setProfile({
										...profile,
										firstName: e.target.value,
									})
								}
							/>
						</div>

						<div className="field">
							<label>الاسم الأخير</label>

							<input
								required
								value={profile.lastName}
								onChange={(e) =>
									setProfile({
										...profile,
										lastName: e.target.value,
									})
								}
							/>
						</div>
					</div>

					<div className="field">
						<label>البريد الإلكتروني</label>

						<input
							type="email"
							required
							value={profile.email}
							onChange={(e) =>
								setProfile({
									...profile,
									email: e.target.value,
								})
							}
						/>
					</div>

					<button
						className="btn btn-primary"
						disabled={saving}
					>
						حفظ التغييرات
					</button>
				</form>

				<form className="card card-pad" onSubmit={changePassword}>
					<h3>{t("تغيير كلمة المرور")}</h3>

					<div className="field">
						<label>{t("كلمة المرور الحالية")}</label>

						<div className="password-input">
							<input
								type={
									showCurrentPassword
										? "text"
										: "password"
								}
								required
								value={passwords.currentPassword}
								onChange={(e) =>
									setPasswords({
										...passwords,
										currentPassword: e.target.value,
									})
								}
							/>

							<button
								type="button"
								className="password-toggle"
								onClick={() =>
									setShowCurrentPassword(
										!showCurrentPassword
									)
								}
							>
								{showCurrentPassword
									? t("إخفاء")
									: t("إظهار")}
							</button>
						</div>
					</div>

					<div className="field">
						<label>{t("كلمة المرور الجديدة")}</label>

						<div className="password-input">
							<input
								type={
									showNewPassword
										? "text"
										: "password"
								}
								minLength="8"
								required
								value={passwords.newPassword}
								onChange={(e) =>
									setPasswords({
										...passwords,
										newPassword: e.target.value,
									})
								}
							/>

							<button
								type="button"
								className="password-toggle"
								onClick={() =>
									setShowNewPassword(
										!showNewPassword
									)
								}
							>
								{showNewPassword
									? t("إخفاء")
									: t("إظهار")}
							</button>
						</div>
					</div>

					<button
						className="btn btn-outline"
						disabled={saving}
					>
						{t("تغيير كلمة المرور")}
					</button>
				</form>

				<div className="card card-pad danger-zone">
					<h3>{t("حذف الحساب")}</h3>

					<p>
						حذف الحساب إجراء لا يُنصح به إلا إذا كنت متأكدًا.
					</p>

					<button
						className="btn btn-danger"
						onClick={deleteAccount}
					>
						حذف حسابي
					</button>
				</div>
			</div>
		</div>
	);
}
