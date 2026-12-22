import json
import os
import random
import secrets
import sqlite3
import urllib.parse
from datetime import datetime, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

DB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
DB_PATH = os.path.join(DB_DIR, "chitti_naidu.db")

SEED_MENU = [
    ("pulao-1", "Gutti Vankaya Pulao (Veg)", "Signature Pulaos", 299, 1, "Medium", 1, "images/gutti_vankaya_pulao.jpg", "Stuffed baby brinjals simmered in roasted sesame-peanut masala layered with fragrant basmati pulao."),
    ("pulao-2", "Chicken Leg Pulao", "Signature Pulaos", 329, 0, "Spicy", 1, "images/image_3.png", "Whole spiced chicken leg piece roasted in Andhra masala served atop aromatic ghee pulao."),
    ("pulao-3", "Gongura Chicken Pulao", "Signature Pulaos", 348, 0, "Spicy", 1, "images/image_4.png", "Tangy red sorrel leaves (gongura) slow-cooked with tender chicken and long-grain pulao rice."),
    ("pulao-4", "Chicken Joint Pulao", "Signature Pulaos", 419, 0, "Spicy", 0, "images/image_3.png", "Generous fried chicken joint with caramelized onions, curry leaves, and spiced bagara rice."),
    ("pulao-5", "Mutton Curry / Ghee Roast Pulao", "Signature Pulaos", 479, 0, "Extra Spicy", 1, "images/image_4.png", "Slow-braised bone-in mutton finished in pure cow ghee and freshly pounded Telugu spices."),
    ("pulao-6", "Kaju Paneer Pulao (Veg)", "Signature Pulaos", 319, 1, "Mild", 0, "images/kaju_paneer_pulao.jpg", "Golden roasted cashews and soft paneer cubes tossed in mild whole-spice pulao."),
    ("pulao-7", "Pachi Mirchi Chicken Pulao", "Signature Pulaos", 349, 0, "Extra Spicy", 0, "images/image_4.png", "Fiery green-chilli paste marinated chicken folded into steaming spice-infused rice."),
    ("pulao-8", "Chicken Fry Piece Pulao", "Signature Pulaos", 339, 0, "Spicy", 0, "images/image_3.png", "Crisp Andhra-style chicken fry pieces served with raita and spicy mirchi ka salan."),
    ("pulao-9", "Prawns Ghee Roast Pulao", "Signature Pulaos", 459, 0, "Spicy", 0, "images/image_2.png", "Juicy coastal prawns tossed in garlic-ghee roast masala over fragrant pulao."),
    ("pulao-10", "Mushroom Pepper Pulao (Veg)", "Signature Pulaos", 289, 1, "Medium", 0, "images/mushroom_pepper_pulao.jpg", "Button mushrooms sautéed with crushed black pepper, fennel, and curry leaves."),
    ("pulao-11", "Natu Kodi Pulao", "Signature Pulaos", 439, 0, "Extra Spicy", 0, "images/image_4.png", "Country chicken cooked in rustic village-style spice paste with aromatic rice."),
    ("pulao-12", "Egg Roast Pulao", "Signature Pulaos", 269, 0, "Medium", 0, "images/image_4.png", "Pan-seared spiced boiled eggs layered with mint-coriander pulao."),
    ("pulao-13", "Avakaya Chicken Pulao", "Signature Pulaos", 359, 0, "Spicy", 0, "images/image_4.png", "Signature Andhra mango pickle infused chicken pulao with bold mustard-garlic notes."),
    ("biryani-1", "Pot Biryani (Earthen Handi)", "Pot & Dum Biryani", 399, 0, "Spicy", 1, "images/image_2.png", "Slow-steamed in a dough-sealed earthen clay pot with saffron, mint, and fried cashews."),
    ("biryani-2", "Prawns Potlam Biryani", "Pot & Dum Biryani", 448, 0, "Spicy", 1, "images/image_2.png", "Coastal prawns wrapped and steamed in banana-leaf potlam with rich dum masala."),
    ("biryani-3", "Mixed Biryani (Chicken, Prawns, Mutton)", "Pot & Dum Biryani", 448, 0, "Spicy", 0, "images/image_2.png", "Triple-protein royal dum biryani combining tender chicken, mutton, and prawns."),
    ("main-1", "Nalli Koora Bagara Rice", "Main Course", 559, 0, "Spicy", 1, "images/image_4.png", "Slow-simmered mutton marrow curry paired with aromatic Telangana-style bagara rice."),
    ("main-2", "Coconut Rice Chicken Curry", "Main Course", 449, 0, "Medium", 0, "images/image_4.png", "Velvety coconut milk rice served alongside homestyle Andhra chicken curry."),
    ("main-3", "Chicken Joint Piece Curry", "Main Course", 299, 0, "Spicy", 0, "images/image_3.png", "Rich onion-tomato gravy simmered with whole chicken joint and roasted spices."),
    ("snack-1", "Jeedipappu Chicken Pakoda", "Snacks & Fries", 329, 0, "Spicy", 1, "images/image_3.png", "Crispy boneless chicken bites fried with whole cashews and crackled curry leaves."),
    ("snack-2", "Chicken Pakoda", "Snacks & Fries", 298, 0, "Spicy", 0, "images/image_3.png", "Street-style crunchy Andhra chicken pakoda served with sliced onions and lime."),
    ("snack-3", "Nethalu Pakoda", "Snacks & Fries", 329, 0, "Spicy", 0, "images/image_3.png", "Golden crispy anchovies marinated in ginger-garlic, turmeric, and red chilli."),
    ("snack-4", "Only Chicken Fry", "Snacks & Fries", 299, 0, "Spicy", 0, "images/image_3.png", "Dry-tossed spicy chicken fry coated in black pepper and crushed coriander."),
    ("snack-5", "Only Mutton Ghee Roast", "Snacks & Fries", 359, 0, "Extra Spicy", 0, "images/image_4.png", "Tender boneless mutton pan-roasted in ghee, red chillies, and curry leaves."),
    ("dessert-1", "Bellam Junnu (250 G)", "Desserts & Drinks", 210, 1, "Sweet", 1, "images/image_5.png", "Traditional Andhra steamed milk pudding sweetened with organic jaggery, cardamom, and pistachios."),
    ("dessert-2", "Apricot Delight (200 G)", "Desserts & Drinks", 220, 1, "Sweet", 0, "images/image_5.png", "Chilled stewed apricots layered with velvety custard and whipped cream."),
    ("dessert-3", "Badam Milk", "Desserts & Drinks", 99, 1, "Sweet", 0, "images/image_5.png", "Rich saffron-almond chilled milk topped with slivered nuts."),
    ("combo-1", "Family Party Combo (2 Kg)", "Family Party Combo", 1299, 0, "Medium", 1, "images/image_2.png", "2 Kg Fragrant Rice, 1 Kg Chicken Curry, 250g Chicken Pakoda, 6 Boiled Eggs, 3 Cooldrinks & Traditional Sweet."),
]

