const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middlewares/authMiddleware');

// AI Chat endpoint
router.post('/chat', authenticate, aiController.chat);

// Conversation history
router.get('/conversations', authenticate, aiController.getConversations);
router.get('/conversations/:id', authenticate, aiController.getConversation);

// Lesson explanation
router.post('/lessons/:lessonId/explain', authenticate, aiController.lessonExplain);

// Quiz generation
router.post('/quizzes/generate', authenticate, aiController.quizGenerate);

// Bound paid hint requests per learner and per API process.
const { rateLimit } = require('express-rate-limit');
const tutorQuota = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, max: 8,
  keyGenerator: req => req.user.id,
  skip: req => req.body?.consent !== true,
  message: { message: 'Daily tutor limit reached. Try the lesson hint.' },
});
const tutorBudget = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, max: 100,
  keyGenerator: () => 'tutor',
  skip: req => req.body?.consent !== true,
  message: { message: 'Tutor requests are paused. Try the lesson hint.' },
});

router.post('/challenges/:challengeId/hint', authenticate, tutorQuota, tutorBudget, aiController.challengeHint);

// Code explanation
router.post('/code/explain', authenticate, aiController.codeExplain);

// AI usage tracking
router.get('/usage', authenticate, aiController.getUsage);

module.exports = router;