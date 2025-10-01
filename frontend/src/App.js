import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Customers from './components/Customers';
import CustomerForm from './components/CustomerForm';
import Servicevendor from './components/Servicevendor';

import Materialvendorform from './components/Materialvendorform';
import Quotation from './components/Quotation';
import QuotationForm from './components/QuotationForm';
import Project from './components/Project';
import ProjectForm from './components/ProjectForm';
import Invoice from './components/Invoice';
import Account from './components/Account';
import Admin from './components/Admin';
import Login from './components/Login';
import './App.css';
import Userform from './components/Userform';
import Raiserequest from './components/Raiserequest';
import Expense from './components/Expense';
import Sales from './components/Sales';
import PreSaleData from './components/PreSalesData';

import SiteEngineer from './components/SiteEngineer'; 
import CreateTask from './components/CreateTask';
import ViewTask from './components/ViewTask';

import Settings from './components/Settings';
import HR from './components/HR';
import Performance from './components/Performance';
import ReviewTaskForm from './components/ReviewTaskForm';
import SiteEngineerForm from './components/SiteEngineerForm';

import PurchaseForm from './components/PurchaseForm';
import Purchase from './components/Purchase';
import PerformanceScores from './components/PerformanceScore';
import { Attendance } from './components/Attendance';
import InvoiceForm from './components/InvoiceForm';








function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(
    localStorage.getItem('isAuthenticated') === 'true'
  );

  useEffect(() => {
    const resetInactivityTimer = () => {
      localStorage.setItem('lastActivity', Date.now().toString());
    };

    const checkInactivity = () => {
      const lastActivity = localStorage.getItem('lastActivity');
      if (!lastActivity) return;

      const timeSinceLastActivity = Date.now() - parseInt(lastActivity, 10);
      const inactivityLimit = 30 * 60 * 1000;

      if (timeSinceLastActivity >= inactivityLimit && isAuthenticated) {
        handleLogout();
      }
    };

    const handleActivity = () => {
      resetInactivityTimer();
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('keypress', handleActivity);

    if (isAuthenticated) {
      resetInactivityTimer();
    }

    const inactivityCheckInterval = setInterval(checkInactivity, 60 * 1000);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      clearInterval(inactivityCheckInterval);
    };
  }, [isAuthenticated]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem('isAuthenticated', 'true');
    localStorage.setItem('lastActivity', Date.now().toString());
    navigate('/dashboard'); 
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('employeeData');
    localStorage.removeItem('lastActivity');
    navigate('/login');
  };

  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />;
    }
    return children;
  };

  // Check if the current route is the login page
  const isLoginPage = location.pathname === '/login';

  return (
    <div className="app">
      {/* Only render Sidebar if not on the login page and user is authenticated */}
      {!isLoginPage && isAuthenticated && <Sidebar handleLogout={handleLogout} />}
      <div className="main-content">
        {/* Only render header if not on the login page and user is authenticated */}
        {!isLoginPage && isAuthenticated && <div className="header">Pragyavani Solutions</div>}
        <div className="content">
          <Routes>
            <Route
              path="/"
              element={<Navigate to="/login" replace />}
            />
            <Route
              path="/login"
              element={<Login setIsAuthenticated={handleLogin} />}
            />
              
              <Route
              path="/Invoiceform"
              element={<ProtectedRoute><InvoiceForm /></ProtectedRoute>}
            />
            
            
            <Route
              path="/dashboard"
              element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
            />
               <Route
              path="/scores"
              element={<ProtectedRoute><PerformanceScores/></ProtectedRoute>}
            />
             <Route
              path="/attend"
              element={<ProtectedRoute><Attendance/></ProtectedRoute>}
            />
             
            
            <Route
              path="/Raiserequest"
              element={<ProtectedRoute><Raiserequest/></ProtectedRoute>}
            />
            <Route
              path="/Userform"
              element={<ProtectedRoute><Userform /></ProtectedRoute>}
            />

<Route
              path="/purchase"
              element={<ProtectedRoute><Purchase /></ProtectedRoute>}
            />
             <Route
              path="/purchaseform"
              element={<ProtectedRoute><PurchaseForm /></ProtectedRoute>}
            />
             

            
            <Route
              path="/customers"
              element={<ProtectedRoute><Customers /></ProtectedRoute>}
            />
            <Route
              path="/customerform"
              element={<ProtectedRoute><CustomerForm /></ProtectedRoute>}
            />
             <Route
              path="/presalesdata"
              element={<ProtectedRoute><PreSaleData /></ProtectedRoute>}
            />


<Route path="/siteengineer" element={<ProtectedRoute><SiteEngineer /></ProtectedRoute>} />







            <Route
              path="/servicevendor"
              element={<ProtectedRoute><Servicevendor /></ProtectedRoute>}
            />

            <Route
              path="/vendorform"
              element={<ProtectedRoute><Materialvendorform /></ProtectedRoute>}
            />
            <Route
              path="/quotation"
              element={<ProtectedRoute><Quotation /></ProtectedRoute>}
            />
            <Route
              path="/quotationform"
              element={<ProtectedRoute><QuotationForm /></ProtectedRoute>}
            />
            <Route
              path="/project"
              element={<ProtectedRoute><Project /></ProtectedRoute>}
            />
            <Route
              path="/projectform"
              element={<ProtectedRoute><ProjectForm /></ProtectedRoute>}
            />
            <Route
              path="/invoice"
              element={<ProtectedRoute><Invoice /></ProtectedRoute>}
            />
            <Route
              path="/Expense"
              element={<ProtectedRoute><Expense/></ProtectedRoute>}
            />

            <Route
              path="/sales"
              element={<ProtectedRoute> <Sales /> </ProtectedRoute>}
            />

<Route
              path="/Account"
              element={<ProtectedRoute> <Account /> </ProtectedRoute>}
            />

<Route
              path="/createtask"
              element={<ProtectedRoute><CreateTask /></ProtectedRoute>}
            />
            <Route
              path="/viewtask"
              element={<ProtectedRoute><ViewTask /></ProtectedRoute>}
            />
           
            <Route
              path="/settings"
              element={<ProtectedRoute><Settings /></ProtectedRoute>}
            />
            <Route
              path="/hr"
              element={<ProtectedRoute><HR /></ProtectedRoute>}
            />
               <Route
              path="/performance"
              element={<ProtectedRoute><Performance/></ProtectedRoute>}
            />
             <Route
              path="/reviewtaskform"
              element={<ProtectedRoute><ReviewTaskForm/></ProtectedRoute>}
            />
          
            <Route path="/performance-review" element={<Performance />} />
            <Route path="/review-task-form" element={<ReviewTaskForm />} />
            {/* Add other routes as needed */}
         
            <Route path="/" element={<SiteEngineer />} />
            <Route path="/" element={<SiteEngineer />} />
            <Route path="/form" element={<SiteEngineerForm />} />
            

            <Route
              path="/user"
              element={<ProtectedRoute><Admin /></ProtectedRoute>}
            />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default function AppWrapper() {
  return (
    <Router>
      <App />
    </Router>
  );
}