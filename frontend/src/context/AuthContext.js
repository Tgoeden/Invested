import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const storedIsAdmin = localStorage.getItem('isAdmin') === 'true';
    if (token) {
      if (storedIsAdmin) {
        // Admin user - don't fetch /auth/me
        setUser({ name: 'InVested Partners', role: 'admin' });
        setIsAdmin(true);
        setLoading(false);
      } else {
        fetchUser();
      }
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
      setIsAdmin(false);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    const { token: newToken, salesperson } = response.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(salesperson);
    setIsAdmin(false);
    return salesperson;
  };

  const register = async (data) => {
    const response = await axios.post(`${API_URL}/auth/register`, data);
    const { token: newToken, salesperson } = response.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(salesperson);
    setIsAdmin(false);
    return salesperson;
  };

  const adminLogin = async (username, pin) => {
    const response = await axios.post(`${API_URL}/admin/login`, { username, pin });
    const { token: newToken } = response.data;
    localStorage.setItem('token', newToken);
    localStorage.setItem('isAdmin', 'true');
    setToken(newToken);
    setUser({ name: 'InVested Partners', role: 'admin' });
    setIsAdmin(true);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdmin');
    setToken(null);
    setUser(null);
    setIsAdmin(false);
  };

  const value = {
    user,
    token,
    loading,
    isAdmin,
    login,
    register,
    adminLogin,
    logout,
    refreshUser: fetchUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
