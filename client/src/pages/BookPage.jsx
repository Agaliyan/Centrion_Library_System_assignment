import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest, coverUrl } from '../api.js';
import { useCart } from '../CartContext.jsx';

export default function BookPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [book, setBook] = useState(null);
  const [format, setFormat] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/books/${id}`).then(({ book: loadedBook }) => {
      setBook(loadedBook);
      setFormat(loadedBook.formats[0]?.name || '');
    }).catch(reason => setError(reason.message));
  }, [id]);

  async function addToCart() {
    try {
      await addItem(book, format, Number(quantity));
      setMessage('Added to your cart.');
    } catch (reason) { setError(reason.message); }
  }

  if (error && !book) return <div className="empty-state"><h1>Book not found</h1><p>{error}</p><Link to="/">Back to the collection</Link></div>;
  if (!book) return <p className="loading">Loading book…</p>;
  const selected = book.formats.find(item => item.name === format);

  return <section className="book-detail">
    <Link to="/" className="back-link">Back to catalog</Link>
    <div className="detail-layout"><img className="detail-cover" src={coverUrl(book._id)} alt={`Cover for ${book.title}`} /><div className="detail-copy">
      <h1>{book.title}</h1><p className="detail-author">by {book.author}</p><span className="detail-category">{book.category}</span><p className="detail-description">{book.description}</p>
      <div className="rental-box"><label>Format<select value={format} onChange={event => setFormat(event.target.value)}>{book.formats.map(item => <option value={item.name} key={item.name}>{item.name}</option>)}</select></label><label>Quantity<input type="number" min="1" max={selected?.availableCopies || 1} value={quantity} onChange={event => setQuantity(event.target.value)} /></label><p className="fee">LKR {selected?.rentalFee?.toFixed(2)} <small>per copy</small></p><button className="button button-dark" disabled={!selected?.availableCopies} onClick={addToCart}>{selected?.availableCopies ? 'Add to cart' : 'Currently unavailable'}</button><p className="stock-note">{selected?.availableCopies || 0} {format} copies available</p></div>
      {message && <p className="message success">{message} <Link to="/cart">View cart</Link></p>}{error && <p className="message error">{error}</p>}
    </div></div>
  </section>;
}
