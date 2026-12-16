import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDatabase, getGridBucket } from './config/db.js';
import Book from './models/Book.js';

const currentFile = fileURLToPath(import.meta.url);
dotenv.config({ path: path.resolve(path.dirname(currentFile), '../.env') });

const books = [
  ['The Silent Patient', 'Alex Michaelides', 'A psychological thriller about a painter whose silence hides a mystery.', 'Fiction', ['Paperback', 'E-Book']],
  ['The Hobbit', 'J.R.R. Tolkien', 'Bilbo Baggins sets out on an unexpected journey through Middle-earth.', 'Fiction', ['Hardcover', 'Paperback']],
  ['Pride and Prejudice', 'Jane Austen', 'Elizabeth Bennet and Mr Darcy navigate family, manners and first impressions.', 'Fiction', ['Paperback', 'E-Book']],
  ['The Old Man and the Sea', 'Ernest Hemingway', 'An aging fisherman faces the sea in a test of endurance and hope.', 'Fiction', ['Paperback']],
  ['The Alchemist', 'Paulo Coelho', 'A shepherd travels in search of treasure and discovers the value of his journey.', 'Fiction', ['Paperback', 'E-Book']],
  ['Atomic Habits', 'James Clear', 'A practical guide to building better habits through small, consistent changes.', 'Non-Fiction', ['Hardcover', 'Paperback']],
  ['Educated', 'Tara Westover', 'A memoir about family, education and finding a new way to understand the world.', 'Non-Fiction', ['Paperback']],
  ['Sapiens', 'Yuval Noah Harari', 'A broad history of humankind, from early societies to the modern age.', 'Non-Fiction', ['Hardcover', 'E-Book']],
  ['The Diary of a Young Girl', 'Anne Frank', 'A young diarist records ordinary hopes during an extraordinary time.', 'Non-Fiction', ['Paperback']],
  ['Deep Work', 'Cal Newport', 'A case for focused work and practical ways to protect time for it.', 'Non-Fiction', ['Paperback', 'E-Book']],
  ['Clean Code', 'Robert C. Martin', 'Principles and examples for writing readable, maintainable software.', 'Academic', ['Hardcover', 'Paperback']],
  ['Introduction to Algorithms', 'Thomas H. Cormen', 'A comprehensive textbook covering core algorithms and data structures.', 'Academic', ['Hardcover']],
  ['Eloquent JavaScript', 'Marijn Haverbeke', 'A hands-on introduction to JavaScript and programming concepts.', 'Academic', ['Paperback', 'E-Book']],
  ['Operating System Concepts', 'Abraham Silberschatz', 'Foundational concepts and design approaches in modern operating systems.', 'Academic', ['Hardcover']],
  ['The Pragmatic Programmer', 'David Thomas', 'Advice and techniques for thoughtful, adaptable software development.', 'Academic', ['Paperback', 'E-Book']],
  ['Watchmen', 'Alan Moore', 'A graphic novel that explores power, responsibility and identity.', 'Comics', ['Hardcover', 'Paperback']],
  ['Persepolis', 'Marjane Satrapi', 'A graphic memoir about growing up during political change in Iran.', 'Comics', ['Paperback']],
  ['Maus', 'Art Spiegelman', 'A graphic memoir that tells a family story across generations.', 'Comics', ['Paperback', 'E-Book']],
  ['The Sandman: Preludes & Nocturnes', 'Neil Gaiman', 'A fantasy comic following the mysterious ruler of dreams.', 'Comics', ['Paperback']],
  ['Calvin and Hobbes: The Essential', 'Bill Watterson', 'A collection of humorous adventures from a boy and his tiger.', 'Comics', ['Paperback', 'Hardcover']],
];

function escapeXml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function coverSvg(title, index) {
  const colors = ['#264653', '#2a9d8f', '#e76f51', '#574b90', '#8f5d36', '#4267a1'];
  const color = colors[index % colors.length];
  const shortTitle = title.length > 25 ? `${title.slice(0, 22)}...` : title;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="680" viewBox="0 0 480 680"><rect width="480" height="680" fill="${color}"/><rect x="24" y="24" width="432" height="632" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3"/><circle cx="240" cy="230" r="96" fill="#ffffff" fill-opacity=".12"/><path d="M175 170h130v160H175z" fill="#fff" fill-opacity=".2"/><text x="240" y="430" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="30" font-weight="700">${escapeXml(shortTitle)}</text><text x="240" y="485" text-anchor="middle" fill="#fff" fill-opacity=".8" font-family="Arial,sans-serif" font-size="20">CENTRION LIBRARY</text></svg>`, 'utf8');
}

async function uploadCover(bucket, title, index) {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`, {
      contentType: 'image/svg+xml',
      metadata: { seeded: true },
    });
    stream.on('error', reject);
    stream.on('finish', () => resolve(stream.id));
    stream.end(coverSvg(title, index));
  });
}

try {
  await connectDatabase(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/centrion_library');
  const bucket = getGridBucket();
  let added = 0;
  for (let index = 0; index < books.length; index += 1) {
    const [title, author, description, category, formatNames] = books[index];
    if (await Book.exists({ title })) continue;
    const coverFileId = await uploadCover(bucket, title, index);
    await Book.create({
      title,
      author,
      description,
      category,
      formats: formatNames.map((name, formatIndex) => ({
        name,
        availableCopies: 3 + ((index + formatIndex) % 5),
        rentalFee: name === 'E-Book' ? 250 : 500,
      })),
      coverFileId,
    });
    added += 1;
  }
  console.log(added ? `Seeded ${added} sample books with GridFS covers.` : 'Seed skipped: all sample books already exist.');
} catch (error) {
  console.error('Seed failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
