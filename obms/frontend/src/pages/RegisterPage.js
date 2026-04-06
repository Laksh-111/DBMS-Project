import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../App';
import { register } from '../api';

export default function RegisterPage() {
  const [form, setForm] = useState({ email:'', username:'', password:'', confirm:'' });
  const [busy, setBusy] = useState(false);
  const { signin }      = useAuth();
  const toast           = useToast();
  const navigate        = useNavigate();

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast('Passwords do not match', 'error'); return;
    }
    setBusy(true);
    try {
      const { data } = await register({ email: form.email, username: form.username, password: form.password });
      signin(data.token, { username: form.username, role: data.role });
      toast('Account created! Welcome, ' + form.username, 'success');
      navigate('/');
    } catch (err) {
      toast(err.response?.data?.error || 'Registration failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Create Account</h1>
          <p>Join the OBMS community</p>
        </div>

        <form onSubmit={submit}>
          <div className="form-group">
            <label>Username</label>
            <input name="username" value={form.username} onChange={handle}
              required minLength={3} placeholder="bookworm42" />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" value={form.email} onChange={handle}
              required placeholder="you@example.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input name="password" type="password" value={form.password} onChange={handle}
              required minLength={6} placeholder="Min. 6 characters" />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input name="confirm" type="password" value={form.confirm} onChange={handle}
              required placeholder="Repeat password" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width:'100%' }} disabled={busy}>
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="divider" />
        <p style={{ textAlign:'center', fontSize:'.88rem', color:'var(--mist)' }}>
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
