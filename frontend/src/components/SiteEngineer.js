// SiteEngineer.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

const SiteEngineer = () => {
  const navigate = useNavigate();

  return (
    <div>
      <h2>Welcome, Site Engineer</h2>
      <button onClick={() => navigate('/form')}>Go to Project Form</button>
    </div>
  );
};

export default SiteEngineer;