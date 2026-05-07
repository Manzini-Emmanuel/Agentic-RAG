import sqlite3
import os

# Connect to the demo database
db_path = "backend/demo.sqlite3"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Create Tables
cursor.execute("""
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    unit_price REAL
)
""")

cursor.execute("""
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    quantity INTEGER,
    sale_date DATE,
    total_amount REAL,
    FOREIGN KEY (product_id) REFERENCES products(id)
)
""")

# Sample Products (matching Fresh Produce theme)
products = [
    ('Tomatoes', 'Vegetables', 1.50),
    ('Onions', 'Vegetables', 0.80),
    ('Potatoes (10kg)', 'Vegetables', 5.50),
    ('Cabbages', 'Vegetables', 1.00),
    ('Apples (Red)', 'Fruits', 2.00),
    ('Bananas (Bunch)', 'Fruits', 1.20),
    ('Carrots', 'Vegetables', 0.90),
    ('Green Peppers', 'Vegetables', 1.10)
]

cursor.executemany("INSERT INTO products (name, category, unit_price) VALUES (?, ?, ?)", products)

# Sample Sales
sales = [
    (1, 20, '2026-05-01', 30.00),
    (2, 50, '2026-05-01', 40.00),
    (3, 10, '2026-05-02', 55.00),
    (1, 15, '2026-05-02', 22.50),
    (5, 5, '2026-05-03', 10.00),
    (2, 30, '2026-05-03', 24.00),
    (6, 10, '2026-05-04', 12.00),
    (3, 8, '2026-05-04', 44.00),
    (4, 25, '2026-05-05', 25.00),
    (1, 40, '2026-05-05', 60.00),
    (7, 12, '2026-05-06', 10.80),
    (8, 15, '2026-05-06', 16.50),
    (1, 10, '2026-05-07', 15.00)
]

cursor.executemany("INSERT INTO sales (product_id, quantity, sale_date, total_amount) VALUES (?, ?, ?, ?)", sales)

conn.commit()
conn.close()
print(f"Populated {db_path} with demo data.")
