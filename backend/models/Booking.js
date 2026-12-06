const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema({
  seat: { type: String, required: true },
  gender: { type: String, enum: ['male', 'female'], required: true }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  tripId: { type: String, required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userEmail: { type: String, required: true, lowercase: true },
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  passengers: { type: [passengerSchema], validate: v => v.length > 0 },
  total: { type: Number, required: true },
  status: { type: String, enum: ['paid', 'cancelled'], default: 'paid' }
}, { timestamps: true });

bookingSchema.index({ tripId: 1, status: 1 });
module.exports = mongoose.model('Booking', bookingSchema);
