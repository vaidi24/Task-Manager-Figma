require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();


// IMPORT ROUTES
const taskRoutes =require("./routes/taskRoutes");


// MIDDLEWARE
app.use(cors());
app.use(express.json());



// ROUTES
app.use("/tasks", taskRoutes);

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