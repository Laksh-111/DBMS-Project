import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import './styles/global.css';
import { getMe } from './api';

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const CartContext = createContext(null);
const ToastContext = createContext(null);

export const useAuth  = () => useContext(AuthContext);
export const useCart  = () => useContext(CartContext);
export const useToast = () => useContext(ToastContext);

// ─── Toast Provider ───────────────────────────────────────────────────────────
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((msg, type = 'info') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`}>{t.msg}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── Auth Provider ────────────────────────────────────────────────────────────
function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    getMe()
      .then(r => setUser(r.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const signin = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const signout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontFamily:'var(--font-serif)', fontSize:'1.5rem', color:'var(--gold)' }}>
          Opening the shelves…
        </div>
      </div>
    </div>
  );

  return (
    <AuthContext.Provider value={{ user, signin, signout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Cart Provider ────────────────────────────────────────────────────────────
function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  const addToCart = (book) => {
    setItems(prev => {
      const existing = prev.find(i => i.book_id === book.book_id);
      if (existing) {
        if (existing.qty >= book.quantity) return prev; // respect stock
        return prev.map(i =>
          i.book_id === book.book_id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { ...book, qty: 1 }];
    });
  };

  const removeFromCart = (book_id) =>
    setItems(prev => prev.filter(i => i.book_id !== book_id));

  const updateQty = (book_id, qty) =>
    setItems(prev => prev.map(i =>
      i.book_id === book_id ? { ...i, qty: Math.max(1, Math.min(qty, i.quantity)) } : i
    ));

  const clearCart = () => setItems([]);

  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQty, clearCart, total, count }}>
      {children}
    </CartContext.Provider>
  );
}

// ─── Route Guards ─────────────────────────────────────────────────────────────
function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}
function AdminRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role !== 'admin') return <Navigate to="/" />;
  return children;
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { user, signout } = useAuth();
  const { count }         = useCart();
  const navigate          = useNavigate();

  const handleLogout = () => { signout(); navigate('/login'); };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand">
          <span>OBMS</span> Bookstore
        </NavLink>
        <div className="navbar-links">
          <NavLink to="/"       end>Catalogue</NavLink>
          {user && <NavLink to="/orders">My Orders</NavLink>}
          {user?.role === 'admin' && <>
            <NavLink to="/admin">Dashboard</NavLink>
            <NavLink to="/admin/books">Manage Books</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
          </>}
        </div>
        <div className="navbar-end">
          {user ? <>
            <span className="navbar-user">{user.username}</span>
            {user.role !== 'admin' && (
              <NavLink to="/cart" style={{ position:'relative', color:'rgba(250,247,242,.75)' }}>
                🛒
                {count > 0 && (
                  <span className="cart-badge-count">{count}</span>
                )}
              </NavLink>
            )}
            <button className="btn btn-sm btn-outline" onClick={handleLogout}
              style={{ borderColor:'rgba(255,255,255,.25)', color:'rgba(250,247,242,.75)' }}>
              Logout
            </button>
          </> : <>
            <NavLink to="/login"    className="btn btn-sm btn-outline"
              style={{ borderColor:'rgba(255,255,255,.25)', color:'rgba(250,247,242,.75)' }}>Login</NavLink>
            <NavLink to="/register" className="btn btn-sm btn-primary">Sign Up</NavLink>
          </>}
        </div>
      </div>
    </nav>
  );
}

// ─── Lazy page imports ────────────────────────────────────────────────────────
import LoginPage    from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CataloguePage from './pages/CataloguePage';
import CartPage     from './pages/CartPage';
import OrdersPage   from './pages/OrdersPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminBooks   from './pages/AdminBooks';
import AdminUsers   from './pages/AdminUsers';

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main style={{ minHeight: 'calc(100vh - 62px)' }}>
              <Routes>
                <Route path="/login"    element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/"         element={<CataloguePage />} />
                <Route path="/cart"     element={<PrivateRoute><CartPage /></PrivateRoute>} />
                <Route path="/orders"   element={<PrivateRoute><OrdersPage /></PrivateRoute>} />
                <Route path="/admin"         element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/admin/books"   element={<AdminRoute><AdminBooks /></AdminRoute>} />
                <Route path="/admin/users"   element={<AdminRoute><AdminUsers /></AdminRoute>} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
