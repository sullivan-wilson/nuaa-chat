import { useState, useCallback } from 'react';

export const useErrorHandler = () => {
  const [errors, setErrors] = useState([]);

  const addError = useCallback((error, type = 'error') => {
    const errorObj = {
      id: Date.now() + Math.random(),
      message: typeof error === 'string' ? error : error.message || '发生了未知错误',
      type,
      timestamp: new Date()
    };
    
    setErrors(prev => [...prev, errorObj]);
    return errorObj.id;
  }, []);

  const removeError = useCallback((id) => {
    setErrors(prev => prev.filter(error => error.id !== id));
  }, []);

  const clearAllErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const addSuccess = useCallback((message) => {
    return addError(message, 'success');
  }, [addError]);

  const addWarning = useCallback((message) => {
    return addError(message, 'warning');
  }, [addError]);

  const addInfo = useCallback((message) => {
    return addError(message, 'info');
  }, [addError]);

  return {
    errors,
    addError,
    addSuccess,
    addWarning,
    addInfo,
    removeError,
    clearAllErrors
  };
};

export default useErrorHandler;