const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const {
  submitProject,
  getMySubmissions,
  getSubmission,
  runTests,
  getProjectSubmissions,
} = require('../controllers/projectSubmissionController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const {
  projectValidator,
  projectUpdateValidator,
  projectIdValidator,
  projectSlugValidator,
  submissionValidator,
  projectQueryValidator,
} = require('../validators/projectValidator');
const validateRequest = require('../middlewares/validateRequest');

const { runCodeLimiter } = require('../middlewares/rateLimiters');
const manage = authorize('admin');
router.use('/revisions', require('./revisionRoutes'));
router.get('/submissions/mine', authenticate, getMySubmissions);
router.get('/submissions/:id', authenticate, projectIdValidator, validateRequest, getSubmission);

router.get('/', projectQueryValidator, validateRequest, getProjects);
router.get('/:slug', projectSlugValidator, validateRequest, getProject);

router.post('/', authenticate, manage, projectValidator, validateRequest, createProject);
router.put('/:id', authenticate, manage, projectIdValidator, validateRequest, projectUpdateValidator, validateRequest, updateProject);
router.delete('/:id', authenticate, manage, projectIdValidator, validateRequest, deleteProject);

router.post('/:id/submit', authenticate, submissionValidator, validateRequest, submitProject);
router.post('/submissions/:id/test', authenticate, runCodeLimiter, projectIdValidator, validateRequest, runTests);
router.use('/submissions', require('./revisionRoutes'));
router.get('/:id/submissions', authenticate, projectIdValidator, validateRequest, getProjectSubmissions);

module.exports = router;