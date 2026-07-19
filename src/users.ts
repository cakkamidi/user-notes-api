import { Router, Request, Response } from "express";
import { db, hashPassword } from "./db";

export const usersRouter = Router();

// User registration endpoint with security improvements:
// 1. Input validation for email format and password strength
// 2. Parameterized queries to prevent SQL injection
// 3. Email uniqueness check before insertion
// 4. Password hashed with scrypt (replaced insecure MD5)
usersRouter.post("/register", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Validate required fields are present
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  // Validate email format
  if (typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "invalid email format" });
  }

  // Enforce minimum password length for security
  if (typeof password !== "string" || password.length < 8) {
    return res
      .status(400)
      .json({ error: "password must be at least 8 characters" });
  }

  const existing = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email);
  if (existing) {
    return res.status(409).json({ error: "email taken" });
  }

  // Hash password with scrypt (memory-hard KDF) instead of broken MD5
  const hashedPassword = await hashPassword(password);
  // Parameterized query to prevent SQL injection
  db.prepare("INSERT INTO users (email, password) VALUES (?, ?)").run(
    email,
    hashedPassword
  );
  res.status(201).json({ ok: true });
});
