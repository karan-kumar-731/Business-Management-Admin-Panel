import React, { useState, useEffect } from 'react';
import axios from 'axios';
import DataTable from 'react-data-table-component';
import '../css/Settings.css';

const Settings = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Get user details from localStorage
  const userEmail = localStorage.getItem('userEmail');
  const accessAllowed = JSON.parse(localStorage.getItem('accessAllowed') || '{}');

  useEffect(() => {
    // Check if user is admin
    const checkAdminStatus = async () => {
      try {
        const response = await axios.get('      http://localhost:8005/employee/getAll');
        const employees = response.data.data;
        const user = employees.find(emp => emp.email === userEmail);
        if (user) {
          setIsAdmin(user.role === 'admin' || accessAllowed?.Settings?.includes('admin'));
        }
      } catch (err) {
        console.error('Error checking admin status:', err);
      }
    };

    checkAdminStatus();
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = isAdmin
        ? '      http://localhost:8005/logs/all'
        : `      http://localhost:8005/logs/user/${userEmail}`;
      
      const response = await axios.get(endpoint, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to fetch logs');
      }

      setLogs(response.data.data || []);
    } catch (err) {
      setError(`Failed to fetch logs: ${err.message}`);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  // Define columns for the data table
  const columns = [
    {
      name: 'Date',
      selector: row => new Date(row.timestamp).toLocaleString(),
      sortable: true,
      wrap: true,
      grow: 1.5,
    },
    {
      name: 'User',
      selector: row => row.userName || 'Unknown',
      sortable: true,
      wrap: true,
    },
    {
      name: 'Action',
      selector: row => row.action,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Details',
      selector: row => row.details,
      sortable: false,
      wrap: true,
      grow: 2,
    },
    ...(isAdmin
      ? [{
          name: 'User Email',
          selector: row => row.userEmail,
          sortable: true,
          wrap: true,
        }]
      : []),
  ];

  // Custom styles for the data table
  const customStyles = {
    headCells: {
      style: {
        backgroundColor: '#f4f4f4',
        fontWeight: 'bold',
        padding: '10px',
      },
    },
    cells: {
      style: {
        padding: '10px',
        borderBottom: '1px solid #ddd',
      },
    },
    rows: {
      style: {
        '&:hover': {
          backgroundColor: '#f1f1f1',
        },
      },
    },
  };

  return (
    <div className="settings-container">
      <h1>Settings</h1>
      
      <div className="logs-section">
        <h2>Activity Logs</h2>
        
        {loading && (
          <div className="loading-container">
            <p>Loading logs...</p>
          </div>
        )}
        
        {error && (
          <div className="error-container">
            <p className="error">{error}</p>
            <button 
              onClick={fetchLogs}
              className="retry-button"
            >
              Retry
            </button>
          </div>
        )}
        
        {!loading && !error && (
          <div className="logs-container">
            <DataTable
              columns={columns}
              data={logs}
              customStyles={customStyles}
              pagination
              paginationPerPage={10}
              paginationRowsPerPageOptions={[10, 25, 50]}
              highlightOnHover
              pointerOnHover
              noDataComponent={<p>No logs available</p>}
              sortServer={false}
              responsive
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;