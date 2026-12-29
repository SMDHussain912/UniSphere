const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Project = require('../models/Project');
const ProjectSubmission = require('../models/ProjectSubmission');
const { generateToken } = require('../utils/generateToken');

jest.setTimeout(300000);

const MONGO_URL =
  process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/unisphere_test_projects';

let token;
let userId;
let projectId;

const createUser = (firstname, phone) =>
  User.create({
    fullname: { firstname, lastname: 'UniSphere' },
    email: `${firstname.toLowerCase()}@unisphere.com`,
    phone,
    dob: '1990-01-01',
    gender: 'Other',
    qualification: 'Degree',
    password: 'Test@1234',
    role: 'user',
  });

beforeAll(async () => {
  await mongoose.connect(MONGO_URL, { family: 4 });
  await Promise.all(
    [User, Project, ProjectSubmission].map((model) => model.init())
  );
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    ProjectSubmission.deleteMany({}),
  ]);

  const user = await createUser('Builder', '9000000001');
  userId = user._id;
  token = generateToken(user._id);

  const project = await Project.create({
    title: 'Hello World Console App',
    slug: 'hello-world-console',
    description: 'Build a simple console app that prints Hello World',
    difficulty: 'beginner',
    skillKeys: ['javascript', 'nodejs'],
    testCriteria: [
      { name: 'prints hello', command: 'node main.js', expectedOutput: 'Hello', points: 50 },
    ],
    totalPoints: 50,
  });
  projectId = project._id;
});

describe('Projects', () => {
  it('lists published projects publicly', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(200);
    expect(res.body.data.projects.length).toBe(1);
  });

  it('returns project detail by slug', async () => {
    const res = await request(app).get('/api/v1/projects/hello-world-console');
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Hello World Console App');
  });

  it('filters projects by difficulty', async () => {
    const res = await request(app).get('/api/v1/projects?difficulty=beginner');
    expect(res.status).toBe(200);
    expect(res.body.data.projects.length).toBe(1);
  });

  it('rejects catalog changes from learners', async () => {
    await request(app).post('/api/v1/projects').set('Authorization', 'Bearer ' + token).send({}).expect(403);
    await request(app).put('/api/v1/projects/' + projectId).set('Authorization', 'Bearer ' + token).send({ title: 'Other' }).expect(403);
    await request(app).delete('/api/v1/projects/' + projectId).set('Authorization', 'Bearer ' + token).expect(403);
  });
  it('creates a project', async () => {
    await User.updateOne({ _id: userId }, { role: 'admin' });
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'New Project',
        slug: 'new-project',
        description: 'A new project',
        difficulty: 'intermediate',
        skillKeys: ['python'],
      });
    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('new-project');
  });

  it('updates a project', async () => {
    await User.updateOne({ _id: userId }, { role: 'admin' });
    const res = await request(app)
      .put(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Updated Title');
  });

  it('deletes a project', async () => {
    await User.updateOne({ _id: userId }, { role: 'admin' });
    const res = await request(app)
      .delete(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const project = await Project.findById(projectId);
    expect(project).toBeNull();
  });

  it('validates project fields', async () => {
    await User.updateOne({ _id: userId }, { role: 'admin' });
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '', slug: '', description: '' });
    expect(res.status).toBe(400);
  });

  it('requires auth to create project', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .send({ title: 'No Auth', slug: 'no-auth', description: 'test' });
    expect(res.status).toBe(401);
  });
});

describe('Submissions', () => {
  it('submits a project', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("Hello World")' });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('_id');
  });

  it('runs tests on a submission', async () => {
    const created = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("Hello World")' });
    const id = created.body.data._id;

    const res = await request(app)
      .post(`/api/v1/projects/submissions/${id}/test`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ passed: true, score: 50 });
    const replay = await request(app)
      .post(`/api/v1/projects/submissions/${id}/test`)
      .set('Authorization', `Bearer ${token}`);
    expect(replay.status).toBe(409);
  });

  it('does not award points for output printed before an exception', async () => {
    const created = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("Hello"); throw new Error("failed")' });
    const res = await request(app)
      .post(`/api/v1/projects/submissions/${created.body.data._id}/test`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.data).toMatchObject({ passed: false, score: 0 });
  });

  it('requires auth for submission', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .send({ code: 'console.log("hi")' });
    expect(res.status).toBe(401);
  });
});

