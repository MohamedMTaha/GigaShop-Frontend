# GigaShop — E-Commerce Frontend

A modern customer-facing e-commerce application built with React and Vite.

GigaShop provides a complete shopping experience, including authentication, product browsing, product details, shopping cart management, checkout, online payments, and order tracking.

---

## 🔗 Related Links

* **Backend Repository:** [GitHub](https://github.com/MohamedMTaha/GigaShop)
* **Live Demo:** [GigaShop](https://giga-shop-frontend.vercel.app/)

---

## 🚀 Features

* User registration and authentication using JWT
* Product browsing and search
* Product filtering by category
* Product details with image gallery
* Shopping cart management
* Add, update, and remove cart items
* Stock-aware quantity management
* Checkout with shipping information
* Automatic shipping fee calculation
* Cash on Delivery payment
* Online card payments using Stripe
* Order creation and processing
* View previous orders
* View detailed order information
* Responsive user interface
* Arabic and English language support

---

## 🛠️ Tech Stack

### Frontend

* React
* Vite
* JavaScript
* React Router
* Stripe.js
* Stripe Elements

### Integration

* REST API
* JWT Authentication
* Stripe Payments
* Cloudinary-hosted product images

---

## 📁 Project Structure

```text
ecommerce-frontend/
│
├── src/
│   ├── components/
│   ├── contexts/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
│
├── public/
├── .env
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

---

## 🔐 Authentication

The frontend uses JWT-based authentication provided by the GigaShop backend.

After signing in, the access token is stored in `localStorage` and is included in requests to protected API endpoints.

Authentication is used for features such as:

* User profile
* Shopping cart
* Checkout
* Order history
* Order details

---

## 🛍️ Products

The application provides a complete product browsing experience.

Users can:

* Browse available products
* Search for products
* Filter products by category
* View product details
* Browse product images
* Check product availability and stock

Product data and images are retrieved from the GigaShop backend API.

---

## 🛒 Shopping Cart

Authenticated users can manage their shopping cart directly from the frontend.

Supported operations include:

* Add products to the cart
* Update item quantities
* Remove items
* View cart contents
* View subtotal
* Validate available stock before checkout

Cart operations are handled through the backend API.

---

## 📦 Checkout

The checkout flow allows users to provide their shipping information and select a payment method.

The checkout process includes:

* Shipping name
* Phone number
* Governorate
* City
* Address
* Automatic shipping fee calculation
* Order total calculation
* Cash or card payment selection

Shipping rates are retrieved from the backend and calculated based on the selected governorate.

---

## 💳 Stripe Payments

The frontend integrates with Stripe for secure online card payments.

Stripe Elements is used to securely collect card information without handling raw card details directly in the application.

The payment flow communicates with the GigaShop backend to create and confirm Stripe payments and complete the order after successful payment.

---

## 📋 Orders

Authenticated users can view and track their orders.

The orders section provides:

* Order history
* Order status
* Payment status
* Order total
* Shipping information
* Order items
* Product information
* Order details

---

## 🌐 Language Support

The application supports both:

* Arabic
* English

Translations are handled through the frontend language system and are applied across the customer-facing pages.

---

## ⚙️ Environment Variables

Create a `.env` file in the project root:

```env
VITE_API_URL=http://localhost:3000
```

For production, `VITE_API_URL` should point to the deployed GigaShop backend API.

> Never commit your `.env` file to GitHub.

---

## ▶️ Running Locally

### 1. Clone the repository

```bash
git clone https://github.com/MohamedMTaha/GigaShop-Frontend.git
cd GigaShop-Frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3000
```

### 4. Start the development server

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:5173
```

Make sure the GigaShop backend is running before starting the frontend.

---

## 🏗️ Application Flow

The frontend communicates with the GigaShop backend through REST APIs.

```text
React Frontend
      ↓
REST API
      ↓
GigaShop Backend
      ↓
PostgreSQL
```

For online payments:

```text
React Frontend
      ↓
Stripe.js / Elements
      ↓
GigaShop Backend
      ↓
Stripe
      ↓
Order Processing
```

The frontend is responsible for the user interface and client-side interactions, while authentication, business logic, order processing, inventory management, and payment handling are managed by the backend.

---

## 🌐 Deployment

The frontend is deployed separately from the backend.

* **Frontend:** Vercel
* **Backend:** Vercel
* **Database:** PostgreSQL

The production frontend communicates with the deployed GigaShop backend through its REST API.

---

## 🔗 Backend

GigaShop uses a separate backend repository for its API and business logic.

**Backend Repository:** [GigaShop Backend](https://github.com/MohamedMTaha/GigaShop)

---

## 👨‍💻 Author

Mohamed Mahmoud

---

## 📄 License

This project was built for educational and portfolio purposes.
