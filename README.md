# SmartLearn — Smart Learning Management & Skill Recommendation Platform

SmartLearn is a full-stack college-level prototype that helps learners identify their existing skills, compare them against 10 target career roles, spot missing skills, follow rule-based course recommendations, complete lessons, take server-graded assessments, verify mastery, and export downloadable PDF reports.

> **Storage Note:** This prototype strictly uses **local JSON file storage** (no PostgreSQL, MySQL, SQLite, MongoDB, Firebase, or Supabase). It is designed for local learning and academic demonstration, not high-concurrency production workloads.

---

## Features Implemented

### Learner Experience
- Secure **registration, login, logout**, and protected routes with Werkzeug salted PBKDF2-SHA256 password hashing and server-side session token storage.
- **2-step onboarding** to pick a target career role and map existing skills.
- **10 preloaded career roles** with exact required skills:
  1. Java Developer
  2. Full Stack Developer
  3. Python Developer
  4. Data Analyst
  5. Machine Learning Engineer
  6. AI / LLM Engineer
  7. DevOps Engineer
  8. Cloud Engineer
  9. Cybersecurity Analyst
  10. Android Developer
- **Skill Management** with normalized skill IDs/slugs, categories, proficiency levels (`Beginner`, `Intermediate`, `Advanced`), and strict separation between self-assessed vs verified status.
- **Skill Gap Analysis Engine**:
  - Formula: `Completion % = (Verified Completed Required Skills / Total Required Skills) × 100`
  - Self-declared skills **never** inflate completion percentage until verified via a passed assessment (`>= 70%`) or admin/trainer verification.
  - Distinct statuses: `Not Started`, `Learning`, `Assessment Pending`, `Needs Improvement`, `Completed`.
- **Rule-Based Learning Recommendation Engine** (no false AI/ML claims) with search, difficulty, category, skill, and duration filters.
- **Course & Lesson Player** with text material, code examples, key concepts, practice tasks, related resources, enrollment tracking, and lesson start/completion timestamps.
- **Server-Graded Assessment Module** that strips correct answers & explanations until submission, records every attempt, and automatically updates skill completion when passed (`>= 70%`).
- **Real-Data Progress Dashboard & Charts** (Recharts) for weekly activity, skill status breakdown, course completion, and assessment performance.
- **4 Reports with Date Filters, Print View & Real PDF Export**:
  - Skill Gap Report
  - Completed Skills Report
  - Learning Activity Report
  - Overall Progress Report
- **Light & Dark Mode** toggle with responsive desktop, tablet, and mobile navigation.

### Admin / Trainer Console
- Platform analytics dashboard with learner distribution chart.
- Learner management with skill inspection and manual **Verify / Reject** actions.
- CRUD management for **Career Roles**, **Skills**, **Courses & Lessons**, and **Assessments & Questions**.
- Per-learner report viewer and PDF export.

---

## Development Admin Account

Initialized safely and idempotently on first backend startup (configurable via environment variables):

- **Email:** `admin@smartlearn.local`
- **Password:** `Admin@SmartLearn123!`

> **Security Warning:** Change `SMARTLEARN_ADMIN_EMAIL`, `SMARTLEARN_ADMIN_PASSWORD`, and `SECRET_KEY` before deploying anywhere beyond local development.

---

## Quick Start (Local Development)

### 1. Backend (Flask + JSON Storage)

```bash
cd backend
python -m pip install -r requirements.txt
python app.py
```

The API runs at `http://localhost:5000` and automatically initializes `backend/data/*.json`.

### 2. Frontend (React + Vite + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests straight to `http://127.0.0.1:5000`.

---

## Running Automated Backend Tests

```bash
python -m pytest backend/tests -v
```

Tests verify authentication, duplicate email rejection, RBAC authorization, no password exposure, Data Analyst skill-gap math, self-declaration rules, role switching, course enrollment & lesson completion, assessment answer hiding, server-side pass/fail grading, all 4 JSON + PDF reports, admin CRUD + verification, and **data persistence across Flask restarts**.

---

## Docker Execution

```bash
cp .env.example .env
# Edit .env to set a strong SECRET_KEY and admin password
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- Persistent JSON data volume: `smartlearn_json_data` mounted to `/app/data`

---

## Key REST API Endpoints

| Group | Method & Path | Access |
|---|---|---|
| Health & Stats | `GET /api/health`, `GET /api/public/stats` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / Auth |
| Learner | `GET/PUT /api/learner/profile`, `GET /api/learner/dashboard` | Learner / Auth |
| Roles & Skills | `GET /api/roles`, `GET /api/roles/:id`, `GET /api/skills` | Public |
| Learner Skills | `GET/POST /api/learner/skills`, `PUT/DELETE /api/learner/skills/:id` | Auth |
| Skill Gap & Progress | `GET /api/learner/skill-gap`, `GET /api/learner/progress`, `GET /api/learner/recommendations` | Auth |
| Courses & Lessons | `GET /api/courses`, `GET /api/courses/:id`, `GET /api/courses/:id/lessons`, `POST /api/learner/courses/:id/enroll`, `GET /api/learner/enrollments`, `POST /api/learner/lessons/:id/start`, `POST /api/learner/lessons/:id/complete` | Public / Auth |
| Assessments | `GET /api/assessments`, `GET /api/assessments/:id`, `POST /api/assessments/:id/submit`, `GET /api/learner/assessment-history` | Auth |
| Reports | `GET /api/reports/{skill-gap,completed-skills,activity,overall-progress}[?format=pdf]` | Auth |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/learners`, `GET /api/admin/learners/:id`, `POST /api/admin/skills/:id/verify`, CRUD `/api/admin/{roles,skills,courses,assessments}` | Admin |

---

## Known Prototype Limitations
- Local JSON files use thread locks + atomic `os.replace()` writes, suitable for a single-process prototype rather than multi-node production traffic.
- Some non-core career skills share a structured domain-template 5-question quiz while core Data Analyst/Python/SQL skills have hand-curated quizzes; admins can add/edit questions via the Assessment Management console.
- Study time tracks real elapsed minutes between opening and completing a lesson inside the app (no background browser surveillance).
<<<<<<< HEAD

<<<<<<< HEAD
Sucessful!!!....
=======
sucessfullj
>>>>>>> f3e6ee1147bacfbe24173a366a77f3a33df30d12
=======
good
>>>>>>> 80fef5a (samll changes)
