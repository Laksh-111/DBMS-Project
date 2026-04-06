import React, { useEffect, useState } from 'react';
import { getBooks, getCategories } from '../api';
import { useCart, useAuth, useToast } from '../App';
import { Link } from 'react-router-dom';

function BookCard({ book }) {
  const { addToCart } = useCart();
  const { user }      = useAuth();
  const toast         = useToast();

  const handleAdd = () => {
    if (!user) { toast('Please log in to add books to cart', 'info'); return; }
    if (user.role === 'admin') { toast('Admins cannot purchase books', 'info'); return; }
    addToCart(book);
    toast(`"${book.title}" added to cart`, 'success');
  };

  const outOfStock = book.quantity === 0;

  return (
    <div className="book-card">
      <div className="book-spine" />
      <div className="book-card-body">
        <div className="book-category">{book.category}</div>
        <div className="book-title">{book.title}</div>
        <div className="book-author">by {book.author}</div>
      </div>
      <div className="book-card-footer">
        <div>
          <div className="book-price">₹{Number(book.price).toFixed(2)}</div>
          <div className="book-qty">
            {outOfStock
              ? <span className="badge badge-red">Out of Stock</span>
              : <span style={{ color:'var(--sage)', fontSize:'.78rem' }}>
                  {book.quantity} in stock
                </span>
            }
          </div>
        </div>
        <button
          className="btn btn-sm btn-primary"
          onClick={handleAdd}
          disabled={outOfStock}
          style={outOfStock ? { opacity:.45, cursor:'not-allowed' } : {}}
        >
          + Cart
        </button>
      </div>
    </div>
  );
}

export default function CataloguePage() {
  const [books, setBooks]       = useState([]);
  const [cats,  setCats]        = useState([]);
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading]   = useState(true);

  const loadBooks = async () => {
    setLoading(true);
    try {
      const { data } = await getBooks({ search, category });
      setBooks(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getCategories().then(r => setCats(r.data));
  }, []);

  useEffect(() => {
    const t = setTimeout(loadBooks, 300);
    return () => clearTimeout(t);
  }, [search, category]);

  return (
    <div className="page-wrap" style={{ paddingTop: 32, paddingBottom: 48 }}>
      {/* Hero strip */}
      <div style={{
        background: 'linear-gradient(135deg, var(--ink) 0%, #2d1f0f 100%)',
        borderRadius: 'var(--radius-lg)',
        padding: '36px 40px',
        marginBottom: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 24,
      }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-serif)', color:'var(--gold-lt)', fontSize:'2rem', marginBottom:8 }}>
            Discover Your Next Read
          </h1>
          <p style={{ color:'rgba(250,247,242,.6)', fontSize:'.95rem' }}>
            Browse our curated collection of books across every genre
          </p>
        </div>
        <div style={{
          width:100, height:100, borderRadius:'50%',
          background:'rgba(201,151,58,.15)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:'3rem', flexShrink:0,
        }}>📚</div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by title or author…"
        />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {cats.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {(search || category) && (
          <button className="btn btn-outline btn-sm"
            onClick={() => { setSearch(''); setCategory(''); }}>
            Clear
          </button>
        )}
      </div>

      {/* Results info */}
      <div style={{ fontSize:'.85rem', color:'var(--mist)', marginBottom:20 }}>
        {loading ? 'Loading…' : `${books.length} book${books.length !== 1 ? 's' : ''} found`}
      </div>

      {/* Grid */}
      {!loading && books.length === 0 ? (
        <div style={{ textAlign:'center', padding:'60px 0', color:'var(--mist)' }}>
          <div style={{ fontSize:'3rem', marginBottom:12 }}>🔍</div>
          <p>No books match your search.</p>
        </div>
      ) : (
        <div className="books-grid">
          {books.map(b => <BookCard key={b.book_id} book={b} />)}
        </div>
      )}
    </div>
  );
}
