import api from './api';

export const learnerService = {
  async getPublicStats() {
    const res = await api.get('/public/stats');
    return res.data.data;
  },
  async getRoles() {
    const res = await api.get('/roles');
    return res.data.data.roles;
  },
  async getRoleById(id) {
    const res = await api.get(`/roles/${id}`);
    return res.data.data;
  },
  async getAllSkills(params = {}) {
    const res = await api.get('/skills', { params });
    return res.data.data;
  },
  async getProfile() {
    const res = await api.get('/learner/profile');
    return res.data.data;
  },
  async updateProfile(payload) {
    const res = await api.put('/learner/profile', payload);
    return res.data.data;
  },
  async getDashboard() {
    const res = await api.get('/learner/dashboard');
    return res.data.data;
  },
  async getMySkills() {
    const res = await api.get('/learner/skills');
    return res.data.data.skills;
  },
  async addSkill(payload) {
    const res = await api.post('/learner/skills', payload);
    return res.data.data;
  },
  async updateSkill(id, payload) {
    const res = await api.put(`/learner/skills/${id}`, payload);
    return res.data.data;
  },
  async deleteSkill(id) {
    const res = await api.delete(`/learner/skills/${id}`);
    return res.data.data;
  },
  async getSkillGap() {
    const res = await api.get('/learner/skill-gap');
    return res.data.data;
  },
  async getProgress() {
    const res = await api.get('/learner/progress');
    return res.data.data;
  },
  async getRecommendations(params = {}) {
    const res = await api.get('/learner/recommendations', { params });
    return res.data.data;
  },
};
