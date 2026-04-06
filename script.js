// ========================================
// CONFIGURATION
// ========================================
const API_BASE_URL = 'http://localhost:5000/api';
let userLocation = null;

// ========================================
// DOM ELEMENTS
// ========================================
const donorForm = document.getElementById('donorForm');
const donorsDisplay = document.getElementById('donorsDisplay');

// ========================================
// ON PAGE LOAD
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  console.log('🩸 Rakt-Setu Frontend Loaded');
  
  // Get user's location
  getUserLocation();
  
  // Load all donors initially
  loadAllDonors();
  
  // Setup form submission
  if (donorForm) {
    donorForm.addEventListener('submit', handleDonorRegistration);
  }
});

// ========================================
// GEOLOCATION
// ========================================
function getUserLocation() {
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        console.log('📍 Location obtained:', userLocation);
      },
      (error) => {
        console.warn('⚠️  Could not get location:', error.message);
        // Fallback to a default location (e.g., Delhi)
        userLocation = {
          latitude: 28.6139,
          longitude: 77.2090
        };
      }
    );
  } else {
    console.warn('⚠️  Geolocation not supported');
    userLocation = { latitude: 28.6139, longitude: 77.2090 };
  }
}

// ========================================
// DONOR REGISTRATION
// ========================================
async function handleDonorRegistration(e) {
  e.preventDefault();
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  
  // Get form values
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const bloodGroup = document.getElementById('bloodGroup').value;
  
  // Validation
  if (!name || !email || !phone || !bloodGroup) {
    showNotification('Please fill all fields', 'error');
    return;
  }
  
  if (!userLocation) {
    showNotification('Please enable location access', 'error');
    return;
  }
  
  // Disable button during submission
  submitBtn.disabled = true;
  submitBtn.textContent = 'Registering...';
  
  try {
    const response = await fetch(`${API_BASE_URL}/donors/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name,
        email,
        phone,
        bloodGroup,
        city: 'Auto-detected', // You can add city input field later
        location: {
          type: 'Point',
          coordinates: [userLocation.longitude, userLocation.latitude]
        }
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showNotification('🎉 Registration Successful! Welcome, Hero!', 'success');
      donorForm.reset();
      
      // Reload donor list
      setTimeout(() => loadAllDonors(), 1000);
    } else {
      showNotification(data.error || 'Registration failed', 'error');
    }
    
  } catch (error) {
    console.error('Registration Error:', error);
    showNotification('Network error. Please check if backend is running.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

// ========================================
// LOAD ALL DONORS
// ========================================
async function loadAllDonors() {
  donorsDisplay.innerHTML = '<div class="loader">Loading donors...</div>';
  
  try {
    const response = await fetch(`${API_BASE_URL}/donors`);
    const data = await response.json();
    
    if (data.success && data.donors.length > 0) {
      displayDonors(data.donors);
    } else {
      donorsDisplay.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-inbox"></i>
          <p>No donors registered yet. Be the first hero!</p>
        </div>
      `;
    }
    
  } catch (error) {
    console.error('Load Donors Error:', error);
    donorsDisplay.innerHTML = `
      <div class="error-state">
        <i class="fa-solid fa-exclamation-triangle"></i>
        <p>Could not load donors. Make sure backend is running on port 5000.</p>
      </div>
    `;
  }
}

