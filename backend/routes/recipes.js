const express = require('express');
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Recipe = require('../models/Recipe');

const router = express.Router();

// Create a new recipe
router.post('/', [
  auth,
  [
    check('title', 'Title is required').not().isEmpty(),
    check('ingredients', 'Ingredients are required').isArray({ min: 1 }),
    check('instructions', 'Instructions are required').not().isEmpty(),
    check('cookingTime', 'Cooking time is required').not().isEmpty()
  ]
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
  {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, ingredients, instructions, cookingTime, imageUrl } = req.body;

  try
  {
    const newRecipe = new Recipe({
      title,
      ingredients,
      instructions,
      cookingTime,
      imageUrl,
      createdBy: req.user.id
    });

    const recipe = await newRecipe.save();
    res.json(recipe);
  } catch (err)
  {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/recipes - Get all recipes with search and filters
router.get('/', async (req, res) => {
  try
  {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const searchTitle = req.query.title || '';
    const ingredient = req.query.ingredient || '';
    // const maxTime = req.query.maxTime ? parseInt(req.query.maxTime) : null;
    // const timeUnit = req.query.timeUnit || 'minutes';

    // Build query
    const query = {};

    // Title search (case-insensitive)
    if (searchTitle)
    {
      query.title = { $regex: searchTitle, $options: 'i' };
    }

    // Ingredient filter - search within the ingredients array
    if (ingredient)
    {
      query.ingredients = {
        $elemMatch: {
          $regex: ingredient.trim(),
          $options: 'i'
        }
      };
    }

    // Cooking time filter
    // if (maxTime) {
    //   // Convert maxTime to minutes for comparison
    //   const maxTimeInMinutes = timeUnit === 'hours' ? maxTime * 60 : maxTime;

    //   // Custom function to convert cooking time string to minutes
    //   const convertToMinutes = function(timeStr) {
    //     const match = timeStr.match(/^(\d+)\s*(minutes?|hours?)$/i);
    //     if (!match) return null;

    //     const value = parseInt(match[1]);
    //     const unit = match[2].toLowerCase();
    //     return unit.startsWith('hour') ? value * 60 : value;
    //   };

    //   // Add the cooking time filter to the query
    //   query.$where = function() {
    //     const timeInMinutes = convertToMinutes(this.cookingTime);
    //     return timeInMinutes !== null && timeInMinutes <= maxTimeInMinutes;
    //   };
    // }

    console.log('Query:', JSON.stringify(query, null, 2));

    // Execute query with pagination
    const totalRecipes = await Recipe.countDocuments(query);
    const totalPages = Math.ceil(totalRecipes / limit);

    const recipes = await Recipe.find(query)
      .populate('createdBy', ['username'])
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    console.log(`Found ${recipes.length} recipes matching criteria`);

    res.json({
      recipes,
      currentPage: page,
      totalPages,
      totalRecipes,
      searchCriteria: {
        title: searchTitle,
        ingredient,
        // maxTime,
        // timeUnit
      }
    });
  } catch (err)
  {
    console.error('Search error:', err);
    res.status(500).json({
      message: 'Server error during search',
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});


// Get recipes created by the authenticated user
router.get('/my-recipes', auth, async (req, res) => {
  try
  {
    // Find recipes created by the authenticated user
    const recipes = await Recipe.find({ createdBy: req.user.id });

    // Check if user has any recipes
    if (!recipes || recipes.length === 0)
    {
      return res.status(404).json({
        success: false,
        message: 'No recipes found. You haven\'t created any recipes yet.'
      });
    }

    // Return the list of recipes if found
    return res.status(200).json({
      success: true,
      message: 'Recipes retrieved successfully',
      recipes: recipes
    });

  } catch (err)
  {
    console.error('Error in fetching user recipes:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recipes. Please try again later.',
      error: err.message
    });
  }
});

// Get a single recipe by ID
router.get('/:id', async (req, res) => {
  try
  {
    const recipe = await Recipe.findById(req.params.id).populate('createdBy', ['username']);

    if (!recipe)
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }

    res.json(recipe);
  } catch (err)
  {
    console.error(err.message);
    if (err.kind === 'ObjectId')
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }
    res.status(500).send('Server error');
  }
});

// Update a recipe
router.put('/:id', [
  auth,
  [
    check('title', 'Title is required').not().isEmpty(),
    check('ingredients', 'Ingredients are required').isArray({ min: 1 }),
    check('instructions', 'Instructions are required').not().isEmpty(),
    check('cookingTime', 'Cooking time is required').not().isEmpty()
  ]
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
  {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, ingredients, instructions, cookingTime, imageUrl } = req.body;

  try
  {
    let recipe = await Recipe.findById(req.params.id);

    if (!recipe)
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }

    // Check user
    if (recipe.createdBy.toString() !== req.user.id)
    {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    recipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      { $set: { title, ingredients, instructions, cookingTime, imageUrl } },
      { new: true }
    );

    res.json(recipe);
  } catch (err)
  {
    console.error(err.message);
    if (err.kind === 'ObjectId')
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }
    res.status(500).send('Server error');
  }
});

// Delete a recipe
router.delete('/:id', auth, async (req, res) => {
  try
  {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe)
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }

    // Check user
    if (recipe.createdBy.toString() !== req.user.id)
    {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    await Recipe.deleteOne({ _id: req.params.id });

    res.json({ msg: 'Recipe removed' });
  } catch (err)
  {
    console.error(err.message);
    if (err.kind === 'ObjectId')
    {
      return res.status(404).json({ msg: 'Recipe not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router; 