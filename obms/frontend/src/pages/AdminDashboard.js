import React, { useEffect, useState } from 'react';
import { getDashboard } from '../api';

function StatCard({ label, value, prefix = '', accent }) {
  return (
    <div className="stat-card" style={accent ? { '--gold': accent } : {}}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{prefix}{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page-wrap" style={{ paddingTop:60, textAlign:'center', color:'var(--mist)' }}>
      Loading dashboard…
    </div>
  );

  return (
    <div className="page-wrap" style={{ paddingTop:32, paddingBottom:48 }}>
      <div className="page-header">
        <div>
          <div className="page-title">Admin Dashboard</div>
          <div className="page-subtitle">Overview of bookstore operations</div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Total Books"    value={data.total_books} />
        <StatCard label="Customers"      value={data.total_users} />
        <StatCard label="Total Orders"   value={data.total_orders} />
        <StatCard label="Total Revenue"  value={data.total_income.toFixed(2)} prefix="₹" />
      </div>

      {/* Two panels */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, alignItems:'start' }}>
        {/* Top Books */}
        <div className="card">
          <h3 style={{ fontFamily:'var(--font-serif)', marginBottom:20 }}>Top Selling Books</h3>
          {data.top_books.length === 0
            ? <p style={{ color:'var(--mist)', fontSize:'.9rem' }}>No sales yet.</p>
            : data.top_books.map((b, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
                <div style={{
                  width:28, height:28, borderRadius:'50%',
                  background: i === 0 ? 'var(--gold)' : 'var(--cream)',
                  color: i === 0 ? '#fff' : 'var(--mist)',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontWeight:700, fontSize:'.8rem', flexShrink:0,
                }}>{i + 1}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:500, fontSize:'.9rem' }}>{b.title}</div>
                </div>
                <div className="badge badge-gold">{b.sold} sold</div>
              </div>
          ))}
        </div>

        {/* Sales by Category */}
        <div className="card">
          <h3 style={{ fontFamily:'var(--font-serif)', marginBottom:20 }}>Sales by Category</h3>
          {data.by_category.length === 0
            ? <p style={{ color:'var(--mist)', fontSize:'.9rem' }}>No sales yet.</p>
            : data.by_category.map((c, i) => {
              const max  = data.by_category[0].sold;
              const pct  = Math.round((c.sold / max) * 100);
              return (
                <div key={i} style={{ marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:'.85rem', marginBottom:6 }}>
                    <span>{c.category}</span>
                    <span style={{ color:'var(--mist)' }}>{c.sold} sold</span>
                  </div>
                  <div style={{ height:8, background:'var(--cream)', borderRadius:4, overflow:'hidden' }}>
                    <div style={{
                      height:'100%', width:`${pct}%`,
                      background:'linear-gradient(90deg, var(--gold), var(--sienna))',
                      borderRadius:4, transition:'width .6s ease',
                    }} />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* All orders */}
      <div className="card" style={{ marginTop:24, padding:0 }}>
        <div style={{ padding:'20px 24px', borderBottom:'1px solid var(--border)' }}>
          <h3 style={{ fontFamily:'var(--font-serif)' }}>Recent Orders</h3>
        </div>
        <div style={{ overflowX:'auto' }}>
          <AllOrdersTable />
        </div>
      </div>
    </div>
  );
}

function AllOrdersTable() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { getOrders } = require('../api');

  useEffect(() => {
    getOrders().then(r => setOrders(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding:24, color:'var(--mist)' }}>Loading…</div>;
  if (!orders.length) return <div style={{ padding:24, color:'var(--mist)' }}>No orders found.</div>;

  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>#</th><th>Customer</th><th>Date</th>
          <th>Items</th><th>Total</th><th>Status</th>
        </tr>
      </thead>
      <tbody>
        {orders.slice(0,20).map(o => (
          <tr key={o.order_id}>
            <td style={{ color:'var(--mist)' }}>{o.order_id}</td>
            <td>{o.username || '—'}</td>
            <td>{o.order_date}</td>
            <td>{(o.items || []).length}</td>
            <td style={{ fontWeight:600 }}>₹{Number(o.final_amount).toFixed(2)}</td>
            <td>
              <span className={`badge ${o.payment_status === 'completed' ? 'badge-green' : 'badge-gold'}`}>
                {o.payment_status || 'completed'}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
