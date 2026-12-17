import { client } from './client';

export interface ProfileData {
  id: number;
  name: string;
  email: string;
  phone?: string;
  mobile_with_country_code?: string;
  timezone?: string;
  country?: string;
  avatar?: string;
  role: string;
  created_at?: string;
}

export interface UpdateProfileData {
  name?: string;
  email?: string;
  phone?: string;
  timezone?: string;
  mobile_with_country_code?: string;
  newPassword?: string;
}

export interface AgentProfileData {
  agent_name?: string;
  agent_email?: string;
  agent_phone?: string;
  agent_avatar?: string;
}

export const profileAPI = {
  fetchProfile: () =>
    client.get('/api/user/get_me?userOnly=true'),

  updateProfile: (data: UpdateProfileData) =>
    client.post('/api/user/update_profile', data),

  updateAgentProfile: (data: AgentProfileData) =>
    client.post('/api/user/update_agent_profile', data),
};
