// Application configuration with security improvements:
// - JWT_SECRET should be set via environment variable in production
// - Default value changed from "supersecret" to explicit warning string
// - In production, JWT_SECRET should be required with no fallback
export const config = {
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-in-production",
  dbPath: process.env.DB_PATH || "notes.db",
  port: Number(process.env.PORT) || 3000,
};
