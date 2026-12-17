import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authAPI } from '../api/auth.service';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export const useAuth = () => {
  const { user, isAuthenticated, setAuth, logout: storeLogout, updateUser } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const storedRole = localStorage.getItem('wacrm_role');

  // Get current user — use the correct endpoint based on role
  const { data: userData, isLoading } = useQuery({
    queryKey: ['user', storedRole],
    queryFn: async () => {
      if (storedRole === 'admin') {
        return authAPI.getAdminMe();
      }
      return authAPI.getMe(true);
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  // Update store when API returns user data (React Query v5 doesn't support onSuccess)
  useEffect(() => {
    if (!userData?.data) return;

    if (storedRole === 'admin') {
      // Admin endpoint returns { data: {...adminObject}, success }
      const adminRecord = userData.data?.data;
      if (adminRecord && typeof adminRecord === 'object') {
        console.log('🟣 API returned admin data, updating store:', adminRecord);
        updateUser({ name: adminRecord.name, email: adminRecord.email, id: adminRecord.id });
      }
    } else if (userData?.data?.success && userData?.data?.data) {
      console.log('🟣 API returned user data, updating store:', userData.data.data);
      updateUser(userData.data.data);
    }
  }, [userData, updateUser, storedRole]);
  
  // Merge userData with localStorage role if it exists
  const getUserWithRole = () => {
    const apiData = userData?.data?.data;

    // For admin: apiData is a single object (not an array)
    const apiUser = storedRole === 'admin'
      ? (typeof apiData === 'object' && !Array.isArray(apiData) ? apiData : null)
      : apiData;

    const storeUser = user;
    
    // Priority: API user data with role from localStorage if API doesn't provide it
    if (apiUser) {
      return {
        ...apiUser,
        role: apiUser.role || storedRole || storeUser?.role,
      };
    }
    
    // Fallback to store user
    if (storeUser) {
      return {
        ...storeUser,
        role: storeUser.role || storedRole,
      };
    }
    
    return null;
  };
  
  // Login mutation
  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: async (response) => {
      // response is the axios response; server JSON is at response.data
      if (response.data?.success && response.data?.token) {
        // Temporarily store token so getMe can authenticate
        localStorage.setItem('wacrm_token', response.data.token);

        try {
          // Fetch real user data from the server right after login
          const meResponse = await authAPI.getMe(true);
          // meResponse.data = server JSON { data: {...user}, success, addon }
          const actualUser = meResponse?.data?.data || null;
          setAuth(actualUser, response.data.token);
        } catch {
          // If getMe fails, still proceed with a minimal user object
          setAuth(response.data.user || null, response.data.token);
        }

        navigate('/dashboard');
      }
    },
  });
  
  // Signup mutation
  const signupMutation = useMutation({
    mutationFn: authAPI.signup,
    onSuccess: (data) => {
      if (data.success) {
        // Show success message, redirect to login
        navigate('/login');
      }
    },
  });
  
  // Logout
  const logout = () => {
    storeLogout();
    queryClient.clear();
    navigate('/login');
  };
  
  return {
    user: getUserWithRole(),
    isLoading,
    isAuthenticated,
    login: loginMutation.mutate,
    signup: signupMutation.mutate,
    logout,
    isLoggingIn: loginMutation.isPending,
    isSigningUp: signupMutation.isPending,
    loginError: loginMutation.error,
    signupError: signupMutation.error,
  };
};
