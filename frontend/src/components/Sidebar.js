import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import '../css/Sidebar.css';
import logo from '../assets/logo.png';

const Sidebar = ({ handleLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 480);
  const [userName, setUserName] = useState('');
  const [accessAllowed, setAccessAllowed] = useState({});

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const email = localStorage.getItem('userEmail');
        const storedAccess = JSON.parse(localStorage.getItem('accessAllowed') || '{}');
        setAccessAllowed(storedAccess);

        const response = await axios.get('      http://localhost:8005/employee/getAll');
        const employees = response.data.data;
        const user = employees.find(emp => emp.email === email);

        if (user) {
          setUserName(user.name);
          setAccessAllowed(user.accessAllowed || {});
          localStorage.setItem('accessAllowed', JSON.stringify(user.accessAllowed || {}));
        } else {
          setUserName(email);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();

    const handleResize = () => {
      setIsSidebarOpen(window.innerWidth > 480);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const onLogout = () => {
    handleLogout();
    navigate('/login');
  };

  const hasViewPermission = (module) => {
    return accessAllowed[module]?.includes('view') || false;
  };

  return (
    <>
      <div className="logout">
        <button onClick={onLogout} aria-label="Logout">
          <i className="fas fa-sign-out-alt"></i>
        </button>
        <span className="user-name">{userName}</span>
      </div>

      <button 
        className="sidebar-toggle-btn" 
        onClick={toggleSidebar}
        aria-label="Toggle Sidebar"
      >
        <i className={isSidebarOpen ? "fas fa-times" : "fas fa-bars"}></i>
      </button>

      <div className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <img src={logo} alt="Pragyavani Solutions Logo" className="logo" />
        <ul>
          {hasViewPermission('Dashboard') && (
            <li>
              <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>
                <i className="fas fa-tachometer-alt"></i> Dashboard
              </Link>
            </li>
          )}
          {hasViewPermission('Customers') && (
            <li>
              <Link to="/customers" className={location.pathname === '/customers' ? 'active' : ''}>
                <i className="fas fa-users"></i> Customers
              </Link>
            </li>
          )}
          {hasViewPermission('ServiceVendor') && (
            <li>
              <Link to="/servicevendor" className={location.pathname === '/servicevendor' ? 'active' : ''}>
                <i className="fas fa-tools"></i> Service Vendor
              </Link>
            </li>
          )}
          {hasViewPermission('Quotation') && (
            <li>
              <Link to="/quotation" className={location.pathname === '/quotation' ? 'active' : ''}>
                <i className="fas fa-file-invoice"></i> Quotation
              </Link>
            </li>
          )}
          {hasViewPermission('Project') && (
            <li>
              <Link to="/project" className={location.pathname === '/project' ? 'active' : ''}>
                <i className="fas fa-project-diagram"></i> Project
              </Link>
            </li>
          )}
          {hasViewPermission('Sales') && (
            <li>
              <Link to="/sales" className={location.pathname === '/sales' ? 'active' : ''}>
                <i className="fas fa-chart-line"></i> Sales
              </Link>
            </li>
          )}
          {hasViewPermission('PaymentRequest') && (
            <li>
              <Link to="/Expense" className={location.pathname === '/Expense' ? 'active' : ''}>
                <i className="fas fa-money-check"></i> Payment Request
              </Link>
            </li>
          )}
          {hasViewPermission('Purchase') && (
            <li>
              <Link to="/purchase" className={location.pathname === '/purchase' ? 'active' : ''}>
                <i className="fas fa-shopping-cart"></i> Purchase
              </Link>
            </li>
          )}
          {hasViewPermission('SiteEngineer') && (
            <li>
              <Link to="/siteengineer" className={location.pathname === '/siteengineer' ? 'active' : ''}>
                <i className="fas fa-hard-hat"></i> Site Engineer
              </Link>
            </li>
          )}
         <li>
  <Link to="/invoice" className={location.pathname === '/invoice' ? 'active' : ''}>
    <i className="fas fa-file-invoice-dollar"></i> Invoice
  </Link>
</li>

          {hasViewPermission('CustomerPortal') && (
            <li>
              <Link to="/customerport" className={location.pathname === '/customerport' ? 'active' : ''}>
                <i className="fas fa-door-open"></i> Customer Portal
              </Link>
            </li>
          )}
          {hasViewPermission('Account') && (
            <li>
              <Link to="/account" className={location.pathname === '/account' ? 'active' : ''}>
                <i className="fas fa-book"></i> Account
              </Link>
            </li>
          )}
          {hasViewPermission('HR') && (
            <li>
              <Link to="/hr" className={location.pathname === '/hr' ? 'active' : ''}>
                <i className="fas fa-user-tie"></i> HR
              </Link>
            </li>
          )}
          {hasViewPermission('User') && (
            <li>
              <Link to="/user" className={location.pathname === '/user' ? 'active' : ''}>
                <i className="fas fa-user-cog"></i> User
              </Link>
            </li>
          )}
          <li>
            <Link to="/settings" className={location.pathname === '/settings' ? 'active' : ''}>
              <i className="fas fa-cog"></i> Settings
            </Link>
          </li>
          {hasViewPermission('WorkMonitoring') && (
            <li>
              <Link to="/work-monitoring" className={location.pathname === '/work-monitoring' ? 'active' : ''}>
                <i className="fas fa-tasks"></i> Work Monitoring
              </Link>
            </li>
          )}
          <li>
            <Link to="/performance" className={location.pathname === '/performance' ? 'active' : ''}>
              <i className="fas fa-chart-bar"></i> Performance Review
            </Link>
          </li>
        </ul>
      </div>
    </>
  );
};

export default Sidebar;