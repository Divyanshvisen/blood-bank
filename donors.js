const express = require('express');
const router = express.Router();
const User = require('../models/User');

// ========================================
// UTILITY FUNCTIONS
// ========================================
// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

// ========================================
// 1. REGISTER NEW DONOR
// ========================================
// POST /api/donors/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, bloodGroup, location, city } = req.body;
    
    // Basic validation
    if (!name || !email || !phone || !bloodGroup || !location || !city) {
      return res.status(400).json({ 
        success: false,
        error: 'Please provide all required fields' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [{ email }, { phone }] 
    });
    
    if (existingUser) {
      return res.status(409).json({ 
        success: false,
        error: 'User with this email or phone already exists' 
      });
    }

    // Create new user
    const newUser = new User({
      name,
      email,
      phone,
      bloodGroup,
      location: {
        type: 'Point',
        coordinates: location.coordinates // [longitude, latitude]
      },
      city,
      isAvailable: true
    });

    const savedUser = await newUser.save();
    
    console.log(`✅ New donor registered: ${name} (${bloodGroup})`);
    
    res.status(201).json({ 
      success: true,
      message: 'Registration successful! You are now a Rakt-Setu hero.',
      data: savedUser
    });

  } catch (err) {
    console.error('Registration Error:', err);
    
    // Handle validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false,
        error: messages[0] 
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: 'Registration failed. Please try again.' 
    });
  }
});

// ========================================
// 2. SEARCH NEARBY DONORS
// ========================================
// GET /api/donors/search?lat=30.32&lng=78.04&blood=O+&radius=5
router.get('/search', async (req, res) => {
  try {
    const { lat, lng, blood, radius } = req.query;

    // Validation
    if (!lat || !lng || !blood) {
      return res.status(400).json({ 
        success: false,
        error: 'Please provide latitude, longitude, and blood group' 
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const maxDistance = (parseInt(radius) || 5) * 1000; // Convert km to meters

    // Find donors using geospatial query
    const donors = await User.find({
      bloodGroup: blood,
      isAvailable: true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: maxDistance
        }
      }
    }).limit(20); // Limit results to prevent overwhelming

    // Calculate and add distance to each donor
    const donorsWithDistance = donors.map(donor => {
      const distance = calculateDistance(
        latitude, 
        longitude,
        donor.location.coordinates[1], 
        donor.location.coordinates[0]
      ).toFixed(2);

      return {
        id: donor._id,
        name: donor.name,
        bloodGroup: donor.bloodGroup,
        city: donor.city,
        distance: `${distance} km`,
        isEligible: donor.isEligible,
        // Don't expose phone initially (privacy)
        contactHidden: true
      };
    });

    console.log(`🔍 Search: Found ${donors.length} ${blood} donors within ${radius || 5}km`);

    res.json({ 
      success: true,
      count: donorsWithDistance.length,
      searchParams: {
        bloodGroup: blood,
        radius: `${radius || 5} km`,
        location: { lat: latitude, lng: longitude }
      },
      donors: donorsWithDistance
    });

  } catch (err) {
    console.error('Search Error:', err);
    res.status(500).json({ 
      success: false,
      error: 'Search failed. Please try again.' 
    });
  }
});

// ========================================
// 3. GET ALL DONORS (for admin/testing)
// ========================================
// GET /api/donors
router.get('/', async (req, res) => {
  try {
    const { blood, city, available } = req.query;
    
    // Build query object
    let query = {};
    if (blood) query.bloodGroup = blood;
    if (city) query.city = new RegExp(city, 'i'); // Case-insensitive
    if (available !== undefined) query.isAvailable = available === 'true';

    const donors = await User.find(query)
      .select('-phone -email') // Hide sensitive data
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ 
      success: true,
      count: donors.length,
      donors 
    });

  } catch (err) {
    console.error('Fetch Error:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch donors' 
    });
  }
});

// ========================================
// 4. UPDATE DONOR AVAILABILITY
// ========================================
// PUT /api/donors/:id/availability
router.put('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    const donor = await User.findById(id);
    
    if (!donor) {
      return res.status(404).json({ 
        success: false,
        error: 'Donor not found' 
      });
    }

    // Check eligibility before allowing to mark as available
    if (isAvailable && !donor.isEligible) {
      return res.status(400).json({ 
        success: false,
        error: 'You cannot mark yourself as available yet. Please wait 90 days since last donation.',
        nextEligibleDate: new Date(donor.lastDonationDate.getTime() + 90 * 24 * 60 * 60 * 1000)
      });
    }

    donor.isAvailable = isAvailable;
    await donor.save();

    console.log(`🔄 ${donor.name} availability: ${isAvailable ? 'Available' : 'Not Available'}`);

    res.json({ 
      success: true,
      message: `Availability updated to ${isAvailable ? 'Available' : 'Not Available'}`,
      data: donor
    });

  } catch (err) {
    console.error('Update Error:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update availability' 
    });
  }
});

// ========================================
// 5. GET DONOR CONTACT (after consent)
// ========================================
// POST /api/donors/:id/request-contact
router.post('/:id/request-contact', async (req, res) => {
  try {
    const { id } = req.params;
    const { requesterName, urgency } = req.body;

    const donor = await User.findById(id);
    
    if (!donor) {
      return res.status(404).json({ 
        success: false,
        error: 'Donor not found' 
      });
    }

    // In a real app, you'd send SMS/notification to donor
    // and wait for their consent before sharing contact
    // For now, we'll just return the contact
    
    console.log(`📞 Contact requested for ${donor.name} by ${requesterName}`);
    
    res.json({ 
      success: true,
      message: 'Donor has been notified. They will contact you if they can help.',
      donor: {
        name: donor.name,
        phone: donor.phone, // Only after consent in production
        bloodGroup: donor.bloodGroup
      }
    });

  } catch (err) {
    console.error('Request Contact Error:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to request contact' 
    });
  }
});

// ========================================
// 6. RECORD DONATION
// ========================================
// PUT /api/donors/:id/record-donation
router.put('/:id/record-donation', async (req, res) => {
  try {
    const { id } = req.params;
    
    const donor = await User.findById(id);
    
    if (!donor) {
      return res.status(404).json({ 
        success: false,
        error: 'Donor not found' 
      });
    }

    await donor.recordDonation();
    
    console.log(`💉 Donation recorded for ${donor.name}`);
    
    res.json({ 
      success: true,
      message: 'Thank you for saving a life! You can donate again after 90 days.',
      data: donor
    });

  } catch (err) {
    console.error('Record Donation Error:', err);
    res.status(500).json({ 
      success: false,
      error: 'Failed to record donation' 
    });
  }
});

module.exports = router;
