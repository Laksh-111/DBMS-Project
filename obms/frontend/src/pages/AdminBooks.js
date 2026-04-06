import React, { useEffect, useState } from 'react';
import { getBooks, addBook, updateBook, deleteBook, getCategories } from '../api';
import { useToast } from '../App';

const EMPTY = { title:'', author:'', category:'', price:'', quantity:'' };

function BookModal({ book, onClose, onSave }) {
  const [form, setForm] = useState(book || EMPTY);
  const [busy, setBusy] = useState(false);
  const toast           = useToast();

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      if (book) {
        await updateBook(book.book_id, form);
        toast('Book updated', 'success');
      } else {
        await addBook(form);
        toast('Book added', 'success');
      }
      onSave();
    } catch (err) {
      toast(err.response?.data?.error || 'Operation failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{book ? 'Edit Book' : 'Add New Book'}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Title</label>
            <input name="title" value={form.title} onChange={handle} required />
          </div>
          <div className="form-group">
            <label>Author</label>
            <input name="author" value={form.author} onChange={handle} required />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <div className="form-group">
              <label>Category</label>
              <input name="category" value={form.category} onChange={handle} required />
            </div>
            <div className="form-group">
              <label>Price (₹)</label>
              <input name="price" type="number" step="0.01" min="0"
                value={form.price} onChange={handle} required />
            </div>
          </div>
          <div className="form-group">
            <label>Quantity in Stock</label>
            <input name="quantity" type="number" min="0"
              value={form.quantity} onChange={handle} required />
          </div>
          <div style={{ display:'flex', gap:12, justifyContent:'flex-end', marginTop:8 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : (book ? 'Update Book' : 'Add Book')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminBooks() {
  const [books, setBooks]   = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [cats, setCats]     = useState([]);
  const [modal, setModal]   = useState(null); // null | 'add' | book object
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    const { data } = await getBooks({ search, category });
    setBooks(data);
    setLoading(false);
  };

  useEffect(() => { getCategories().then(r => setCats(r.data)); }, []);
  useEffect(() => { const t = setTimeout(load, 280); return () => clearTimeout(t); }, [search, category]);

  const handleDelete = async (book) => {
    if (!window.confirm(`Delete "${book.title}"? This cannot be undone.`)) return;
    try {
      await deleteBook(book.book_id);
      toast('Book deleted', 'success');
      load();
    } catch (err) {
      toast(err.response?.data?.error || 'Delete failed', 'error');
    }
  };

  const handleSave = () => { setModal(null); load(); };

  return (
    <div className="page-wrap" style={{ paddingTop:32, paddingBottom:48 }}>
      {modal && (
        <BookModal
          book={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Manage Books</div>
          <div className="page-subtitle">{books.length} books in catalogue</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('add')}>
          + Add Book
        </button>
      </div>

      <div className="search-bar">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by title or author…" />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {cats.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading
          ? <div style={{ padding:32, textAlign:'center', color:'var(--mist)' }}>Loading…</div>
          : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th><th>Title</th><th>Author</th>
                <th>Category</th><th>Price</th><th>Stock</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map(b => (
                <tr key={b.book_id}>
                  <td style={{ color:'var(--mist)' }}>{b.book_id}</td>
                  <td style={{ fontWeight:500 }}>{b.title}</td>
                  <td style={{ color:'var(--mist)' }}>{b.author}</td>
                  <td><span className="badge badge-gold">{b.category}</span></td>
                  <td>₹{Number(b.price).toFixed(2)}</td>
                  <td>
                    <span className={`badge ${b.quantity === 0 ? 'badge-red' : b.quantity < 5 ? 'badge-gold' : 'badge-green'}`}>
                      {b.quantity}
                    </span>
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:8 }}>
                      <button className="btn btn-sm btn-outline" onClick={() => setModal(b)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(b)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
