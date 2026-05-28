const pool = require("../config/db");

const createTask = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            name,
            assigned_to,
            priority,
            due_date,
            estimated,
            sub_tasks
        } = req.body;

        // VALIDATION
        if (!name) {
            return res.status(400).json({
                message: "Task name is required"
            });
        }
    
        // CREATE TASK
        const taskResult = await pool.query(
            `INSERT INTO tasks
            (
                name,assigned_to,status,priority,due_date,estimated,progress,total_time,user_id
            )
            VALUES
            (
                $1, $2, $3, $4, $5, $6, $7, $8, $9
            )
            RETURNING *`,
            [
                name, assigned_to, "Not Started", priority, due_date, estimated, 0, 0, userId
            ]
        );
        const task = taskResult.rows[0];


        // CREATE SUB TASKS
        if (sub_tasks && sub_tasks.length > 0) {
            for (const subtask of sub_tasks) {
                await pool.query(
                    `INSERT INTO sub_tasks
                    (
                        name, status, total_time, task_id
                    )
                    VALUES
                    (
                        $1, $2, $3, $4
                    )`,
                    [
                        subtask.name, "Not Started", 0, task.id
                    ]
                );
            }
        }

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};

const getTasks = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status } = req.query;
        let query = `
            SELECT
                id, name, assigned_to, status, priority, due_date, estimated, progress
            FROM tasks
            WHERE user_id = $1
        `;
        let values = [userId];

        // FILTER BY STATUS
        if (status) {
           query += ` AND status = $2`;
            values.push(status);
        }
        // ORDER BY LATEST
        query += ` ORDER BY id DESC`;


        const result = await pool.query(
            query, values
        );

        res.status(200).json({
             tasks: result.rows
            });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};

// GET SUB TASKS USING TASK ID
const getSubTasks = async (req, res) => {

    try {
        const { taskId } = req.params;
        const { status } = req.query;
        let query = `
            SELECT
                sub_tasks.id,
                sub_tasks.name AS sub_task_name,
                sub_tasks.start_time,
                sub_tasks.end_time,
                sub_tasks.total_time,
                sub_tasks.status AS sub_task_status,
                tasks.name AS task_name,
                tasks.status AS task_status,
                tasks.total_time AS task_total_time
            FROM sub_tasks
            INNER JOIN tasks
            ON sub_tasks.task_id = tasks.id
            WHERE tasks.id = $1
        `;
        let values = [taskId];



        // FILTER
        if (status) {
            query += `
                AND sub_tasks.status = $2
            `;
            values.push(status);
        }
        query += `
            ORDER BY sub_tasks.id DESC
        `;

        const result = await pool.query(
            query,values
        );

        // NO DATA
        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "No subtasks found"
            });
        }

        // TASK DETAILS
        const task = {
            task_name:
                result.rows[0].task_name,

            task_total_time:
                result.rows[0].task_total_time
        };

        // SUBTASKS
        const sub_tasks = result.rows.map(
            (item) => ({
                sub_task_name:
                    item.sub_task_name,

                start_time:
                    item.start_time,

                end_time:
                    item.end_time,

                total_time:
                    item.total_time,

                sub_task_status:
                    item.sub_task_status
            })
        );



        res.status(200).json({
            task,
            sub_tasks
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};

// DELETE TASK
const deleteTask = async (req, res) => {

    try {
        const { id } = req.params;
        const result = await pool.query(
            `DELETE FROM tasks
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        // TASK NOT FOUND
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};


// DELETE SUBTASK
const deleteSubTask = async (req, res) => {

    try {
        const { id } = req.params;
        const result = await pool.query(
            `DELETE FROM sub_tasks
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        // SUBTASK NOT FOUND
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Subtask not found"
            });
        }

        res.status(200).json({
            message: "Subtask deleted successfully"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};

// UPDATE SUBTASK STATUS
const updateSubTaskStatus = async (req, res) => {

    try {
        const { id } = req.params;
        const { status } = req.body;

        // VALID STATUS
        const validStatus = [
            "Not Started",
            "In Progress",
            "Completed"
        ];

        if (!validStatus.includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }

        // IF STATUS = COMPLETED  // GET LATEST LOG END TIME

        let latestEndTime = null;
        if (status === "Completed") {
            const latestLog = await pool.query(
                `SELECT end_time
                FROM subtask_log
                WHERE sub_tasks_id = $1
                ORDER BY end_time DESC
                LIMIT 1`,
                [id]
            );

            if (latestLog.rows.length > 0) {
                latestEndTime =latestLog.rows[0].end_time;
            }
        }

        // UPDATE SUBTASK STATUS
        const subTaskResult = await pool.query(
            `UPDATE sub_tasks
            SET
                status = $1,
                end_time = COALESCE($2, end_time)
            WHERE id = $3
            RETURNING *`,
            [
                status,
                latestEndTime,
                id
            ]
        );

        if (subTaskResult.rows.length === 0) {
            return res.status(404).json({
                message: "Subtask not found"
            });
        }

        const subTask =subTaskResult.rows[0];
        const taskId =subTask.task_id;


        // GET ALL SUBTASKS OF TASK
        const allSubTasks = await pool.query(
            `SELECT status
             FROM sub_tasks
             WHERE task_id = $1`,
            [taskId]
        );

        const subTasks =allSubTasks.rows;

        // COUNTS
        const totalSubTasks =subTasks.length;

        const completedCount =
            subTasks.filter(
                item =>
                item.status === "Completed"
            ).length;


        const inProgressCount =
            subTasks.filter(
                item =>
                item.status === "In Progress"
            ).length;


        const notStartedCount =
            subTasks.filter(
                item =>
                item.status === "Not Started"
            ).length;

        // TASK STATUS default 
        let taskStatus = "Not Started";

        // ALL COMPLETED
        if ( completedCount === totalSubTasks) {
            taskStatus = "Completed";
        }


        // ANY IN PROGRESS
        else if ( inProgressCount > 0 ) {
            taskStatus = "In Progress";
        }

        // ALL NOT STARTED
        else if ( notStartedCount === totalSubTasks ) {
            taskStatus = "Not Started";
        }

        // CALCULATE PROGRESS
        const progress =
            Math.floor(
                (completedCount /totalSubTasks) * 100
            );


        // UPDATE TASK
        await pool.query(
            `UPDATE tasks
             SET
                status = $1,
                progress = $2
             WHERE id = $3`,
            [
                taskStatus,
                progress,
                taskId
            ]
        );

        res.status(200).json({
            message: "Subtask status updated",
            subtask_status: status,
            task_status: taskStatus,
            progress
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};


module.exports = {
    createTask,
    getTasks,
    getSubTasks,
    deleteTask,
    deleteSubTask,
    updateSubTaskStatus
};
