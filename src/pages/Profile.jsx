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
			setMessage(t("profile.profileUpdated"));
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

			setMessage(t("profile.passwordChanged"));
		} catch (err) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	}

	async function deleteAccount() {
		if (!window.confirm(t("profile.confirmDelete"))) return;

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
			<h1 className="page-title">{t("profile.title")}</h1>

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
					<h3>{t("profile.personalInfo")}</h3>

					<div className="form-row">
						<div className="field">
							<label>{t("profile.firstName")}</label>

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
							<label>{t("profile.lastName")}</label>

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
						<label>{t("profile.email")}</label>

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
						{saving ? t("common.saving") : t("profile.saveChanges")}
					</button>
				</form>

				<form className="card card-pad" onSubmit={changePassword}>
					<h3>{t("profile.changePassword")}</h3>

					<div className="field">
						<label>{t("profile.currentPassword")}</label>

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
									? t("auth.hide")
									: t("auth.show")}
							</button>
						</div>
					</div>

					<div className="field">
						<label>{t("profile.newPassword")}</label>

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
									? t("auth.hide")
									: t("auth.show")}
							</button>
						</div>
					</div>

					<button
						className="btn btn-outline"
						disabled={saving}
					>
						{saving ? t("common.saving") : t("profile.changePassword")}
					</button>
				</form>

				<div className="card card-pad danger-zone">
					<h3>{t("profile.deleteAccount")}</h3>

					<p>
						{t("profile.deleteAccountDesc")}
					</p>

					<button
						className="btn btn-danger"
						onClick={deleteAccount}
					>
						{t("profile.deleteMyAccount")}
					</button>
				</div>
			</div>
		</div>
	);
}
