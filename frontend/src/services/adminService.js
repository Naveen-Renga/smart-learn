import api from './api';

export const adminService = {
  async getDashboard() {
    const res = await api.get('/admin/dashboard');
    return res.data.data;
  },
  async listLearners(search = '') {
    const res = await api.get('/admin/learners', { params: search ? { search } : {} });
    return res.data.data.learners;
  },
  async getLearner(id) {
    const res = await api.get(`/admin/learners/${id}`);
    return res.data.data;
  },
  async verifySkill(learnerSkillId, decision, note = '') {
    const res = await api.post(`/admin/skills/${learnerSkillId}/verify`, { decision, note });
    return res.data.data;
  },
  async createRole(payload) {
    const res = await api.post('/admin/roles', payload);
    return res.data.data;
  },
  async updateRole(id, payload) {
    const res = await api.put(`/admin/roles/${id}`, payload);
    return res.data.data;
  },
  async deleteRole(id) {
    const res = await api.delete(`/admin/roles/${id}`);
    return res.data;
  },
  async createSkill(payload) {
    const res = await api.post('/admin/skills', payload);
    return res.data.data;
  },
  async deleteSkill(id) {
    const res = await api.delete(`/admin/skills/${id}`);
    return res.data;
  },
  async createCourse(payload) {
    const res = await api.post('/admin/courses', payload);
    return res.data.data;
  },
  async updateCourse(id, payload) {
    const res = await api.put(`/admin/courses/${id}`, payload);
    return res.data.data;
  },
  async deleteCourse(id) {
    const res = await api.delete(`/admin/courses/${id}`);
    return res.data;
  },
  async addLesson(courseId, payload) {
    const res = await api.post(`/admin/courses/${courseId}/lessons`, payload);
    return res.data.data;
  },
  async listAssessments() {
    const res = await api.get('/admin/assessments');
    return res.data.data.assessments;
  },
  async upsertAssessment(payload) {
    const res = await api.post('/admin/assessments', payload);
    return res.data.data;
  },
  async addQuestion(assessmentId, payload) {
    const res = await api.post(`/admin/assessments/${assessmentId}/questions`, payload);
    return res.data.data;
  },
  async deleteQuestion(assessmentId, questionId) {
    const res = await api.delete(`/admin/assessments/${assessmentId}/questions/${questionId}`);
    return res.data;
  },
};
