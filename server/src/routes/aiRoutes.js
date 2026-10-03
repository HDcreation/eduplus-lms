const express = require('express');
const router = express.Router();
const { generateQuiz, solveStudentDoubt, generateExamPaper } = require('../controllers/aiController');
const { exportPaperPDF } = require('../controllers/pdfController');

router.post('/generate-quiz', generateQuiz);
router.post('/generate-paper', generateExamPaper);
router.post('/export-pdf', exportPaperPDF);
router.post('/solve-doubt', solveStudentDoubt);

module.exports = router;