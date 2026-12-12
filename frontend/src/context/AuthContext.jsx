
import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = async () => {
    const token = localStorage.getItem('circleback_token');

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const me = await apiRequest('/auth/me');

      if (!me || !me._id || !me.role) {
        throw new Error('Invalid user response from server');
      }

      setUser(me);
    } catch (error) {
      localStorage.removeItem('circleback_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    if (!data?.token || !data?.user?._id || !data?.user?.role) {
      throw new Error('Invalid login response from server');
    }

    localStorage.setItem('circleback_token', data.token);
    setUser(data.user);

    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
    });

    if (!data?.token || !data?.user?._id || !data?.user?.role) {
      throw new Error('Invalid registration response from server');
    }

    localStorage.setItem('circleback_token', data.token);
    setUser(data.user);

    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('circleback_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
