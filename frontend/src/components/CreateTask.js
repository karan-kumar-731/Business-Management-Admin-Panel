import React, { useState, useEffect } from "react";
import axios from "axios";
import "../css/CreateTask.css";

const CreateTask = () => {
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [tasks, setTasks] = useState([{ name: "", status: "Pending" }]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const email = localStorage.getItem("userEmail");
    const accessName = localStorage.getItem("accessName");
    setUserEmail(email || "");
    setUserName(accessName || "User");
  }, []);

  const handleAddTask = () => {
    setTasks([...tasks, { name: "", status: "Pending" }]);
  };

  const handleTaskChange = (index, value) => {
    const updatedTasks = [...tasks];
    updatedTasks[index].name = value;
    setTasks(updatedTasks);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!userEmail || !userName) {
      setError("User email and name are required");
      return;
    }

    const validTasks = tasks.filter((task) => task.name.trim() !== "");
    if (validTasks.length < 5) {
      setError("Please provide at least 5 valid tasks");
      return;
    }

    try {
      const response = await axios.post(
        "      http://localhost:8005/api/task/create",
        {
          email: userEmail,
          name: userName,
          tasks: validTasks.map((task) => ({
            name: task.name,
            status: ["Pending", "Done"].includes(task.status) ? task.status : "Pending",
          })),
        },
        {
          headers: { "user-email": userEmail || "unknown@pragyavani.com" },
        }
      );

      const insertedTasks = response.data.data.tasks;
      if (insertedTasks.length > 0) {
        const latestTask = insertedTasks[insertedTasks.length - 1];
        localStorage.setItem("latestTaskId", latestTask.id);
        localStorage.setItem("taskCreated", "true");
      }

      setSuccess("Tasks created successfully!");
      setTasks([{ name: "", status: "Pending" }]);
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      console.error("Error creating tasks:", error);
      setError(error.response?.data?.message || "Failed to create tasks");
    }
  };

  const validTasksCount = tasks.filter((task) => task.name.trim() !== "").length;
  const isSubmitDisabled = validTasksCount < 5;

  return (
    <div className="create-task-container">
      <h2>Create Tasks</h2>
      <p>
        <strong>User:</strong> {userName}
      </p>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}
      {isSubmitDisabled && (
        <p style={{ color: "orange" }}>
          You need at least 5 valid tasks to submit. Currently: {validTasksCount}/5
        </p>
      )}
      <form onSubmit={handleSubmit}>
        {tasks.map((task, index) => (
          <div key={index} className="task-input">
            <label>Task {index + 1}</label>
            <input
              type="text"
              value={task.name}
              placeholder="Enter task description"
              onChange={(e) => handleTaskChange(index, e.target.value)}
            />
          </div>
        ))}
        <div className="task-buttons">
          <button type="button" onClick={handleAddTask}>
            + Add Task
          </button>
          <button type="submit" disabled={isSubmitDisabled}>
            Submit Tasks
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateTask;