import { client } from './client';

export interface LoginData {
  email: string;
  password: string;
}

export interface SignupData {
  email: string;
  name: string;
  password: string;
  mobile_with_country_code: string;
  acceptPolicy: boolean;
}

export interface AdminSignupData {
  email: string;
  name: string;
  password: string;
}

export const authAPI = {
  // User Login
  login: (data: LoginData) => 
    client.post('/api/user/login', data),
  
  // Admin Login
  adminLogin: (data: LoginData) =>
    client.post('/api/admin/login', data),
  
  // Check if admin exists
  checkAdminExists: () =>
    client.get('/api/admin/check_exists'),
  
  // Admin Signup (for first admin)
  adminSignup: (data: AdminSignupData) =>
    client.post('/api/admin/signup', data),
  
  // Signup
  signup: (data: SignupData) =>
    client.post('/api/user/signup', data),
  
  // Get current user
  getMe: (userOnly?: boolean) =>
    client.get('/api/user/get_me', { params: { userOnly } }),
  
  // Get current admin info
  getAdminMe: () =>
    client.get('/api/admin/get_admin'),
  
  // Google OAuth login
  googleLogin: (token: string) =>
    client.post('/api/user/login_with_google', { token }),
  
  // Facebook OAuth login
  facebookLogin: (token: string, userId: string, email: string, name: string) =>
    client.post('/api/user/login_with_facebook', { token, userId, email, name }),

  // Send password recovery email
  sendRecovery: (email: string) =>
    client.post('/api/user/send_resovery', { email }),

  // Set new password using recovery token (token passed as Bearer in Authorization)
  modifyPassword: (pass: string, token: string) =>
    client.get('/api/user/modify_password', {
      params: { pass },
      headers: { Authorization: `Bearer ${token}` },
    }),
};
