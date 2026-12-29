const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Attempt = require('../models/ChallengeAttempt');
const { generateToken } = require('../utils/generateToken');
const url = '/api/v1/challenges';
let auth;
let student;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/unisphere_test_challenges');
  await Attempt.init();
  student = await User.create({
    fullname: { firstname: 'Ari', lastname: 'Example' }, email: 'ari@example.com',
    phone: '9000000001', dob: '1990-01-01', gender: 'Other', qualification: 'Degree', password: 'Test@1234',
  });
  auth = { Authorization: 'Bearer ' + generateToken(student.id) };
});
afterAll(async () => {
  await Attempt.deleteMany({ userId: student._id });
  await User.deleteOne({ _id: student._id });
  await mongoose.disconnect();
});

test('challenge list and direct links expose only the public example', async () => {
  const list = await request(app).get(url).expect(200);
  expect(list.body.data.challenges).toHaveLength(3);
  for (const challenge of list.body.data.challenges) {
    const detail = await request(app).get(url + '/' + challenge.slug).expect(200);
    expect(detail.body.data.challenge).toEqual(challenge);
    expect(challenge).not.toHaveProperty('cases');
  }
  await request(app).get(url + '/missing').expect(404);
  await request(app).post(url + '/study-days/submit').expect(401);
});

test('grading rejects constant answers, caches retries and caps credit', async () => {
  const submit = code => request(app).post(url + '/study-days/submit').set(auth).send({ version: 1, code });
  await submit('').expect(400);
  expect((await submit('function countStudyDays(){return 3}')).body.data.passed).toBe(false);
  const solution = 'function countStudyDays(days,min){return days.filter(n=>n>=min).length}';
  const first = (await submit(solution).expect(200)).body.data;
  expect(first).toMatchObject({ passed: true, awarded: 10 });
  expect((await submit(solution)).body.data).toMatchObject({ attemptId: first.attemptId, awarded: 0 });
  expect((await submit(solution + ' ')).body.data.awarded).toBe(0);
  expect((await User.findById(student.id)).learningPoints).toBe(10);
  expect((await request(app).get(url + '/mine').set(auth)).body.data.solved).toEqual(['study-days']);
});

test.each([
  ['cart-total', 'function cartTotal(items){return items.reduce((s,x)=>s + x.price*x.qty,0)}'],
  ['best-score', 'function bestScore(scores){return Math.max(...scores)}'],
])('%s can be solved and links to a stable lesson', async (slug, code) => {
  const route = url + '/' + slug;
  const detail = await request(app).get(route).expect(200);
  const { lesson, version } = detail.body.data.challenge;
  const course = await request(app).get('/api/v1/courses/javascript-fundamentals').expect(200);
  expect(course.body.data.course.modules.flatMap(m => m.lessons).some(l => l.id === lesson)).toBe(true);
  await request(app).post(route + '/submit').set(auth).send({ version: 0, code }).expect(409);
  const response = await request(app).post(route + '/submit').set(auth).send({ version, code }).expect(200);
  expect(response.body.data.passed).toBe(true);
});

test('attempt history is private to each learner', async () => {
  const other = await User.create({
    fullname: { firstname: 'Kim', lastname: 'Example' }, email: 'kim@example.com',
    phone: '9000000002', dob: '1990-01-01', gender: 'Other', qualification: 'Degree', password: 'Test@1234',
  });
  try {
    await request(app).get(url + '/mine').expect(401);
    const history = await request(app).get(url + '/mine').set('Authorization', 'Bearer ' + generateToken(other.id)).expect(200);
    expect(history.body.data.solved).toEqual([]);
  } finally {
    await User.deleteOne({ _id: other.id });
  }
});

test('tutor requires a failed attempt and sends only previewed context with consent', async () => {
  const axios = require('axios');
  const provider = jest.spyOn(axios, 'post').mockResolvedValue({ data: { choices: [{ message: { content: 'Try equality.' } }] } });
  const { TUTOR_ENABLED, OPENAI_API_KEY } = process.env;
  try {
    process.env.TUTOR_ENABLED = 'true';
    process.env.OPENAI_API_KEY = 'test-only';
    const attempt = await Attempt.create({ userId: student.id, passed: false, slug: 'study-days', version: 1, feedback: 'Retry', digest: 'private' });
    const hint = consent => request(app).post('/api/v1/ai/challenges/study-days/hint').set(auth)
      .send({ attemptId: attempt.id, consent, code: 'private', context: 'private' });
    const preview = (await hint(false).expect(200)).body.data;
    expect(provider).not.toHaveBeenCalled();
    expect((await hint(true).expect(200)).body.data.generated).toBe(true);
    expect(provider.mock.calls[0][1].messages[1].content).toBe(JSON.stringify(preview.context));
    expect(JSON.stringify(provider.mock.calls)).not.toContain('private');
    process.env.TUTOR_ENABLED = 'false';
    expect((await hint(true).expect(200)).body.data.available).toBe(false);
    expect(provider).toHaveBeenCalledTimes(1);
  } finally {
    provider.mockRestore();
    for (const [k,v] of Object.entries({ TUTOR_ENABLED, OPENAI_API_KEY })) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});
