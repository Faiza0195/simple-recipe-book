const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');

let token;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  // Register and login a user to get a token
  await request(app)
    .post('/api/users/register')
    .send({
      username: 'testuser',
      email: 'testuser@example.com',
      password: 'password123'
    });

  const res = await request(app)
    .post('/api/users/login')
    .send({
      email: 'testuser@example.com',
      password: 'password123'
    });

  token = res.body.token;
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Recipe Endpoints', () => {
  it('should create a new recipe', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .set('x-auth-token', token)
      .send({
        title: 'Test Recipe',
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'Test instructions',
        cookingTime: '30 minutes'
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('_id');
  });

  it('should get all recipes', async () => {
    const res = await request(app)
      .get('/api/recipes');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('recipes');
    expect(res.body.recipes).toBeInstanceOf(Array); // Check the 'recipes' property
  });

  it('should get paginated recipes', async () => {
    // Create multiple recipes to test pagination
    for (let i = 0; i < 15; i++) {
      await request(app)
        .post('/api/recipes')
        .set('x-auth-token', token)
        .send({
          title: `Test Recipe ${i}`,
          ingredients: ['ingredient1', 'ingredient2'],
          instructions: 'Test instructions',
          cookingTime: '30 minutes'
        });
    }

    const res = await request(app)
      .get('/api/recipes?page=2&limit=5');

    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('recipes');
    expect(res.body.recipes.length).toBeLessThanOrEqual(5);
    expect(res.body).toHaveProperty('totalPages');
    expect(res.body).toHaveProperty('currentPage', '2');
  });

  it('should get a single recipe by ID', async () => {
    const newRecipe = await request(app)
      .post('/api/recipes')
      .set('x-auth-token', token)
      .send({
        title: 'Another Test Recipe',
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'Test instructions',
        cookingTime: '30 minutes'
      });

    const res = await request(app)
      .get(`/api/recipes/${newRecipe.body._id}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('_id', newRecipe.body._id);
  });

  it('should update a recipe', async () => {
    const newRecipe = await request(app)
      .post('/api/recipes')
      .set('x-auth-token', token)
      .send({
        title: 'Update Test Recipe',
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'Test instructions',
        cookingTime: '30 minutes'
      });

    const res = await request(app)
      .put(`/api/recipes/${newRecipe.body._id}`)
      .set('x-auth-token', token)
      .send({
        title: 'Updated Recipe',
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'Updated instructions',
        cookingTime: '45 minutes'
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('title', 'Updated Recipe');
  });

  it('should delete a recipe', async () => {
    const newRecipe = await request(app)
      .post('/api/recipes')
      .set('x-auth-token', token)
      .send({
        title: 'Delete Test Recipe',
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'Test instructions',
        cookingTime: '30 minutes'
      });

    const res = await request(app)
      .delete(`/api/recipes/${newRecipe.body._id}`)
      .set('x-auth-token', token);
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('msg', 'Recipe removed');
  });

  it('should get all recipes created by the authenticated user', async () => {
    // Create a unique recipe to ensure there is at least one recipe by the user
    const uniqueTitle = `User Recipe ${Date.now()}`;
    await request(app)
      .post('/api/recipes')
      .set('x-auth-token', token)
      .send({
        title: uniqueTitle,
        ingredients: ['ingredient1', 'ingredient2'],
        instructions: 'User instructions',
        cookingTime: '20 minutes'
      });

    const res = await request(app)
      .get('/api/users/recipes/my-recipes')
      .set('x-auth-token', token);

    expect(res.statusCode).toEqual(200);
    expect(res.body).toBeInstanceOf(Array);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.some(recipe => recipe.title === uniqueTitle)).toBe(true);
  });
}); 