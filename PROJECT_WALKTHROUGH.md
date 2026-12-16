# Project walkthrough

Use this as a map while reading the source. It describes what the current code does and the tradeoffs it makes. Make sure you can explain these flows in your own words before the interview.

## The app in one picture

```text
React browser app  ── JSON / multipart requests ──>  Express API
     │                                               │
 localStorage                                   Mongoose models
 guest cart and JWT                                  │
                                                     ├── MongoDB collections
                                                     ├── GridFS bookCovers bucket
                                                     └── Nodemailer SMTP
```

## Where the main code lives

- `server/src/index.js` connects MongoDB, configures Express and mounts the API routes.
- `server/src/models/` defines the saved shapes for users, books, carts and orders.
- `server/src/routes/` contains each set of HTTP actions.
- `server/src/config/db.js` creates the MongoDB GridFS bucket for cover files.
- `server/src/seed.js` adds 20 demo books and generated SVG covers.
- `client/src/pages/` contains the catalog, details, account, cart and rental screens.
- `client/src/CartContext.jsx` keeps cart actions in one place for all screens.

## Be ready to explain these four flows

### 1. Registering and logging in

1. The account page sends name, email and password to `/api/auth/register`, or email and password to `/api/auth/login`.
2. The API hashes a new password with bcrypt. On login it compares the submitted password with the stored hash.
3. The API signs a JWT containing the user's database id and returns it with the public user details.
4. The browser saves the token. Later requests include `Authorization: Bearer <token>`.
5. `requireAuth` verifies the token and sets `req.userId`, which cart and order routes use to scope data to that user.

Passwords are never returned in an API response. The `passwordHash` field is also hidden from normal Mongoose reads.

### 2. Adding a book cover

1. A signed-in client sends book fields plus a file as `multipart/form-data` to `POST /api/books`.
2. Multer reads the upload into memory and checks its type and size.
3. The route writes the file bytes to the MongoDB GridFS `bookCovers` bucket.
4. The `Book` document keeps only the GridFS file id in `coverFileId`.
5. The browser displays the cover through `GET /api/books/:id/cover`; the API streams the saved GridFS file back.

The seed script also writes each generated demo SVG to GridFS, so demo books use the same cover delivery route as uploaded covers.

### 3. Keeping a guest cart and signing in

- A guest cart is held in browser local storage, so a refresh does not immediately clear it.
- After login or registration, `CartContext.signIn` sends each guest item to `PUT /api/cart/items`.
- The API stores the cart under the authenticated user's id.
- The cart screen can then use the same item shape for both guest and saved carts.

For an assessment-sized app this is simple and easy to follow. Local storage is specific to one browser and should not contain passwords or other secrets.

### 4. Completing a rental

1. Checkout requires a JWT and reads that user's saved cart.
2. The API loads each current book and checks the chosen format and quantity against available copies.
3. It then decrements stock with a conditional MongoDB update. That update only succeeds if the requested format still has enough copies, which helps prevent two requests from renting the last copy.
4. The API saves an order snapshot with titles, formats, quantities, unit fees, total, order date and due date.
5. It clears the cart and tries to send a Nodemailer confirmation. If SMTP is not configured, it prints the email preview to the server console and reports that status to the client.

This demo does not use a MongoDB transaction. If a later reservation fails, the route restores any copies reserved earlier in that checkout. A production system would need stronger transaction handling and idempotency for interrupted requests.

## Data model choices

`Book.formats` is an array. Each entry contains a format name, its own stock count and a rental fee. For example, the paperback and e-book versions can have different stock and fees. The order stores a snapshot of the title and price so the receipt stays understandable if the catalog later changes.

## Things to understand and disclose

- The rental fee is a mock fee; no payment service is connected.
- Real email delivery requires SMTP settings in `server/.env`. Without them, the app logs an email preview.
- There is no admin role. Any signed-in user can call the book creation route; an admin role would be needed for a real catalog-management system.
- The app focuses on the requested demo flows, not production concerns such as rate limiting, password reset, role management, transaction deployment, or automated tests.

## Quick questions to practice answering

1. Why do we hash passwords instead of encrypting them?
2. What information is in the JWT, and how does a protected route use it?
3. Why are covers stored in GridFS while the book document stores only an id?
4. How does the API avoid renting more copies than are available?
5. Why does an order keep a title and fee snapshot instead of only a book reference?
6. What happens to the cart when a guest signs in?
7. What would you improve first for production use, and why?
