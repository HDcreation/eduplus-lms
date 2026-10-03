const express = require('express');
const router = express.Router();
const { generateQuiz, solveStudentDoubt } = require('../controllers/aiController');

router.post('/generate-quiz', generateQuiz);
router.post('/solve-doubt', solveStudentDoubt);

module.exports = router;