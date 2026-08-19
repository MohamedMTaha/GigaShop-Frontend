import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { api, ApiError } from "../lib/api";
import { normalizeCartItem, unwrapData } from "../lib/normalize";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

function extractCart(res) {
  const data = unwrapData(res);
  return data?.data ?? data ?? {};
}

function isCartNotFound(error) {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    /cart/i.test(error.message || "")
  );
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      setSubtotal(0);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const cart = extractCart(await api.get("/cart"));
      const rawItems = Array.isArray(cart?.items) ? cart.items : [];
      const normalized = rawItems
        .map(normalizeCartItem)
        .filter((item) => item.productId != null);

      setItems(normalized);
      setSubtotal(
        Number(
          cart?.subtotal ??
            normalized.reduce((sum, item) => sum + item.subtotal, 0),
        ),
      );
    } catch (requestError) {
      if (isCartNotFound(requestError)) {
        setItems([]);
        setSubtotal(0);
      } else {
        setError(requestError.message);
      }
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      refreshCart().catch(() => {});
      return;
    }

    refreshCart().catch(() => {});
  }, [user, refreshCart]);

  async function addItem(productId, quantity = 1) {
    await api.post("/cart/items", {
      productId: Number(productId),
      quantity: Number(quantity),
    });
    await refreshCart();
  }

  async function updateQuantity(productId, quantity) {
    try {
      const res = await api.patch(`/cart/items/${Number(productId)}`, {
        quantity: Number(quantity),
      });
      // console.log(res)
      const cart = res.cart;
      const rawItems = Array.isArray(cart?.items) ? cart.items : [];
      const normalized = rawItems
        .map(normalizeCartItem)
        .filter((item) => item.productId != null);

      setItems(normalized);
      setSubtotal(
        Number(
          cart?.subtotal ??
            normalized.reduce((sum, item) => sum + item.subtotal, 0),
        ),
      );
      // console.log(cart);
      // await refreshCart();
    } catch (e) {
      console.error(e);
    }
  }

  async function removeItem(productId) {
    try {
      const res = await api.delete(`/cart/items/${Number(productId)}`);
      setItems((current) =>
        current.filter((item) => String(item.productId) !== String(productId)),
      );
      const cart = res?.cart;
      const rawItems = Array.isArray(cart?.items) ? cart.items : [];
      const normalized = rawItems
        .map(normalizeCartItem)
        .filter((item) => item.productId != null);

      setItems(normalized);
      setSubtotal(
        Number(
          cart?.subtotal ??
            normalized.reduce((sum, item) => sum + item.subtotal, 0),
        ),
      );
      // await refreshCart();
    } catch (e) {
      console.error(e);
    }
  }


  async function clearCart() {
    await api.delete("/cart");
    // Do not issue another GET here. The backend may legitimately return
    // "Cart not found" after the cart has been cleared.
    setItems([]);
    setSubtotal(0);
    setError("");
  }

  const itemCount = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        loading,
        error,
        itemCount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
