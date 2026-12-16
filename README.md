# Centrion Library & Book Rental

A small MERN application for browsing books, keeping a guest or account cart, and creating book rental orders. The interface is intentionally simple; the main business rules live in the Express API.

## Requirements

- Node.js 20 or newer
- MongoDB Community Server running locally, or a MongoDB connection string
- npm

## Setup

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value. The example URI uses a MongoDB server on this computer at port `27017`:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/centrion_library
   ```

3. Start MongoDB **before** seeding or starting the app. If MongoDB is installed as a system service, start that service and leave it running. To run it directly instead, create a data folder and start `mongod` from the project root in a separate terminal:

   ```powershell
   New-Item -ItemType Directory -Force .local-data\mongo | Out-Null
   mongod --dbpath .local-data\mongo --bind_ip 127.0.0.1 --port 27017
   ```

   Keep this terminal open. If PowerShell says `mongod` is not recognized, start the MongoDB service or run `mongod.exe` from your MongoDB installation's `bin` folder. If MongoDB uses a different port, update `MONGODB_URI` to match it. If using MongoDB Atlas, use its connection string instead; no local MongoDB process is needed.

4. From the project root, install packages:

   ```bash
   npm install
   ```

5. In a second terminal at the project root, seed the database with 20 sample books and their GridFS cover images:

   ```bash
   npm run seed
   ```

6. Start the API and React app from the project root:

   ```bash
   npm run dev
   ```

7. Open <http://localhost:5173>. The API is at <http://localhost:5000/api>.

The seed command does not replace an existing catalog. To start with a fresh demo database, point `MONGODB_URI` at a new database name before seeding.

## Email setup

Checkout records the rental and prints an email preview in the server console when SMTP settings are blank. To send a real confirmation, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `server/.env` using the outgoing mail settings for the sender mailbox. `SMTP_USER` and `SMTP_PASS` are credentials for the application's sender mailbox; they are not the credentials of users who register. The app sends each receipt to the email address on that user's account.

For Gmail, enable 2-Step Verification and use a Google app password as `SMTP_PASS` (not the normal account password). Keep these credentials in `server/.env`; do not commit that file. A failed email does not remove a rental order; the checkout response and order confirmation page report the email status.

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
