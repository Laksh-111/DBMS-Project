import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart, useToast } from '../App';
import { placeOrder } from '../api';

export default function CartPage() {
  const { items, removeFromCart, updateQty, clearCart, total, count } = useCart();
  const toast    = useToast();
  const navigate = useNavigate();
  const [step, setStep]   = useState('cart'); // cart | checkout | success
  const [busy, setBusy]   = useState(false);
  const [order, setOrder] = useState(null);
  const [form, setForm]   = useState({
    delivery_address: '',
    payment_method:   'cash_on_delivery',
  });

  const gst   = total * 0.18;
  const final = total + gst;

  const handleCheckout = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await placeOrder({
        items: items.map(i => ({ book_id: i.book_id, quantity: i.qty })),
        delivery_address: form.delivery_address,
        payment_method:   form.payment_method,
      });
      setOrder(data);
      clearCart();
      setStep('success');
    } catch (err) {
      toast(err.response?.data?.error || 'Order failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (step === 'success') return (
    <div className="page-wrap" style={{ paddingTop:60, paddingBottom:60, maxWidth:520 }}>
      <div className="card" style={{ textAlign:'center', padding:48 }}>
        <div style={{ fontSize:'3.5rem', marginBottom:16 }}>🎉</div>
        <h2 style={{ fontFamily:'var(--font-serif)', fontSize:'1.8rem', marginBottom:12 }}>
          Order Confirmed!
        </h2>
        <p style={{ color:'var(--mist)', marginBottom:24 }}>
          Your order #{order?.order_id} has been placed successfully.
        </p>
        <div style={{ background:'var(--cream)', borderRadius:'var(--radius)', padding:20, textAlign:'left', marginBottom:24 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
            <span style={{ color:'var(--mist)' }}>Subtotal</span>
            <span>₹{Number(order?.total).toFixed(2)}</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
            <span style={{ color:'var(--mist)' }}>GST (18%)</span>
            <span>₹{Number(order?.gst).toFixed(2)}</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontWeight:600, borderTop:'1px solid var(--border)', paddingTop:8 }}>
            <span>Total Paid</span>
            <span style={{ color:'var(--gold)' }}>₹{Number(order?.final).toFixed(2)}</span>
          </div>
        </div>
        <div style={{ display:'flex', gap:12, justifyContent:'center' }}>
          <button className="btn btn-outline" onClick={() => navigate('/orders')}>View Orders</button>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Continue Shopping</button>
        </div>
      </div>
    </div>
  );

  if (items.length === 0) return (
    <div className="page-wrap" style={{ paddingTop:80, textAlign:'center' }}>
      <div style={{ fontSize:'4rem', marginBottom:16 }}>🛒</div>
      <h2 style={{ fontFamily:'var(--font-serif)', marginBottom:12 }}>Your cart is empty</h2>
      <p style={{ color:'var(--mist)', marginBottom:24 }}>Browse our catalogue and add some books!</p>
      <button className="btn btn-primary" onClick={() => navigate('/')}>Browse Books</button>
    </div>
  );

  return (
    <div className="page-wrap" style={{ paddingTop:32, paddingBottom:48 }}>
      <div className="page-header">
        <div>
          <div className="page-title">Your Cart</div>
          <div className="page-subtitle">{count} item{count !== 1 ? 's' : ''}</div>
        </div>
        {step === 'checkout' && (
          <button className="btn btn-outline btn-sm" onClick={() => setStep('cart')}>← Back to Cart</button>
        )}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 340px', gap:24, alignItems:'start' }}>
        {/* Left */}
        <div className="card">
          {step === 'cart' ? (
            <>
              {items.map(item => (
                <div className="cart-item" key={item.book_id}>
                  <div className="cart-item-info">
                    <div className="cart-item-title">{item.title}</div>
                    <div className="cart-item-author">by {item.author}</div>
                    <div style={{ marginTop:4, fontSize:'.85rem', color:'var(--gold)', fontWeight:600 }}>
                      ₹{Number(item.price).toFixed(2)}
                    </div>
                  </div>
                  <div className="cart-qty-control">
                    <button className="cart-qty-btn" onClick={() => updateQty(item.book_id, item.qty - 1)}>−</button>
                    <span style={{ minWidth:24, textAlign:'center', fontWeight:600 }}>{item.qty}</span>
                    <button className="cart-qty-btn" onClick={() => updateQty(item.book_id, item.qty + 1)}>+</button>
                  </div>
                  <div style={{ minWidth:80, textAlign:'right', fontWeight:600 }}>
                    ₹{(item.price * item.qty).toFixed(2)}
                  </div>
                  <button className="cart-qty-btn" onClick={() => removeFromCart(item.book_id)}
                    style={{ color:'var(--sienna)', borderColor:'#fde8e5' }}>✕</button>
                </div>
              ))}
            </>
          ) : (
            <form onSubmit={handleCheckout}>
              <h3 style={{ fontFamily:'var(--font-serif)', marginBottom:20 }}>Delivery Details</h3>
              <div className="form-group">
                <label>Delivery Address</label>
                <textarea rows={3}
                  value={form.delivery_address}
                  onChange={e => setForm(f => ({ ...f, delivery_address: e.target.value }))}
                  required placeholder="Enter your full delivery address" />
              </div>
              <div className="form-group">
                <label>Payment Method</label>
                <select value={form.payment_method}
                  onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
                  <option value="cash_on_delivery">Cash on Delivery</option>
                  <option value="UPI">UPI</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="net_banking">Net Banking</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width:'100%' }} disabled={busy}>
                {busy ? 'Placing Order…' : `Place Order — ₹${final.toFixed(2)}`}
              </button>
            </form>
          )}
        </div>

        {/* Right — order summary */}
        <div className="card">
          <h3 style={{ fontFamily:'var(--font-serif)', marginBottom:18 }}>Order Summary</h3>
          {items.map(i => (
            <div key={i.book_id} style={{ display:'flex', justifyContent:'space-between', marginBottom:10, fontSize:'.875rem' }}>
              <span style={{ color:'var(--mist)' }}>{i.title} ×{i.qty}</span>
              <span>₹{(i.price * i.qty).toFixed(2)}</span>
            </div>
          ))}
          <div className="divider" />
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:'.9rem' }}>
            <span style={{ color:'var(--mist)' }}>Subtotal</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:'.9rem' }}>
            <span style={{ color:'var(--mist)' }}>GST (18%)</span>
            <span>₹{gst.toFixed(2)}</span>
          </div>
          <div className="divider" />
          <div style={{ display:'flex', justifyContent:'space-between', fontWeight:700, fontSize:'1.05rem' }}>
            <span>Total</span>
            <span style={{ color:'var(--gold)' }}>₹{final.toFixed(2)}</span>
          </div>
          {step === 'cart' && (
            <button className="btn btn-primary" style={{ width:'100%', marginTop:20 }}
              onClick={() => setStep('checkout')}>
              Proceed to Checkout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
