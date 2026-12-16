import mongoose from 'mongoose';

const formatSchema = new mongoose.Schema(
  {
    name: { type: String, enum: ['Hardcover', 'Paperback', 'E-Book'], required: true },
    availableCopies: { type: Number, min: 0, required: true, default: 0 },
    rentalFee: { type: Number, min: 0, required: true, default: 500 },
  },
  { _id: false }
);

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    category: {
      type: String,
      enum: ['Fiction', 'Non-Fiction', 'Academic', 'Comics'],
      required: true,
    },
    formats: { type: [formatSchema], validate: value => value.length > 0 },
    coverFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true }
);

bookSchema.index({ title: 'text', author: 'text', description: 'text' });

export default mongoose.model('Book', bookSchema);
