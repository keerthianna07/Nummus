import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  type: { type: String, required: true, enum: ['trial', 'return', 'gift_card', 'warranty'] },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z]{3}$/ },
  deadlineMode: { type: String, required: true, enum: ['fixed', 'duration'] },
  deadline: { type: Date, required: true },
  startDate: { type: Date },
  durationValue: { type: Number, min: 1, validate: Number.isInteger },
  durationUnit: { type: String, enum: ['days', 'months', 'years'] },
  durationDays: { type: Number, min: 1, validate: Number.isInteger },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  provider: { type: String, trim: true, maxlength: 120, default: '' },
  status: { type: String, enum: ['active', 'handled'], default: 'active', required: true },
  handledOutcome: { type: String, enum: ['cancelled', 'returned', 'used', 'other'] },
  handledAt: { type: Date }
}, { timestamps: true });

itemSchema.index({ status: 1, deadline: 1 });
itemSchema.index({ status: 1, type: 1, deadline: 1 });

export default mongoose.model('Item', itemSchema);
