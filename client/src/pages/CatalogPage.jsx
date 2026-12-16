import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest, coverUrl } from '../api.js';

const categories = ['Fiction', 'Non-Fiction', 'Academic', 'Comics'];
const formats = ['Hardcover', 'Paperback', 'E-Book'];

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({ search: params.get('search') || '', category: params.get('category') || 'all', format: params.get('format') || 'all', availability: params.get('availability') || 'all' });
  const [result, setResult] = useState({ books: [], page: 1, pages: 1, total: 0 });
  const [error, setError] = useState('');
  const page = Number(params.get('page')) || 1;

  useEffect(() => {
    const query = new URLSearchParams({ ...form, page: String(page), limit: '8' });
    apiRequest(`/books?${query}`).then(setResult).catch(reason => setError(reason.message));
  }, [params]);

  function search(event) {
    event.preventDefault();
    setParams({ ...form, page: '1' });
  }

  function goToPage(nextPage) {
    setParams({ ...form, page: String(nextPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return <>
    <section id="catalog" className="catalog-section">
      <div className="section-heading"><div><h1>Browse books</h1><p className="section-description">Search the catalog and choose an available format to rent.</p></div><p>{result.total} books</p></div>
      <form className="filters" onSubmit={search}>
        <label className="filter-control search-field"><span>Search</span><input value={form.search} onChange={event => setForm({ ...form, search: event.target.value })} placeholder="Title, author, or description" /></label>
        <label className="filter-control"><span>Category</span><select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}><option value="all">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="filter-control"><span>Format</span><select value={form.format} onChange={event => setForm({ ...form, format: event.target.value })}><option value="all">All formats</option>{formats.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="filter-control"><span>Availability</span><select value={form.availability} onChange={event => setForm({ ...form, availability: event.target.value })}><option value="all">All books</option><option value="available">Available now</option></select></label>
        <button className="button button-dark" type="submit">Search</button>
      </form>
      {error && <p className="message error">{error}</p>}
      {result.books.length ? <div className="book-grid">{result.books.map(book => <Link className="book-card" to={`/books/${book._id}`} key={book._id}>
        <div className="cover-wrap"><img src={coverUrl(book._id)} alt={`Cover for ${book.title}`} /><span className="category-tag">{book.category}</span></div>
        <div className="book-card-copy"><h3>{book.title}</h3><p>by {book.author}</p><div className="book-card-bottom"><span>{book.formats.map(item => item.name).join(' · ')}</span><span className={book.formats.some(item => item.availableCopies > 0) ? 'stock in-stock' : 'stock'}>{book.formats.some(item => item.availableCopies > 0) ? 'Available' : 'On loan'}</span></div></div>
      </Link>)}</div> : !error && <div className="empty-state"><h3>No books found</h3><p>Try a different search or remove a filter.</p></div>}
      {result.pages > 1 && <div className="pagination"><button disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</button><span>Page {page} of {result.pages}</span><button disabled={page >= result.pages} onClick={() => goToPage(page + 1)}>Next</button></div>}
    </section>
  </>;
}
