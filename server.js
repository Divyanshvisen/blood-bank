const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ MongoDB Connection (FIXED)
mongoose.connect("mongodb://127.0.0.1:27017/raktsetu")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// 📦 Schema
const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    bloodGroup: String,
    location: String,
    points: { type: Number, default: 100 }
});

const User = mongoose.model("User", userSchema);

// 📌 Register User
app.post("/register", async (req, res) => {
    try {
        const user = new User(req.body);
        await user.save();
        res.json({ message: "User registered successfully" });
    } catch (err) {
        res.status(500).json({ error: err });
    }
});

// 📌 Get All Users
app.get("/users", async (req, res) => {
    const users = await User.find();
    res.json(users);
});

// 🚀 Server Start
app.listen(5000, () => {
    console.log("Server running on port 5000");
});