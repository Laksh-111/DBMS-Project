# Online Bookstore Management System (OBMS)
**CS2011E: Database Management Systems**
NIT Calicut — Dr. M. Prabu

---

## Project Structure

```
obms/
├── database/
│   └── schema.sql          # MySQL schema + seed data
├── backend/
│   ├── app.py              # Flask REST API
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Environment variables template
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── App.js           # Routes, Auth/Cart/Toast contexts, Navbar
        ├── api.js           # Axios API helpers
        ├── styles/
        │   └── global.css
        └── pages/
            ├── LoginPage.js
            ├── RegisterPage.js
            ├── CataloguePage.js
            ├── CartPage.js
            ├── OrdersPage.js
            ├── AdminDashboard.js
            ├── AdminBooks.js
            └── AdminUsers.js
```

---

## Tech Stack

| Layer      | Technology                      |
|------------|---------------------------------|
| Frontend   | React 18, React Router v6, Axios|
| Backend    | Python 3.10+, Flask, JWT, bcrypt|
| Database   | MySQL 8.0+                      |
| Fonts      | Playfair Display + DM Sans      |

---

## Setup Instructions

### 1 — Database

```bash
mysql -u root -p < database/schema.sql
```

This creates the `obms` database, all tables, indexes, and seed data
(admin + 2 customers, 10 books).

---

### 2 — Backend

```bash
cd backend

# Copy and fill env vars
cp .env.example .env
# Edit .env with your MySQL credentials

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run
python app.py
# API available at http://localhost:5000
```

**Update seed passwords** — the schema uses placeholder hashes.
Run this Python snippet once to reset them properly:

```python
import mysql.connector, bcrypt

conn = mysql.connector.connect(host='localhost', user='root',
                               password='YOUR_PW', database='obms')
cur  = conn.cursor()

users = [
    ('admin@obms.com',   'admin123'),
    ('alice@example.com','alice123'),
    ('bob@example.com',  'bob123'),
]
for email, pw in users:
    hashed = bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()
    cur.execute('UPDATE USER SET password=%s WHERE email=%s', (hashed, email))

conn.commit()
cur.close(); conn.close()
print("Passwords updated.")
```

---

### 3 — Frontend

```bash
cd frontend
npm install
npm start
# App available at http://localhost:3000
```

---

## Demo Credentials

| Role     | Email               | Password  |
|----------|---------------------|-----------|
| Admin    | admin@obms.com      | admin123  |
| Customer | alice@example.com   | alice123  |
| Customer | bob@example.com     | bob123    |

---

## Features

### Customer
- Browse & search books (title, author, category)
- Add books to cart, adjust quantities
- Checkout with delivery address & payment method
- View order history with expandable item details

### Admin
- Dashboard: KPI stats, top-selling books, sales by category
- Full book CRUD (add, edit, delete with stock tracking)
- View all customer orders
- User management (view, delete)

---

## API Endpoints

| Method | Endpoint                  | Auth     | Description              |
|--------|---------------------------|----------|--------------------------|
| POST   | /api/auth/register        | —        | Register new customer    |
| POST   | /api/auth/login           | —        | Login, returns JWT       |
| GET    | /api/auth/me              | JWT      | Get current user info    |
| GET    | /api/books                | —        | List/search books        |
| POST   | /api/books                | Admin    | Add book                 |
| PUT    | /api/books/:id            | Admin    | Update book              |
| DELETE | /api/books/:id            | Admin    | Delete book              |
| GET    | /api/books/categories     | —        | List categories          |
| POST   | /api/orders               | Customer | Place order              |
| GET    | /api/orders               | JWT      | Get orders (role-scoped) |
| GET    | /api/admin/dashboard      | Admin    | Dashboard stats          |
| GET    | /api/admin/users          | Admin    | List users               |
| DELETE | /api/admin/users/:id      | Admin    | Delete user              |

---

## Database Schema (summary)

```
USER        (user_id PK, email UNIQUE, username, password, role)
BOOK        (book_id PK, title, author, category, price, quantity)
ORDERS      (order_id PK, user_id FK, order_date, total_amount, gst_amount, final_amount)
ORDER_ITEMS (order_id FK + book_id FK + item_no — composite PK, quantity, price, discount)
PAYMENT     (payment_id PK, order_id FK UNIQUE, amount, payment_method, payment_status, payment_date, delivery_address)
SALES       (sale_id PK, payment_id FK UNIQUE, sale_date, total_amount)
```

All tables satisfy **1NF, 2NF, and 3NF** as analysed in the System Design Document.

---

*Prepared by: Lakshmi J, Krishna S R, Kanathala Hansika, Kathravath Swarna*
