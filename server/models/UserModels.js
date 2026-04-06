const mongoose = require('mongoose');


const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  bloodGroup: {
    type: String,
    required: true,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] // Validates input
  },
  phone: {
    type: String,
    required: true
  },
  // GeoJSON format is REQUIRED for "Find Nearby" features
  location: {
    type: { type: String, default: "Point" },
    coordinates: { type: [Number], required: true } // Format: [Longitude, Latitude]
  },
  lastDonationDate: {
    type: Date
  },
  isAvailable: {
    type: Boolean,
    default: true
  }
});

// IMPORTANT: Create a "2dsphere" index so MongoDB can calculate distances
UserSchema.index({ location: "2dsphere" });

module.exports = mongoose.model('User', UserSchema);