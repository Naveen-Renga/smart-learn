import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Target,
  Compass,
  ClipboardCheck,
  FileBarChart2,
  ShieldCheck,
  BookOpen,
  Layers,
  Sun,
  Moon,
  CheckCircle2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { learnerService } from '../../services/learnerService';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    learnerService.getPublicStats().then(setStats).catch(() => {});
    learnerService.getRoles().then(setRoles).catch(() => {});
  }, []);

  const ctaPath = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/register';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/"><BrandLogo /></Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#careers" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Explore Careers</a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">How It Works</a>
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Features</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link to={ctaPath} className="btn-primary py-2">
                Open Workspace <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2">Sign in</Link>
                <Link to="/register" className="btn-primary py-2 hidden sm:inline-flex">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/80 via-transparent to-transparent dark:from-indigo-950/50 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" /> Personalized Career-Ready LMS Prototype
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white">
                Close your{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 bg-clip-text text-transparent">
                  skill gaps
                </span>{' '}
                with verified learning progress.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                SmartLearn compares the skills you already have against your target career role, pinpoints exactly what is missing, recommends focused courses, and verifies mastery through real backend-graded assessments.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={ctaPath} className="btn-primary px-6 py-3 text-base shadow-soft">
                  {user ? 'Go to Dashboard' : 'Get Started Free'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#careers" className="btn-secondary px-6 py-3 text-base">
                  Explore 10 Career Roles
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Verified Assessments (70%+)</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Rule-Based Recommendations</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Downloadable PDF Reports</span>
              </div>
            </div>

            {/* Hero Preview Card */}
            <div className="lg:col-span-5">
              <div className="card p-6 shadow-soft border-indigo-200/70 dark:border-indigo-900/60 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Example Skill Gap Snapshot</p>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">Target: Data Analyst</h3>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-sm font-bold">
                    50% Ready
                  </div>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500" />
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {['Python', 'SQL', 'Excel', 'Pandas'].map((s) => (
                    <div key={s} className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/60 font-medium text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {s}
                    </div>
                  ))}
                  {['Statistics', 'NumPy', 'Power BI', 'Data Visualization'].map((s) => (
                    <div key={s} className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/60 font-medium text-rose-800 dark:text-rose-300">
                      <Target className="w-3.5 h-3.5 shrink-0" /> {s}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Illustrative example — live learner progress requires assessment pass or trainer verification.
                </p>
              </div>
            </div>
          </div>

          {/* Live Platform Counts from Backend JSON */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Career Roles', value: stats?.career_roles ?? '—', icon: Target },
              { label: 'Canonical Skills', value: stats?.skills ?? '—', icon: Layers },
              { label: 'Structured Courses', value: stats?.courses ?? '—', icon: BookOpen },
              { label: 'Interactive Lessons', value: stats?.lessons ?? '—', icon: TrendingUp },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="card p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-white dark:bg-slate-900/60 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">How SmartLearn Works</p>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">From skill inventory to career readiness</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Select Your Goal', desc: 'Pick one of 10 preloaded technology career roles with clear required skills.' },
              { step: '02', title: 'Map Existing Skills', desc: 'Add what you already know with Beginner, Intermediate, or Advanced levels.' },
              { step: '03', title: 'Learn Missing Skills', desc: 'Follow rule-based course recommendations with code examples and practice tasks.' },
              { step: '04', title: 'Verify & Report', desc: 'Pass 70%+ assessments or earn trainer verification, then export PDF reports.' },
            ].map((item) => (
              <div key={item.step} className="card p-6 relative">
                <span className="text-3xl font-black text-indigo-100 dark:text-indigo-950/90 absolute top-4 right-5">
                  {item.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Explore 10 Career Roles */}
      <section id="careers" className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Career Paths</p>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-1.5">Explore Preloaded Career Roles</h2>
            </div>
            <Link to={ctaPath} className="btn-secondary self-start sm:self-auto">
              Choose Your Role <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {roles.map((role) => (
              <div key={role.id} className="card p-5 flex flex-col hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-soft transition-all">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {role.category}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {role.skill_count} skills
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-3">{role.name}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2 flex-1">{role.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {role.required_skills?.slice(0, 5).map((s) => (
                    <span key={s.id} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {s.name}
                    </span>
                  ))}
                  {role.required_skills?.length > 5 && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
                      +{role.required_skills.length - 5} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="py-16 lg:py-20 bg-white dark:bg-slate-900/60 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Platform Capabilities</p>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">Built for real learning workflows</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Target, title: 'Skill Gap Analysis Engine', desc: 'Separates self-declared skills from verified mastery using normalized IDs and role requirements.' },
              { icon: Compass, title: 'Rule-Based Recommendations', desc: 'Prioritizes courses covering missing or low-scoring skills with transparent relevance explanations.' },
              { icon: BookOpen, title: 'Interactive Course Player', desc: 'Multi-lesson modules with code examples, key concepts, practice tasks, and completion timestamps.' },
              { icon: ClipboardCheck, title: 'Server-Graded Assessments', desc: 'Answers stay hidden until submission. Passing 70%+ immediately updates verified skill progress.' },
              { icon: FileBarChart2, title: '4 Printable & PDF Reports', desc: 'Skill Gap, Completed Skills, Learning Activity, and Overall Progress exported directly as PDF.' },
              { icon: ShieldCheck, title: 'Admin & Trainer Console', desc: 'Manage roles, required skills, courses, lessons, assessments, and verify learner skills.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card p-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" showTagline />
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            SmartLearn Prototype — React + Vite + Flask + Persistent Local JSON Storage.
          </p>
        </div>
      </footer>
    </div>
  );
}