// ========================================
// SEARCH DONORS BY BLOOD GROUP
// ========================================
async function searchDonors(bloodGroup) {
  if (!userLocation) {
    showNotification('Please enable location access to search', 'error');
    return;
  }
  
  donorsDisplay.innerHTML = '<div class="loader">Searching nearby donors...</div>';
  
  try {
    const url = `${API_BASE_URL}/donors/search?lat=${userLocation.latitude}&lng=${userLocation.longitude}&blood=${bloodGroup}&radius=10`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.success && data.donors.length > 0) {
      displayDonors(data.donors, true); // true = show distance
    } else {
      donorsDisplay.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-map-location-dot"></i>
          <p>No ${bloodGroup} donors found within 10km.</p>
          <button onclick="loadAllDonors()" class="btn-secondary">Show All Donors</button>
        </div>
      `;
    }
    
  } catch (error) {
    console.error('Search Error:', error);
    showNotification('Search failed. Please try again.', 'error');
  }
}

// ========================================
// DISPLAY DONORS IN GRID
// ========================================
function displayDonors(donors, showDistance = false) {
  donorsDisplay.innerHTML = '';
  
  donors.forEach(donor => {
    const card = document.createElement('div');
    card.className = 'donor-card';
    
    card.innerHTML = `
      <div class="donor-header">
        <div class="blood-badge blood-${donor.bloodGroup.replace('+', 'pos').replace('-', 'neg')}">
          ${donor.bloodGroup}
        </div>
        <div class="donor-status ${donor.isAvailable !== false ? 'available' : 'unavailable'}">
          ${donor.isAvailable !== false ? '● Available' : '○ Not Available'}
        </div>
      </div>
      
      <h3 class="donor-name">
        <i class="fa-solid fa-user-circle"></i>
        ${donor.name}
      </h3>
      
      <div class="donor-info">
        <p>
          <i class="fa-solid fa-location-dot"></i>
          ${donor.city || 'Location not specified'}
        </p>
        
        ${showDistance && donor.distance ? `
          <p>
            <i class="fa-solid fa-route"></i>
            ${donor.distance} away
          </p>
        ` : ''}
        
        ${donor.isEligible !== undefined ? `
          <p class="${donor.isEligible ? 'eligible' : 'not-eligible'}">
            ${donor.isEligible ? '✓ Eligible to donate' : '⏳ Not yet eligible'}
          </p>
        ` : ''}
      </div>
      
      ${donor.isAvailable !== false ? `
        <button class="btn-contact" onclick="requestContact('${donor.id || donor._id}', '${donor.name}')">
          <i class="fa-solid fa-phone"></i>
          Request Help
        </button>
      ` : ''}
    `;
    
    donorsDisplay.appendChild(card);
  });
}

// ========================================
// REQUEST DONOR CONTACT
// ========================================
async function requestContact(donorId, donorName) {
  const requesterName = prompt('Enter your name:');
  
  if (!requesterName) return;
  
  try {
    const response = await fetch(`${API_BASE_URL}/donors/${donorId}/request-contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requesterName,
        urgency: 'high'
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert(`✅ Request sent to ${donorName}!\n\nPhone: ${data.donor.phone}\n\nPlease contact them directly.`);
    } else {
      showNotification(data.error, 'error');
    }
    
  } catch (error) {
    console.error('Request Contact Error:', error);
    showNotification('Failed to send request', 'error');
  }
}

// ========================================
// NOTIFICATION SYSTEM
// ========================================
function showNotification(message, type = 'info') {
  // Remove existing notification
  const existing = document.querySelector('.notification');
  if (existing) existing.remove();
  
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()">×</button>
  `;
  
  document.body.appendChild(notification);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

// ========================================
// UTILITY FUNCTIONS
// ========================================
// Add blood group filter buttons (call this if you add filter UI)
function setupBloodGroupFilters() {
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const filterContainer = document.getElementById('bloodGroupFilters');
  
  if (!filterContainer) return;
  
  bloodGroups.forEach(group => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.textContent = group;
    btn.onclick = () => searchDonors(group);
    filterContainer.appendChild(btn);
  });
  
  // Add "Show All" button
  const showAllBtn = document.createElement('button');
  showAllBtn.className = 'filter-btn filter-btn-all';
  showAllBtn.textContent = 'Show All';
  showAllBtn.onclick = loadAllDonors;
  filterContainer.appendChild(showAllBtn);
}

// Format phone number
function formatPhone(phone) {
  return phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
}

// Log for debugging
console.log('✅ Script.js loaded successfully');
