import React from 'react';
import './LoadingSpinner.css';

export default function LoadingSpinner({ message = '', fullPage = false }) {
  if (fullPage) {
    return (
      <div className="loading-fullpage">
        <div className="loading-inner">
          <div className="spinner"></div>
          {message && <p className="loading-message">{message}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="loading-center">
      <div className="spinner"></div>
      {message && <p className="loading-message">{message}</p>}
    </div>
  );
}
