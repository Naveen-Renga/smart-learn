import React from 'react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/public/LandingPage';
import NotFoundPage from './pages/public/NotFoundPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import OnboardingPage from './pages/learner/OnboardingPage';
import LearnerDashboard from './pages/learner/LearnerDashboard';
import ProfilePage from './pages/learner/ProfilePage';
import CareerGoalsPage from './pages/learner/CareerGoalsPage';
import MySkillsPage from './pages/learner/MySkillsPage';
import SkillGapPage from './pages/learner/SkillGapPage';
import RecommendationsPage from './pages/learner/RecommendationsPage';
import CoursesPage from './pages/learner/CoursesPage';
import CourseDetailPage from './pages/learner/CourseDetailPage';
import LessonPlayerPage from './pages/learner/LessonPlayerPage';
import AssessmentsPage from './pages/learner/AssessmentsPage';
import AssessmentTakePage from './pages/learner/AssessmentTakePage';
import ProgressPage from './pages/learner/ProgressPage';
import ReportsPage from './pages/learner/ReportsPage';
import SettingsPage from './pages/learner/SettingsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLearnersPage from './pages/admin/AdminLearnersPage';
import AdminRolesPage from './pages/admin/AdminRolesPage';
import AdminSkillsPage from './pages/admin/AdminSkillsPage';
import AdminCoursesPage from './pages/admin/AdminCoursesPage';
import AdminAssessmentsPage from './pages/admin/AdminAssessmentsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Learner Routes */}
      <Route path="/onboarding" element={<ProtectedRoute role="learner"><OnboardingPage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute role="learner"><LearnerDashboard /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute role="learner"><ProfilePage /></ProtectedRoute>} />
      <Route path="/career-goals" element={<ProtectedRoute role="learner"><CareerGoalsPage /></ProtectedRoute>} />
      <Route path="/skills" element={<ProtectedRoute role="learner"><MySkillsPage /></ProtectedRoute>} />
      <Route path="/skill-gap" element={<ProtectedRoute role="learner"><SkillGapPage /></ProtectedRoute>} />
      <Route path="/recommendations" element={<ProtectedRoute role="learner"><RecommendationsPage /></ProtectedRoute>} />
      <Route path="/courses" element={<ProtectedRoute role="learner"><CoursesPage /></ProtectedRoute>} />
      <Route path="/courses/:courseId" element={<ProtectedRoute role="learner"><CourseDetailPage /></ProtectedRoute>} />
      <Route path="/courses/:courseId/lessons/:lessonId" element={<ProtectedRoute role="learner"><LessonPlayerPage /></ProtectedRoute>} />
      <Route path="/assessments" element={<ProtectedRoute role="learner"><AssessmentsPage /></ProtectedRoute>} />
      <Route path="/assessments/:assessmentId" element={<ProtectedRoute role="learner"><AssessmentTakePage /></ProtectedRoute>} />
      <Route path="/assessments/:assessmentId/results" element={<ProtectedRoute role="learner"><AssessmentTakePage /></ProtectedRoute>} />
      <Route path="/progress" element={<ProtectedRoute role="learner"><ProgressPage /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute role="learner"><ReportsPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute role="learner"><SettingsPage /></ProtectedRoute>} />

      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/learners" element={<ProtectedRoute role="admin"><AdminLearnersPage /></ProtectedRoute>} />
      <Route path="/admin/roles" element={<ProtectedRoute role="admin"><AdminRolesPage /></ProtectedRoute>} />
      <Route path="/admin/skills" element={<ProtectedRoute role="admin"><AdminSkillsPage /></ProtectedRoute>} />
      <Route path="/admin/courses" element={<ProtectedRoute role="admin"><AdminCoursesPage /></ProtectedRoute>} />
      <Route path="/admin/assessments" element={<ProtectedRoute role="admin"><AdminAssessmentsPage /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute role="admin"><AdminReportsPage /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute role="admin"><SettingsPage /></ProtectedRoute>} />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
