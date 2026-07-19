import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { app } from "../src/index";

let aliceToken: string;
let bobToken: string;

beforeAll(async () => {
  const alice = await request(app)
    .post("/auth/login")
    .send({ email: "alice@example.com", password: "password1" });
  aliceToken = alice.body.token;

  const bob = await request(app)
    .post("/auth/login")
    .send({ email: "bob@example.com", password: "password2" });
  bobToken = bob.body.token;
});

describe("POST /auth/login", () => {
  it("returns a token for valid credentials", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "alice@example.com", password: "password1" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it("rejects wrong password", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "alice@example.com", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("rejects non-existent email", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "nobody@example.com", password: "password1" });
    expect(res.status).toBe(401);
  });

  it("rejects missing fields", async () => {
    const res = await request(app).post("/auth/login").send({});
    expect(res.status).toBe(400);
  });
});

describe("POST /users/register", () => {
  it("registers a new user", async () => {
    const res = await request(app)
      .post("/users/register")
      .send({ email: "new@example.com", password: "password123" });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
  });

  it("rejects duplicate email", async () => {
    const res = await request(app)
      .post("/users/register")
      .send({ email: "alice@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it("rejects short password", async () => {
    const res = await request(app)
      .post("/users/register")
      .send({ email: "short@example.com", password: "ab" });
    expect(res.status).toBe(400);
  });

  it("rejects missing fields", async () => {
    const res = await request(app)
      .post("/users/register")
      .send({ email: "test@example.com" });
    expect(res.status).toBe(400);
  });
});

describe("GET /notes", () => {
  it("returns only the authenticated user's notes", async () => {
    const res = await request(app)
      .get("/notes")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    for (const note of res.body) {
      expect(note.author).toBe("alice@example.com");
    }
  });

  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/notes");
    expect(res.status).toBe(401);
  });
});

describe("GET /notes/:id", () => {
  it("returns a note owned by the user", async () => {
    const list = await request(app)
      .get("/notes")
      .set("Authorization", `Bearer ${aliceToken}`);
    const noteId = list.body[0].id;

    const res = await request(app)
      .get(`/notes/${noteId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(noteId);
  });

  it("returns 404 for a note not owned by the user", async () => {
    const list = await request(app)
      .get("/notes")
      .set("Authorization", `Bearer ${bobToken}`);
    const bobNoteId = list.body[0].id;

    const res = await request(app)
      .get(`/notes/${bobNoteId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(res.status).toBe(404);
  });
});

describe("POST /notes", () => {
  it("creates a note", async () => {
    const res = await request(app)
      .post("/notes")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "Test note", body: "test body" });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
  });

  it("rejects missing fields", async () => {
    const res = await request(app)
      .post("/notes")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "No body" });
    expect(res.status).toBe(400);
  });

  it("rejects unauthenticated requests", async () => {
    const res = await request(app)
      .post("/notes")
      .send({ title: "Test", body: "Test" });
    expect(res.status).toBe(401);
  });
});
