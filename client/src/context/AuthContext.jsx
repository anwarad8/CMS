import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { tokenStorage } from '../utils/tokenStorage';

const AuthContext = createContext(null);

/**
 * Provides authentication state (`user`, `token`, `loading`, `isAuthenticated`)
 * and actions (`login`, `register`, `logout`) to the entire application.
 *
 * Uses `authApi` exclusively so switching between mock and real backends
 * never requires modifying context or UI code.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => tokenStorage.getToken());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getToken()));

  // Restore user session on initial app load if a token is already stored
  useEffect(() => {
    const storedToken = tokenStorage.getToken();
    if (!storedToken) {
      return;
    }

    let cancelled = false;

    async function restoreSession() {
      try {
        const data = await authApi.getCurrentUser();
        if (!cancelled && data?.user) {
          setToken(storedToken);
          setUser(data.user);
        }
      } catch {
        // Token is invalid, expired, or server unreachable; clear stale session
        if (!cancelled) {
          tokenStorage.clearToken();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for 401 session-expiry events dispatched by the API layer
  useEffect(() => {
    function handleUnauthorized() {
      tokenStorage.clearToken();
      setToken(null);
      setUser((prevUser) => {
        if (prevUser) {
          toast.error('Your session has expired. Please log in again.');
        }
        return null;
      });
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    if (!data?.token || !data?.user) {
      throw new Error('Invalid authentication response received.');
    }

    tokenStorage.setToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    if (!data?.token || !data?.user) {
      throw new Error('Invalid registration response received.');
    }

    tokenStorage.setToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clearToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
