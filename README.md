# Centrion Library & Book Rental

A small MERN application for browsing books, keeping a guest or account cart, and creating book rental orders. The interface is intentionally simple; the main business rules live in the Express API.

AI assistance was used to build this project with the recruiter's approval. The candidate should review the implementation and be ready to explain its features and tradeoffs.

## Requirements

- Node.js 20 or newer
- MongoDB Community Server running locally, or a MongoDB connection string
- npm

## Setup

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value.
3. From the project root, install packages:

   ```bash
   npm install
   ```

4. Seed the database with 20 sample books and their GridFS cover images:

   ```bash
   npm run seed
   ```

5. Start the API and React app:

   ```bash
   npm run dev
   ```

6. Open <http://localhost:5173>. The API is at <http://localhost:5000/api>.

The seed command does not replace an existing catalog. To start with a fresh demo database, point `MONGODB_URI` at a new database name before seeding.

## Email setup

Checkout records the rental and prints an email preview in the server console when SMTP settings are blank. To send a real confirmation, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `server/.env`. For Gmail, use an app password with SMTP enabled. A failed email does not remove a rental order; the checkout response and order confirmation page report the email status.

## Frontend design

The catalog is the first screen so users can search and rent books immediately. The interface uses standard React pages and form controls, a small shared cart context, system fonts, visible filter labels, responsive book cards, keyboard focus styles, and reduced-motion support. Decoration is kept to a minimum so the catalog and rental actions stay clear.

## How the data is organized

- **User:** name, email, and bcrypt password hash. The hash is excluded from normal queries.
- **Book:** title, author, description, category, GridFS file id, and a `formats` array. Each format has its own available copy count and flat rental fee. This supports a book with more than one format without combining their stock.
- **Cart:** one saved cart per signed-in user. Guests use browser local storage; signing in merges those guest items into the account cart.
- **Order:** a checkout snapshot containing the book title, format, quantity, fee, order date, due date, and user reference.
- **Book covers:** uploaded files are accepted through Multer and stored in the `bookCovers` GridFS bucket. Seed covers are generated as simple SVG images and stored in the same bucket. The UI loads them through the API cover route.

## Main API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account and return a JWT |
| `POST` | `/api/auth/login` | Log in and return a JWT |
| `GET` | `/api/books?search=&category=&format=&availability=&page=1&limit=10` | Search, filter and paginate books |
| `GET` | `/api/books/:id` | Read one book |
| `GET` | `/api/books/:id/cover` | Stream a GridFS cover image |
| `POST` | `/api/books` | Add a book with a multipart `cover` and JSON `formats` (JWT required) |
| `GET`, `PUT`, `DELETE` | `/api/cart` and `/api/cart/items` | Read or change the signed-in user's cart (JWT required) |
| `POST` | `/api/orders/checkout` | Reserve copies, save an order, clear the cart, and send or preview confirmation email (JWT required) |
| `GET` | `/api/orders` | List the signed-in user's rental orders (JWT required) |

`availability=available` checks stock for the selected format when a format filter is also supplied. Pagination defaults to 10 items and is capped at 50 per request.

## Demo values

- Rental period: 14 days (`RENTAL_DAYS` can change it)
- Paperback and hardcover: LKR 500 per copy
- E-book: LKR 250 per copy

The rental fees are mock fees for the assessment; no payment provider is connected.
