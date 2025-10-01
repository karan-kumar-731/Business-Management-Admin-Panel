import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../css/Login.css';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const Login = ({ setIsAuthenticated }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [animateError, setAnimateError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (error) {
      setAnimateError(true);
      const timer = setTimeout(() => setAnimateError(false), 500);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const validateEmail = (email) => {
    const startsWithLowercase = /^[a-z]/.test(email);
    return startsWithLowercase;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateEmail(email)) {
      setError('Email must start with a lowercase letter');
      return;
    }

    try {
      const response = await axios.post(
        '      http://localhost:8005/employee/login',
        { email, password },
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (response.data && response.status === 200) {
        setIsAuthenticated(true);
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('employeeData', JSON.stringify(response.data.data));
        localStorage.setItem('accessAllowed', JSON.stringify(response.data.data.accessAllowed || {}));
        localStorage.setItem('userEmail', email);
        navigate('/dashboard');
      } else {
        setError('Login failed: Unexpected response');
      }
    } catch (error) {
      console.error('Login Error:', error.response ? error.response.data : error.message);
      setError(error.response?.data?.message || 'Invalid email or password');
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2>Login to Pragyavani Solutions</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
              className="input-field"
            />
          </div>
          <div className="form-group">
            <label>Password:</label>
            <div className="password-container">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="input-field"
              />
              <span
                onClick={togglePasswordVisibility}
                className="password-toggle-icon"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>
          {error && (
            <p className={`error ${animateError ? 'shake' : ''}`}>{error}</p>
          )}
          <button type="submit" className="login-btn">Login</button>
        </form>
      </div>
      <div className="floating-circle circle-1"></div>
      <div className="floating-circle circle-2"></div>
      <div className="floating-circle circle-3"></div>
    </div>
  );
};

export default Login;