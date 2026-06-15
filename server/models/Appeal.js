const mongoose = require('mongoose');

const appealSchema = new mongoose.Schema({
  phoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Phone', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userEmail: { type: String, required: true },

  role: { type: String, enum: ['seller', 'buyer'], required: true },

  currentPrice: { type: Number },      // Price currently on listing
  requestedPrice: { type: Number, required: true }, // What user wants
  reason: { type: String },            // Optional message from user

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'counter'],
    default: 'pending',
  },
  adminNote: { type: String },         // Admin's response message
  finalPrice: { type: Number },        // Admin's approved/counter price for this user

  // Seller appeal workflow tracking
  appealRound: { type: Number, default: 1 },  // 1 = first appeal, 2 = re-appeal (max)
  sellerResponse: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'inquiry'],
    default: 'pending',
  },

  // Inquiry form (when seller exhausts appeals)
  inquiryMessage: { type: String },
  inquiryStatus: {
    type: String,
    enum: ['none', 'submitted', 'resolved'],
    default: 'none',
  },
}, { timestamps: true });

module.exports = mongoose.model('Appeal', appealSchema);
