// Standalone loopback harness. No production DB, auth settings or external model.
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomUUID();
process.env.MONGO_URL = 'mongodb://127.0.0.1:27017/unisphere_browser_' + randomUUID().replaceAll('-', '');
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.RATE_LIMIT_MAX = '500';
process.env.TUTOR_ENABLED = 'false';
process.env.LAB_SOCKET = '';
require('svg-captcha').create = () => ({ text: 'TEST', data: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' });
const app = require('../../app');
const User = require('../../models/User');

async function start() {
  await mongoose.connect(process.env.MONGO_URL);
  for (const [i, firstname] of ['Learner', 'Second'].entries()) {
    await User.create({
      fullname: { firstname, lastname: 'Example' }, email: firstname + '@example.com',
      phone: '900000000' + i, dob: '1990-01-01', gender: 'Other', qualification: 'Degree', password: 'LocalTest123!',
    });
  }
  // Listen only on loopback and serve the compiled SPA through the Vite proxy.
  const server = app.listen(3000, '127.0.0.1', () => console.log('Browser test ready'));
  process.once('SIGTERM', async () => {
    server.close();
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    process.exit(0);
  });
}
start().catch(err => { console.error(err); process.exit(1); });
