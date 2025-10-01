const transporter = require("./emailConfig");
const axios = require("axios");

// Function to get employee details and reporting manager
const getEmployeeDetails = async (email) => {
  try {
    const response = await axios.get("      http://localhost:8005/employee/getAll");
    const employees = response.data.data || [];
    const employee = employees.find(emp => emp.email === email);
    if (!employee) return { email: email, reportingManagerEmail: null };
    const reportingManager = employees.find(emp => emp.name === employee.reportingManager);
    return {
      email: employee.email,
      reportingManagerEmail: reportingManager ? reportingManager.email : null,
    };
  } catch (error) {
    console.error("Error fetching employee details:", error);
    return { email: email, reportingManagerEmail: null };
  }
};

// Function to send email notification
const sendEmailNotification = async (userEmail, managerEmail, subject, description) => {
  const mailOptions = {
    from: process.env.EMAIL_USER || "kp9792709@gmail.com",
    to: [userEmail, managerEmail].filter(Boolean).join(", "), // Send to user and manager if available
    subject: subject,
    text: description,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log("✅ Email notification sent successfully");
  } catch (error) {
    console.error("❌ Error sending email notification:", error);
  }
};

module.exports = { getEmployeeDetails, sendEmailNotification };