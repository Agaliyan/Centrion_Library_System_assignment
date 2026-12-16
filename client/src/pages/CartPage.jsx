import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, coverUrl } from '../api.js';
import { useCart } from '../CartContext.jsx';

export default function CartPage() {
  const { items, token, addItem, removeItem, refreshCart } = useCart();
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [emailMessage, setEmailMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const total = items.reduce((sum, item) => {
    const format = item.book.formats.find(value => value.name === item.format);
    return sum + (format?.rentalFee || 0) * item.quantity;
  }, 0);

  async function checkout() {
    if (!token) return;
    setBusy(true); setError('');
    try {
      const result = await apiRequest('/orders/checkout', { method: 'POST', body: JSON.stringify({}) });
      setOrder(result.order);
      setEmailMessage(result.email.sent ? 'Confirmation email sent.' : result.email.reason);
      await refreshCart();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  if (order) return <section className="confirmation-card"><h1>Rental complete</h1><p>Your order <strong>#{order._id}</strong> is confirmed.</p><div className="confirmation-dates"><div><span>Rented on</span><strong>{new Date(order.orderDate).toLocaleDateString()}</strong></div><div><span>Due date</span><strong>{new Date(order.dueDate).toLocaleDateString()}</strong></div><div><span>Total</span><strong>LKR {order.totalFee.toFixed(2)}</strong></div></div><p className="muted">{emailMessage}</p><Link className="button button-dark" to="/orders">See my rentals</Link></section>;

  return <section className="cart-page"><div className="section-heading"><div><h1>Rental cart</h1></div><Link to="/" className="back-link">Continue browsing</Link></div>
    {items.length ? <div className="cart-layout"><div className="cart-items">{items.map(item => {
      const book = item.book;
      const format = book.formats.find(value => value.name === item.format);
      return <article className="cart-row" key={`${book._id}-${item.format}`}><img src={coverUrl(book._id)} alt="" /><div className="cart-item-info"><Link to={`/books/${book._id}`}><h2>{book.title}</h2></Link><p>{book.author} · {item.format}</p><label className="quantity-label">Qty <input type="number" min="1" max={format?.availableCopies || 1} value={item.quantity} onChange={event => addItem(book, item.format, Number(event.target.value)).catch(reason => setError(reason.message))} /></label></div><div className="cart-row-price"><strong>LKR {((format?.rentalFee || 0) * item.quantity).toFixed(2)}</strong><button onClick={() => removeItem(book._id, item.format).catch(reason => setError(reason.message))}>Remove</button></div></article>;
    })}</div><aside className="checkout-card"><h2>Order summary</h2><div><span>{items.reduce((sum, item) => sum + item.quantity, 0)} items</span><strong>LKR {total.toFixed(2)}</strong></div><p>Flat rental fee per selected format. Due in 14 days.</p>{error && <p className="message error">{error}</p>}{token ? <button className="button button-dark" disabled={busy} onClick={checkout}>{busy ? 'Completing rental…' : 'Complete rental'}</button> : <><p className="login-note">Log in or create an account to save your rental.</p><Link to="/account" className="button button-dark">Log in to continue</Link></>}</aside></div> : <div className="empty-state"><div className="empty-bag">◇</div><h2>Your cart is waiting for a story.</h2><p>Browse the collection and add a book to start a rental.</p><Link to="/" className="button button-dark">Browse books</Link></div>}
  </section>;
}
