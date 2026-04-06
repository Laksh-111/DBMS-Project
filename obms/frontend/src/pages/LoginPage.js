import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../App';
import { login } from '../api';

export default function LoginPage() {
  const [form, setForm]   = useState({ email: '', password: '' });
  const [busy, setBusy]   = useState(false);
  const { signin }        = useAuth();
  const toast             = useToast();
  const navigate          = useNavigate();

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await login(form);
      signin(data.token, { username: data.username, role: data.role, user_id: data.user_id });
      toast('Welcome back, ' + data.username + '!', 'success');
      navigate(data.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      toast(err.response?.data?.error || 'Login failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Welcome Back</h1>
          <p>Sign in to your OBMS account</p>
        </div>

        <form onSubmit={submit}>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" value={form.email}
              onChange={handle} required placeholder="you@example.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input name="password" type="password" value={form.password}
              onChange={handle} required placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width:'100%' }} disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="divider" />
        <p style={{ textAlign:'center', fontSize:'.88rem', color:'var(--mist)' }}>
          Don't have an account?{' '}
          <Link to="/register">Create one</Link>
        </p>

        <div style={{ marginTop:20, padding:'14px', background:'var(--cream)', borderRadius:'var(--radius)', fontSize:'.8rem', color:'var(--mist)' }}>
          <strong style={{ color:'var(--ink)' }}>Demo credentials</strong><br />
          Admin: admin@obms.com / admin123<br />
          Customer: alice@example.com / alice123
        </div>
      </div>
    </div>
  );
}
