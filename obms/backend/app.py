"""
Online Bookstore Management System — Flask Backend
CS2011E: Database Management Systems
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import bcrypt
import os
from functools import wraps
import jwt
import datetime

app = Flask(__name__)
CORS(app)

# ─── Config ────────────────────────────────────────────────────────────────────
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'obms_secret_key_change_in_production')

DB_CONFIG = {
    'host':     os.environ.get('DB_HOST',     'localhost'),
    'user':     os.environ.get('DB_USER',     'root'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME',     'obms'),
}

# ─── DB Helper ─────────────────────────────────────────────────────────────────
def get_db():
    return mysql.connector.connect(**DB_CONFIG)

# ─── JWT Helpers ───────────────────────────────────────────────────────────────
def create_token(user_id, role):
    payload = {
        'user_id': user_id,
        'role':    role,
        'exp':     datetime.datetime.utcnow() + datetime.timedelta(hours=24),
    }
    return jwt.encode(payload, app.config['SECRET_KEY'], algorithm='HS256')

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        if not token:
            return jsonify({'error': 'Token missing'}), 401
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            request.user_id = data['user_id']
            request.role    = data['role']
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid token'}), 401
        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    @wraps(f)
    @token_required
    def decorated(*args, **kwargs):
        if request.role != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated

# ─── Auth Routes ───────────────────────────────────────────────────────────────
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    required = ['email', 'username', 'password']
    if not all(k in data for k in required):
        return jsonify({'error': 'Missing required fields'}), 400

    hashed = bcrypt.hashpw(data['password'].encode(), bcrypt.gensalt()).decode()
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute(
            'INSERT INTO USER (email, username, password, role) VALUES (%s, %s, %s, %s)',
            (data['email'], data['username'], hashed, 'customer')
        )
        conn.commit()
        user_id = cursor.lastrowid
        token = create_token(user_id, 'customer')
        return jsonify({'token': token, 'role': 'customer', 'username': data['username']}), 201
    except mysql.connector.IntegrityError:
        return jsonify({'error': 'Email already exists'}), 409
    finally:
        cursor.close(); conn.close()

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password required'}), 400

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute('SELECT * FROM USER WHERE email = %s', (data['email'],))
        user = cursor.fetchone()
        if not user or not bcrypt.checkpw(data['password'].encode(), user['password'].encode()):
            return jsonify({'error': 'Invalid credentials'}), 401
        token = create_token(user['user_id'], user['role'])
        return jsonify({
            'token':    token,
            'role':     user['role'],
            'username': user['username'],
            'user_id':  user['user_id'],
        })
    finally:
        cursor.close(); conn.close()

@app.route('/api/auth/me', methods=['GET'])
@token_required
def me():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            'SELECT user_id, email, username, role FROM USER WHERE user_id = %s',
            (request.user_id,)
        )
        user = cursor.fetchone()
        if not user:
            return jsonify({'error': 'User not found'}), 404
        return jsonify(user)
    finally:
        cursor.close(); conn.close()

# ─── Book Routes ───────────────────────────────────────────────────────────────
@app.route('/api/books', methods=['GET'])
def get_books():
    search   = request.args.get('search', '')
    category = request.args.get('category', '')
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        query  = 'SELECT * FROM BOOK WHERE 1=1'
        params = []
        if search:
            query  += ' AND (title LIKE %s OR author LIKE %s)'
            params += [f'%{search}%', f'%{search}%']
        if category:
            query  += ' AND category = %s'
            params.append(category)
        query += ' ORDER BY title'
        cursor.execute(query, params)
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/books/<int:book_id>', methods=['GET'])
def get_book(book_id):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute('SELECT * FROM BOOK WHERE book_id = %s', (book_id,))
        book = cursor.fetchone()
        if not book:
            return jsonify({'error': 'Book not found'}), 404
        return jsonify(book)
    finally:
        cursor.close(); conn.close()

@app.route('/api/books', methods=['POST'])
@admin_required
def add_book():
    data = request.json
    required = ['title', 'author', 'category', 'price', 'quantity']
    if not all(k in data for k in required):
        return jsonify({'error': 'Missing required fields'}), 400

    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute(
            'INSERT INTO BOOK (title, author, category, price, quantity) VALUES (%s,%s,%s,%s,%s)',
            (data['title'], data['author'], data['category'],
             float(data['price']), int(data['quantity']))
        )
        conn.commit()
        return jsonify({'message': 'Book added', 'book_id': cursor.lastrowid}), 201
    finally:
        cursor.close(); conn.close()

@app.route('/api/books/<int:book_id>', methods=['PUT'])
@admin_required
def update_book(book_id):
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute(
            'UPDATE BOOK SET title=%s, author=%s, category=%s, price=%s, quantity=%s WHERE book_id=%s',
            (data['title'], data['author'], data['category'],
             float(data['price']), int(data['quantity']), book_id)
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({'error': 'Book not found'}), 404
        return jsonify({'message': 'Book updated'})
    finally:
        cursor.close(); conn.close()

@app.route('/api/books/<int:book_id>', methods=['DELETE'])
@admin_required
def delete_book(book_id):
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute('DELETE FROM BOOK WHERE book_id = %s', (book_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({'error': 'Book not found'}), 404
        return jsonify({'message': 'Book deleted'})
    finally:
        cursor.close(); conn.close()

@app.route('/api/books/categories', methods=['GET'])
def get_categories():
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute('SELECT DISTINCT category FROM BOOK ORDER BY category')
        cats = [row[0] for row in cursor.fetchall()]
        return jsonify(cats)
    finally:
        cursor.close(); conn.close()

# ─── Order Routes ──────────────────────────────────────────────────────────────
@app.route('/api/orders', methods=['POST'])
@token_required
def place_order():
    data  = request.json
    items = data.get('items', [])  # [{book_id, quantity}]
    delivery_address = data.get('delivery_address', '')
    payment_method   = data.get('payment_method', 'cash_on_delivery')

    if not items:
        return jsonify({'error': 'No items in order'}), 400

    conn   = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        # Validate stock and calculate totals
        total = 0.0
        enriched = []
        for idx, item in enumerate(items):
            cursor.execute('SELECT * FROM BOOK WHERE book_id = %s FOR UPDATE', (item['book_id'],))
            book = cursor.fetchone()
            if not book:
                conn.rollback()
                return jsonify({'error': f"Book {item['book_id']} not found"}), 404
            if book['quantity'] < item['quantity']:
                conn.rollback()
                return jsonify({'error': f"Insufficient stock for '{book['title']}'"}), 409
            line_price = float(book['price']) * item['quantity']
            total += line_price
            enriched.append({**item, 'price': float(book['price']), 'item_no': idx + 1})

        gst = round(total * 0.18, 2)

        # Insert order
        c2=conn.cursor()
        c2.execute(
            'INSERT INTO ORDERS (user_id, order_date, total_amount, gst_amount) VALUES (%s, CURDATE(), %s, %s)',
            (request.user_id, round(total, 2), gst)
        )
        order_id = c2.lastrowid

        for item in enriched:
            c2.execute(
                'INSERT INTO ORDER_ITEMS (order_id, book_id, item_no, quantity, price, discount) VALUES (%s,%s,%s,%s,%s,%s)',
                (order_id, item['book_id'], item['item_no'], item['quantity'], item['price'], 0.00)
            )
            c2.execute(
                'UPDATE BOOK SET quantity = quantity - %s WHERE book_id = %s',
                (item['quantity'], item['book_id'])
            )

        # Payment
        final = round(total + gst, 2)
        c2.execute(
            'INSERT INTO PAYMENT (order_id, amount, payment_method, payment_status, payment_date, delivery_address) VALUES (%s,%s,%s,%s,CURDATE(),%s)',
            (order_id, final, payment_method, 'completed', delivery_address)
        )
        payment_id = c2.lastrowid

        # Sales record
        c2.execute(
            'INSERT INTO SALES (payment_id, sale_date, total_amount) VALUES (%s, CURDATE(), %s)',
            (payment_id, final)
        )

        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'message':    'Order placed successfully',
            'order_id':   order_id,
            'total':      total,
            'gst':        gst,
            'final':      final,
        }), 201
    finally:
        cursor.close(); conn.close()

@app.route('/api/orders', methods=['GET'])
@token_required
def get_orders():
    conn   = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        if request.role == 'admin':
            cursor.execute('''
                SELECT o.*, u.username, u.email, p.payment_status, p.payment_method
                FROM ORDERS o
                JOIN USER    u ON o.user_id    = u.user_id
                LEFT JOIN PAYMENT p ON p.order_id = o.order_id
                ORDER BY o.order_date DESC
            ''')
        else:
            cursor.execute('''
                SELECT o.*, p.payment_status, p.payment_method, p.delivery_address
                FROM ORDERS o
                LEFT JOIN PAYMENT p ON p.order_id = o.order_id
                WHERE o.user_id = %s
                ORDER BY o.order_date DESC
            ''', (request.user_id,))
        orders = cursor.fetchall()
        # Attach items to each order
        for order in orders:
            cursor.execute('''
                SELECT oi.*, b.title, b.author
                FROM ORDER_ITEMS oi
                JOIN BOOK b ON oi.book_id = b.book_id
                WHERE oi.order_id = %s
            ''', (order['order_id'],))
            order['items'] = cursor.fetchall()
        return jsonify(orders)
    finally:
        cursor.close(); conn.close()

# ─── Sales / Dashboard Routes ──────────────────────────────────────────────────
@app.route('/api/admin/dashboard', methods=['GET'])
@admin_required
def dashboard():
    conn   = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute('SELECT COUNT(*) AS total_books  FROM BOOK')
        total_books = cursor.fetchone()['total_books']

        cursor.execute('SELECT COUNT(*) AS total_users FROM USER WHERE role = "customer"')
        total_users = cursor.fetchone()['total_users']

        cursor.execute('SELECT COUNT(*) AS total_orders FROM ORDERS')
        total_orders = cursor.fetchone()['total_orders']

        cursor.execute('SELECT COALESCE(SUM(total_amount), 0) AS total_income FROM SALES')
        total_income = cursor.fetchone()['total_income']

        cursor.execute('''
            SELECT b.category, COUNT(oi.book_id) AS sold
            FROM ORDER_ITEMS oi JOIN BOOK b ON oi.book_id = b.book_id
            GROUP BY b.category ORDER BY sold DESC
        ''')
        by_category = cursor.fetchall()

        cursor.execute('''
            SELECT b.title, SUM(oi.quantity) AS sold
            FROM ORDER_ITEMS oi JOIN BOOK b ON oi.book_id = b.book_id
            GROUP BY oi.book_id ORDER BY sold DESC LIMIT 5
        ''')
        top_books = cursor.fetchall()

        return jsonify({
            'total_books':  total_books,
            'total_users':  total_users,
            'total_orders': total_orders,
            'total_income': float(total_income),
            'by_category':  by_category,
            'top_books':    top_books,
        })
    finally:
        cursor.close(); conn.close()

@app.route('/api/admin/users', methods=['GET'])
@admin_required
def get_users():
    conn   = get_db()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute('SELECT user_id, email, username, role FROM USER ORDER BY user_id')
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    if user_id == request.user_id:
        return jsonify({'error': 'Cannot delete yourself'}), 400
    conn   = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute('DELETE FROM USER WHERE user_id = %s', (user_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({'error': 'User not found'}), 404
        return jsonify({'message': 'User deleted'})
    finally:
        cursor.close(); conn.close()

# ─── Run ───────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, port=5000)
