const mongoose = require('mongoose');

const doubtLogSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
  subject: { type: String, default: 'General' },
  questionText: { type: String, required: true },
  hasImageAttachment: { type: Boolean, default: false },
  mode: { type: String, enum: ['socratic', 'direct_solution'], default: 'direct_solution' },
  aiResponse: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('DoubtLog', doubtLogSchema);