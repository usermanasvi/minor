import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import db from "./db.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("KarigarBazaar Backend is running!");
});

app.get("/test-db", async (req, res) => {
  try {
    const [rows] = await db.query("SHOW TABLES");
    res.json({
      message: "MySQL connected successfully!",
      tables: rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database connection failed" });
  }
});

// Seller login
app.post("/api/login/seller", async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        message: "Phone and password are required",
      });
    }

    const [rows] = await db.execute(
      "SELECT * FROM artisans WHERE phone = ? LIMIT 1",
      [phone]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Invalid phone number or password",
      });
    }

    const artisan = rows[0];

    if (!artisan.password_hash.startsWith("$2")) {
      return res.status(401).json({
        message: "This demo account needs password setup first",
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      artisan.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid phone number or password",
      });
    }

    res.json({
      message: "Seller login successful",
      user: {
        id: artisan.artisan_id,
        name: artisan.name,
        phone: artisan.phone,
        location: artisan.village,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Seller registration
app.post("/api/register/seller", async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({
        message: "Name, phone and password are required",
      });
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        message: "Enter a valid 10-digit Indian phone number",
      });
    }

    if (password.length < 4) {
      return res.status(400).json({
        message: "Password must contain at least 4 characters",
      });
    }

    const [existingSeller] = await db.execute(
  "SELECT artisan_id FROM artisans WHERE phone = ? LIMIT 1",
  [phone]
);

if (existingSeller.length > 0) {
  return res.status(409).json({
    message: "This phone number is already registered",
  });
}
    const passwordHash = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO artisans (name, phone, password_hash)
       VALUES (?, ?, ?)`,
      [name.trim(), phone, passwordHash]
    );

    res.status(201).json({
      message: "Seller registered successfully",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This phone or email is already registered",
      });
    }

    console.error(error);
    res.status(500).json({
      message: "Registration failed",
    });
  }
});
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});