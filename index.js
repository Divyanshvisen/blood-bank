const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// ========================================
// MIDDLEWARE SETUP
// ========================================
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serves your HTML/CSS/JS files

// ========================================
// DATABASE CONNECTION
// ========================================
const DB_URI = process.env.MONGO_URI || "mongodb+srv://divyanshvisen776_db_user:Divyansh%402005@cluster0.huqkyoc.mongodb.net/rakt_setu_db?retryWrites=true&w=majority&appName=Cluster0";

mongoose.connect(DB_URI)
  .then(() => {
    console.log("✅ MongoDB Connected Successfully");
    console.log("📊 Database: rakt_setu_db");
  })
  .catch(err => {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1); // Exit if DB connection fails
  });

// ========================================
// ROUTES
// ========================================
const donorRoutes = require('./routes/donors');

// API Routes
app.use('/api/donors', donorRoutes);

// Health Check Route (for testing if server is running)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Rakt-Setu API is running',
    timestamp: new Date().toISOString()
  });
});

// Root Route
app.get('/', (req, res) => {
  res.send(`
    <h1>🩸 Rakt-Setu Backend</h1>
    <p>Server is running successfully!</p>
    <ul>
      <li><a href="/api/health">Health Check</a></li>
      <li>POST /api/donors/register - Register new donor</li>
      <li>GET /api/donors/search - Search donors nearby</li>
      <li>GET /api/donors - Get all donors</li>
    </ul>
  `);
});

// ========================================
// ERROR HANDLING
// ========================================
// 404 Handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    requestedUrl: req.originalUrl
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// ========================================
// START SERVER
// ========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`⏰ Started at: ${new Date().toLocaleString()}\n`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n⚠️  Shutting down gracefully...');
  await mongoose.connection.close();
  console.log('✅ Database connection closed');
  process.exit(0);
});
