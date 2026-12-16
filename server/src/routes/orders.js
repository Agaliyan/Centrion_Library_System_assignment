import { Router } from 'express';
import Cart from '../models/Cart.js';
import Book from '../models/Book.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { sendRentalConfirmation } from '../services/email.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.userId }).sort({ orderDate: -1 });
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.post('/checkout', async (req, res, next) => {
  const reserved = [];
  try {
    const cart = await Cart.findOne({ user: req.userId });
    if (!cart?.items.length) return res.status(400).json({ message: 'Your cart is empty.' });

    const orderBooks = [];
    let totalFee = 0;
    for (const item of cart.items) {
      const book = await Book.findById(item.book);
      const selectedFormat = book?.formats.find(format => format.name === item.format);
      if (!selectedFormat || selectedFormat.availableCopies < item.quantity) {
        return res.status(409).json({ message: `${book?.title || 'A book'} no longer has enough copies available.` });
      }
      const unitFee = selectedFormat.rentalFee;
      orderBooks.push({ book: book._id, title: book.title, format: item.format, quantity: item.quantity, unitFee });
      totalFee += unitFee * item.quantity;
    }

    for (const item of cart.items) {
      const updated = await Book.findOneAndUpdate(
        {
          _id: item.book,
          formats: { $elemMatch: { name: item.format, availableCopies: { $gte: item.quantity } } },
        },
        { $inc: { 'formats.$.availableCopies': -item.quantity } },
        { returnDocument: 'after' }
      );
      if (!updated) throw Object.assign(new Error('A copy was just rented by someone else. Please review your cart.'), { status: 409 });
      reserved.push(item);
    }

    const orderDate = new Date();
    const dueDate = new Date(orderDate);
    dueDate.setDate(dueDate.getDate() + (Number(process.env.RENTAL_DAYS) || 14));
    const order = await Order.create({ user: req.userId, books: orderBooks, orderDate, dueDate, totalFee });
    cart.items = [];
    await cart.save();

    let email = { sent: false, reason: 'Confirmation email could not be sent.' };
    try {
      const user = await User.findById(req.userId);
      email = await sendRentalConfirmation(user, order);
    } catch (mailError) {
      console.error('Rental was saved, but its confirmation email failed:', mailError.message);
      email.reason = 'The rental was saved, but the confirmation email could not be sent. Please check the server email settings.';
    }
    res.status(201).json({ order, email });
  } catch (error) {
    await Promise.all(reserved.map(item =>
      Book.updateOne(
        { _id: item.book, 'formats.name': item.format },
        { $inc: { 'formats.$.availableCopies': item.quantity } }
      )
    ));
    next(error);
  }
});

export default router;
