import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import type { Product } from "@/data/products";

export const FREE_SHIPPING_THRESHOLD = 75;
export const STANDARD_SHIPPING = 4.95;
const STORAGE_KEY = "alorii-preview-bag";

export type CartItem = {
  key: string;
  product: Product;
  quantity: number;
  color: string;
  size?: string;
};

type CartState = { items: CartItem[] };
type CartAction =
  | { type: "hydrate"; items: CartItem[] }
  | { type: "add"; item: CartItem }
  | { type: "remove"; key: string }
  | { type: "clear" }
  | { type: "quantity"; key: string; quantity: number };

export function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type === "hydrate") return { items: action.items };
  if (action.type === "clear") return { items: [] };
  if (action.type === "remove") return { items: state.items.filter((item) => item.key !== action.key) };
  if (action.type === "quantity") {
    return {
      items: state.items.map((item) =>
        item.key === action.key ? { ...item, quantity: Math.max(1, Math.min(10, action.quantity)) } : item,
      ),
    };
  }
  const existing = state.items.find((item) => item.key === action.item.key);
  if (!existing) return { items: [...state.items, action.item] };
  return {
    items: state.items.map((item) =>
      item.key === action.item.key
        ? { ...item, quantity: Math.min(10, item.quantity + action.item.quantity) }
        : item,
    ),
  };
}

export function getShipping(subtotal: number) {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (product: Product, quantity?: number, color?: string, size?: string) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) dispatch({ type: "hydrate", items: JSON.parse(saved) as CartItem[] });
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  }, [hydrated, state.items]);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = state.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shipping = getShipping(subtotal);
    return {
      items: state.items,
      count: state.items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      isOpen,
      setIsOpen,
      addItem: (product, quantity = 1, color, size) => {
        const selectedColor = color ?? product.colors[0]?.name ?? "Default";
        const key = `${product.id}-${selectedColor}-${size ?? "one-size"}`;
        dispatch({ type: "add", item: { key, product, quantity, color: selectedColor, ...(size ? { size } : {}) } });
        setIsOpen(true);
      },
      removeItem: (key) => dispatch({ type: "remove", key }),
      updateQuantity: (key, quantity) => dispatch({ type: "quantity", key, quantity }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [isOpen, state.items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
