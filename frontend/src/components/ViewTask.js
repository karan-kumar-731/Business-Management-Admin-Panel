

import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import "../css/ViewTask.css";

const ViewTask = () => {
  const [tasks, setTasks] = useState([]);
  const [userEmail, setUserEmail] = useState("");
  const [accessName, setAccessName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [editTaskName, setEditTaskName] = useState("");
  const [editTaskStatus, setEditTaskStatus] = useState("Pending");
  const [editTaskComment, setEditTaskComment] = useState("");
  const [forceDelete, setForceDelete] = useState(false);
  const [isCommentPopupOpen, setIsCommentPopupOpen] = useState(false);

  useEffect(() => {
    const email = localStorage.getItem("userEmail");
    const name = localStorage.getItem("accessName");
    setUserEmail(email || "");
    setAccessName(name || "User");
    if (email) {
      fetchTasks(email);
    }

    const lastTaskDate = localStorage.getItem("lastTaskDate");
    const today = new Date().toISOString().split("T")[0];
    if (lastTaskDate === today && email) {
      checkTasksUpdated(email);
    }
  }, []);

  const fetchTasks = async (email) => {
    if (!email) {
      setError("User email not found. Please log in again.");
      return;
    }
    try {
      console.log("Fetching tasks for email:", email);
      const res = await axios.post(
        "      http://localhost:8005/api/task/get",
        { email },
        { headers: { "user-email": email || "unknown@pragyavani.com" }, timeout: 5000 }
      );
      console.log("Tasks fetched:", res.data);
      setTasks(Array.isArray(res.data.tasks) ? res.data.tasks : []);
      setError("");
    } catch (err) {
      console.error("Error fetching tasks:", {
        message: err.message,
        response: err.response ? {
          status: err.response.status,
          data: err.response.data,
          headers: err.response.headers,
        } : null,
      });
      setError(err.response?.data?.message || "Failed to fetch tasks. Please try again.");
    }
  };

  const checkTasksUpdated = async (email) => {
    if (!email) return;
    try {
      console.log("Checking task updates for email:", email);
      const res = await axios.post(
        "      http://localhost:8005/api/task/get",
        { email },
        { headers: { "user-email": email || "unknown@pragyavani.com" }, timeout: 5000 }
      );
      const todayTasks = (Array.isArray(res.data.tasks) ? res.data.tasks : []).filter(
        (task) =>
          task.createdAt &&
          new Date(task.createdAt).toISOString().split("T")[0] ===
          new Date().toISOString().split("T")[0]
      );
      const allUpdated = todayTasks.every((task) => task.status !== "Pending");
      if (!allUpdated) {
        setError("Please update all tasks created today before checking out.");
      }
    } catch (err) {
      console.error("Error checking tasks:", err);
      setError("Failed to verify task status. Please try again.");
    }
  };

  const handleDelete = async (taskId) => {
    if (!taskId || !userEmail) {
      console.error("Invalid delete request: Missing taskId or userEmail", { taskId, userEmail });
      setError("Cannot delete task: Invalid task ID or user email.");
      setTimeout(() => setError(""), 5000);
      return;
    }

    const confirmMessage = forceDelete
      ? "Are you sure you want to force delete this task? This will also remove associated attendance records."
      : "Are you sure you want to delete this task?";
    if (!window.confirm(confirmMessage)) return;

    try {
      console.log("Sending delete request:", { id: taskId, userEmail, forceDelete });
      const response = await axios.post(
        "      http://localhost:8005/api/task/delete",
        { id: taskId, userEmail, forceDelete },
        {
          headers: {
            "user-email": userEmail || "unknown@pragyavani.com",
            "Content-Type": "application/json",
          },
          timeout: 5000,
        }
      );
      console.log("Delete response:", {
        status: response.status,
        data: response.data,
        headers: response.headers,
      });
      setSuccess(response.data.message || "Task deleted successfully");
      fetchTasks(userEmail);
      setForceDelete(false);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error deleting task:", {
        message: err.message,
        response: err.response ? {
          status: err.response.status,
          data: err.response.data,
          headers: err.response.headers,
        } : null,
      });
      const errorMessage = err.response?.data?.message || "Failed to delete task. Please try again.";
      if (errorMessage.includes("attendance records")) {
        setError(`${errorMessage} Try enabling 'Force Delete' to remove attendance records.`);
      } else {
        setError(errorMessage);
      }
      setTimeout(() => setError(""), 5000);
    }
  };

  const handleEdit = (task) => {
    setSelectedTask(task);
    setEditTaskName(task.name || "");
    setEditTaskStatus(task.status || "Pending");
    setEditTaskComment(task.comment || "");
    setIsModalOpen(true);
  };

  const handleUpdateTask = async () => {
    if (!selectedTask) return;

    if (!editTaskName.trim()) {
      setError("Task name cannot be empty.");
      return;
    }

    // Enforce comment requirement for Pending status with alert
    if (editTaskStatus === "Pending") {
      const words = editTaskComment.trim().split(/\s+/).filter(word => word.length > 0);
      if (words.length < 10) {
        alert("Comment must be at least 10 words when status is Pending.");
        return;
      }
    }

    try {
      console.log("Sending update request:", {
        id: selectedTask.id,
        taskName: editTaskName,
        status: editTaskStatus,
        comment: editTaskComment,
        userEmail,
      });
      const response = await axios.post(
        "      http://localhost:8005/api/task/update",
        {
          id: selectedTask.id,
          taskName: editTaskName,
          status: editTaskStatus,
          comment: editTaskComment,
          userEmail,
        },
        {
          headers: {
            "user-email": userEmail || "unknown@pragyavani.com",
            "Content-Type": "application/json",
          },
          timeout: 5000,
        }
      );
      console.log("Update response:", response.data);
      if (response.status === 200) {
        setSuccess("Task updated successfully");
        fetchTasks(userEmail);
        localStorage.setItem("tasksEdited", "true"); // Set flag when task is updated
        setIsModalOpen(false);
        setTimeout(() => setSuccess(""), 3000);
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }
    } catch (err) {
      console.error("Error updating task:", {
        message: err.message,
        response: err.response ? {
          status: err.response.status,
          data: err.response.data,
          headers: err.response.headers,
        } : null,
      });
      setError(err.response?.data?.message || "Failed to update task. Please try again.");
      setTimeout(() => setError(""), 5000);
    }
  };

  const handleCheckout = async () => {
    if (!userEmail) {
      setError("User email not found. Please log in again.");
      setTimeout(() => setError(""), 5000);
      return;
    }

    try {
      console.log("Checking out for email:", userEmail);
      const res = await axios.post(
        "      http://localhost:8005/api/task/get",
        { email: userEmail },
        { headers: { "user-email": userEmail || "unknown@pragyavani.com" }, timeout: 5000 }
      );
      const allTasks = Array.isArray(res.data.tasks) ? res.data.tasks : [];
      const allDone = allTasks.every((task) => task.status === "Done");
      const hasPendingWithComment = allTasks.some(
        (task) => task.status !== "Done" && task.comment && task.comment.trim().length > 0
      );

      if (!allDone && !hasPendingWithComment) {
        setError("Cannot check out: All tasks must be 'Done' or have a comment if not 'Done'.");
        return;
      }

      setSuccess("Checkout successful!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error during checkout:", err);
      setError("Failed to process checkout. Please try again.");
      setTimeout(() => setError(""), 5000);
    }
  };

  const handleCommentFocus = () => {
    setIsCommentPopupOpen(true);
  };

  const handleCommentBlur = () => {
    // Delay closing to allow clicking inside the popup
    setTimeout(() => setIsCommentPopupOpen(false), 200);
  };

  const columns = [
    {
      name: "Task",
      selector: (row) => row.name || "Unnamed Task",
      sortable: true,
    },
    {
      name: "Status",
      selector: (row) => row.status || "Unknown",
      sortable: true,
      cell: (row) => (
        <span className={row.status === "Pending" ? "status-pending" : "status-done"}>
          {row.status || "Unknown"}
        </span>
      ),
    },
    {
      name: "Created By",
      selector: (row) => row.createdBy || accessName,
    },
    {
      name: "Created At",
      selector: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : "N/A"),
    },
    {
      name: "Comments",
      selector: (row) => row.comment || "No comment",
      sortable: true,
      wrap: true,
      maxWidth: "200px",
    },
    {
      name: "Actions",
      cell: (row) => (
        <div>
          <button onClick={() => handleEdit(row)} style={{ marginRight: "10px" }}>
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="view-task-container">
      <h2>Your Tasks</h2>
      <div style={{ marginBottom: "10px" }}>
        <button onClick={() => fetchTasks(userEmail)} disabled={!userEmail}>
          Refresh Tasks
        </button>
        <button onClick={handleCheckout} style={{ marginLeft: "10px" }} disabled={!userEmail}>
          Check Out
        </button>
      </div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}
      <DataTable
        columns={columns}
        data={tasks}
        pagination
        highlightOnHover
        responsive
        striped
        noDataComponent="No tasks available."
      />
      {isModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Task</h3>
            <label>
              Task Name:
              <input
                type="text"
                value={editTaskName}
                onChange={(e) => setEditTaskName(e.target.value)}
                placeholder="Enter task name"
              />
            </label>
            <label>
              Status:
              <select
                value={editTaskStatus}
                onChange={(e) => setEditTaskStatus(e.target.value)}
              >
                <option value="Pending">Pending</option>
                <option value="Done">Done</option>
              </select>
            </label>
            <label>
              Comment:
              <textarea
                value={editTaskComment}
                onChange={(e) => setEditTaskComment(e.target.value)}
                placeholder="Enter your comment"
                rows="4"
                style={{ width: "100%", marginTop: "10px" }}
                onFocus={handleCommentFocus}
                onBlur={handleCommentBlur}
              />
            </label>
            {isCommentPopupOpen && (
              <div className="comment-popup">
                <h4>All Comments</h4>
                {tasks.length > 0 ? (
                  tasks.map((task, index) => (
                    task.comment && (
                      <div key={index} className="comment-item">
                        <strong>Task: {task.name || "Unnamed Task"}</strong>
                        <p>{task.comment}</p>
                      </div>
                    )
                  ))
                ) : (
                  <p>No comments available.</p>
                )}
              </div>
            )}
            <div className="modal-actions">
              <button onClick={handleUpdateTask}>Save</button>
              <button onClick={() => setIsModalOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewTask;