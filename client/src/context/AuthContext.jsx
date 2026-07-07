import { createContext, useContext, useState, useEffect } from 'react';
import { getMe } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('cafe_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verify = async () => {
      const savedToken = localStorage.getItem('cafe_token');
      if (savedToken) {
        try {
          const res = await getMe();
          setUser(res.data.user);
          setToken(savedToken);
        } catch {
          localStorage.removeItem('cafe_token');
          localStorage.removeItem('cafe_user');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    verify();
  }, []);

  const loginUser = (token, userData) => {
    localStorage.setItem('cafe_token', token);
    localStorage.setItem('cafe_user', JSON.stringify(userData));
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('cafe_token');
    localStorage.removeItem('cafe_user');
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';
  const isAuthenticated = !!token && !!user;

  return (
    <AuthContext.Provider value={{ user, token, loading, isAdmin, isAuthenticated, loginUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
