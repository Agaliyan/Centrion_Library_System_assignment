import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useCart } from './CartContext.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import BookPage from './pages/BookPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import CartPage from './pages/CartPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';

function Header() {
  const { items, token, signOut } = useCart();

  return <header className="site-header">
    <div className="header-inner">
      <Link to="/" className="brand"><span className="brand-mark">C</span><span>Centrion <small>Library</small></span></Link>
      <nav aria-label="Main navigation">
        <NavLink to="/">Browse</NavLink>
        {token && <NavLink to="/orders">My rentals</NavLink>}
        <NavLink to="/cart" className="cart-link">Cart <span className="cart-count">{items.reduce((sum, item) => sum + item.quantity, 0)}</span></NavLink>
        {token ? <button className="nav-button" onClick={signOut}>Sign out</button> : <NavLink to="/account">Log in</NavLink>}
      </nav>
    </div>
  </header>;
}

export default function App() {
  return <><Header /><main className="page-shell"><Routes>
    <Route path="/" element={<CatalogPage />} />
    <Route path="/books/:id" element={<BookPage />} />
    <Route path="/account" element={<AccountPage />} />
    <Route path="/cart" element={<CartPage />} />
    <Route path="/orders" element={<OrdersPage />} />
    <Route path="*" element={<div className="empty-state"><h1>Page not found</h1><Link to="/">Return to the catalog</Link></div>} />
  </Routes></main><footer className="site-footer">Centrion Library</footer></>;
}
