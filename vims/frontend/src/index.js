import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/animations.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
window.addEventListener('error', (event) => {
  console.error('Global error captured:', event.error || event.message, event);
});
window.addEventListener('unhandledrejection', (event) => {

  console.error('Unhandled promise rejection:', event.reason, event);
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
