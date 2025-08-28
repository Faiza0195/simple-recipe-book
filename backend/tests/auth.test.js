const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  // Clean up the database

    // // Ensure the connection is established
    // if (mongoose.connection.readyState === 1) {
    //     // Clean up the database
    //     await mongoose.connection.db.dropDatabase();
    // } else {
    //     throw new Error('Failed to connect to MongoDB');
    // }
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Auth Endpoints', () => {
  it('should register a new user', async () => {
    const uniqueEmail = `testuser${Date.now()}@example.com`;
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'faiza01',
        email: uniqueEmail,
        password: 'password123'
      });
    console.log(res.body); // Log the response body for debugging
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });

  it('should login an existing user', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({
        email: 'testuser@example.com',
        password: 'password123'
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });
}); 