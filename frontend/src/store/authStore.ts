import { create } from 'zustand';

interface User {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: string;
  plan?: any;
  contact?: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  
  // Actions
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

// Helper to get user from localStorage
const getUserFromStorage = (): User | null => {
  try {
    const stored = localStorage.getItem('wacrm_user');
    if (stored) {
      const parsed = JSON.parse(stored);
      console.log('🔵 Loading user from localStorage:', parsed);
      return parsed;
    }
    console.log('⚠️ No user in localStorage');
    return null;
  } catch (e) {
    console.error('❌ Error reading user from localStorage:', e);
    return null;
  }
};

const initialUser = getUserFromStorage();
console.log('🟢 Initial user state:', initialUser);

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser, // Initialize from localStorage
  token: localStorage.getItem('wacrm_token'),
  isAuthenticated: !!localStorage.getItem('wacrm_token'),
  
  setAuth: (user, token) => {
    localStorage.setItem('wacrm_token', token);
    localStorage.setItem('wacrm_user', JSON.stringify(user)); // Store user data
    set({ user, token, isAuthenticated: true });
  },
  
  logout: () => {
    localStorage.removeItem('wacrm_token');
    localStorage.removeItem('wacrm_role');
    localStorage.removeItem('wacrm_user'); // Clear user data
    set({ user: null, token: null, isAuthenticated: false });
  },
  
  updateUser: (userData) => {
    set((state) => {
      if (!state.user) return state;
      
      const updatedUser = { ...state.user, ...userData };
      localStorage.setItem('wacrm_user', JSON.stringify(updatedUser)); // Persist to localStorage
      return { user: updatedUser };
    });
  },
}));