describe('Peer Review', () => {
  it('keeps revisions private, accepts an invited review once, and supports blocking and reporting', async () => {
    const reviewer = await createUser('Reviewer', '9000000002');
    const peer = { Authorization: 'Bearer ' + generateToken(reviewer._id) };
    const owner = { Authorization: 'Bearer ' + token };
    const created = await request(app).post('/api/v1/projects/' + projectId + '/submit').set(owner)
      .send({ code: 'console.log("Hello") // private', excerpt: 'console.log("Hello")', explanation: 'First design.' }).expect(201);
    const id = created.body.data._id;
    const url = '/api/v1/projects/revisions/' + id;
    const review = () => request(app).post('/api/v1/projects/submissions/' + id + '/review').set(peer)
      .send({ rating: 5, feedback: 'Excellent work!' });
    await review().expect(403);
    await request(app).get(url).set(peer).expect(403);
    await request(app).post(url + '/access').set(peer).send({ action: 'share' }).expect(403);
    const invite = () => request(app).post(url + '/access').set(owner).send({ action: 'invite', email: reviewer.email });
    await invite().expect(200);
    const preview = await request(app).get(url).set(peer).expect(200);
    expect(preview.body.data.excerpt).toBe('console.log("Hello")');
    expect(preview.text).not.toContain('private');
    const res = await review().expect(200);
    expect(res.body.data).toEqual({ rating: 5, feedback: 'Excellent work!' });
    await review().expect(403);
    const item = (await request(app).get('/api/v1/projects/submissions/' + id).set(owner)).body.data;
    const reviewId = item.reviews[0]._id;
    await request(app).post(url + '/safety').set(owner).send({ action: 'report', reviewId, reason: 'Spam' }).expect(200);
    await request(app).get('/api/v1/projects/revisions/reports').set(peer).expect(403);
    await request(app).post(url + '/safety').set(owner).send({ action: 'block', reviewId }).expect(200);
    await request(app).get(url).set(peer).expect(403);
    await invite().expect(400);
  });

  it('shares a passed revision with a revocable link and no raw code', async () => {
    const owner = { Authorization: 'Bearer ' + token };
    const created = await request(app).post('/api/v1/projects/' + projectId + '/submit').set(owner)
      .send({ code: 'console.log("Hello") // private' }).expect(201);
    const id = created.body.data._id;
    const url = '/api/v1/projects/revisions/' + id + '/access';
    const share = () => request(app).post(url).set(owner).send({ action: 'share' });
    await share().expect(400);
    await request(app).post('/api/v1/projects/submissions/' + id + '/test').set(owner).expect(200);
    const link = '/api/v1/projects/revisions/shared/' + (await share().expect(200)).body.data.shareId;
    const preview = await request(app).get(link).expect(200);
    expect(preview.text).not.toContain('private');
    expect(preview.body.data.score).toBe(50);
    await request(app).post(url).set(owner).send({ action: 'unshare' }).expect(200);
    await request(app).get(link).expect(404);
  });

  it('prevents self-review', async () => {
    const created = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("Hello")' });
    const id = created.body.data._id;

    const res = await request(app)
      .post(`/api/v1/projects/submissions/${id}/review`)
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 5 });
    expect(res.status).toBe(400);
  });

  it('validates review rating', async () => {
    const reviewer = await createUser('Reviewer2', '9000000003');
    const reviewerToken = generateToken(reviewer._id);

    const created = await request(app)
      .post(`/api/v1/projects/${projectId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("Hello")' });
    const id = created.body.data._id;

    const res = await request(app)
      .post(`/api/v1/projects/submissions/${id}/review`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({ rating: 6 });
    expect(res.status).toBe(400);
  });
});

it('tests study streaks with additional inputs and awards credit once across revisions', async () => {
  const auth = { Authorization: 'Bearer ' + token };
  await Project.updateOne({ _id: projectId }, { slug: 'study-streak', testCriteria: [
    { name: 'Days', points: 25, command: 'javascript' }, { name: 'Minutes', points: 25, command: 'javascript' },
  ] });
  async function run(code) {
    const created = await request(app).post('/api/v1/projects/' + projectId + '/submit').set(auth).send({ code }).expect(201);
    const result = await request(app).post('/api/v1/projects/submissions/' + created.body.data._id + '/test').set(auth).expect(200);
    return result.body.data;
  }
  expect((await run('function summarize(){ console.log("Days 3"); console.log("Minutes 115") }')).passed).toBe(false);
  const code = 'function summarize(days){console.log("Days",days.filter(d=>d>=20).length); console.log("Minutes",days.reduce((s,n)=>s+n,0))}';
  expect((await run(code)).passed).toBe(true);
  expect((await run(code)).passed).toBe(true);
  expect((await User.findById(userId)).learningPoints).toBe(50);
});

it('isolates goals, notes and drafts by user and refuses stale changes', async () => {
  const url = '/api/v1/workspace';
  const owner = { Authorization: 'Bearer ' + token };
  const other = await createUser('Other', '9000000002');
  const peer = { Authorization: 'Bearer ' + generateToken(other._id) };
  await request(app).get(url).expect(401);
  await request(app).put(url + '/goal').set(owner).send({ slug: 'sql-basics' }).expect(200);
  for (const key of ['learn/sql-basics/m0-l0','challenges/study-days/1']) {
    const open = (auth, id) => request(app).post(url + '/activity').set(auth).send({ key, userId: id });
    const edit = () => request(app).put(url + '/activity').set(owner).send({ key, userId, revision: 0, value: 'private draft' });
    await open(owner, userId).expect(200);
    await open(peer, userId).expect(403);
    await edit().expect(200);
    await edit().expect(409);
    expect((await open(peer, other.id)).body.data.value).toBe('');
    expect((await open(owner, userId)).body.data.value).toBe('private draft');
  }
  const result = await request(app).get(url).set(owner).expect(200);
  expect(result.body.data.goal).toBe('sql-basics');
  expect(result.body.data.resume.path).toBe('challenges/study-days');
  expect(result.text).not.toContain('private draft');
});
