import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Categories from "./pages/Categories";
import ProductDetail from "./pages/ProductDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminOrderDetail from "./pages/admin/AdminOrderDetail";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserDetail from "./pages/admin/AdminUserDetail";
import AdminShipping from "./pages/admin/AdminShipping";

export default function App() {
	return (
		<>
			<Navbar />
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/categories" element={<Categories />} />
				<Route path="/products/:id" element={<ProductDetail />} />
				<Route path="/login" element={<Login />} />
				<Route path="/register" element={<Register />} />

				<Route
					path="/cart"
					element={
						<ProtectedRoute>
							<Cart />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/checkout"
					element={
						<ProtectedRoute>
							<Checkout />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/orders"
					element={
						<ProtectedRoute>
							<Orders />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/orders/:id"
					element={
						<ProtectedRoute>
							<OrderDetail />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/profile"
					element={
						<ProtectedRoute>
							<Profile />
						</ProtectedRoute>
					}
				/>

				<Route
					path="/admin"
					element={
						<ProtectedRoute adminOnly>
							<AdminDashboard />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/products"
					element={
						<ProtectedRoute adminOnly>
							<AdminProducts />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/categories"
					element={
						<ProtectedRoute adminOnly>
							<AdminCategories />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/orders"
					element={
						<ProtectedRoute adminOnly>
							<AdminOrders />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/orders/:id"
					element={
						<ProtectedRoute adminOnly>
							<AdminOrderDetail />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/users"
					element={
						<ProtectedRoute adminOnly>
							<AdminUsers />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/users/:id"
					element={
						<ProtectedRoute adminOnly>
							<AdminUserDetail />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/admin/shipping"
					element={
						<ProtectedRoute adminOnly>
							<AdminShipping />
						</ProtectedRoute>
					}
				/>

				<Route path="*" element={<NotFound />} />
			</Routes>
		</>
	);
}
