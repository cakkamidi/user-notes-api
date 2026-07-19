import { Router, Response } from "express";
import { db } from "./db";
import { authMiddleware } from "./auth";

// Notes CRUD endpoints with security improvements:
// 1. All endpoints require authentication via authMiddleware
// 2. Queries filtered by user_id to prevent data leakage between users
// 3. Input validation for required fields
// 4. Parameterized queries to prevent SQL injection

export const notesRouter = Router();

// GET /notes - List all notes for authenticated user only
// Previously returned ALL notes in the database (data leakage)
// Now filters by user_id from JWT payload
notesRouter.get("/", authMiddleware, (req: any, res: Response) => {
  // Parameterized query filters notes by authenticated user's ID
  const notes = db
    .prepare("SELECT * FROM notes WHERE user_id = ?")
    .all(req.user.userId) as any[];

  // Map to safe response format (exclude internal fields)
  const result = notes.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    author: req.user.email,
  }));

  res.json(result);
});

// GET /notes/:id - Get single note by ID
// Previously returned any note regardless of ownership (Alice could read Bob's notes)
// Now enforces ownership by including user_id in the query
notesRouter.get("/:id", authMiddleware, (req: any, res: Response) => {
  // Parameterized query enforces both ID match AND ownership
  const note = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user.userId) as any;

  // Return 404 if note doesn't exist or isn't owned by user
  if (!note) {
    return res.status(404).json({ error: "note not found" });
  }

  res.json({
    id: note.id,
    title: note.title,
    body: note.body,
    author: req.user.email,
  });
});

// POST /notes - Create new note
// Requires authentication and validates input fields
notesRouter.post("/", authMiddleware, (req: any, res: Response) => {
  const { title, body } = req.body;

  // Validate required fields are present
  if (!title || !body) {
    return res.status(400).json({ error: "title and body are required" });
  }

  // Parameterized query to prevent SQL injection
  const info = db
    .prepare("INSERT INTO notes (user_id, title, body) VALUES (?, ?, ?)")
    .run(req.user.userId, title, body);
  res.status(201).json({ id: info.lastInsertRowid });
});
