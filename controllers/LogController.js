const pool = require("../config/db");

const createLog = async (req, res) => {
    try {
        const { subTaskId } = req.params;
        const { start_time,end_time} = req.body;

        // GET SUBTASK
        const subTaskResult = await pool.query(
            `SELECT *
             FROM sub_tasks
             WHERE id = $1`,
            [subTaskId]
        );


        if (subTaskResult.rows.length === 0) {
            return res.status(404).json({
                message: "Subtask not found"
            });
        }

        const subTask =subTaskResult.rows[0];

        // CALCULATE DURATION
        const start = new Date(start_time);
        const end = new Date(end_time);
        const duration =Math.floor( (end - start) / 1000);


        // CREATE LOG
        const logResult = await pool.query(
            `INSERT INTO subtask_log
            (
                start_time, end_time, duration, sub_tasks_id
            )
            VALUES
            (
                $1, $2, $3, $4
            )
            RETURNING *`,
            [
                start_time, end_time, duration, subTaskId
            ]
        );



        // FIRST LOG -> SET SUBTASK START TIME
        if (!subTask.start_time) {

            await pool.query(
                `UPDATE sub_tasks
                 SET start_time = $1
                 WHERE id = $2`,
                [
                    start_time,
                    subTaskId
                ]
            );
        }

        // UPDATE SUBTASK
        await pool.query(
            `UPDATE sub_tasks
             SET
                end_time = $1,
                total_time = total_time + $2,
                status = $3
             WHERE id = $4`,
            [
                end_time,
                duration,
                "In Progress",
                subTaskId
            ]
        );


        // UPDATE TASK
        await pool.query(
            `UPDATE tasks
             SET
                total_time = total_time + $1,
                status = $2
             WHERE id = $3`,
            [
                duration,
                "In Progress",
                subTask.task_id
            ]
        );


        res.status(201).json({
            message: "Log created successfully",
            log: logResult.rows[0]
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};


const getSubTaskLogs = async (req, res) => {

    try {
        const { subTaskId } = req.params;
        // GET SUBTASK + TASK DETAILS
        const subTaskResult = await pool.query(
            `SELECT
                sub_tasks.id,
                sub_tasks.name AS sub_task_name,
                sub_tasks.start_time,
                sub_tasks.end_time,
                sub_tasks.total_time,
                sub_tasks.status,
                tasks.name AS task_name
            FROM sub_tasks
            JOIN tasks
            ON sub_tasks.task_id = tasks.id
            WHERE sub_tasks.id = $1`,
            [subTaskId]
        );

        if (subTaskResult.rows.length === 0) {
            return res.status(404).json({
                message: "Subtask not found"
            });
        }

        // GET ALL LOGS
        const logsResult = await pool.query(
            `SELECT
                id,
                start_time,
                end_time,
                duration
            FROM subtask_log
            WHERE sub_tasks_id = $1
            ORDER BY id DESC`,
            [subTaskId]
        );

        // TODAY TOTAL TIME
        const todayTimeResult = await pool.query(
            `SELECT
                COALESCE(SUM(duration), 0) AS today_total_time
            FROM subtask_log
            WHERE sub_tasks_id = $1
            AND DATE(start_time) = CURRENT_DATE`,
            [subTaskId]
        );

        res.status(200).json({
            subtask: subTaskResult.rows[0],
            today_total_time:
                todayTimeResult.rows[0]
                    .today_total_time,
            logs: logsResult.rows
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
};


module.exports = { createLog,getSubTaskLogs};