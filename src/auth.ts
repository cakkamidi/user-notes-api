import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db, verifyPassword } from "./db";
import { config } from "./config";

export const authRouter = Router();

// Login endpoint with security improvements:
// 1. Input validation: requires both email and password
// 2. Parameterized query to prevent SQL injection (was previously using string interpolation)
// 3. Token expiration set to 1 hour to limit exposure from leaked tokens
authRouter.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Validate required fields are present
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  // Use parameterized query to prevent SQL injection
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email) as any;

  // Return same error for both missing user and wrong password to prevent enumeration
  if (!row) {
    return res.status(401).json({ error: "invalid credentials" });
  }

  // Verify password using scrypt (replaced insecure MD5 hashing)
  const valid = await verifyPassword(password, row.password);
  if (!valid) {
    return res.status(401).json({ error: "invalid credentials" });
  }

  // Sign JWT with 1-hour expiration to limit token lifetime
  const token = jwt.sign(
    { userId: row.id, email: row.email },
    config.jwtSecret,
    { expiresIn: "1h" }
  );
  res.json({ token });
});

export function authMiddleware(req: any, res: Response, next: Function) {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = payload;
    next();
  } catch (e) {
    res.status(401).json({ error: "unauthorized" });
  }
}
