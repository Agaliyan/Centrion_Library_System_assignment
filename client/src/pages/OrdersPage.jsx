import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiRequest } from '../api.js';
import { useCart } from '../CartContext.jsx';

export default function OrdersPage() {
  const { token } = useCart();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { if (token) apiRequest('/orders').then(data => setOrders(data.orders)).catch(reason => setError(reason.message)); }, [token]);
  if (!token) return <Navigate to="/account" replace />;
  return <section className="orders-page"><div className="section-heading"><div><h1>My rentals</h1></div><Link to="/" className="back-link">Browse books</Link></div>{error && <p className="message error">{error}</p>}{orders.length ? <div className="order-list">{orders.map(order => <article className="order-card" key={order._id}><div className="order-card-head"><div><strong>Order #{order._id.slice(-8)}</strong><p>Placed {new Date(order.orderDate).toLocaleDateString()}</p></div><div><span>Due date</span><strong>{new Date(order.dueDate).toLocaleDateString()}</strong></div><div><span>Total</span><strong>LKR {order.totalFee.toFixed(2)}</strong></div></div><div className="order-books">{order.books.map((book, index) => <p key={`${book.book}-${index}`}><strong>{book.title}</strong><span>{book.format} × {book.quantity}</span></p>)}</div></article>)}</div> : !error && <div className="empty-state"><h2>No rentals yet</h2><p>When you complete a rental, it will appear here.</p><Link className="button button-dark" to="/">Browse books</Link></div>}</section>;
}
