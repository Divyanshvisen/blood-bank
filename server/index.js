const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// 1. IMPORT YOUR ROUTES (You were missing this!)
const donorRoutes = require('./routes/donors'); // <--- ADDED

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 👇 KEEP YOUR URI EXACTLY AS YOU HAD IT 👇
const DB_URI = "mongodb+srv://divyanshvisen776_db_user:Divyansh%402005@cluster0.huqkyoc.mongodb.net/rakt_setu_db?retryWrites=true&w=majority&appName=Cluster0";

mongoose.connect(DB_URI)
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch(err => console.error("❌ MongoDB Error:", err));

// 2. USE THE ROUTES (You were missing this too!)
// This tells the server: "If a URL starts with /api/donors, go look in donorRoutes.js"
app.use('/api/donors', donorRoutes); // <--- ADDED

// Test Route
app.get('/', (req, res) => {
  res.send("Rakt-Setu Backend is Running!");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});