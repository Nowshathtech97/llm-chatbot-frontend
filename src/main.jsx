import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App.jsx';

import './styles/variables.css';
import './styles/global.css';
import './styles/auth.css';
import './styles/onboarding.css';
import './styles/dashboard.css';
import './styles/home.css';
import './styles/chat.css';
import './styles/transactions.css';
import './styles/analytics.css';
import './styles/phase5.css';
import './styles/responsive.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
