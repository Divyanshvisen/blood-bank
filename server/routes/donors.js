const express = require('express');
const router = express.Router();
const User = require('../models/UserModels'); // Import the blueprint we just made

// 1. REGISTER ROUTE (Saves a new donor)
// Endpoint: POST http://localhost:5000/api/donors/register
router.post('/register', async (req, res) => {
  try {
    // Create new user from the data sent by Frontend
    const newUser = new User(req.body);
    // Save to Database
    const savedUser = await newUser.save();
    res.status(201).json(savedUser);
  } catch (err) {
    res.status(500).json(err);
  }
});

// 2. SEARCH ROUTE (Finds nearby donors)
// Endpoint: GET http://localhost:5000/api/donors/search?lat=30.3&lng=78.0&blood=O+
router.get('/search', async (req, res) => {
  const { lat, lng, blood, radius } = req.query;

  try {
    const donors = await User.find({
      bloodGroup: blood,
      isAvailable: true,
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] },
          // Convert km to meters (Default 5km if not provided)
          $maxDistance: (parseInt(radius) || 5) * 1000
        }
      }
    });
    res.json(donors);
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;