SEED_BRANCHES = [
    ("branch-vja", "Vijayawada Main", "MG Road, Labbipet, Vijayawada", "+91 866 247 1122", "11:00 AM – 11:00 PM", 1),
    ("branch-gnt", "Guntur Benz Circle", "Lakshmipuram Main Rd, Guntur", "+91 863 223 4455", "11:30 AM – 10:30 PM", 1),
    ("branch-vzg", "Visakhapatnam MVP", "MVP Double Road, Visakhapatnam", "+91 891 255 7788", "11:00 AM – 11:30 PM", 1),
]

SEED_STAFF = [
    ("staff-owner", "owner", "admin123", "Chitti Naidu (Owner)", "super_admin", None, "Management", 1),
    ("staff-mgr-vja", "manager1", "manager123", "Suresh Babu", "branch_manager", "branch-vja", "Management", 1),
    ("staff-mgr-gnt", "manager2", "manager123", "Ramesh Naidu", "branch_manager", "branch-gnt", "Management", 1),
    ("staff-k1", "chef_vja", "kitchen123", "Kiran Kumar", "kitchen_staff", "branch-vja", "Kitchen", 1),
    ("staff-c1", "counter_vja", "counter123", "Divya Sri", "counter_staff", "branch-vja", "Counter", 1),
    ("staff-k2", "chef_gnt", "kitchen123", "Prakash Rao", "kitchen_staff", "branch-gnt", "Kitchen", 1),
    ("staff-d1", "delivery1", "delivery123", "Ravi Teja (Coordinator)", "delivery_coordinator", "branch-vja", "Delivery", 1),
]

SEED_OFFERS = [
    ("offer-1", "ANDHRA15", "15% Off on Family Party Combo", 15, 999, 1, "Valid on Family Party Combo orders above ₹999"),
    ("offer-2", "PULAV50", "Flat ₹50 Off on Signature Pulaos", 10, 499, 1, "10% instant discount on orders above ₹499"),
]

SEED_FEEDBACK = [
    ("fb-1", "branch-vja", "Ananya R.", 5, "Gongura Chicken Pulao and Bellam Junnu were piping hot and authentic!", "2026-12-22 13:20:00"),
    ("fb-2", "branch-vja", "Karthik M.", 4, "Fast counter service and generous portion in the Pot Biryani.", "2026-12-22 14:45:00"),
    ("fb-3", "branch-gnt", "Srinivas P.", 3, "Nalli Koora was good, delivery took 10 mins extra.", "2026-12-21 20:10:00"),
    ("fb-4", "branch-vzg", "Meghana V.", 5, "Best Prawns Potlam Biryani in town!", "2026-12-22 19:05:00"),
]


def get_conn():
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_column(cur, table, col, definition):
    cols = [r[1] for r in cur.execute(f"PRAGMA table_info({table})").fetchall()]
    if col not in cols:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {col} {definition}")


