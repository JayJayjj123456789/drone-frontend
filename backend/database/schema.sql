CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT DEFAULT (datetime('now', '+7 hours')),
    customer_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    lat REAL,
    lon REAL,
    cart_json TEXT,
    total REAL,
    status TEXT DEFAULT 'pending',
    is_ai_verified INTEGER DEFAULT 0,
    drone_dispatched INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    price REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    image_url TEXT DEFAULT '',
    description TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS admins (
    email TEXT PRIMARY KEY,
    role TEXT DEFAULT 'admin'
);

INSERT OR IGNORE INTO menu_items VALUES ('1', 'ปากกาน้ำเงิน', 'stationary', 5, 100, '', 'ปากกาลูกลื่น');
INSERT OR IGNORE INTO menu_items VALUES ('2', 'ขนมเลย์', 'snack', 20, 50, '', 'เลย์รสออริจินัล');
INSERT OR IGNORE INTO menu_items VALUES ('3', 'น้ำดื่ม', 'snack', 10, 100, '', 'น้ำดื่มขวด 600ml');
INSERT OR IGNORE INTO menu_items VALUES ('4', 'หน้ากากอนามัย', 'general', 5, 200, '', 'สีขาว 1 ชิ้น');
