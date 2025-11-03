import React, { createContext, useState, useContext, useEffect } from 'react';
import Cookies from 'universal-cookie';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const cookies = new Cookies();
  const [user, setUser] = useState(() => {
    const savedUser = cookies.get('user');
    return savedUser || null;
  });
  
  const login = (userData) => {
    cookies.set('user', userData, { path: '/' });
    setUser(userData);
  };

  const logout = () => {
    cookies.remove('user', { path: '/' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);