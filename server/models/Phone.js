const mongoose = require('mongoose');

const phoneSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Core specs
  brand: { type: String, required: true },
  model: { type: String, required: true },
  storage: String,
  ram: String,
  condition: String,
  screenCondition: String,
  bodyCondition: String,
  batteryHealth: Number,
  age: Number,
  originalBox: Boolean,
  charger: Boolean,
  earphones: Boolean,

  // Hardware & Functionality diagnostics
  backCamera: Boolean,
  frontCamera: Boolean,
  chargingPort: Boolean,
  speaker: Boolean,
  calls: Boolean,
  touch: Boolean,
  volBtn: Boolean,
  pwrBtn: Boolean,

  // Additional accessories & Docs
  warranty: Boolean,
  gstBill: Boolean,

  // Photos
  photos: [{ type: String }], // Cloudinary URLs
  verifiedByPhoto: { type: Boolean, default: false },

  // Pricing
  aiPredictedPrice: { type: Number },
  aiRangeMin: { type: Number },
  aiRangeMax: { type: Number },
  requestedPrice: { type: Number },   // What seller wants
  listedPrice: { type: Number },      // Final approved price shown to buyers

  // Status
  // pending_approval = seller appealed, waiting for admin
  // pending_seller_confirmation = admin responded, waiting for seller to accept/reject
  // active = listed on marketplace
  // rejected = admin rejected & seller didn't re-appeal
  // inquiry_pending = seller escalated to direct contact
  status: {
    type: String,
    enum: ['pending_approval', 'pending_seller_confirmation', 'active', 'rejected', 'inquiry_pending'],
    default: 'active',
  },

  // Seller contact
  sellerEmail: { type: String },

  // Description / notes
  description: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Phone', phoneSchema);
