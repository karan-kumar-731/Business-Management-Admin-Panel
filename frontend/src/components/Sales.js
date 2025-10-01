import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../css/Sales.css';

const API_BASE_URL = '      http://localhost:8005';

const Sales = () => {
  const [userData, setUserData] = useState({
    name: 'Loading...',
    empId: 'Loading...',
    reportingManager: 'Loading...'
  });
  const [performanceScore, setPerformanceScore] = useState('Calculating...');
  const [targetData, setTargetData] = useState({ target: 0, achieved: 0 });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail');
        const response = await fetch(`${API_BASE_URL}/employee/getAll`, {
          headers: { 'User-Email': userEmail || 'unknown@pragyavani.com' }
        });
        const data = await response.json();
        const currentUser = data.data.find(emp => emp.email === userEmail);
        if (currentUser) {
          setUserData({
            name: currentUser.name,
            empId: currentUser.empId,
            reportingManager: currentUser.reportingManager
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    const calculatePerformance = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail') || 'unknown@pragyavani.com';
        const response = await fetch(`${API_BASE_URL}/presale/getAll`, {
          headers: { 'User-Email': userEmail }
        });
        const data = await response.json();
        let closedDeals = data.data.filter(item => item.Status === 'Deal Closed');

        // Apply access control based on logged-in user
        if (userEmail === 'tabrez@pragyavani.com') {
          // Tabrez sees all sales
          closedDeals = data.data.filter(item => item.Status === 'Deal Closed');
        } else if (userEmail === 'faisal@pragyavani.com') {
          // Faisal sees only own sales
          closedDeals = data.data.filter(item => item.Status === 'Deal Closed' && item.CreatedBy === userEmail);
        } else if (userEmail === 'atul@pragyavani.com') {
          // Atul sees own and Ankit's sales
          const accessibleEmails = ['atul@pragyavani.com', 'ankit@pragyavani.com'];
          closedDeals = data.data.filter(item => item.Status === 'Deal Closed' && accessibleEmails.includes(item.CreatedBy));
        } else if (userEmail === 'manoj@pragyavani.com' || userEmail === 'pragya@pragyavani.com' || userEmail === 'kartik@pragyavani.com' || userEmail === 'faisal@pragyavani.com') {
          // Manoj, Pragya, Kartik, and Faisal see all sales
          closedDeals = data.data.filter(item => item.Status === 'Deal Closed');
        } else {
          // Other users see only their own sales
          closedDeals = data.data.filter(item => item.Status === 'Deal Closed' && item.CreatedBy === userEmail);
        }

        const totalClosedValue = closedDeals.reduce((sum, deal) => sum + (deal.orderValue || 0), 0);
        const target = 1000000; // This should come from API/user settings

        setTargetData({ target, achieved: totalClosedValue });

        if (target > totalClosedValue) setPerformanceScore('Poor');
        else if (target === totalClosedValue) setPerformanceScore('Average');
        else setPerformanceScore('Excellent');
      } catch (error) {
        console.error('Error calculating performance:', error);
      }
    };

    fetchUserData();
    calculatePerformance();
  }, []);

  return (
    <div className="sales-dashboard">
      <header className="dashboard-header">
        <h1 className="centered-heading">SALES MANAGEMENT</h1>
      </header>

      <div className="dashboard-container">
        <section className="performance-section">
          <h2>Performance Score: {performanceScore}</h2>
          <p className="section-description">
            Total Billing: ₹{targetData.achieved.toLocaleString()} | 
            Target: ₹{targetData.target.toLocaleString()}
          </p>
        </section>

        <div className="dashboard-grid">
          <div className="dashboard-column">
            <Link to="/presalesdata" className="dashboard-card">
              <h3>Pre Sale Data</h3>
              <p>Upload and manage pre-sale data (Management: All data | User: Assigned data)</p>
            </Link>

            <Link to="/hot-leads" className="dashboard-card">
              <h3>Hot Leads</h3>
              <p>Customers with active requirements</p>
            </Link>

            <Link to="/pending-quotation" className="dashboard-card">
              <h3>Pending for Share Quotation</h3>
              <p>Awaiting quotation preparation</p>
            </Link>
          </div>

          <div className="dashboard-column">
            <Link to="/upcoming-calls" className="dashboard-card">
              <h3>Upcoming Call Schedule</h3>
              <p>Scheduled customer calls</p>
            </Link>

            <Link to="/shared-quotation" className="dashboard-card">
              <h3>Shared Quotation</h3>
              <p>Quotations sent to customers</p>
            </Link>

            <Link to="/shared-intro-mail" className="dashboard-card">
              <h3>Shared Intro Mail</h3>
              <p>Initial introduction emails sent</p>
            </Link>
          </div>

          <div className="dashboard-column">
            <Link to="/meeting-schedule" className="dashboard-card">
              <h3>Meeting Schedule</h3>
              <p>Scheduled customer meetings</p>
            </Link>

            <Link to="/closed-deals" className="dashboard-card">
              <h3>Closed Deals</h3>
              <p>Completed sales with order details</p>
            </Link>

            <Link to="/target" className="dashboard-card">
              <h3>Your Target</h3>
              <p>Monthly: ₹{targetData.target.toLocaleString()} | Achieved: ₹{targetData.achieved.toLocaleString()}</p>
            </Link>

            <Link to="/incentives" className="dashboard-card">
              <h3>Incentive Details</h3>
              <p>View your earned incentives</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sales;