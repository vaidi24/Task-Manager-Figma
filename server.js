require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();


// IMPORT ROUTES
const authRoutes = require("./routes/authRoutes");
const taskRoutes =require("./routes/taskRoutes");
const logRoutes =require("./routes/LogRoutes");


// MIDDLEWARE
app.use(cors());
app.use(express.json());



// ROUTES
app.use("/auth", authRoutes);
app.use("/tasks", taskRoutes);
app.use("/logs", logRoutes);

// TEST ROUTE
app.get("/", (req, res) => {
    res.json({
        message: "Server Running Successfully"
    });
});


// PORT
const PORT = process.env.PORT || 5000;

// START SERVER
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});