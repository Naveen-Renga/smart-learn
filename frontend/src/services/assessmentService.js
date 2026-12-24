import api from './api';

export const assessmentService = {
  async listAssessments() {
    const res = await api.get('/assessments');
    return res.data.data.assessments;
  },
  async getAssessment(assessmentId) {
    const res = await api.get(`/assessments/${assessmentId}`);
    return res.data.data;
  },
  async submitAssessment(assessmentId, answers) {
    const res = await api.post(`/assessments/${assessmentId}/submit`, { answers });
    return res.data.data;
  },
  async getHistory() {
    const res = await api.get('/learner/assessment-history');
    return res.data.data.attempts;
  },
};
