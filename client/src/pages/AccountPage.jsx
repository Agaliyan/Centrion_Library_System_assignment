import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api.js';
import { useCart } from '../CartContext.jsx';

export default function AccountPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { signIn } = useCart();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await apiRequest(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      await signIn(data.token, data.user);
      navigate('/');
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  return <section className="account-page"><div className="account-card"><h1>{mode === 'login' ? 'Log in' : 'Create an account'}</h1><p className="muted">{mode === 'login' ? 'Manage your cart and rentals.' : 'Save your cart and keep track of rentals.'}</p>
    <form onSubmit={submit} className="account-form">{mode === 'register' && <label>Your name<input required autoComplete="name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>}<label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label>Password<input required type="password" minLength="8" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /><small>At least 8 characters</small></label>{error && <p className="message error">{error}</p>}<button disabled={busy} className="button button-dark">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button></form>
    <p className="switch-mode">{mode === 'login' ? 'New to the library?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p><Link className="guest-link" to="/">Keep browsing as a guest</Link>
  </div></section>;
}
