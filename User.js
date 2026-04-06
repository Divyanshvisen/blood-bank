const mongoose = require('mongoose');

// User Schema - represents donors in the system
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  
  bloodGroup: {
    type: String,
    required: [true, 'Blood group is required'],
    enum: {
      values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      message: '{VALUE} is not a valid blood group'
    }
  },
  
  // GeoJSON format for location-based queries
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'Location coordinates are required'],
      validate: {
        validator: function(coords) {
          return coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid coordinates format'
      }
    }
  },
  
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true
  },
  
  lastDonationDate: {
    type: Date,
    default: null
  },
  
  isAvailable: {
    type: Boolean,
    default: true
  },
  
  userType: {
    type: String,
    enum: ['donor', 'volunteer'],
    default: 'donor'
  }
}, {
  timestamps: true // Automatically adds createdAt and updatedAt
});

// ========================================
// INDEXES
// ========================================
// Geospatial index for location-based queries
UserSchema.index({ location: '2dsphere' });
// Compound index for common queries
UserSchema.index({ bloodGroup: 1, city: 1, isAvailable: 1 });

// ========================================
// VIRTUAL PROPERTIES
// ========================================
// Check if donor is eligible (90 days since last donation)
UserSchema.virtual('isEligible').get(function() {
  if (!this.lastDonationDate) return true;
  
  const daysSinceLastDonation = Math.floor(
    (Date.now() - this.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  
  return daysSinceLastDonation >= 90;
});

// ========================================
// INSTANCE METHODS
// ========================================
// Toggle availability
UserSchema.methods.toggleAvailability = function() {
  this.isAvailable = !this.isAvailable;
  return this.save();
};

// Record a donation
UserSchema.methods.recordDonation = function() {
  this.lastDonationDate = new Date();
  this.isAvailable = false; // Automatically mark as unavailable
  return this.save();
};

// ========================================
// STATIC METHODS
// ========================================
// Find donors near a location
UserSchema.statics.findNearby = function(longitude, latitude, bloodGroup, maxDistance = 5000) {
  return this.find({
    bloodGroup: bloodGroup,
    isAvailable: true,
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance // in meters
      }
    }
  });
};

// ========================================
// MIDDLEWARE (HOOKS)
// ========================================
// Before saving, check eligibility and auto-update availability
UserSchema.pre('save', function(next) {
  // If last donation date exists and it's been less than 90 days, mark unavailable
  if (this.lastDonationDate) {
    const daysSince = Math.floor((Date.now() - this.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince < 90 && this.isAvailable) {
      console.log(`⚠️  ${this.name} marked unavailable (donated ${daysSince} days ago)`);
      this.isAvailable = false;
    }
  }
  next();
});

// ========================================
// JSON OUTPUT CUSTOMIZATION
// ========================================
UserSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    // Don't expose MongoDB _id and __v
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('User', UserSchema);
