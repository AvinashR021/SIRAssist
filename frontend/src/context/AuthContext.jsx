import React, { createContext, useState, useEffect } from 'react';
import API from '../services/api';
import i18n from '../i18n';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('sirassist_token') || null);
  const [loading, setLoading] = useState(true);

  const applySavedLanguage = (userData) => {
    const language = userData?.preferred_language || localStorage.getItem('sirassist_language');
    if (language) {
      i18n.changeLanguage(language);
      localStorage.setItem('sirassist_language', language);
    }
  };

  useEffect(() => {
    if (token) {
      API.get('/auth/me')
        .then(res => {
          setUser(res.data);
          applySavedLanguage(res.data);
          setLoading(false);
        })
        .catch(() => {
          logout();
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email, password) => {
    const res = await API.post('/auth/login', { email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('sirassist_token', newToken);
    setToken(newToken);
    setUser(userData);
    applySavedLanguage(userData);
    return userData;
  };

  const register = async (formData) => {
    const res = await API.post('/auth/register', formData);
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('sirassist_token', newToken);
    setToken(newToken);
    setUser(userData);
    applySavedLanguage(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('sirassist_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
