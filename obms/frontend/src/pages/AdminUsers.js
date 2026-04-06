import React, { useEffect, useState } from 'react';
import { getUsers, deleteUser } from '../api';
import { useToast, useAuth } from '../App';

export default function AdminUsers() {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const { user: me } = useAuth();

  const load = () => {
    setLoading(true);
    getUsers().then(r => setUsers(r.data)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (u) => {
    if (u.user_id === me?.user_id) { toast('Cannot delete your own account', 'error'); return; }
    if (!window.confirm(`Delete user "${u.username}"?`)) return;
    try {
      await deleteUser(u.user_id);
      toast('User deleted', 'success');
      load();
    } catch (err) {
      toast(err.response?.data?.error || 'Delete failed', 'error');
    }
  };

  const customers = users.filter(u => u.role === 'customer');
  const admins    = users.filter(u => u.role === 'admin');

  return (
    <div className="page-wrap" style={{ paddingTop:32, paddingBottom:48 }}>
      <div className="page-header">
        <div>
          <div className="page-title">User Management</div>
          <div className="page-subtitle">{users.length} registered users</div>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom:28 }}>
        <div className="stat-card">
          <div className="stat-label">Customers</div>
          <div className="stat-value">{customers.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Admins</div>
          <div className="stat-value">{admins.length}</div>
        </div>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading
          ? <div style={{ padding:32, textAlign:'center', color:'var(--mist)' }}>Loading…</div>
          : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.user_id}>
                  <td style={{ color:'var(--mist)' }}>{u.user_id}</td>
                  <td>
                    <span style={{ fontWeight:500 }}>{u.username}</span>
                    {u.user_id === me?.user_id && (
                      <span style={{ marginLeft:8, fontSize:'.72rem', color:'var(--gold)' }}>(you)</span>
                    )}
                  </td>
                  <td style={{ color:'var(--mist)' }}>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-red' : 'badge-green'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    {u.user_id !== me?.user_id && (
                      <button className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(u)}>Delete</button>
                    )}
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
