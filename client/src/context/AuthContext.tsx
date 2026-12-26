import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User, onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { notify } from '../lib/prefs';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  /** True on load when this browser was signed in last time, so the app can skip the landing page. */
  returning: boolean;
  /** Resolves to true once the user is signed in. */
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const SIGNED_IN_KEY = 'mockflow_signed_in';

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  loading: true,
  returning: false,
  loginWithGoogle: async () => false,
  logout: async () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [returning] = useState(() => localStorage.getItem(SIGNED_IN_KEY) === '1' || localStorage.getItem('mockflow_token') !== null);

  useEffect(() => {
    // Firebase keeps the session itself, so the raw token no longer needs to be stored here.
    localStorage.removeItem('mockflow_token');

    // Tokens last an hour. This listener also runs when Firebase renews one.
    return onIdTokenChanged(auth, async currentUser => {
      const nextToken = currentUser ? await currentUser.getIdToken() : null;
      setUser(currentUser);
      setToken(nextToken);
      if (currentUser) localStorage.setItem(SIGNED_IN_KEY, '1');
      else localStorage.removeItem(SIGNED_IN_KEY);
      setLoading(false);
    });
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/popup-blocked') notify.error('Your browser blocked the sign-in window. Allow pop-ups for this site and try again.');
      else if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(code)) notify.error('Google sign-in didn’t go through. Try again.');
      return false;
    }
  }, []);

  const logout = useCallback(() => signOut(auth), []);

  const value = useMemo(() => ({ user, token, loading, returning, loginWithGoogle, logout }), [user, token, loading, returning, loginWithGoogle, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
