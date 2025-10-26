/**
 * Auth Provider Component
 * Provides authentication context to the entire application
 */

'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { IUser } from '@/types/user.types';

// Auth context interface
interface AuthContextType {
  user: IUser | null;
  token: string | null;
  login: (token: string, user: IUser) => void;
  logout: () => void;
  isLoading: boolean;
}

// Create auth context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Local storage key for token
const TOKEN_KEY = 'auth_token';

/**
 * Auth Provider Component
 * Wraps the app and provides auth state
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load token and verify on mount
  useEffect(() => {
    const loadAuth = async () => {
      try {
        // Get token from localStorage
        const storedToken = localStorage.getItem(TOKEN_KEY);

        if (!storedToken) {
          setIsLoading(false);
          return;
        }

        // Verify token with API
        const response = await fetch('/api/auth/verify', {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setToken(storedToken);
            setUser(data.user);
          } else {
            // Invalid token, clear it
            localStorage.removeItem(TOKEN_KEY);
          }
        } else {
          // Token verification failed, clear it
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch (error) {
        console.error('Error loading auth:', error);
        localStorage.removeItem(TOKEN_KEY);
      } finally {
        setIsLoading(false);
      }
    };

    loadAuth();
  }, []);

  // Login function
  const login = (newToken: string, newUser: IUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use auth context
 * Must be used within AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  
  return context;
}

