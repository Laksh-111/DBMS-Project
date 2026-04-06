import React, { useEffect, useState } from 'react';
import { getOrders } from '../api';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    getOrders()
      .then(r => setOrders(r.data))
      .finally(() => setLoading(false));
  }, []);

  const statusBadge = s => {
    const map = { completed:'badge-green', pending:'badge-gold', failed:'badge-red' };
    return <span className={`badge ${map[s] || 'badge-mist'}`}>{s}</span>;
  };

  if (loading) return (
    <div className="page-wrap" style={{ paddingTop:60, textAlign:'center', color:'var(--mist)' }}>
      Loading orders…
    </div>
  );

  if (orders.length === 0) return (
    <div className="page-wrap" style={{ paddingTop:80, textAlign:'center' }}>
      <div style={{ fontSize:'3.5rem', marginBottom:16 }}>📦</div>
      <h2 style={{ fontFamily:'var(--font-serif)', marginBottom:12 }}>No orders yet</h2>
      <p style={{ color:'var(--mist)' }}>Your order history will appear here.</p>
    </div>
  );

  return (
    <div className="page-wrap" style={{ paddingTop:32, paddingBottom:48 }}>
      <div className="page-header">
        <div>
          <div className="page-title">My Orders</div>
          <div className="page-subtitle">{orders.length} order{orders.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        {orders.map(order => (
          <div className="card" key={order.order_id} style={{ padding:0, overflow:'hidden' }}>
            {/* Header */}
            <div
              style={{ padding:'18px 24px', display:'flex', alignItems:'center', gap:16,
                cursor:'pointer', userSelect:'none' }}
              onClick={() => setExpanded(expanded === order.order_id ? null : order.order_id)}
            >
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:'var(--font-serif)', fontSize:'1rem' }}>
                  Order #{order.order_id}
                </div>
                <div style={{ fontSize:'.82rem', color:'var(--mist)', marginTop:2 }}>
                  {order.order_date}
                </div>
              </div>
              {statusBadge(order.payment_status || 'completed')}
              <div style={{ fontWeight:700, color:'var(--gold)' }}>
                ₹{Number(order.final_amount).toFixed(2)}
              </div>
              <div style={{ color:'var(--mist)', fontSize:'.9rem' }}>
                {expanded === order.order_id ? '▲' : '▼'}
              </div>
            </div>

            {/* Expanded */}
            {expanded === order.order_id && (
              <div style={{ borderTop:'1px solid var(--border)', padding:'18px 24px',
                background:'var(--cream)' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th>Author</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.items || []).map((item, i) => (
                      <tr key={i}>
                        <td>{item.title}</td>
                        <td style={{ color:'var(--mist)' }}>{item.author}</td>
                        <td>{item.quantity}</td>
                        <td>₹{Number(item.price).toFixed(2)}</td>
                        <td>₹{(item.price * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ marginTop:16, display:'flex', justifyContent:'flex-end', gap:32 }}>
                  <div style={{ fontSize:'.875rem' }}>
                    <span style={{ color:'var(--mist)' }}>Subtotal: </span>
                    ₹{Number(order.total_amount).toFixed(2)}
                  </div>
                  <div style={{ fontSize:'.875rem' }}>
                    <span style={{ color:'var(--mist)' }}>GST (18%): </span>
                    ₹{Number(order.gst_amount).toFixed(2)}
                  </div>
                  <div style={{ fontWeight:700 }}>
                    <span style={{ color:'var(--mist)' }}>Total: </span>
                    <span style={{ color:'var(--gold)' }}>₹{Number(order.final_amount).toFixed(2)}</span>
                  </div>
                </div>
                {order.delivery_address && (
                  <div style={{ marginTop:10, fontSize:'.85rem', color:'var(--mist)' }}>
                    Delivery: {order.delivery_address}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
