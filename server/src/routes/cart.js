import { Router } from 'express';
import Cart from '../models/Cart.js';
import Book from '../models/Book.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.userId);
    await cart.populate('items.book');
    res.json({ items: cart.items.filter(item => item.book) });
  } catch (error) {
    next(error);
  }
});

router.put('/items', async (req, res, next) => {
  try {
    const { bookId, format, quantity = 1 } = req.body;
    const amount = Number(quantity);
    const book = await Book.findById(bookId);
    const selectedFormat = book?.formats.find(item => item.name === format);
    if (!book || !selectedFormat) return res.status(404).json({ message: 'Book or format not found.' });
    if (!Number.isInteger(amount) || amount < 1) return res.status(400).json({ message: 'Quantity must be a positive whole number.' });
    if (selectedFormat.availableCopies < amount) return res.status(409).json({ message: 'There are not enough copies available.' });

    const cart = await getOrCreateCart(req.userId);
    const existing = cart.items.find(item => item.book.equals(bookId) && item.format === format);
    if (existing) existing.quantity = amount;
    else cart.items.push({ book: bookId, format, quantity: amount });
    await cart.save();
    await cart.populate('items.book');
    res.json({ items: cart.items });
  } catch (error) {
    next(error);
  }
});

router.delete('/items', async (req, res, next) => {
  try {
    const { bookId, format } = req.body;
    const cart = await getOrCreateCart(req.userId);
    cart.items = cart.items.filter(item => !(item.book.equals(bookId) && item.format === format));
    await cart.save();
    await cart.populate('items.book');
    res.json({ items: cart.items });
  } catch (error) {
    next(error);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.userId);
    cart.items = [];
    await cart.save();
    res.json({ items: [] });
  } catch (error) {
    next(error);
  }
});

export default router;