def log_activity(conn, actor, role, action, details=""):
    conn.execute(
        "INSERT INTO activity_logs (actor, role, action, details, created_at) VALUES (?, ?, ?, ?, ?)",
        (actor, role, action, details, datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
    )


def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS menu_items (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price INTEGER NOT NULL,
            veg INTEGER NOT NULL,
            spice TEXT NOT NULL,
            popular INTEGER NOT NULL,
            image TEXT NOT NULL,
            description TEXT NOT NULL,
            sold_out INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS users (
            phone TEXT PRIMARY KEY,
            name TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS otp_codes (
            phone TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            name TEXT,
            expires_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            phone TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (phone) REFERENCES users(phone)
        );

        CREATE TABLE IF NOT EXISTS branches (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            address TEXT NOT NULL,
            phone TEXT NOT NULL,
            timings TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS staff_users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            role TEXT NOT NULL,
            branch_id TEXT,
            department TEXT NOT NULL DEFAULT 'Operations',
            active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS staff_sessions (
            token TEXT PRIMARY KEY,
            staff_id TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS offers (
            id TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            title TEXT NOT NULL,
            discount_pct INTEGER NOT NULL,
            min_order INTEGER NOT NULL DEFAULT 0,
            active INTEGER NOT NULL DEFAULT 1,
            description TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor TEXT NOT NULL,
            role TEXT NOT NULL,
            action TEXT NOT NULL,
            details TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS feedback (
            id TEXT PRIMARY KEY,
            branch_id TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            guest_id TEXT,
            user_phone TEXT,
            customer_name TEXT,
            order_mode TEXT NOT NULL,
            address_or_table TEXT,
            note TEXT,
            subtotal INTEGER NOT NULL,
            gst INTEGER NOT NULL,
            fee INTEGER NOT NULL,
            total INTEGER NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL,
            branch_id TEXT NOT NULL DEFAULT 'branch-vja',
            payment_method TEXT NOT NULL DEFAULT 'UPI'
        );

        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id TEXT NOT NULL,
            item_id TEXT NOT NULL,
            name TEXT NOT NULL,
            price INTEGER NOT NULL,
            qty INTEGER NOT NULL,
            veg INTEGER NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        );
        """
    )

    _ensure_column(cur, "menu_items", "sold_out", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "orders", "branch_id", "TEXT NOT NULL DEFAULT 'branch-vja'")
    _ensure_column(cur, "orders", "payment_method", "TEXT NOT NULL DEFAULT 'UPI'")
    _ensure_column(cur, "orders", "payment_status", "TEXT NOT NULL DEFAULT 'Pending'")
    _ensure_column(cur, "orders", "order_source", "TEXT NOT NULL DEFAULT 'Online'")
    _ensure_column(cur, "orders", "delivery_boy_name", "TEXT DEFAULT ''")
    _ensure_column(cur, "orders", "delivery_boy_phone", "TEXT DEFAULT ''")
    _ensure_column(cur, "orders", "discount", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "orders", "coupon_code", "TEXT DEFAULT ''")

    if cur.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0] == 0:
        for row in SEED_MENU:
            cur.execute(
                "INSERT INTO menu_items (id, name, category, price, veg, spice, popular, image, description, sold_out) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)",
                row,
            )

    if cur.execute("SELECT COUNT(*) FROM branches").fetchone()[0] == 0:
        for b in SEED_BRANCHES:
            cur.execute("INSERT INTO branches (id, name, address, phone, timings, active) VALUES (?, ?, ?, ?, ?, ?)", b)

    now_seed = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for s in SEED_STAFF:
        cur.execute(
            "INSERT OR IGNORE INTO staff_users (id, username, password, full_name, role, branch_id, department, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (*s, now_seed),
        )

    if cur.execute("SELECT COUNT(*) FROM offers").fetchone()[0] == 0:
        for o in SEED_OFFERS:
            cur.execute("INSERT INTO offers (id, code, title, discount_pct, min_order, active, description) VALUES (?, ?, ?, ?, ?, ?, ?)", o)

    default_settings = {
        "tax_pct": "5",
        "delivery_fee": "35",
        "free_delivery_above": "599",
        "fssai_number": "10124000012345",
        "sms_notifications": "true",
        "whatsapp_alerts": "true",
    }
    for k, v in default_settings.items():
        cur.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

    if cur.execute("SELECT COUNT(*) FROM feedback").fetchone()[0] == 0:
        for fb in SEED_FEEDBACK:
            cur.execute("INSERT INTO feedback (id, branch_id, customer_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)", fb)

    if cur.execute("SELECT COUNT(*) FROM activity_logs").fetchone()[0] == 0:
        log_activity(conn, "Chitti Naidu (Owner)", "super_admin", "System Initialized", "Multi-branch control center ready")

    conn.commit()
    conn.close()


class AppHandler(SimpleHTTPRequestHandler):
    def _send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def _get_auth_user(self, conn):
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None
        token = auth[7:].strip()
        if not token:
            return None
        row = conn.execute(
            "SELECT u.phone, u.name FROM sessions s JOIN users u ON u.phone = s.phone WHERE s.token = ?",
            (token,),
        ).fetchone()
        return dict(row) if row else None

    def _get_staff_user(self, conn):
        auth = self.headers.get("X-Staff-Token", "")
        if not auth:
            hdr = self.headers.get("Authorization", "")
            if hdr.startswith("Staff "):
                auth = hdr[6:].strip()
        if not auth:
            return None
        row = conn.execute(
            """
            SELECT su.id, su.username, su.full_name, su.role, su.branch_id, su.department, su.active
            FROM staff_sessions ss
            JOIN staff_users su ON su.id = ss.staff_id
            WHERE ss.token = ? AND su.active = 1
            """,
            (auth,),
        ).fetchone()
        return dict(row) if row else None

    def _hydrate_orders(self, conn, orders_rows):
        branches_map = {r["id"]: r["name"] for r in conn.execute("SELECT id, name FROM branches").fetchall()}
        orders = []
        for o in orders_rows:
            items_rows = conn.execute(
                "SELECT item_id, name, price, qty, veg FROM order_items WHERE order_id = ?",
                (o["id"],),
            ).fetchall()
            od = dict(o)
            od["branch_name"] = branches_map.get(od.get("branch_id"), "Vijayawada Main")
            od["items"] = [
                {"id": ir["item_id"], "name": ir["name"], "price": ir["price"], "qty": ir["qty"], "veg": bool(ir["veg"])}
                for ir in items_rows
            ]
            orders.append(od)
        return orders

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)

        if parsed.path == "/api/health":
            return self._send_json(200, {"ok": True, "service": "Chitti Naidu Pulav API"})

        if parsed.path == "/api/branches":
            conn = get_conn()
            rows = conn.execute("SELECT * FROM branches WHERE active = 1").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "branches": [dict(r) for r in rows]})

        if parsed.path == "/api/offers":
            conn = get_conn()
            rows = conn.execute("SELECT id, code, title, discount_pct, min_order, description FROM offers WHERE active = 1").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "offers": [dict(r) for r in rows]})

        if parsed.path == "/api/menu":
            category = qs.get("category", [None])[0]
            veg = qs.get("veg", [None])[0]
            q = qs.get("q", [""])[0].strip().lower()
            conn = get_conn()
            rows = conn.execute("SELECT * FROM menu_items").fetchall()
            conn.close()
            items = []
            for r in rows:
                item = {
                    "id": r["id"],
                    "name": r["name"],
                    "category": r["category"],
                    "price": r["price"],
                    "veg": bool(r["veg"]),
                    "spice": r["spice"],
                    "popular": bool(r["popular"]),
                    "image": r["image"],
                    "desc": r["description"],
                    "soldOut": bool(r["sold_out"]),
                }
                if category and category != "All" and item["category"] != category:
                    continue
                if veg == "true" and not item["veg"]:
                    continue
                if q and q not in f"{item['name']} {item['desc']} {item['category']}".lower():
                    continue
                items.append(item)
            return self._send_json(200, {"ok": True, "items": items})

        if parsed.path == "/api/auth/me":
            conn = get_conn()
            user = self._get_auth_user(conn)
            conn.close()
            if not user:
                return self._send_json(401, {"ok": False, "error": "Not authenticated"})
            return self._send_json(200, {"ok": True, "user": user})

        if parsed.path == "/api/staff/me":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            conn.close()
            if not staff:
                return self._send_json(401, {"ok": False, "error": "Staff not authenticated"})
            return self._send_json(200, {"ok": True, "staff": staff})

        if parsed.path == "/api/orders":
            guest_id = qs.get("guestId", [None])[0]
            conn = get_conn()
            user = self._get_auth_user(conn)
            if user and guest_id:
                rows = conn.execute(
                    "SELECT * FROM orders WHERE user_phone = ? OR guest_id = ? ORDER BY created_at DESC LIMIT 50",
                    (user["phone"], guest_id),
                ).fetchall()
            elif user:
                rows = conn.execute("SELECT * FROM orders WHERE user_phone = ? ORDER BY created_at DESC LIMIT 50", (user["phone"],)).fetchall()
            elif guest_id:
                rows = conn.execute("SELECT * FROM orders WHERE guest_id = ? ORDER BY created_at DESC LIMIT 50", (guest_id,)).fetchall()
            else:
                rows = conn.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 20").fetchall()
            orders = self._hydrate_orders(conn, rows)
            conn.close()
            return self._send_json(200, {"ok": True, "orders": orders})

        # --- ADMIN / MANAGER ENDPOINTS ---
        if parsed.path.startswith("/api/admin/"):
            conn = get_conn()
            staff = self._get_staff_user(conn)
            if not staff:
                conn.close()
                return self._send_json(401, {"ok": False, "error": "Staff authentication required"})
            conn.close()

        if parsed.path == "/api/admin/dashboard":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            branch_filter = staff["branch_id"] if (staff and staff["role"] == "branch_manager") else None
            today_prefix = datetime.now().strftime("%Y-%m-%d")

            where_branch = " AND branch_id = ?" if branch_filter else ""
            params = (branch_filter,) if branch_filter else ()

            today_sales = conn.execute(
                f"SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'Cancelled' AND created_at LIKE '{today_prefix}%'{where_branch}",
                params,
            ).fetchone()[0]
            total_sales = conn.execute(
                f"SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'Cancelled'{where_branch}",
                params,
            ).fetchone()[0]
            total_orders = conn.execute(f"SELECT COUNT(*) FROM orders WHERE 1=1{where_branch}", params).fetchone()[0]
            active_orders = conn.execute(
                f"SELECT COUNT(*) FROM orders WHERE status IN ('Confirmed', 'Preparing', 'Out for Delivery'){where_branch}",
                params,
            ).fetchone()[0]

            top_dishes_rows = conn.execute(
                f"""
                SELECT oi.name, SUM(oi.qty) as qty_sold, SUM(oi.price * oi.qty) as revenue
                FROM order_items oi
                JOIN orders o ON o.id = oi.order_id
                WHERE o.status != 'Cancelled'{where_branch.replace('branch_id', 'o.branch_id')}
                GROUP BY oi.name
                ORDER BY qty_sold DESC
                LIMIT 5
                """,
                params,
            ).fetchall()

            branch_cmp = []
            if not branch_filter:
                branch_cmp_rows = conn.execute(
                    """
                    SELECT b.id, b.name,
                           COUNT(o.id) as order_count,
                           COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total ELSE 0 END), 0) as revenue
                    FROM branches b
                    LEFT JOIN orders o ON o.branch_id = b.id
                    GROUP BY b.id, b.name
                    """
                ).fetchall()
                branch_cmp = [dict(r) for r in branch_cmp_rows]

            conn.close()
            return self._send_json(200, {
                "ok": True,
                "dashboard": {
                    "todaySales": today_sales,
                    "totalSales": total_sales,
                    "totalOrders": total_orders,
                    "activeOrders": active_orders,
                    "topDishes": [dict(r) for r in top_dishes_rows],
                    "branchComparison": branch_cmp,
                },
            })

        if parsed.path == "/api/admin/orders":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            branch_id = qs.get("branchId", [None])[0]
            status = qs.get("status", [None])[0]
            date_q = qs.get("date", [None])[0]
            order_mode = qs.get("orderMode", [None])[0]

            if staff and staff["role"] in ("branch_manager", "counter_staff"):
                branch_id = staff["branch_id"]

            clauses = ["1=1"]
            params = []
            if branch_id and branch_id != "All":
                clauses.append("branch_id = ?")
                params.append(branch_id)
            if status and status != "All":
                clauses.append("status = ?")
                params.append(status)
            if order_mode and order_mode != "All":
                clauses.append("order_mode = ?")
                params.append(order_mode)
            if date_q:
                clauses.append("created_at LIKE ?")
                params.append(f"{date_q}%")

            sql = f"SELECT * FROM orders WHERE {' AND '.join(clauses)} ORDER BY created_at DESC LIMIT 100"
            rows = conn.execute(sql, tuple(params)).fetchall()
            orders = self._hydrate_orders(conn, rows)
            conn.close()
            return self._send_json(200, {"ok": True, "orders": orders})

        if parsed.path == "/api/admin/branches":
            conn = get_conn()
            rows = conn.execute("SELECT * FROM branches").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "branches": [dict(r) for r in rows]})

        if parsed.path == "/api/admin/staff":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            if staff and staff["role"] == "branch_manager":
                rows = conn.execute(
                    "SELECT id, username, full_name, role, branch_id, department, active, created_at FROM staff_users WHERE branch_id = ?",
                    (staff["branch_id"],),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT id, username, full_name, role, branch_id, department, active, created_at FROM staff_users"
                ).fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "staff": [dict(r) for r in rows]})

        if parsed.path == "/api/admin/offers":
            conn = get_conn()
            rows = conn.execute("SELECT * FROM offers").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "offers": [dict(r) for r in rows]})

        if parsed.path == "/api/admin/settings":
            conn = get_conn()
            rows = conn.execute("SELECT key, value FROM settings").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "settings": {r["key"]: r["value"] for r in rows}})

        if parsed.path == "/api/admin/activity":
            conn = get_conn()
            rows = conn.execute("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 100").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "logs": [dict(r) for r in rows]})

        if parsed.path == "/api/admin/feedback":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            if staff and staff["role"] == "branch_manager":
                rows = conn.execute("SELECT * FROM feedback WHERE branch_id = ? ORDER BY created_at DESC", (staff["branch_id"],)).fetchall()
            else:
                rows = conn.execute("SELECT * FROM feedback ORDER BY created_at DESC").fetchall()
            conn.close()
            return self._send_json(200, {"ok": True, "feedback": [dict(r) for r in rows]})

        if parsed.path == "/api/admin/reports":
            period = qs.get("period", ["all"])[0]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            branch_filter = staff["branch_id"] if (staff and staff["role"] == "branch_manager") else None

            clauses = ["o.status != 'Cancelled'"]
            params = []
            if branch_filter:
                clauses.append("o.branch_id = ?")
                params.append(branch_filter)
            if period == "today":
                clauses.append("o.created_at LIKE ?")
                params.append(f"{datetime.now().strftime('%Y-%m-%d')}%")
            elif period == "week":
                week_ago = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
                clauses.append("o.created_at >= ?")
                params.append(week_ago)

            where_sql = " AND ".join(clauses)
            sales = conn.execute(
                f"SELECT COUNT(*) as orders, COALESCE(SUM(o.total), 0) as revenue, COALESCE(SUM(o.gst), 0) as gst FROM orders o WHERE {where_sql}",
                tuple(params),
            ).fetchone()
            item_wise = conn.execute(
                f"SELECT oi.name, SUM(oi.qty) as qty, SUM(oi.price * oi.qty) as revenue FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE {where_sql} GROUP BY oi.name ORDER BY revenue DESC",
                tuple(params),
            ).fetchall()
            branch_wise = conn.execute(
                f"SELECT b.name as branch, COUNT(o.id) as orders, COALESCE(SUM(o.total), 0) as revenue FROM branches b LEFT JOIN orders o ON o.branch_id = b.id AND {where_sql} GROUP BY b.id, b.name",
                tuple(params),
            ).fetchall()
            payment_wise = conn.execute(
                f"SELECT o.payment_method as method, COUNT(*) as orders, COALESCE(SUM(o.total), 0) as revenue FROM orders o WHERE {where_sql} GROUP BY o.payment_method",
                tuple(params),
            ).fetchall()
            conn.close()
            return self._send_json(200, {
                "ok": True,
                "reports": {
                    "sales": dict(sales),
                    "itemWise": [dict(r) for r in item_wise],
                    "branchWise": [dict(r) for r in branch_wise],
                    "paymentWise": [dict(r) for r in payment_wise],
                },
            })

        dist_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")
        if os.path.isdir(dist_dir) and not parsed.path.startswith("/images/"):
            rel = parsed.path.lstrip("/") or "index.html"
            candidate = os.path.join(dist_dir, rel)
            if os.path.isfile(candidate):
                self.path = "/dist/" + rel
            else:
                self.path = "/dist/index.html"

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json()
        except Exception:
            return self._send_json(400, {"ok": False, "error": "Invalid JSON body"})

        if parsed.path == "/api/auth/send-otp":
            phone = "".join(ch for ch in str(body.get("phone", "")) if ch.isdigit())
            name = str(body.get("name", "")).strip()
            if len(phone) != 10:
                return self._send_json(400, {"ok": False, "error": "Please enter a valid 10-digit mobile number."})
            code = str(random.randint(1000, 9999))
            expires = (datetime.utcnow() + timedelta(minutes=5)).isoformat()
            conn = get_conn()
            conn.execute("INSERT OR REPLACE INTO otp_codes (phone, code, name, expires_at) VALUES (?, ?, ?, ?)", (phone, code, name, expires))
            conn.commit()
            conn.close()
            return self._send_json(200, {"ok": True, "phone": phone, "demoOtp": code})

        if parsed.path == "/api/auth/verify-otp":
            phone = "".join(ch for ch in str(body.get("phone", "")) if ch.isdigit())
            code = str(body.get("code", "")).strip()
            conn = get_conn()
            row = conn.execute("SELECT * FROM otp_codes WHERE phone = ?", (phone,)).fetchone()
            if not row or row["code"] != code:
                conn.close()
                return self._send_json(400, {"ok": False, "error": "Invalid OTP code."})
            if datetime.utcnow() > datetime.fromisoformat(row["expires_at"]):
                conn.close()
                return self._send_json(400, {"ok": False, "error": "OTP expired."})
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            existing_user = conn.execute("SELECT * FROM users WHERE phone = ?", (phone,)).fetchone()
            user_name = row["name"] or (existing_user["name"] if existing_user else "")
            conn.execute("INSERT OR REPLACE INTO users (phone, name, created_at) VALUES (?, ?, ?)", (phone, user_name, existing_user["created_at"] if existing_user else now))
            token = secrets.token_urlsafe(24)
            conn.execute("INSERT INTO sessions (token, phone, created_at) VALUES (?, ?, ?)", (token, phone, now))
            conn.execute("DELETE FROM otp_codes WHERE phone = ?", (phone,))
            conn.commit()
            conn.close()
            return self._send_json(200, {"ok": True, "token": token, "user": {"phone": phone, "name": user_name}})

        if parsed.path == "/api/auth/logout":
            auth = self.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                conn = get_conn()
                conn.execute("DELETE FROM sessions WHERE token = ?", (auth[7:].strip(),))
                conn.commit()
                conn.close()
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/staff/login":
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", "")).strip()
            conn = get_conn()
            row = conn.execute("SELECT * FROM staff_users WHERE username = ? AND password = ? AND active = 1", (username, password)).fetchone()
            if not row:
                conn.close()
                return self._send_json(401, {"ok": False, "error": "Invalid username, password, or disabled account."})
            token = secrets.token_urlsafe(24)
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            conn.execute("INSERT INTO staff_sessions (token, staff_id, created_at) VALUES (?, ?, ?)", (token, row["id"], now))
            log_activity(conn, row["full_name"], row["role"], "Staff Login", f"{row['username']} signed in")
            conn.commit()
            staff_obj = {
                "id": row["id"],
                "username": row["username"],
                "full_name": row["full_name"],
                "role": row["role"],
                "branch_id": row["branch_id"],
                "department": row["department"],
            }
            conn.close()
            return self._send_json(200, {"ok": True, "token": token, "staff": staff_obj})

        if parsed.path == "/api/staff/logout":
            tok = self.headers.get("X-Staff-Token", "")
            if tok:
                conn = get_conn()
                conn.execute("DELETE FROM staff_sessions WHERE token = ?", (tok,))
                conn.commit()
                conn.close()
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/orders":
            raw_items = body.get("items", [])
            order_mode = body.get("orderMode", "Delivery")
            if order_mode not in ("Delivery", "Dine-in"):
                order_mode = "Delivery"
            address_or_table = str(body.get("addressOrTable", "")).strip()
            note = str(body.get("note", "")).strip()
            guest_id = str(body.get("guestId", "")).strip()
            branch_id = str(body.get("branchId", "branch-vja")).strip() or "branch-vja"
            payment_method = str(body.get("paymentMethod", "UPI")).strip() or "UPI"
            payment_status = str(body.get("paymentStatus", "Pending")).strip() or "Pending"
            order_source = str(body.get("orderSource", "Online")).strip() or "Online"
            cust_name_override = str(body.get("customerName", "")).strip()
            cust_phone_override = str(body.get("customerPhone", "")).strip()

            if not raw_items or not isinstance(raw_items, list):
                return self._send_json(400, {"ok": False, "error": "Cart is empty."})

            conn = get_conn()
            user = self._get_auth_user(conn)
            settings_rows = {r["key"]: r["value"] for r in conn.execute("SELECT key, value FROM settings").fetchall()}
            tax_pct = int(settings_rows.get("tax_pct", "5"))
            del_fee = int(settings_rows.get("delivery_fee", "35"))
            free_above = int(settings_rows.get("free_delivery_above", "599"))

            validated_items = []
            subtotal = 0
            for entry in raw_items:
                item_id = entry.get("id")
                qty = int(entry.get("qty", 0))
                if qty <= 0:
                    continue
                db_item = conn.execute("SELECT * FROM menu_items WHERE id = ? AND sold_out = 0", (item_id,)).fetchone()
                if not db_item:
                    continue
                subtotal += db_item["price"] * qty
                validated_items.append({"id": db_item["id"], "name": db_item["name"], "price": db_item["price"], "qty": qty, "veg": bool(db_item["veg"])})

            if not validated_items:
                conn.close()
                return self._send_json(400, {"ok": False, "error": "No available items in cart."})

            coupon_code = str(body.get("couponCode", "")).strip().upper()
            discount = 0
            if coupon_code:
                offer = conn.execute("SELECT * FROM offers WHERE code = ? AND active = 1", (coupon_code,)).fetchone()
                if offer and subtotal >= offer["min_order"]:
                    discount = round(subtotal * (offer["discount_pct"] / 100.0))
                else:
                    coupon_code = ""

            discounted_sub = max(0, subtotal - discount)
            gst = round(discounted_sub * (tax_pct / 100.0))
            fee = 0 if order_mode != "Delivery" or discounted_sub >= free_above else del_fee
            total = discounted_sub + gst + fee
            order_id = f"CNP-{random.randint(100000, 999999)}"
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            final_phone = cust_phone_override or (user["phone"] if user else None)
            final_name = cust_name_override or (user["name"] if user else "Guest")

            conn.execute(
                """
                INSERT INTO orders (id, guest_id, user_phone, customer_name, order_mode, address_or_table, note, subtotal, gst, fee, total, status, created_at, branch_id, payment_method, payment_status, order_source, discount, coupon_code)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (order_id, guest_id, final_phone, final_name, order_mode, address_or_table, note, subtotal, gst, fee, total, "Confirmed", now, branch_id, payment_method, payment_status, order_source, discount, coupon_code),
            )
            for vi in validated_items:
                conn.execute(
                    "INSERT INTO order_items (order_id, item_id, name, price, qty, veg) VALUES (?, ?, ?, ?, ?, ?)",
                    (order_id, vi["id"], vi["name"], vi["price"], vi["qty"], 1 if vi["veg"] else 0),
                )
            conn.commit()
            conn.close()
            return self._send_json(201, {
                "ok": True,
                "order": {
                    "id": order_id,
                    "order_mode": order_mode,
                    "address_or_table": address_or_table,
                    "note": note,
                    "subtotal": subtotal,
                    "discount": discount,
                    "coupon_code": coupon_code,
                    "gst": gst,
                    "fee": fee,
                    "total": total,
                    "status": "Confirmed",
                    "created_at": now,
                    "branch_id": branch_id,
                    "payment_method": payment_method,
                    "items": validated_items,
                },
            })

        if parsed.path == "/api/feedback":
            branch_id = str(body.get("branchId", "branch-vja")).strip() or "branch-vja"
            customer_name = str(body.get("customerName", "Guest")).strip() or "Guest"
            rating = max(1, min(5, int(body.get("rating", 5))))
            comment = str(body.get("comment", "")).strip()
            if not comment:
                return self._send_json(400, {"ok": False, "error": "Please enter a review comment."})
            fb_id = f"fb-{secrets.token_hex(4)}"
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            conn = get_conn()
            conn.execute("INSERT INTO feedback (id, branch_id, customer_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)", (fb_id, branch_id, customer_name, rating, comment, now))
            conn.commit()
            conn.close()
            return self._send_json(201, {"ok": True, "id": fb_id})

        if parsed.path == "/api/admin/menu":
            name = str(body.get("name", "")).strip()
            category = str(body.get("category", "Signature Pulaos")).strip()
            price = int(body.get("price", 0))
            veg = 1 if body.get("veg") else 0
            spice = str(body.get("spice", "Medium")).strip()
            popular = 1 if body.get("popular") else 0
            sold_out = 1 if body.get("soldOut") else 0
            image = str(body.get("image", "images/image_2.png")).strip() or "images/image_2.png"
            description = str(body.get("desc", "")).strip()
            if not name or price <= 0:
                return self._send_json(400, {"ok": False, "error": "Dish name and positive price are required."})
            item_id = f"dish-{secrets.token_hex(4)}"
            conn = get_conn()
            staff = self._get_staff_user(conn)
            conn.execute(
                "INSERT INTO menu_items (id, name, category, price, veg, spice, popular, image, description, sold_out) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (item_id, name, category, price, veg, spice, popular, image, description, sold_out),
            )
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Added Dish", name)
            conn.commit()
            conn.close()
            return self._send_json(201, {"ok": True, "id": item_id})

        if parsed.path == "/api/admin/branches":
            name = str(body.get("name", "")).strip()
            address = str(body.get("address", "")).strip()
            phone = str(body.get("phone", "")).strip()
            timings = str(body.get("timings", "11:00 AM – 11:00 PM")).strip()
            if not name or not address:
                return self._send_json(400, {"ok": False, "error": "Branch name and address are required."})
            bid = f"branch-{secrets.token_hex(3)}"
            conn = get_conn()
            staff = self._get_staff_user(conn)
            conn.execute("INSERT INTO branches (id, name, address, phone, timings, active) VALUES (?, ?, ?, ?, ?, 1)", (bid, name, address, phone, timings))
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Added Branch", name)
            conn.commit()
            conn.close()
            return self._send_json(201, {"ok": True, "id": bid})

        if parsed.path == "/api/admin/staff":
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", "")).strip() or "staff123"
            full_name = str(body.get("full_name", "")).strip()
            role = str(body.get("role", "kitchen_staff")).strip()
            branch_id = body.get("branch_id") or None
            department = str(body.get("department", "Operations")).strip()
            if not username or not full_name:
                return self._send_json(400, {"ok": False, "error": "Username and full name are required."})
            sid = f"staff-{secrets.token_hex(4)}"
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            conn = get_conn()
            staff = self._get_staff_user(conn)
            try:
                conn.execute(
                    "INSERT INTO staff_users (id, username, password, full_name, role, branch_id, department, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)",
                    (sid, username, password, full_name, role, branch_id, department, now),
                )
            except sqlite3.IntegrityError:
                conn.close()
                return self._send_json(400, {"ok": False, "error": "Username already exists."})
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Created Staff", f"{full_name} ({role})")
            conn.commit()
            conn.close()
            return self._send_json(201, {"ok": True, "id": sid})

        if parsed.path == "/api/admin/offers":
            code = str(body.get("code", "")).strip().upper()
            title = str(body.get("title", "")).strip()
            discount_pct = int(body.get("discount_pct", 10))
            min_order = int(body.get("min_order", 0))
            description = str(body.get("description", "")).strip()
            if not code or not title:
                return self._send_json(400, {"ok": False, "error": "Offer code and title are required."})
            oid = f"offer-{secrets.token_hex(3)}"
            conn = get_conn()
            staff = self._get_staff_user(conn)
            conn.execute("INSERT INTO offers (id, code, title, discount_pct, min_order, active, description) VALUES (?, ?, ?, ?, ?, 1, ?)", (oid, code, title, discount_pct, min_order, description))
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Created Offer", code)
            conn.commit()
            conn.close()
            return self._send_json(201, {"ok": True, "id": oid})

        return self._send_json(404, {"ok": False, "error": "Unknown endpoint"})

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json()
        except Exception:
            return self._send_json(400, {"ok": False, "error": "Invalid JSON"})

        if parsed.path.startswith("/api/admin/menu/"):
            item_id = parsed.path.split("/")[-1]
            name = str(body.get("name", "")).strip()
            category = str(body.get("category", "Signature Pulaos")).strip()
            price = int(body.get("price", 0))
            veg = 1 if body.get("veg") else 0
            spice = str(body.get("spice", "Medium")).strip()
            popular = 1 if body.get("popular") else 0
            sold_out = 1 if body.get("soldOut") else 0
            image = str(body.get("image", "images/image_2.png")).strip() or "images/image_2.png"
            description = str(body.get("desc", "")).strip()
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute(
                "UPDATE menu_items SET name=?, category=?, price=?, veg=?, spice=?, popular=?, image=?, description=?, sold_out=? WHERE id=?",
                (name, category, price, veg, spice, popular, image, description, sold_out, item_id),
            )
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Updated Dish", name)
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Dish not found"})
            return self._send_json(200, {"ok": True, "id": item_id})

        if parsed.path.startswith("/api/admin/branches/"):
            bid = parsed.path.split("/")[-1]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute(
                "UPDATE branches SET name=?, address=?, phone=?, timings=?, active=? WHERE id=?",
                (body.get("name", ""), body.get("address", ""), body.get("phone", ""), body.get("timings", ""), 1 if body.get("active", True) else 0, bid),
            )
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Updated Branch", body.get("name", bid))
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Branch not found"})
            return self._send_json(200, {"ok": True})

        if parsed.path.startswith("/api/admin/staff/"):
            sid = parsed.path.split("/")[-1]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute(
                "UPDATE staff_users SET full_name=?, role=?, branch_id=?, department=?, active=? WHERE id=?",
                (body.get("full_name", ""), body.get("role", "kitchen_staff"), body.get("branch_id") or None, body.get("department", "Operations"), 1 if body.get("active", True) else 0, sid),
            )
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Updated Staff", body.get("full_name", sid))
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Staff not found"})
            return self._send_json(200, {"ok": True})

        if parsed.path.startswith("/api/admin/offers/"):
            oid = parsed.path.split("/")[-1]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute(
                "UPDATE offers SET code=?, title=?, discount_pct=?, min_order=?, active=?, description=? WHERE id=?",
                (str(body.get("code", "")).upper(), body.get("title", ""), int(body.get("discount_pct", 0)), int(body.get("min_order", 0)), 1 if body.get("active", True) else 0, body.get("description", ""), oid),
            )
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Updated Offer", str(body.get("code", oid)).upper())
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Offer not found"})
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/admin/settings":
            conn = get_conn()
            staff = self._get_staff_user(conn)
            for k, v in body.items():
                conn.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (str(k), str(v)))
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Updated Settings", ", ".join(body.keys()))
            conn.commit()
            conn.close()
            return self._send_json(200, {"ok": True})

        return self._send_json(404, {"ok": False, "error": "Unknown endpoint"})

    def do_PATCH(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json()
        except Exception:
            return self._send_json(400, {"ok": False, "error": "Invalid JSON"})

        if parsed.path.startswith("/api/orders/") and parsed.path.endswith("/status"):
            parts = parsed.path.strip("/").split("/")
            if len(parts) == 4:
                order_id = parts[2]
                new_status = body.get("status")
                allowed = ("Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled")
                if new_status not in allowed:
                    return self._send_json(400, {"ok": False, "error": "Invalid status"})
                conn = get_conn()
                staff = self._get_staff_user(conn)
                cur = conn.execute("UPDATE orders SET status = ? WHERE id = ?", (new_status, order_id))
                log_activity(conn, staff["full_name"] if staff else "User", staff["role"] if staff else "customer", "Updated Order Status", f"{order_id} -> {new_status}")
                conn.commit()
                conn.close()
                if cur.rowcount == 0:
                    return self._send_json(404, {"ok": False, "error": "Order not found"})
                return self._send_json(200, {"ok": True, "id": order_id, "status": new_status})

        if parsed.path.startswith("/api/orders/") and parsed.path.endswith("/payment"):
            order_id = parsed.path.strip("/").split("/")[2]
            payment_status = body.get("paymentStatus", "Paid")
            payment_method = body.get("paymentMethod")
            conn = get_conn()
            staff = self._get_staff_user(conn)
            if payment_method:
                cur = conn.execute("UPDATE orders SET payment_status = ?, payment_method = ? WHERE id = ?", (payment_status, payment_method, order_id))
            else:
                cur = conn.execute("UPDATE orders SET payment_status = ? WHERE id = ?", (payment_status, order_id))
            log_activity(conn, staff["full_name"] if staff else "Counter", staff["role"] if staff else "counter_staff", "Payment Received", f"{order_id} -> {payment_status}")
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Order not found"})
            return self._send_json(200, {"ok": True, "id": order_id, "payment_status": payment_status})

        if parsed.path.startswith("/api/orders/") and parsed.path.endswith("/assign-delivery"):
            order_id = parsed.path.strip("/").split("/")[2]
            boy_name = str(body.get("deliveryBoyName", "")).strip()
            boy_phone = str(body.get("deliveryBoyPhone", "")).strip()
            if not boy_name:
                return self._send_json(400, {"ok": False, "error": "Delivery boy name is required"})
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute(
                "UPDATE orders SET delivery_boy_name = ?, delivery_boy_phone = ?, status = 'Out for Delivery' WHERE id = ?",
                (boy_name, boy_phone, order_id),
            )
            log_activity(conn, staff["full_name"] if staff else "Coordinator", staff["role"] if staff else "delivery_coordinator", "Assigned Delivery Boy", f"{order_id} -> {boy_name}")
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Order not found"})
            return self._send_json(200, {"ok": True, "id": order_id, "delivery_boy_name": boy_name, "status": "Out for Delivery"})

        if parsed.path.startswith("/api/admin/menu/") and parsed.path.endswith("/availability"):
            item_id = parsed.path.strip("/").split("/")[3]
            sold_out = 1 if body.get("soldOut") else 0
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute("UPDATE menu_items SET sold_out = ? WHERE id = ?", (sold_out, item_id))
            log_activity(conn, staff["full_name"] if staff else "Manager", staff["role"] if staff else "branch_manager", "Toggled Availability", f"{item_id} soldOut={bool(sold_out)}")
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Dish not found"})
            return self._send_json(200, {"ok": True, "id": item_id, "soldOut": bool(sold_out)})

        return self._send_json(404, {"ok": False, "error": "Unknown endpoint"})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/api/admin/menu/"):
            item_id = parsed.path.split("/")[-1]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Deleted Dish", item_id)
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Dish not found"})
            return self._send_json(200, {"ok": True, "id": item_id})

        if parsed.path.startswith("/api/admin/offers/"):
            oid = parsed.path.split("/")[-1]
            conn = get_conn()
            staff = self._get_staff_user(conn)
            cur = conn.execute("DELETE FROM offers WHERE id = ?", (oid,))
            log_activity(conn, staff["full_name"] if staff else "Admin", staff["role"] if staff else "super_admin", "Deleted Offer", oid)
            conn.commit()
            conn.close()
            if cur.rowcount == 0:
                return self._send_json(404, {"ok": False, "error": "Offer not found"})
            return self._send_json(200, {"ok": True})

        return self._send_json(404, {"ok": False, "error": "Unknown endpoint"})


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), AppHandler)
    print(f"Chitti Naidu Pulav server running at http://localhost:{port}")
    server.serve_forever()
