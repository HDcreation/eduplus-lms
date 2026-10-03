const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  questionType: { 
    type: String, 
    enum: ['mcq', 'short_answer', 'long_answer', 'fill_in_blank'], 
    default: 'mcq' 
  },
  options: [{ type: String }],
  correctAnswer: { type: String, required: true },
  marks: { type: Number, default: 1 },
  explanation: { type: String },
  bloomTaxonomyLevel: { 
    type: String, 
    enum: ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'],
    default: 'Understand'
  }
});

const quizSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  subject: { type: String, required: true },
  gradeLevel: { type: String, required: true },
  totalMarks: { type: Number, default: 0 },
  questions: [questionSchema],
  blueprint: {
    sectionA: { marks: Number, questionCount: Number },
    sectionB: { marks: Number, questionCount: Number },
    sectionC: { marks: Number, questionCount: Number }
  },
  isPublished: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Quiz', quizSchema);