const ai = require('../config/ai');
const DoubtLog = require('../models/DoubtLog');

// Helper to strip markdown code blocks if the model outputs them
const cleanAndParseJSON = (rawText) => {
  if (!rawText) throw new Error('Empty response received from AI model.');
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return JSON.parse(cleaned.trim());
};

// 1. Generate Structured Quiz for Teachers
exports.generateQuiz = async (req, res) => {
  try {
    const { topic, gradeLevel, subject, questionCount, difficulty } = req.body;

    if (!topic || !subject) {
      return res.status(400).json({ success: false, message: 'Topic and subject are required.' });
    }

    const prompt = `
You are an expert curriculum developer. Create an educational quiz with the following parameters:
- Subject: ${subject}
- Grade Level: ${gradeLevel || 'Secondary School / College'}
- Topic: ${topic}
- Question Count: ${questionCount || 5}
- Difficulty: ${difficulty || 'Moderate'}

Output strictly valid JSON with this schema:
{
  "title": "${subject}: ${topic} Quiz",
  "questions": [
    {
      "questionText": "Question description",
      "questionType": "mcq",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "Exact matching string from options",
      "marks": 1,
      "explanation": "Brief reasoning",
      "bloomTaxonomyLevel": "Understand"
    }
  ]
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const rawText = typeof response.text === 'function' ? response.text() : response.text;
    const parsedQuiz = cleanAndParseJSON(rawText);

    return res.status(200).json({ success: true, data: parsedQuiz });

  } catch (error) {
    console.error('[AI Quiz Gen Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate quiz with AI.',
      error: error.message
    });
  }
};

// 2. Student AI Doubt Solver (Socratic vs Step-by-Step)
exports.solveStudentDoubt = async (req, res) => {
  try {
    const { questionText, subject, mode, imageBase64 } = req.body;
    const studentId = req.user?.id || req.body.studentId;
    const tenantId = req.user?.tenantId || req.body.tenantId;

    if (!questionText && !imageBase64) {
      return res.status(400).json({ success: false, message: 'Please provide question text or an image.' });
    }

    const isSocratic = mode === 'socratic';

    const systemInstruction = isSocratic
      ? `You are a supportive, Socratic academic tutor for ${subject || 'general academics'}. Do NOT provide the final answer immediately. Break down the core concept, ask the student a guiding question, or provide the first logical hint to help them think through it.`
      : `You are a direct, clear academic problem solver for ${subject || 'general academics'}. Provide a clear, complete, step-by-step solution. Use LaTeX for math/chemical equations enclosed in $...$ for inline or $$...$$ for block equations.`;

    const contents = [];
    if (imageBase64) {
      contents.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64.replace(/^data:image\/\w+;base64,/, '')
        }
      });
    }
    contents.push(questionText || 'Please explain and solve the problem in this image.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemInstruction
      }
    });

    const aiSolution = typeof response.text === 'function' ? response.text() : response.text;

    // Log interaction safely without breaking user flow if DB has an issue
    if (studentId && tenantId) {
      DoubtLog.create({
        studentId,
        tenantId,
        subject: subject || 'General',
        questionText: questionText || '[Image Question]',
        hasImageAttachment: Boolean(imageBase64),
        mode: mode || 'direct_solution',
        aiResponse: aiSolution
      }).catch(err => console.error('[DoubtLog DB Save Warning]:', err.message));
    }

    return res.status(200).json({
      success: true,
      mode: mode || 'direct_solution',
      solution: aiSolution
    });

  } catch (error) {
    console.error('[AI Doubt Solver Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'AI failed to solve doubt.',
      error: error.message
    });
  }
};

// 3. Generate Full Exam Paper adhering to Blueprints
exports.generateExamPaper = async (req, res) => {
  try {
    const { 
      institutionName, 
      subject, 
      gradeLevel, 
      examTitle, 
      timeAllowed, 
      topics, 
      blueprint 
    } = req.body;

    if (!subject || !topics) {
      return res.status(400).json({ success: false, message: 'Subject and topics are required.' });
    }

    const prompt = `
You are an expert academic controller and curriculum designer for schools and colleges.
Generate an official examination question paper matching this specification:

- Institution Name: ${institutionName || 'Department of Examinations'}
- Examination: ${examTitle || 'Mid-Term Examination'}
- Subject: ${subject}
- Class/Grade: ${gradeLevel || 'Standard'}
- Time Allowed: ${timeAllowed || '3 Hours'}
- Topics/Syllabus: ${topics}
- Blueprint / Structure:
  * Section A: Objective / Multiple Choice Questions (1 Mark each)
  * Section B: Short Answer / Conceptual Questions (3 Marks each)
  * Section C: Long Answer / Analytical / Problem-Solving Questions (5 Marks each)

Output strictly valid JSON with no markdown wrapping:
{
  "header": {
    "institution": "${institutionName || 'Academic Institution'}",
    "exam": "${examTitle || 'Examination'}",
    "subject": "${subject}",
    "grade": "${gradeLevel || 'Standard'}",
    "time": "${timeAllowed || '3 Hours'}",
    "totalMarks": 50,
    "generalInstructions": [
      "All questions are compulsory unless internal choice is given.",
      "Section A consists of objective questions.",
      "Use of calculators is restricted unless specified."
    ]
  },
  "sections": [
    {
      "sectionName": "SECTION A",
      "instruction": "Answer all questions. Each question carries 1 mark.",
      "questions": [
        {
          "questionNumber": 1,
          "questionText": "Question description",
          "options": ["(a) Option 1", "(b) Option 2", "(c) Option 3", "(d) Option 4"],
          "marks": 1,
          "answerKey": "(a) Option 1"
        }
      ]
    },
    {
      "sectionName": "SECTION B",
      "instruction": "Answer all questions. Each question carries 3 marks.",
      "questions": [
        {
          "questionNumber": 5,
          "questionText": "Analytical or descriptive prompt",
          "marks": 3,
          "answerKey": "Key points required for full marks"
        }
      ]
    },
    {
      "sectionName": "SECTION C",
      "instruction": "Answer all questions. Each question carries 5 marks.",
      "questions": [
        {
          "questionNumber": 8,
          "questionText": "Comprehensive problem or essay prompt",
          "marks": 5,
          "answerKey": "Step-by-step marking rubric"
        }
      ]
    }
  ]
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const rawText = typeof response.text === 'function' ? response.text() : response.text;
    const parsedPaper = cleanAndParseJSON(rawText);

    return res.status(200).json({ success: true, data: parsedPaper });

  } catch (error) {
    console.error('[Exam Paper Gen Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate question paper.',
      error: error.message
    });
  }
};