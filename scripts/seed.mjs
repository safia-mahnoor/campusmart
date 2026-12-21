import "./env.mjs";
import pg from "pg";
import bcrypt from "bcryptjs";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const id = (kind, n) =>
  `${String(kind).padStart(8, "0")}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const hash = await bcrypt.hash("Campus12345!", 12);
const db = await pool.connect();
try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(3376002)");
  if (
    (await db.query("SELECT count(*)::int AS n FROM products")).rows[0].n >=
    2000
  ) {
    console.log("Seed already present; no user data changed.");
  } else {
    for (let i = 1; i <= 500; i++) {
      const role = i === 1 ? "admin" : i <= 51 ? "vendor" : "buyer";
      const email =
        i === 1
          ? "admin@campusmart.test"
          : i === 2
            ? "vendor@campusmart.test"
            : i === 52
              ? "buyer@campusmart.test"
              : `${role}${i}@campusmart.test`;
      await db.query(
        "INSERT INTO users(id,email,password_hash,name,role) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
        [
          id(1, i),
          email,
          hash,
          i === 1
            ? "Platform Admin"
            : i === 52
              ? "Demo Buyer"
              : `${role === "vendor" ? "Student Seller" : "Campus Buyer"} ${i}`,
          role,
        ],
      );
    }
    const roots = [
      ["books", "Books"],
      ["tech", "Tech & gadgets"],
      ["stationery", "Stationery"],
      ["fashion", "Clothing"],
      ["home", "Room essentials"],
      ["services", "Student services"],
    ];
    for (let i = 0; i < roots.length; i++)
      await db.query(
        "INSERT INTO categories(id,slug,name,path) VALUES($1,$2,$3,$2) ON CONFLICT DO NOTHING",
        [id(3, i + 1), ...roots[i]],
      );
    await db.query(
      "INSERT INTO categories VALUES($1,$2,'engineering','Engineering books','books/engineering'),($3,$1,'mechanics','Mechanics','books/engineering/mechanics') ON CONFLICT DO NOTHING",
      [id(3, 7), id(3, 1), id(3, 8)],
    );
    const names = [
      "Campus Book Nook",
      "The Student Studio",
      "Reboot Tech",
      "Paper & Co.",
      "Green Room",
      "Campus Threads",
    ];
    for (let i = 1; i <= 50; i++)
      await db.query(
        "INSERT INTO vendors(id,owner_id,slug,name,description,status) VALUES($1,$2,$3,$4,$5,'approved') ON CONFLICT DO NOTHING",
        [
          id(2, i),
          id(1, i + 1),
          i === 1 ? "campus-book-nook" : `student-shop-${i}`,
          i === 1 ? names[0] : `${names[i % names.length]} ${i}`,
          "A student-run store offering useful campus finds. Meet safely on campus to collect your order.",
        ],
      );
    const titles = [
      "Second-hand calculus textbook",
      "Wireless study headphones",
      "Daily planner notebook",
      "Campus cotton hoodie",
      "Study desk plant",
      "Peer tutoring session",
      "Engineering mechanics textbook",
      "Mechanics revision notes",
    ];
    const descriptions = [
      "A carefully kept study essential for your next semester. Clear condition notes, fair campus pricing and convenient collection.",
      "Make your study corner your own. A practical student favourite, checked and ready for a new home.",
    ];
    const images = [
      "books",
      "headphones",
      "notebook",
      "hoodie",
      "plant",
      "tutoring",
      "books",
      "books",
    ];
    for (let i = 1; i <= 2000; i++) {
      const k = (i - 1) % 8;
      await db.query(
        "INSERT INTO products(id,vendor_id,category_id,title,description,price_cents,stock,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,'published',now()-($8::int*interval '1 minute')) ON CONFLICT DO NOTHING",
        [
          id(4, i),
          id(2, ((i - 1) % 50) + 1),
          id(
            3,
            k === 0
              ? 1
              : k === 1
                ? 2
                : k === 2
                  ? 3
                  : k === 3
                    ? 4
                    : k === 4
                      ? 5
                      : k === 5
                        ? 6
                        : k === 6
                          ? 7
                          : 8,
          ),
          `${titles[k]}${i <= 8 ? "" : ` · ${i}`}`,
          descriptions[i % 2],
          (250 + ((i * 137) % 15000)) * 100,
          i === 1 ? 1 : 2 + (i % 17),
          i,
        ],
      );
      await db.query(
        "INSERT INTO product_images(product_id,url,position) SELECT $1,$2,0 WHERE NOT EXISTS(SELECT 1 FROM product_images WHERE product_id=$1)",
        [id(4, i), `/images/${images[k]}.png`],
      );
    }
    for (let i = 1; i <= 5000; i++) {
      const product = ((i - 1) % 2000) + 1;
      const price = (250 + ((product * 137) % 15000)) * 100;
      await db.query(
        "INSERT INTO orders(id,buyer_id,vendor_id,status,total_cents,request_id,created_at) VALUES($1,$2,$3,$4,$5,$1,now()-($6::int*interval '1 minute')) ON CONFLICT DO NOTHING",
        [
          id(5, i),
          id(1, 52 + ((i - 1) % 449)),
          id(2, ((product - 1) % 50) + 1),
          i % 5 === 0 ? "confirmed" : "completed",
          price,
          i,
        ],
      );
      await db.query(
        "INSERT INTO order_items(id,order_id,product_id,quantity,unit_price_cents) VALUES($1,$2,$3,1,$4) ON CONFLICT DO NOTHING",
        [id(6, i), id(5, i), id(4, product), price],
      );
    }
    await db.query(
      "INSERT INTO reviews(product_id,user_id,rating,body) SELECT oi.product_id,o.buyer_id,4+(row_number() OVER())::int%2,'Good campus pickup and the item matched the description.' FROM orders o JOIN order_items oi ON oi.order_id=o.id WHERE o.status='completed' ORDER BY o.created_at LIMIT 240 ON CONFLICT(product_id,user_id) DO NOTHING",
    );
  }
  await db.query("COMMIT");
  await db.query("ANALYZE");
  console.log(
    "Seed counts:",
    (
      await db.query(
        "SELECT (SELECT count(*) FROM users) users,(SELECT count(*) FROM vendors) vendors,(SELECT count(*) FROM products) products,(SELECT count(*) FROM orders) orders",
      )
    ).rows[0],
  );
  console.log(
    "Local demo accounts: buyer@campusmart.test | vendor@campusmart.test | admin@campusmart.test",
  );
  console.log("Local demo password: Campus12345!");
} catch (error) {
  await db.query("ROLLBACK");
  console.error(error);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
