import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/formatters';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('recipe_token') || '');
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('recipe_token')));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }

    let isActive = true;

    const loadProfile = async () => {
      try {
        const res = await authService.getMe();
        if (isActive) {
          setUser(res.data.user);
        }
      } catch {
        if (isActive) {
          localStorage.removeItem('recipe_token');
          setToken('');
          setUser(null);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isActive = false;
    };
  }, [token]);

  const login = useCallback(async (credentials) => {
    try {
      const res = await authService.login(credentials);
      const { token: newToken, user: loggedUser } = res.data;
      localStorage.setItem('recipe_token', newToken);
      setToken(newToken);
      setUser(loggedUser);
      return { success: true, user: loggedUser };
    } catch (err) {
      return { success: false, message: extractErrorMessage(err) };
    }
  }, []);

  const register = useCallback(async (payload) => {
    try {
      const res = await authService.register(payload);
      const { token: newToken, user: newUser } = res.data;
      localStorage.setItem('recipe_token', newToken);
      setToken(newToken);
      setUser(newUser);
      return { success: true, user: newUser };
    } catch (err) {
      return { success: false, message: extractErrorMessage(err) };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('recipe_token');
    setToken('');
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
