// routes/logRoutes.js

const express = require("express");

const router = express.Router();

const {
    createLog,
    getSubTaskLogs
} = require("../controllers/logController");

const authMiddleware =
    require("../middleware/authMiddleware");



router.post(
    "/create/:subTaskId",
    authMiddleware,
    createLog
);
// POST "http://localhost:5000/logs/create/1
// {
//     "start_time": "2026-05-26T10:00:00",
//     "end_time": "2026-05-26T11:30:00"
// }


// GET LOGS OF SUBTASK
router.get(
    "/subtask/:subTaskId",
    authMiddleware,
    getSubTaskLogs
);
//"http://localhost:5000/logs/subtask/5"

module.exports = router;