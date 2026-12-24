import api from './api';

export const courseService = {
  async listCourses(params = {}) {
    const res = await api.get('/courses', { params });
    return res.data.data;
  },
  async getCourse(courseId) {
    const res = await api.get(`/courses/${courseId}`);
    return res.data.data;
  },
  async getCourseLessons(courseId) {
    const res = await api.get(`/courses/${courseId}/lessons`);
    return res.data.data;
  },
  async enroll(courseId) {
    const res = await api.post(`/learner/courses/${courseId}/enroll`);
    return res.data.data;
  },
  async getEnrollments() {
    const res = await api.get('/learner/enrollments');
    return res.data.data.enrollments;
  },
  async startLesson(lessonId) {
    const res = await api.post(`/learner/lessons/${lessonId}/start`);
    return res.data.data;
  },
  async completeLesson(lessonId, timeSpentMinutes = 0) {
    const res = await api.post(`/learner/lessons/${lessonId}/complete`, {
      time_spent_minutes: timeSpentMinutes,
    });
    return res.data.data;
  },
};
