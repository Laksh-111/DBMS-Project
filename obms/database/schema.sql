-- ============================================
-- Online Bookstore Management System
-- Database Schema
-- CS2011E: Database Management Systems
-- ============================================

CREATE DATABASE IF NOT EXISTS obms;
USE obms;

-- ============================================
-- USER Table
-- ============================================
CREATE TABLE USER (
    user_id   INT AUTO_INCREMENT PRIMARY KEY,
    email     VARCHAR(255) NOT NULL UNIQUE,
    username  VARCHAR(50)  NOT NULL,
    password  VARCHAR(255) NOT NULL,   -- store hashed (bcrypt)
    role      ENUM('customer', 'admin') NOT NULL DEFAULT 'customer'
);

-- ============================================
-- BOOK Table
-- ============================================
CREATE TABLE BOOK (
    book_id  INT AUTO_INCREMENT PRIMARY KEY,
    title    VARCHAR(255)   NOT NULL,
    author   VARCHAR(100)   NOT NULL,
    category VARCHAR(50)    NOT NULL,
    price    DECIMAL(10,2)  NOT NULL CHECK (price >= 0),
    quantity INT            NOT NULL DEFAULT 0 CHECK (quantity >= 0)
);

-- ============================================
-- ORDERS Table
-- ============================================
CREATE TABLE ORDERS (
    order_id     INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT           NOT NULL,
    order_date   DATE          NOT NULL DEFAULT (CURRENT_DATE),
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    gst_amount   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    final_amount DECIMAL(10,2) GENERATED ALWAYS AS (total_amount + gst_amount) STORED,
    FOREIGN KEY (user_id) REFERENCES USER(user_id) ON DELETE CASCADE
);

-- ============================================
-- ORDER_ITEMS Table  (Weak Entity)
-- ============================================
CREATE TABLE ORDER_ITEMS (
    order_id INT           NOT NULL,
    book_id  INT           NOT NULL,
    item_no  INT           NOT NULL,
    quantity INT           NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price    DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    discount DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
    PRIMARY KEY (order_id, book_id, item_no),
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id) ON DELETE CASCADE,
    FOREIGN KEY (book_id)  REFERENCES BOOK(book_id)   ON DELETE RESTRICT
);

-- ============================================
-- PAYMENT Table
-- ============================================
CREATE TABLE PAYMENT (
    payment_id       INT AUTO_INCREMENT PRIMARY KEY,
    order_id         INT           NOT NULL UNIQUE,
    amount           DECIMAL(10,2) NOT NULL,
    payment_method   ENUM('credit_card','debit_card','UPI','net_banking','cash_on_delivery') NOT NULL,
    payment_status   ENUM('pending','completed','failed') NOT NULL DEFAULT 'pending',
    payment_date     DATE          NOT NULL DEFAULT (CURRENT_DATE),
    delivery_address VARCHAR(255)  NOT NULL,
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id) ON DELETE CASCADE
);

-- ============================================
-- SALES Table
-- ============================================
CREATE TABLE SALES (
    sale_id      INT AUTO_INCREMENT PRIMARY KEY,
    payment_id   INT           NOT NULL UNIQUE,
    sale_date    DATE          NOT NULL DEFAULT (CURRENT_DATE),
    total_amount DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (payment_id) REFERENCES PAYMENT(payment_id) ON DELETE CASCADE
);

-- ============================================
-- Indexes for performance
-- ============================================
CREATE INDEX idx_book_title    ON BOOK(title);
CREATE INDEX idx_book_author   ON BOOK(author);
CREATE INDEX idx_book_category ON BOOK(category);
CREATE INDEX idx_orders_user   ON ORDERS(user_id);

-- ============================================
-- Seed Data
-- ============================================
INSERT INTO USER (email, username, password, role) VALUES
('admin@obms.com',   'admin',   '$2b$12$placeholder_hashed_admin_password',   'admin'),
('alice@example.com','alice',   '$2b$12$placeholder_hashed_alice_password',   'customer'),
('bob@example.com',  'bob',     '$2b$12$placeholder_hashed_bob_password',     'customer');

INSERT INTO BOOK (title, author, category, price, quantity) VALUES
('The Pragmatic Programmer',    'David Thomas',     'Technology',  799.00, 15),
('Clean Code',                  'Robert C. Martin', 'Technology',  699.00, 20),
('Design Patterns',             'Gang of Four',     'Technology',  899.00, 10),
('Sapiens',                     'Yuval Noah Harari','History',     599.00, 25),
('Atomic Habits',               'James Clear',      'Self-Help',   499.00, 30),
('The Alchemist',               'Paulo Coelho',     'Fiction',     299.00, 40),
('Database System Concepts',    'Silberschatz',     'Technology',  999.00,  8),
('Introduction to Algorithms',  'CLRS',             'Technology', 1199.00,  5),
('Rich Dad Poor Dad',           'Robert Kiyosaki',  'Finance',     399.00, 35),
('Zero to One',                 'Peter Thiel',      'Business',    549.00, 18);
