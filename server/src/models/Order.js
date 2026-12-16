import mongoose from 'mongoose';

const orderBookSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    title: { type: String, required: true },
    format: { type: String, required: true },
    quantity: { type: Number, min: 1, required: true },
    unitFee: { type: Number, min: 0, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    books: { type: [orderBookSchema], required: true },
    orderDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date, required: true },
    totalFee: { type: Number, min: 0, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
