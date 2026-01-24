
import React, { useState, useEffect } from 'react';

const ErrorNotification = ({ error, onClose, duration = 5000, type = 'error' }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose && onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  if (!isVisible || !error) return null;

  const getIcon = () => {
    return '';
  };

  const handleClose = () => {
    setIsVisible(false);
    onClose && onClose();
  };

  return (
    <div className={`error-notification ${type}`}>
      <div className="notification-content">
        <span className="notification-message">
          {typeof error === 'string' ? error : error.message || '发生了未知错误'}
        </span>
        <button className="notification-close" onClick={handleClose}>
          ×
        </button>
      </div>
    </div>
  );
};

export default ErrorNotification;