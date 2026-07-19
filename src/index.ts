import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { authRouter } from "./auth";
import { usersRouter } from "./users";
import { notesRouter } from "./notes";
import { config } from "./config";

export const app = express();

app.use(express.json());
// CORS middleware with default settings (secure, no credentials)
// Previously used origin: "*" with credentials: true (invalid and insecure)
app.use(cors());

app.use("/auth", authRouter);
app.use("/users", usersRouter);
app.use("/notes", notesRouter);

// Global error handler:
// - Logs error server-side for debugging
// - Returns generic message to client (prevents stack trace leakage)
// - Previously leaked internal file paths and implementation details
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

// Start server only when run directly (not when imported for testing)
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`listening on ${config.port}`);
  });
}
