import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

function extractData(res) {
	return res?.data ?? res;
}

function extractToken(res) {
	return res?.token ?? res?.data?.token;
}

export function AuthProvider({ children }) {
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);

	const loadProfile = useCallback(async () => {
		const token = localStorage.getItem("token");

		if (!token) {
			setUser(null);
			setLoading(false);
			return;
		}

		try {
			const res = await api.get("/users/me");
			setUser(extractData(res));
		} catch {
			localStorage.removeItem("token");
			setUser(null);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadProfile();
	}, [loadProfile]);

	async function login(email, password) {
		const res = await api.post("/auth/login", { email, password });
		const token = extractToken(res);
		if (!token) throw new Error("لم يتم استلام التوكن من السيرفر");
		localStorage.setItem("token", token);
		await loadProfile();
	}

	async function register(firstName, lastName, email, password) {
		const res = await api.post("/auth/register", {
			firstName,
			lastName,
			email,
			password,
		});
		const token = extractToken(res);
		if (!token) throw new Error("لم يتم استلام التوكن من السيرفر");
		localStorage.setItem("token", token);
		await loadProfile();
	}

	function logout() {
		localStorage.removeItem("token");
		setUser(null);
	}

	return (
		<AuthContext.Provider
			value={{
				user,
				loading,
				login,
				register,
				logout,
				refreshUser: loadProfile,
				isAdmin: user?.role === "admin",
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	return useContext(AuthContext);
}
