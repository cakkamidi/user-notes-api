# REVIEW.md

## Code Review

I ran the API locally and tested the main endpoints with Postman. The app works, but there are a few security and authorization issues that I would treat as the highest priority before merging.

## npm test

```
 ✓ tests/notes.test.ts (15) 424ms
   ✓ POST /auth/login (4)
     ✓ returns a token for valid credentials
     ✓ rejects wrong password
     ✓ rejects non-existent email
     ✓ rejects missing fields
   ✓ POST /users/register (4)
     ✓ registers a new user
     ✓ rejects duplicate email
     ✓ rejects short password
     ✓ rejects missing fields
   ✓ GET /notes (2)
     ✓ returns only the authenticated user's notes
     ✓ rejects unauthenticated requests
   ✓ GET /notes/:id (2)
     ✓ returns a note owned by the user
     ✓ returns 404 for a note not owned by the user
   ✓ POST /notes (3)
     ✓ creates a note
     ✓ rejects missing fields
     ✓ rejects unauthenticated requests

 Test Files  1 passed (1)
      Tests  15 passed (15)
   Start at  21:48:55
   Duration  7.78s (transform 2.77s, setup 0ms, collect 6.61s, tests 424ms, environment 0ms, prepare 242ms)
```

## Main findings

### Blocker — SQL injection

**Where:** auth.ts, users.ts, notes.ts

Several queries interpolate request data directly into SQL strings. This is the highest-risk issue because it affects authentication and data access.

**Fix:** use parameterized queries for all database reads and writes.

### Blocker — password hashing

**Where:** db.ts

Passwords are hashed with MD5, which is not suitable for password storage.

**Fix:** use a proper password hashing function such as bcrypt, scrypt, or argon2 with a salt.

### Should fix — notes authorization

**Where:** GET /notes and GET /notes/:id

An authenticated user can currently see notes that belong to other users. This is an authorization issue, not just a data filtering issue.

**Fix:** scope note queries by req.user.userId and check ownership before returning a single note.

### Should fix — JWT handling

**Where:** config.ts and auth.ts

The JWT secret has a fallback value, tokens do not expire, and issued tokens are logged to the console.

**Fix:** require the secret from the environment, add token expiration, and remove token logging.

### Should fix — input validation and error handling

**Where:** auth.ts, users.ts, notes.ts, index.ts

Requests accept missing or invalid fields, and the global error handler exposes internal stack traces.

**Fix:** validate required fields and return a generic server error response.

### Nice to have

* Add database constraints such as UNIQUE and NOT NULL where appropriate.
* Avoid N+1 queries when returning notes with author information.
* Add rate limiting to authentication endpoints.
* Improve TypeScript typing instead of relying on any.

## What I fixed

For the time available, I focused on the highest-impact issues:

* Replaced interpolated SQL with parameterized queries.
* Scoped notes to the authenticated user.
* Added ownership checks for GET /notes/:id.
* Added basic input validation.
* Added JWT expiration and removed token logging.
* Reduced error information returned to clients.
* Added/updated tests for the main authentication and notes flows.

## What I documented only

I did not fully address the following within the time limit:

* Password migration strategy if existing MD5 hashes must be preserved.
* Production-ready secrets management.
* Rate limiting and account lockout.
* Full TypeScript strict mode cleanup.
* Broader database schema cleanup and query optimization.

## If this API were going to production tomorrow

The top three things I would insist on first are:

1. Remove SQL injection risks and enforce proper authorization on note access.
2. Use secure password hashing and require JWT secrets from the environment.
3. Add rate limiting, structured logging, and monitoring for authentication endpoints.

These changes reduce the biggest immediate risks: account compromise, unauthorized data access, and brute-force attacks.

## With more time

I would add rate limiting, enable stricter TypeScript settings, improve database constraints and migrations, optimize note queries, and expand test coverage around error cases and authentication edge cases.
