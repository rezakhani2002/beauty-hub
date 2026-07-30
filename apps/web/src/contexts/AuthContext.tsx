'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import { UserRole } from '@beautyhub/shared';
import { apiClient } from '@/lib/api-client';

interface User {
  id: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  tenantId: string | null;
  tenant?: {
    isVerified: boolean;
  };
  specialistProfile?: {
    id: string;
  };
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, user: User) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      // In a real app, we might decode the JWT or fetch the profile.
      // For MVP, we will fetch the /auth/me endpoint to re-hydrate the user state.
      apiClient.get('/auth/me')
        .then((res) => {
          if (res.data.success) {
            setUser(res.data.data);
          } else {
            Cookies.remove('accessToken');
            Cookies.remove('refreshToken');
          }
        })
        .catch(() => {
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = (accessToken: string, refreshToken: string, userData: User) => {
    const isSecure = window.location.protocol === 'https:';
    Cookies.set('accessToken', accessToken, { secure: isSecure, sameSite: 'strict' });
    Cookies.set('refreshToken', refreshToken, { secure: isSecure, sameSite: 'strict' });
    setUser(userData);
  };

  const logout = () => {
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    setUser(null);
    window.location.href = '/login';
  };

  const updateUser = (userData: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...userData } as User : null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
