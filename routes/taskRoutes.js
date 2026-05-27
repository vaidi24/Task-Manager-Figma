// routes/taskRoutes.js

const express = require("express");

const router = express.Router();

const {
    createTask,
    getTasks,
    getSubTasks,
    deleteTask,
    deleteSubTask,
    updateSubTaskStatus

} = require("../controllers/taskController");

const authMiddleware = 
 require("../middleware/authMiddleware");
// CREATE TASK
router.post("/create",authMiddleware,createTask);

// GET TASKS
router.get("/all",authMiddleware,getTasks);
// GET /tasks/all
// GET /tasks/all?status=Completed
// GET /tasks/all?status=In Progress
// GET /tasks/all?status=Not Started

// GET SUB TASKS USING TASK ID
router.get("/subtasks/:taskId",authMiddleware,getSubTasks);
// GET /tasks/subtasks/1
// GET /tasks/subtasks/1?status=Completed

// DELETE TASK
router.delete(
    "/delete-task/:id",
    authMiddleware,
    deleteTask
);
// DELETE /tasks/delete-task/1


// DELETE SUBTASK
router.delete(
    "/delete-subtask/:id",
    authMiddleware,
    deleteSubTask
);
// DELETE /tasks/delete-subtask/5

// UPDATE SUBTASK STATUS
router.put(
    "/subtask-status/:id",
    authMiddleware,
    updateSubTaskStatus
);
//PUT /tasks/subtask-status/5


module.exports = router;