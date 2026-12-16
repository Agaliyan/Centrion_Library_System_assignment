import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api.js';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'libraryGuestCart';

function readGuestCart() {
  try { return JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]'); }
  catch { return []; }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readGuestCart);
  const [token, setToken] = useState(localStorage.getItem('libraryToken'));

  async function refreshCart() {
    if (!localStorage.getItem('libraryToken')) return;
    const data = await apiRequest('/cart');
    setItems(data.items);
  }

  useEffect(() => {
    if (token) refreshCart().catch(() => setItems([]));
    else setItems(readGuestCart());
  }, [token]);

  useEffect(() => {
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  }, [items, token]);

  async function addItem(book, format, quantity = 1) {
    if (token) {
      await apiRequest('/cart/items', { method: 'PUT', body: JSON.stringify({ bookId: book._id, format, quantity }) });
      await refreshCart();
      return;
    }
    setItems(current => {
      const found = current.find(item => item.book._id === book._id && item.format === format);
      if (found) return current.map(item => item === found ? { ...item, quantity } : item);
      return [...current, { book, format, quantity }];
    });
  }

  async function removeItem(bookId, format) {
    if (token) {
      await apiRequest('/cart/items', { method: 'DELETE', body: JSON.stringify({ bookId, format }) });
      await refreshCart();
    } else {
      setItems(current => current.filter(item => !(item.book._id === bookId && item.format === format)));
    }
  }

  async function signIn(tokenValue, userValue) {
    localStorage.setItem('libraryToken', tokenValue);
    localStorage.setItem('libraryUser', JSON.stringify(userValue));
    const guestItems = readGuestCart();
    setToken(tokenValue);
    for (const item of guestItems) {
      await apiRequest('/cart/items', { method: 'PUT', body: JSON.stringify({ bookId: item.book._id, format: item.format, quantity: item.quantity }) });
    }
    localStorage.removeItem(GUEST_CART_KEY);
    await refreshCart();
  }

  function signOut() {
    localStorage.removeItem('libraryToken');
    localStorage.removeItem('libraryUser');
    setToken(null);
    setItems(readGuestCart());
  }

  const value = useMemo(() => ({ items, token, addItem, removeItem, signIn, signOut, refreshCart }), [items, token]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
