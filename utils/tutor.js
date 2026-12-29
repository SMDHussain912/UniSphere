const axios = require('axios');
const { getCourse } = require('./courseLoader');
const { catalog, describe } = require('./challengeCatalog');
const Attempt = require('../models/ChallengeAttempt');
const AppError = require('./AppError');

const tips = {
  'study-days': 'Try a day with exactly the minimum minutes. Should it count? Then try an empty list.',
  'cart-total': 'Work out the cost of a single line first. What happens to that cost if the quantity is zero?',
  'best-score': 'Try a list containing only negative numbers. What value are you using for the initial best score?',
};

async function hint(userId, slug, { attemptId, consent } = {}) {
  const task = catalog.find(c => c.slug === slug);
  if (!task || !/^[a-f0-9]{24}$/.test(String(attemptId)) || typeof attemptId !== 'string') {
    throw new AppError('Unknown practice attempt.', 404);
  }
  const attempt = await Attempt.findOne({ _id: attemptId, userId, slug, version: task.version, passed: false });
  if (!attempt) throw new AppError('Unknown practice attempt.', 404);
  const lesson = getCourse('javascript-fundamentals').modules.flatMap(m => m.lessons).find(l => l.id === task.lesson);
  const { prompt, example, expected } = describe(task);
  const context = { prompt, example, expected, feedback: attempt.feedback, lesson: lesson.title };
  const available = process.env.TUTOR_ENABLED === 'true' && !!process.env.OPENAI_API_KEY;
  const data = { available, context, hint: tips[slug], lesson: task.lesson, generated: false };
  if (consent !== true || !available) return data;
  try {
    const response = await axios.post('https://api.openai.com/v1/chat/completions', {
      model: 'gpt-4o-mini', max_completion_tokens: 120,
      messages: [
        { role: 'system', content: 'Give a short hint for the public practice example. Ask a guiding question about the example. Do not provide code or the solution.' },
        { role: 'user', content: JSON.stringify(context) },
      ],
    }, { headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, timeout: 8000 });
    const text = response.data.choices[0].message.content?.trim();
    if (text) return { ...data, hint: text, generated: true };
  } catch { /* The curated hint remains available when the provider is offline. */ }
  return data;
}
module.exports = hint;
