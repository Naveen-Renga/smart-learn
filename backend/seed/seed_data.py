"""Idempotent seed data loader for SmartLearn.

Populates the 10 required career roles, deduplicated canonical skills,
courses with rich multi-lesson content, skill assessments (5 MCQs each),
and a default admin account using Werkzeug password hashing.

Restarting the server never overwrites or duplicates existing records.
"""

from typing import Dict, List, Tuple

from utils.helpers import make_initials, slugify, utc_now_iso
from utils.security import hash_password


# Exact 10 career roles and required skills from specification
ROLES_SPEC = [
    {
        "id": "rol_java_dev",
        "name": "Java Developer",
        "category": "Software Engineering",
        "description": "Design, build, and maintain robust enterprise applications and RESTful backend services using Java and Spring Boot.",
        "avg_salary_range": "$75k – $125k",
        "skills": [
            "Java",
            "Object-Oriented Programming",
            "Data Structures and Algorithms",
            "SQL",
            "JDBC",
            "Spring Boot",
            "REST API",
            "Git and GitHub",
        ],
    },
    {
        "id": "rol_fullstack_dev",
        "name": "Full Stack Developer",
        "category": "Web Development",
        "description": "Build complete modern web applications end to end, from responsive React interfaces to scalable Node.js and Express APIs.",
        "avg_salary_range": "$80k – $135k",
        "skills": [
            "HTML",
            "CSS",
            "JavaScript",
            "React",
            "Node.js",
            "Express.js",
            "SQL",
            "Git and GitHub",
        ],
    },
    {
        "id": "rol_python_dev",
        "name": "Python Developer",
        "category": "Software Engineering",
        "description": "Create maintainable backend applications, APIs, automation tools, and web platforms using Python, Flask, and Django.",
        "avg_salary_range": "$78k – $130k",
        "skills": [
            "Python",
            "Object-Oriented Programming",
            "Data Structures and Algorithms",
            "Flask",
            "Django",
            "SQL",
            "REST API",
            "Git and GitHub",
        ],
    },
    {
        "id": "rol_data_analyst",
        "name": "Data Analyst",
        "category": "Data & Analytics",
        "description": "Transform raw datasets into actionable business insights using SQL, Python, statistics, spreadsheets, and BI dashboards.",
        "avg_salary_range": "$68k – $115k",
        "skills": [
            "Python",
            "SQL",
            "Excel",
            "Statistics",
            "Pandas",
            "NumPy",
            "Power BI",
            "Data Visualization",
        ],
    },
    {
        "id": "rol_ml_engineer",
        "name": "Machine Learning Engineer",
        "category": "Data & AI",
        "description": "Engineer predictive models, feature pipelines, and evaluation workflows grounded in statistics, linear algebra, and Scikit-learn.",
        "avg_salary_range": "$95k – $160k",
        "skills": [
            "Python",
            "Statistics",
            "Linear Algebra",
            "NumPy",
            "Pandas",
            "Scikit-learn",
            "Machine Learning Algorithms",
            "Model Evaluation",
        ],
    },
    {
        "id": "rol_ai_llm_engineer",
        "name": "AI / LLM Engineer",
        "category": "Data & AI",
        "description": "Build intelligent language applications powered by transformers, large language models, RAG pipelines, and vector databases.",
        "avg_salary_range": "$110k – $185k",
        "skills": [
            "Python",
            "Machine Learning",
            "Deep Learning",
            "NLP",
            "Transformers",
            "Large Language Models",
            "RAG",
            "Vector Databases",
            "Prompt Engineering",
        ],
    },
    {
        "id": "rol_devops_engineer",
        "name": "DevOps Engineer",
        "category": "Infrastructure & Cloud",
        "description": "Automate build, test, deployment, container orchestration, and observability pipelines for reliable software delivery.",
        "avg_salary_range": "$90k – $150k",
        "skills": [
            "Linux",
            "Networking",
            "Git",
            "Docker",
            "CI/CD",
            "Jenkins",
            "Kubernetes",
            "AWS",
            "Monitoring",
        ],
    },
    {
        "id": "rol_cloud_engineer",
        "name": "Cloud Engineer",
        "category": "Infrastructure & Cloud",
        "description": "Architect, provision, secure, and monitor multi-cloud infrastructure across AWS and Azure using containers and Terraform.",
        "avg_salary_range": "$92k – $155k",
        "skills": [
            "Linux",
            "Networking",
            "AWS",
            "Azure",
            "Docker",
            "Kubernetes",
            "Terraform",
            "Cloud Security",
            "Monitoring",
        ],
    },
    {
        "id": "rol_cybersecurity_analyst",
        "name": "Cybersecurity Analyst",
        "category": "Security",
        "description": "Protect systems and networks by monitoring SIEM alerts, assessing vulnerabilities, applying cryptography, and enforcing security controls.",
        "avg_salary_range": "$82k – $138k",
        "skills": [
            "Networking",
            "Linux",
            "Python",
            "Security Fundamentals",
            "Cryptography",
            "SIEM",
            "Vulnerability Assessment",
        ],
    },
    {
        "id": "rol_android_dev",
        "name": "Android Developer",
        "category": "Mobile Development",
        "description": "Build responsive, offline-capable Android applications with Java/Kotlin, Android SDK, REST APIs, local storage, and Firebase.",
        "avg_salary_range": "$76k – $130k",
        "skills": [
            "Java / Kotlin",
            "Object-Oriented Programming",
            "Android SDK",
            "Android Studio",
            "REST API",
            "SQLite",
            "Firebase",
            "Git and GitHub",
        ],
    },
]


# Metadata per canonical skill: (category, difficulty, hours, instructor, color, code_snippet, summary)
SKILL_META: Dict[str, Tuple[str, str, int, str, str, str, str]] = {
    "Java": (
        "Programming", "Beginner", 12, "Dr. Arjun Mehta", "indigo",
        "public class Main {\n  public static void main(String[] args) {\n    String role = \"Java Developer\";\n    System.out.println(\"Hello, \" + role);\n  }\n}",
        "Core Java syntax, JVM execution, collections, exception handling, and modern streams.",
    ),
    "Object-Oriented Programming": (
        "Software Design", "Beginner", 8, "Prof. Elena Vance", "violet",
        "class Course:\n    def __init__(self, title, hours):\n        self._title = title\n        self.hours = hours\n\n    def summary(self):\n        return f'{self._title} ({self.hours}h)'",
        "Encapsulation, inheritance, polymorphism, abstraction, and SOLID design principles.",
    ),
    "Data Structures and Algorithms": (
        "Computer Science", "Intermediate", 16, "Dr. Kenji Takahashi", "blue",
        "def binary_search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        lo, hi = (mid + 1, hi) if nums[mid] < target else (lo, mid - 1)\n    return -1",
        "Arrays, linked lists, hash maps, trees, graphs, sorting, searching, and Big-O complexity.",
    ),
    "SQL": (
        "Databases", "Beginner", 10, "Maya Lin", "cyan",
        "SELECT department, COUNT(*) AS learners, AVG(score) AS avg_score\nFROM assessments\nWHERE passed = TRUE\nGROUP BY department\nORDER BY avg_score DESC;",
        "Relational querying, joins, aggregations, subqueries, window functions, and indexing.",
    ),
    "JDBC": (
        "Backend", "Intermediate", 6, "Dr. Arjun Mehta", "indigo",
        "try (PreparedStatement ps = conn.prepareStatement(\"SELECT * FROM users WHERE id = ?\")) {\n    ps.setInt(1, userId);\n    ResultSet rs = ps.executeQuery();\n}",
        "Connecting Java applications to relational databases safely using PreparedStatement and connection pools.",
    ),
    "Spring Boot": (
        "Backend", "Intermediate", 14, "Ravi Kulkarni", "blue",
        "@RestController\n@RequestMapping(\"/api/courses\")\npublic class CourseController {\n    @GetMapping\n    public List<Course> list() { return service.findAll(); }\n}",
        "Auto-configuration, dependency injection, REST controllers, JPA, validation, and testing.",
    ),
    "REST API": (
        "Backend", "Intermediate", 8, "Sofia Martinez", "cyan",
        "GET /api/v1/learners/42 HTTP/1.1\nAuthorization: Bearer <token>\nAccept: application/json\n\n# Response: 200 OK",
        "Resource modeling, HTTP methods, status codes, pagination, authentication, and versioning.",
    ),
    "Git and GitHub": (
        "Developer Tools", "Beginner", 5, "Liam O'Connor", "slate",
        "git checkout -b feature/skill-gap\ngit add .\ngit commit -m \"Add skill gap calculation service\"\ngit push -u origin feature/skill-gap",
        "Distributed version control, branching, pull requests, code reviews, and merge conflict resolution.",
    ),
    "HTML": (
        "Frontend", "Beginner", 5, "Chloe Bennett", "blue",
        "<main aria-label=\"Course catalog\">\n  <article class=\"course-card\">\n    <h2>SQL Fundamentals</h2>\n    <p>Master relational queries.</p>\n  </article>\n</main>",
        "Semantic markup, forms, accessibility landmarks, tables, and SEO-friendly document structure.",
    ),
    "CSS": (
        "Frontend", "Beginner", 7, "Chloe Bennett", "violet",
        ".grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n  gap: 1.5rem;\n}",
        "Box model, Flexbox, CSS Grid, responsive breakpoints, custom properties, and transitions.",
    ),
    "JavaScript": (
        "Frontend", "Beginner", 12, "Noah Patel", "indigo",
        "const completed = skills.filter(s => s.verified);\nconst pct = Math.round((completed.length / skills.length) * 100);\nconsole.log(`Completion: ${pct}%`);",
        "ES6+ syntax, closures, async/await, promises, DOM manipulation, and module bundling.",
    ),
    "React": (
        "Frontend", "Intermediate", 14, "Noah Patel", "cyan",
        "function SkillBadge({ name, status }) {\n  return (\n    <span className=\"badge\">\n      {name} — {status}\n    </span>\n  );\n}",
        "Component architecture, hooks, state management, React Router, and performance optimization.",
    ),
    "Node.js": (
        "Backend", "Intermediate", 10, "Marcus Reed", "indigo",
        "import http from 'node:http';\nhttp.createServer((req, res) => {\n  res.writeHead(200, { 'Content-Type': 'application/json' });\n  res.end(JSON.stringify({ ok: true }));\n}).listen(3000);",
        "Event loop, asynchronous I/O, streams, modules, npm ecosystem, and runtime diagnostics.",
    ),
    "Express.js": (
        "Backend", "Intermediate", 8, "Marcus Reed", "blue",
        "app.get('/api/skills', (req, res) => {\n  res.status(200).json({ skills });\n});",
        "Routing, middleware pipelines, validation, centralized error handling, and REST service structure.",
    ),
    "Python": (
        "Programming", "Beginner", 12, "Dr. Priya Nair", "indigo",
        "def calc_gap(required, completed):\n    req, comp = set(required), set(completed)\n    missing = sorted(req - comp)\n    pct = round(len(req & comp) / len(req) * 100, 1) if req else 0\n    return missing, pct",
        "Pythonic syntax, data structures, comprehensions, functions, modules, file handling, and testing.",
    ),
    "Flask": (
        "Backend", "Intermediate", 9, "Dr. Priya Nair", "cyan",
        "from flask import Flask, jsonify\napp = Flask(__name__)\n\n@app.route('/api/health')\ndef health():\n    return jsonify({'status': 'ok'})",
        "Blueprints, request/response lifecycle, CORS, error handlers, configuration, and REST APIs.",
    ),
    "Django": (
        "Backend", "Intermediate", 13, "Hannah Brooks", "violet",
        "from django.urls import path\nfrom . import views\n\nurlpatterns = [\n    path('courses/', views.course_list, name='course-list'),\n]",
        "MVT architecture, ORM models, migrations, class-based views, Django Admin, and security.",
    ),
    "Excel": (
        "Data & Analytics", "Beginner", 6, "Daniel Carter", "blue",
        "=IF(C2>=70, \"Completed\", \"Needs Improvement\")\n=INDEX(B2:B10, MATCH(MAX(C2:C10), C2:C10, 0))",
        "Lookup formulas, PivotTables, conditional formatting, data cleaning, and executive charts.",
    ),
    "Statistics": (
        "Data & Analytics", "Intermediate", 10, "Dr. Sarah Hoffman", "violet",
        "import statistics\nscores = [68, 74, 81, 88, 92]\nprint('Mean:', statistics.mean(scores))\nprint('Median:', statistics.median(scores))",
        "Descriptive statistics, probability distributions, hypothesis testing, confidence intervals, and p-values.",
    ),
    "Pandas": (
        "Data & Analytics", "Intermediate", 10, "Maya Lin", "indigo",
        "import pandas as pd\ndf = pd.read_csv('learners.csv')\nsummary = df.groupby('role')['score'].mean().sort_values(ascending=False)",
        "DataFrames, missing data handling, grouping, merging, time-series indexing, and tidy transformations.",
    ),
    "NumPy": (
        "Data & Analytics", "Intermediate", 7, "Maya Lin", "cyan",
        "import numpy as np\nmatrix = np.array([[1, 2], [3, 4]])\nnormalized = (matrix - matrix.mean()) / matrix.std()",
        "Vectorized ndarrays, broadcasting, linear algebra routines, random sampling, and memory efficiency.",
    ),
    "Power BI": (
        "Data & Analytics", "Intermediate", 9, "Daniel Carter", "blue",
        "Completion % =\nDIVIDE(\n    COUNTROWS(FILTER(Skills, Skills[Status] = \"Completed\")),\n    COUNTROWS(Skills),\n    0\n)",
        "Power Query ETL, star-schema data modeling, DAX measures, interactive slicers, and KPI dashboards.",
    ),
    "Data Visualization": (
        "Data & Analytics", "Beginner", 7, "Elena Rostova", "violet",
        "# Choose chart type by analytical goal:\n# Trend -> Line | Comparison -> Bar | Part-to-whole -> Stacked Bar\n# Distribution -> Histogram | Correlation -> Scatter",
        "Visual encoding, chart selection, color accessibility, dashboard hierarchy, and data storytelling.",
    ),
    "Linear Algebra": (
        "Mathematics", "Intermediate", 9, "Dr. Sarah Hoffman", "indigo",
        "import numpy as np\na = np.array([2, 3])\nb = np.array([4, -1])\ndot_product = np.dot(a, b)  # 5",
        "Vectors, matrices, dot products, eigenvalues, matrix decomposition, and geometric intuition.",
    ),
    "Scikit-learn": (
        "Machine Learning", "Intermediate", 11, "Dr. Vikram Rao", "blue",
        "from sklearn.pipeline import Pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\npipe = Pipeline([('scale', StandardScaler()), ('clf', LogisticRegression())])",
        "Estimators, pipelines, train/test splits, cross-validation, preprocessing, and hyperparameter tuning.",
    ),
    "Machine Learning Algorithms": (
        "Machine Learning", "Advanced", 14, "Dr. Vikram Rao", "violet",
        "# Supervised: Linear/Logistic Regression, Trees, Random Forests, Gradient Boosting\n# Unsupervised: K-Means, PCA, DBSCAN",
        "Regression, classification, ensemble methods, clustering, bias-variance tradeoff, and regularization.",
    ),
    "Model Evaluation": (
        "Machine Learning", "Intermediate", 7, "Dr. Vikram Rao", "cyan",
        "from sklearn.metrics import precision_score, recall_score, f1_score\n# Precision penalizes false positives; Recall penalizes false negatives",
        "Confusion matrices, precision, recall, F1, ROC-AUC, RMSE, cross-validation, and data leakage prevention.",
    ),
    "Machine Learning": (
        "AI & ML", "Intermediate", 12, "Dr. Aisha Khan", "indigo",
        "# Core ML lifecycle:\n# 1. Problem framing  2. Data prep  3. Feature engineering\n# 4. Model training   5. Validation  6. Monitoring",
        "End-to-end supervised and unsupervised learning fundamentals for intelligent software systems.",
    ),
    "Deep Learning": (
        "AI & ML", "Advanced", 15, "Dr. Aisha Khan", "violet",
        "# Forward pass -> Loss computation -> Backpropagation -> Optimizer step\n# Key controls: dropout, batch/layer norm, learning rate schedules",
        "Neural networks, backpropagation, activations, CNNs, regularization, and training stability.",
    ),
    "NLP": (
        "AI & ML", "Intermediate", 10, "Dr. Aisha Khan", "blue",
        "tokens = text.lower().split()\nvocab = sorted(set(tokens))\nprint(f'Tokens: {len(tokens)}, Unique: {len(vocab)}')",
        "Tokenization, embeddings, text classification, sequence labeling, and evaluation metrics.",
    ),
    "Transformers": (
        "AI & ML", "Advanced", 12, "Dr. Leo Chen", "indigo",
        "# Scaled dot-product attention:\n# Attention(Q, K, V) = softmax((Q @ K.T) / sqrt(d_k)) @ V",
        "Self-attention, positional encoding, encoder/decoder architectures, and fine-tuning strategies.",
    ),
    "Large Language Models": (
        "AI & ML", "Advanced", 12, "Dr. Leo Chen", "violet",
        "# LLM inference knobs:\n# temperature (randomness), top_p (nucleus sampling), max_tokens, stop sequences",
        "Pretraining, instruction tuning, context windows, structured outputs, latency, and hallucination mitigation.",
    ),
    "RAG": (
        "AI & ML", "Advanced", 10, "Dr. Leo Chen", "cyan",
        "# RAG pipeline:\n# Docs -> Chunking -> Embeddings -> Vector Index -> Top-K Retrieval -> Grounded Answer",
        "Retrieval-Augmented Generation, chunking strategies, hybrid search, reranking, and citation grounding.",
    ),
    "Vector Databases": (
        "AI & ML", "Intermediate", 8, "Omar Farooq", "blue",
        "# Cosine similarity measures angle between embedding vectors:\n# sim(a, b) = (a · b) / (||a|| * ||b||)",
        "Embeddings storage, approximate nearest neighbor (ANN) indexes like HNSW, metadata filters, and recall tradeoffs.",
    ),
    "Prompt Engineering": (
        "AI & ML", "Beginner", 6, "Sofia Martinez", "cyan",
        "# Strong prompt structure:\n# Role + Task + Constraints + Output Schema + Examples (few-shot)",
        "System instructions, few-shot examples, structured JSON prompts, evaluation harnesses, and safety guardrails.",
    ),
    "Linux": (
        "Infrastructure", "Beginner", 9, "Victor Novak", "slate",
        "ls -la /var/log\ngrep -i \"error\" /var/log/syslog | tail -n 20\nchmod 640 config.env",
        "Filesystem hierarchy, permissions, shell scripting, processes, systemd services, and SSH.",
    ),
    "Networking": (
        "Infrastructure", "Intermediate", 10, "Victor Novak", "blue",
        "# Check DNS, route, and open HTTP port:\ndig example.com\ncurl -I https://example.com\nss -tulpn",
        "OSI/TCP-IP layers, IP addressing, CIDR subnets, DNS, HTTP/TLS, firewalls, and troubleshooting.",
    ),
    "Git": (
        "Developer Tools", "Beginner", 4, "Liam O'Connor", "slate",
        "git status\ngit log --oneline -n 5\ngit rebase main",
        "Core Git object model, commits, staging, branching, merging, rebasing, and history recovery.",
    ),
    "Docker": (
        "DevOps", "Intermediate", 10, "Carlos Mendez", "cyan",
        "FROM python:3.11-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCMD [\"python\", \"app.py\"]",
        "Images, containers, multi-stage Dockerfiles, volumes, bridge networks, and Docker Compose.",
    ),
    "CI/CD": (
        "DevOps", "Intermediate", 8, "Carlos Mendez", "indigo",
        "stages: [lint, test, build, deploy]\n# Automate checks on every pull request before merging",
        "Continuous integration pipelines, automated tests, artifact promotion, rollbacks, and release strategies.",
    ),
    "Jenkins": (
        "DevOps", "Intermediate", 8, "Carlos Mendez", "blue",
        "pipeline {\n  agent any\n  stages {\n    stage('Test') { steps { sh 'pytest' } }\n  }\n}",
        "Declarative Jenkinsfiles, agents, plugins, credentials management, webhooks, and pipeline debugging.",
    ),
    "Kubernetes": (
        "DevOps", "Advanced", 14, "Ananya Iyer", "indigo",
        "apiVersion: v1\nkind: Service\nmetadata:\n  name: smartlearn-api\nspec:\n  ports:\n    - port: 5000",
        "Pods, Deployments, Services, Ingress, ConfigMaps, Secrets, health probes, and autoscaling.",
    ),
    "AWS": (
        "Cloud", "Intermediate", 12, "Ananya Iyer", "blue",
        "# Core AWS building blocks:\n# IAM (Identity) | VPC (Network) | EC2/ECS (Compute) | S3 (Storage) | CloudWatch (Logs)",
        "IAM least privilege, VPC design, compute options, S3 storage classes, and cost optimization.",
    ),
    "Monitoring": (
        "DevOps", "Intermediate", 8, "Grace Kim", "cyan",
        "# Four Golden Signals of SRE:\n# Latency | Traffic | Errors | Saturation",
        "Structured logging, metrics, distributed tracing, dashboards, SLIs/SLOs, and actionable alerting.",
    ),
    "Azure": (
        "Cloud", "Intermediate", 11, "Grace Kim", "blue",
        "az group create --name smartlearn-rg --location eastus\naz webapp list --resource-group smartlearn-rg",
        "Resource groups, Entra ID/RBAC, VNets, App Service, AKS, Blob Storage, and Azure Monitor.",
    ),
    "Terraform": (
        "Cloud", "Intermediate", 9, "Victor Novak", "violet",
        "resource \"aws_s3_bucket\" \"assets\" {\n  bucket = \"smartlearn-assets-prod\"\n}",
        "Infrastructure as Code, providers, state files, modules, plan/apply workflow, and drift detection.",
    ),
    "Cloud Security": (
        "Security", "Advanced", 10, "Rachel Adams", "indigo",
        "# Defense in depth:\n# Identity (IAM/MFA) -> Network (SG/WAF) -> Data (KMS/TLS) -> Audit (CloudTrail)",
        "Shared responsibility model, least-privilege IAM, encryption at rest/in transit, and compliance auditing.",
    ),
    "Security Fundamentals": (
        "Security", "Beginner", 8, "Rachel Adams", "violet",
        "# CIA Triad:\n# Confidentiality (privacy) | Integrity (accuracy) | Availability (uptime)",
        "CIA triad, threat modeling, authentication vs authorization, OWASP Top 10, and incident basics.",
    ),
    "Cryptography": (
        "Security", "Intermediate", 9, "Dr. Kenji Takahashi", "indigo",
        "import hashlib\ndigest = hashlib.sha256(b\"smartlearn\").hexdigest()\nprint(digest[:16])",
        "Symmetric vs asymmetric encryption, hashing, salting, digital signatures, PKI, and TLS handshakes.",
    ),
    "SIEM": (
        "Security", "Intermediate", 9, "Rachel Adams", "blue",
        "# Typical SIEM rule:\n# Alert if failed_logins > 5 from same IP within 2 minutes",
        "Log ingestion, correlation rules, alert triage, false-positive tuning, and incident timelines.",
    ),
    "Vulnerability Assessment": (
        "Security", "Intermediate", 10, "Omar Farooq", "cyan",
        "# Assessment loop:\n# Discover -> Scan -> Validate -> Prioritize (CVSS) -> Remediate -> Re-test",
        "Asset discovery, CVSS scoring, CVE tracking, remediation prioritization, and risk reporting.",
    ),
    "Java / Kotlin": (
        "Mobile", "Intermediate", 11, "Mateo Silva", "violet",
        "data class Lesson(val id: String, val title: String, val completed: Boolean = false)",
        "Null safety, data classes, coroutines/lambdas, collections, and Android-idiomatic object design.",
    ),
    "Android SDK": (
        "Mobile", "Intermediate", 12, "Mateo Silva", "blue",
        "override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)\n    // Initialize UI and observe ViewModel state\n}",
        "Activity/Fragment lifecycle, ViewModel, Intents, RecyclerView, permissions, and background work.",
    ),
    "Android Studio": (
        "Mobile", "Beginner", 6, "Mateo Silva", "cyan",
        "./gradlew testDebugUnitTest\nadb devices",
        "Gradle builds, layout inspector, Logcat debugging, emulators, profiling, and release signing.",
    ),
    "SQLite": (
        "Databases", "Beginner", 6, "Maya Lin", "slate",
        "CREATE TABLE notes (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  title TEXT NOT NULL,\n  done INTEGER DEFAULT 0\n);",
        "Embedded relational storage on mobile, CRUD queries, migrations, transactions, and Room patterns.",
    ),
    "Firebase": (
        "Mobile", "Intermediate", 8, "Noah Patel", "indigo",
        "// Common mobile BaaS modules:\n// Authentication | Cloud Firestore | Cloud Messaging | Crashlytics",
        "Mobile auth flows, cloud document sync concepts, push notifications, security rules, and analytics.",
    ),
}


# Curated realistic MCQ banks for key Data Analyst / Full Stack / Core skills;
# remaining skills also get domain-accurate, unique 5-question assessments.
CURATED_QUIZZES: Dict[str, List[dict]] = {
    "Python": [
        {
            "prompt": "Which Python data structure is mutable, ordered, and allows duplicate elements?",
            "options": ["Tuple", "List", "Set", "Frozenset"],
            "correct_index": 1,
            "explanation": "A Python list is ordered, mutable, and permits duplicate values.",
        },
        {
            "prompt": "What does a list comprehension `[x * 2 for x in range(3)]` return?",
            "options": ["[0, 2, 4]", "[2, 4, 6]", "[0, 1, 2]", "(0, 2, 4)"],
            "correct_index": 0,
            "explanation": "`range(3)` yields 0, 1, 2; doubling each produces `[0, 2, 4]`.",
        },
        {
            "prompt": "Which keyword is used to handle exceptions raised inside a `try` block?",
            "options": ["catch", "except", "rescue", "handle"],
            "correct_index": 1,
            "explanation": "Python uses `try ... except` to catch and handle exceptions.",
        },
        {
            "prompt": "What is the output of `len({'a': 1, 'b': 2, 'a': 3})`?",
            "options": ["3", "2", "1", "TypeError"],
            "correct_index": 1,
            "explanation": "Dictionary keys must be unique, so `'a'` is overwritten and only 2 keys remain.",
        },
        {
            "prompt": "Why is the `with open(...) as f:` statement recommended for file operations?",
            "options": [
                "It speeds up CPU loops automatically",
                "It ensures the file is properly closed even if an error occurs",
                "It converts text files into JSON automatically",
                "It encrypts the file contents on disk",
            ],
            "correct_index": 1,
            "explanation": "Context managers automatically release resources like file handles on exit.",
        },
    ],
    "SQL": [
        {
            "prompt": "Which SQL clause filters grouped rows AFTER aggregation?",
            "options": ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
            "correct_index": 1,
            "explanation": "`WHERE` filters rows before grouping; `HAVING` filters groups after `GROUP BY`.",
        },
        {
            "prompt": "Which join returns all rows from the left table and matching rows from the right table?",
            "options": ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"],
            "correct_index": 1,
            "explanation": "`LEFT JOIN` keeps every row from the left table, filling unmatched right columns with NULL.",
        },
        {
            "prompt": "What does `COUNT(*)` return compared to `COUNT(email)`?",
            "options": [
                "Both always return the exact same number",
                "`COUNT(*)` counts all rows including NULL emails; `COUNT(email)` skips NULLs",
                "`COUNT(email)` counts duplicate tables",
                "`COUNT(*)` only counts numeric columns",
            ],
            "correct_index": 1,
            "explanation": "`COUNT(column)` ignores NULL values in that column, whereas `COUNT(*)` counts every row.",
        },
        {
            "prompt": "Why should parameterized queries be used instead of string concatenation?",
            "options": [
                "They make tables smaller",
                "They protect against SQL injection vulnerabilities",
                "They remove the need for primary keys",
                "They disable database indexing",
            ],
            "correct_index": 1,
            "explanation": "Parameterized queries separate SQL logic from user input, preventing SQL injection.",
        },
        {
            "prompt": "Which constraint uniquely identifies each row in a relational table and forbids NULLs?",
            "options": ["FOREIGN KEY", "PRIMARY KEY", "CHECK", "DEFAULT"],
            "correct_index": 1,
            "explanation": "A `PRIMARY KEY` enforces both uniqueness and NOT NULL on the row identifier.",
        },
    ],
    "Statistics": [
        {
            "prompt": "Which measure of central tendency is least affected by extreme outliers?",
            "options": ["Mean", "Median", "Range", "Variance"],
            "correct_index": 1,
            "explanation": "The median depends only on the middle value(s), making it robust to outliers.",
        },
        {
            "prompt": "What does a low p-value (e.g., p < 0.05) typically indicate in hypothesis testing?",
            "options": [
                "The null hypothesis is definitely true",
                "The observed result is unlikely under the null hypothesis",
                "The sample size is zero",
                "The dataset has no variance",
            ],
            "correct_index": 1,
            "explanation": "A small p-value provides evidence against the null hypothesis at the chosen significance level.",
        },
        {
            "prompt": "Standard deviation is equal to the square root of which metric?",
            "options": ["Mean", "Median", "Variance", "Interquartile Range"],
            "correct_index": 2,
            "explanation": "Variance is in squared units; taking its square root yields the standard deviation.",
        },
        {
            "prompt": "A correlation coefficient of r = -0.92 indicates:",
            "options": [
                "No linear relationship",
                "A strong negative linear relationship",
                "A weak positive relationship",
                "Causation is guaranteed",
            ],
            "correct_index": 1,
            "explanation": "Values close to -1 indicate a strong inverse linear relationship (not necessarily causation).",
        },
        {
            "prompt": "Which distribution is symmetric and bell-shaped around its mean?",
            "options": ["Normal distribution", "Exponential distribution", "Pareto distribution", "Uniform skew"],
            "correct_index": 0,
            "explanation": "The normal (Gaussian) distribution is symmetric with mean = median = mode.",
        },
    ],
    "Pandas": [
        {
            "prompt": "Which Pandas method displays summary statistics (count, mean, std, quartiles) for numeric columns?",
            "options": ["df.info()", "df.describe()", "df.head()", "df.shape"],
            "correct_index": 1,
            "explanation": "`df.describe()` computes descriptive statistics across numeric columns by default.",
        },
        {
            "prompt": "Which accessor selects rows and columns by LABEL rather than integer position?",
            "options": [".iloc", ".loc", ".ix", ".pos"],
            "correct_index": 1,
            "explanation": "`.loc` is label-based, while `.iloc` is strictly integer-position-based.",
        },
        {
            "prompt": "What does `df.dropna(subset=['email'])` do?",
            "options": [
                "Deletes the entire `email` column",
                "Drops rows where `email` is missing (NaN)",
                "Replaces missing emails with empty strings",
                "Sorts emails alphabetically",
            ],
            "correct_index": 1,
            "explanation": "`subset` restricts the missing-value check to the listed column(s) when dropping rows.",
        },
        {
            "prompt": "Which function combines two DataFrames using a SQL-style join key?",
            "options": ["pd.merge()", "df.stack()", "df.explode()", "df.pivot()"],
            "correct_index": 0,
            "explanation": "`pd.merge()` supports inner, left, right, and outer joins on shared keys.",
        },
        {
            "prompt": "How do you compute the average score per career role in a DataFrame `df`?",
            "options": [
                "df.groupby('role')['score'].mean()",
                "df.sort_values('role').sum()",
                "df.mean('role')",
                "df.filter('score').avg()",
            ],
            "correct_index": 0,
            "explanation": "Split-apply-combine uses `groupby()` followed by column selection and aggregation.",
        },
    ],
    "NumPy": [
        {
            "prompt": "Why are NumPy arrays generally much faster than Python lists for numerical math?",
            "options": [
                "They store elements as contiguous homogeneous memory blocks with vectorized C loops",
                "They skip arithmetic precision completely",
                "They only work inside a browser",
                "They require no RAM",
            ],
            "correct_index": 0,
            "explanation": "Contiguous typed memory and compiled vectorized operations eliminate Python loop overhead.",
        },
        {
            "prompt": "What is the shape of `np.zeros((3, 4))`?",
            "options": ["(4, 3)", "(3, 4)", "(12,)", "(3, 3)"],
            "correct_index": 1,
            "explanation": "`np.zeros((3, 4))` creates a 2D array with 3 rows and 4 columns.",
        },
        {
            "prompt": "What feature allows adding a 1D array of shape `(4,)` to a 2D array of shape `(3, 4)`?",
            "options": ["Broadcasting", "Pickling", "Hashing", "Recursion"],
            "correct_index": 0,
            "explanation": "NumPy broadcasting automatically aligns compatible trailing dimensions.",
        },
        {
            "prompt": "Which function computes the dot product of two 1D NumPy arrays `a` and `b`?",
            "options": ["np.dot(a, b)", "np.concat(a, b)", "np.split(a, b)", "np.sort(a, b)"],
            "correct_index": 0,
            "explanation": "`np.dot(a, b)` (or `a @ b`) calculates the inner/dot product.",
        },
        {
            "prompt": "What does `arr[arr > 70]` return?",
            "options": [
                "A boolean scalar",
                "A 1D array containing elements greater than 70",
                "The index of 70 only",
                "A dictionary of counts",
            ],
            "correct_index": 1,
            "explanation": "Boolean masking filters elements where the condition evaluates to `True`.",
        },
    ],
    "Excel": [
        {
            "prompt": "Which Excel tool is best suited for summarizing thousands of rows by category with drag-and-drop aggregations?",
            "options": ["PivotTable", "Spell Check", "Page Break", "Freeze Panes"],
            "correct_index": 0,
            "explanation": "PivotTables quickly group, sum, count, and average large tabular datasets.",
        },
        {
            "prompt": "What does `$A$1` represent in an Excel formula?",
            "options": [
                "A currency format",
                "An absolute cell reference that does not shift when copied",
                "A text-only cell",
                "A relative sheet reference",
            ],
            "correct_index": 1,
            "explanation": "Dollar signs lock both the column and row during formula autofill.",
        },
        {
            "prompt": "Which function checks a condition and returns one value if true and another if false?",
            "options": ["IF", "SUM", "TRIM", "LEN"],
            "correct_index": 0,
            "explanation": "`=IF(condition, value_if_true, value_if_false)` performs conditional branching.",
        },
        {
            "prompt": "Which formula combination looks up a value in any column without requiring the lookup key to be leftmost?",
            "options": ["INDEX / MATCH", "LEFT / RIGHT", "MIN / MAX", "NOW / TODAY"],
            "correct_index": 0,
            "explanation": "`INDEX/MATCH` (and `XLOOKUP`) can retrieve values from columns to the left or right.",
        },
        {
            "prompt": "Which function removes leading and trailing extra spaces from messy imported text?",
            "options": ["TRIM", "ROUND", "COUNT", "MOD"],
            "correct_index": 0,
            "explanation": "`TRIM()` removes extra leading, trailing, and repeated spaces in text cells.",
        },
    ],
    "Power BI": [
        {
            "prompt": "Which Power BI component is used to clean, transform, and shape raw data before loading it into the model?",
            "options": ["Power Query", "Bookmarks", "Q&A Visual", "Page Tooltip"],
            "correct_index": 0,
            "explanation": "Power Query Editor handles ETL steps like filtering, splitting columns, and merging queries.",
        },
        {
            "prompt": "What formula language is used to define calculated measures and KPIs in Power BI?",
            "options": ["DAX", "CSS", "Bash", "YAML"],
            "correct_index": 0,
            "explanation": "Data Analysis Expressions (DAX) powers measures, calculated columns, and time intelligence.",
        },
        {
            "prompt": "Why is a star schema preferred over a single flat table in BI models?",
            "options": [
                "It improves relationship clarity, filtering speed, and measure accuracy",
                "It prevents charts from showing colors",
                "It removes the need for numeric columns",
                "It disables slicers",
            ],
            "correct_index": 0,
            "explanation": "Separating fact and dimension tables optimizes compression, performance, and DAX semantics.",
        },
        {
            "prompt": "What is the key difference between a DAX measure and a calculated column?",
            "options": [
                "Measures evaluate dynamically in filter context; calculated columns compute row-by-row at refresh",
                "Calculated columns cannot use numbers",
                "Measures are only available in PDF exports",
                "There is no difference",
            ],
            "correct_index": 0,
            "explanation": "Measures respond dynamically to slicers and visuals without consuming extra row storage.",
        },
        {
            "prompt": "Why is `DIVIDE(a, b, 0)` preferred over `a / b` in DAX?",
            "options": [
                "It safely handles division by zero by returning an alternate result",
                "It multiplies the numbers first",
                "It formats the output as text",
                "It rounds up to the nearest hundred",
            ],
            "correct_index": 0,
            "explanation": "`DIVIDE` avoids infinity/error visuals when the denominator is zero.",
        },
    ],
    "Data Visualization": [
        {
            "prompt": "Which chart is most effective for displaying a continuous metric trend over time?",
            "options": ["Line chart", "Pie chart", "Word cloud", "Treemap"],
            "correct_index": 0,
            "explanation": "Line charts clearly communicate direction, slope, and seasonality across ordered time intervals.",
        },
        {
            "prompt": "When comparing values across 8 discrete categories, which chart provides the cleanest readability?",
            "options": ["Horizontal bar chart", "3D pie chart", "Radar chart with 15 series", "Bubble chart"],
            "correct_index": 0,
            "explanation": "Humans judge bar lengths along a common baseline far more accurately than angles.",
        },
        {
            "prompt": "Why should bar charts normally start their value axis at zero?",
            "options": [
                "To avoid exaggerating small differences visually",
                "Because charts cannot display numbers above 100",
                "To hide missing data",
                "To save memory",
            ],
            "correct_index": 0,
            "explanation": "Truncating a bar chart baseline distorts the proportional area of bars and misleads readers.",
        },
        {
            "prompt": "Which chart best reveals correlation between two continuous variables?",
            "options": ["Scatter plot", "Pie chart", "Donut chart", "Gauge"],
            "correct_index": 0,
            "explanation": "Scatter plots show direction, strength, clusters, and outliers between two numeric axes.",
        },
        {
            "prompt": "What is a key accessibility best practice when designing dashboards?",
            "options": [
                "Use colorblind-friendly palettes and pair color with text/shape labels",
                "Encode everything using red and green only",
                "Use tiny low-contrast grey text",
                "Remove all chart titles",
            ],
            "correct_index": 0,
            "explanation": "Combining clear labels, contrast, and colorblind-safe palettes keeps insights readable for everyone.",
        },
    ],
}


def _generate_generic_quiz(skill_name: str, category: str, summary: str) -> List[dict]:
    """Generate a domain-specific 5-question MCQ assessment for any skill without a curated block."""
    return [
        {
            "prompt": f"Which statement best describes the primary role of {skill_name} in {category}?",
            "options": [
                summary,
                f"{skill_name} is exclusively used to design printed brochures.",
                f"{skill_name} replaces all hardware components on a server.",
                f"{skill_name} disables version control and testing.",
            ],
            "correct_index": 0,
            "explanation": f"{skill_name} focuses on: {summary}",
        },
        {
            "prompt": f"When applying {skill_name} on a real team project, which practice ensures maintainability?",
            "options": [
                "Hardcoding secrets and skipping documentation",
                "Following clear conventions, testing changes, and reviewing edge cases",
                "Avoiding peer feedback completely",
                "Deploying unverified edits straight to users",
            ],
            "correct_index": 1,
            "explanation": "Reliable engineering combines consistent conventions, automated or repeatable verification, and peer review.",
        },
        {
            "prompt": f"What should a learner verify FIRST before marking a {skill_name} milestone complete?",
            "options": [
                "That the core concept works accurately against realistic inputs and passes checks",
                "That the tutorial tab stayed open for 10 minutes",
                "That the file name sounds impressive",
                "That no error messages were ever read",
            ],
            "correct_index": 0,
            "explanation": "Competency requires practical validation against realistic cases rather than passive viewing.",
        },
        {
            "prompt": f"How does {skill_name} connect to a career role's skill gap analysis?",
            "options": [
                "It is counted as completed only after assessment verification or trainer approval",
                "It is automatically marked complete upon registration",
                "It never affects completion percentage",
                "It deletes all other required skills",
            ],
            "correct_index": 0,
            "explanation": "SmartLearn only counts required skills as completed once verified via assessment or trainer sign-off.",
        },
        {
            "prompt": f"If an implementation using {skill_name} produces unexpected behavior, what is the strongest first debugging step?",
            "options": [
                "Reproduce the issue with a minimal test case and inspect logs/inputs",
                "Randomly rename unrelated files",
                "Delete the entire project immediately",
                "Ignore the issue and continue adding features",
            ],
            "correct_index": 0,
            "explanation": "Reproducing systematically with clear inputs and inspecting output isolates root causes fastest.",
        },
    ]


def _build_lessons_for_course(course_id: str, skill_name: str, category: str, summary: str, code_snippet: str) -> List[dict]:
    slug = slugify(skill_name)
    return [
        {
            "id": f"lsn_{slug}_1",
            "course_id": course_id,
            "order": 1,
            "title": f"Foundations of {skill_name}",
            "duration_minutes": 25,
            "content": (
                f"Welcome to {skill_name}. In this opening lesson, you will build a clear mental model of where "
                f"{skill_name} fits inside modern {category} workflows.\n\n"
                f"Core scope: {summary}\n\n"
                "Why it matters: Employers evaluate not just whether you recognize terminology, but whether you can "
                "explain trade-offs, read existing examples confidently, and connect this skill to downstream deliverables. "
                "Focus on understanding the foundational inputs, outputs, and common failure modes before jumping to advanced patterns."
            ),
            "code_example": code_snippet,
            "key_concepts": [
                f"Role of {skill_name} in {category}",
                "Core terminology and mental model",
                "Inputs, outputs, and standard workflow",
                "Common beginner pitfalls to avoid",
            ],
            "practice_task": (
                f"Write a short summary (5–6 bullet points) explaining a real problem in {category} that {skill_name} solves, "
                "and list two concrete metrics you would use to verify your solution works."
            ),
            "resources": [
                {"title": f"{skill_name} Core Concepts Reference", "url": f"https://developer.mozilla.org/en-US/search?q={slug}"},
                {"title": "SmartLearn Study Checklist", "url": "https://roadmap.sh"},
            ],
        },
        {
            "id": f"lsn_{slug}_2",
            "course_id": course_id,
            "order": 2,
            "title": f"Hands-On Patterns & Real-World Usage",
            "duration_minutes": 35,
            "content": (
                f"Now that you understand the fundamentals of {skill_name}, let's walk through how practitioners structure "
                "production-ready work.\n\n"
                "1. Start small with a clean, verifiable example.\n"
                "2. Isolate configuration and variable inputs from core logic.\n"
                "3. Handle boundary conditions explicitly (empty data, invalid inputs, missing records).\n"
                "4. Keep your work readable so another teammate can review and extend it in minutes.\n\n"
                "Study the snippet below carefully and trace what happens for both happy-path and edge-case inputs."
            ),
            "code_example": code_snippet,
            "key_concepts": [
                "Structuring clean, reusable patterns",
                "Handling edge cases and invalid inputs",
                "Debugging systematically with clear outputs",
                "Peer-review readiness and readability",
            ],
            "practice_task": (
                f"Extend the example snippet for {skill_name} by adding one meaningful validation check or extra case, "
                "then test it with both normal input and an edge case."
            ),
            "resources": [
                {"title": f"Practical {skill_name} Patterns", "url": f"https://github.com/search?q={slug}+examples"},
                {"title": "Clean Code & Review Guide", "url": "https://google.github.io/styleguide/"},
            ],
        },
        {
            "id": f"lsn_{slug}_3",
            "course_id": course_id,
            "order": 3,
            "title": f"Best Practices & Assessment Readiness",
            "duration_minutes": 20,
            "content": (
                f"In this capstone lesson for {skill_name}, consolidate your understanding and prepare for the skill "
                "verification assessment (passing threshold: 70%).\n\n"
                "Review checklist:\n"
                f"• Can you describe what {skill_name} does in two crisp sentences?\n"
                "• Can you identify the trade-offs of the most common approach?\n"
                "• Can you spot common bugs or anti-patterns quickly?\n"
                "• Are you ready to validate your mastery in the skill assessment?\n\n"
                "Once you complete this lesson, head over to the Assessments tab to verify this skill and advance your "
                "career-role completion percentage."
            ),
            "code_example": f"# Quick Self-Check for {skill_name}\n# 1. Explain core purpose\n# 2. Trace one example end-to-end\n# 3. Take the skill assessment (target >= 70%)",
            "key_concepts": [
                "Production best practices and trade-offs",
                "Anti-pattern recognition",
                "Security, reliability, and performance checks",
                "Assessment readiness criteria",
            ],
            "practice_task": (
                f"Quiz yourself on 3 key decisions you would make when using {skill_name} on a deadline, then mark this "
                "lesson complete and attempt the official skill assessment."
            ),
            "resources": [
                {"title": "Assessment Prep Tips", "url": "https://roadmap.sh/best-practices"},
            ],
        },
    ]


def seed_database(storage, config) -> None:
    now = utc_now_iso()

    # 1. Ensure default admin user exists (safe idempotent init)
    users = storage.read_json("users")
    admin_exists = any(u.get("email", "").lower() == config.ADMIN_EMAIL for u in users)
    if not admin_exists:
        storage.add_record(
            "users",
            {
                "id": "usr_admin_default",
                "full_name": config.ADMIN_NAME,
                "email": config.ADMIN_EMAIL,
                "password_hash": hash_password(config.ADMIN_PASSWORD),
                "role": "admin",
                "target_role_id": None,
                "bio": "Platform administrator and curriculum trainer.",
                "avatar_initials": make_initials(config.ADMIN_NAME),
                "onboarding_completed": True,
                "created_at": now,
                "updated_at": now,
            },
            id_prefix="usr",
        )

    # 2. Seed canonical skills & roles only if empty (preserve admin edits across restarts)
    existing_skills = storage.read_json("skills")
    existing_roles = storage.read_json("roles")
    if existing_skills and existing_roles:
        return

    skill_by_slug: Dict[str, dict] = {s["slug"]: s for s in existing_skills}
    skills_to_save: List[dict] = list(existing_skills)
    roles_to_save: List[dict] = []

    for r_spec in ROLES_SPEC:
        req_skill_ids: List[str] = []
        for s_name in r_spec["skills"]:
            s_slug = slugify(s_name)
            if s_slug not in skill_by_slug:
                meta = SKILL_META.get(
                    s_name,
                    (r_spec["category"], "Intermediate", 8, "SmartLearn Faculty", "indigo", f"# Example for {s_name}", f"Core concepts and applied skills in {s_name}."),
                )
                skill_id = f"skl_{s_slug.replace('-', '_')}"
                asm_id = f"asm_{s_slug.replace('-', '_')}"
                skill_record = {
                    "id": skill_id,
                    "name": s_name,
                    "slug": s_slug,
                    "category": meta[0],
                    "description": meta[6],
                    "assessment_id": asm_id,
                    "created_at": now,
                }
                skill_by_slug[s_slug] = skill_record
                skills_to_save.append(skill_record)
            req_skill_ids.append(skill_by_slug[s_slug]["id"])

        roles_to_save.append(
            {
                "id": r_spec["id"],
                "name": r_spec["name"],
                "slug": slugify(r_spec["name"]),
                "category": r_spec["category"],
                "description": r_spec["description"],
                "required_skill_ids": req_skill_ids,
                "avg_salary_range": r_spec["avg_salary_range"],
                "created_at": now,
                "updated_at": now,
            }
        )

    storage.write_json("skills", skills_to_save)
    storage.write_json("roles", roles_to_save)

    # Map skill_id -> role_ids for course prioritization
    skill_roles: Dict[str, List[str]] = {}
    for role in roles_to_save:
        for sid in role["required_skill_ids"]:
            skill_roles.setdefault(sid, []).append(role["id"])

    # 3. Seed courses, lessons, and assessments if empty
    if not storage.read_json("courses"):
        courses_list: List[dict] = []
        lessons_list: List[dict] = []
        assessments_list: List[dict] = []

        for skill in skills_to_save:
            s_name = skill["name"]
            s_slug = skill["slug"]
            meta = SKILL_META.get(
                s_name,
                (skill["category"], "Intermediate", 8, "SmartLearn Faculty", "indigo", f"# Example for {s_name}", skill["description"]),
            )
            cat, diff, hours, instructor, color, code_snippet, summary = meta
            course_id = f"crs_{s_slug.replace('-', '_')}"
            course_lessons = _build_lessons_for_course(course_id, s_name, cat, summary, code_snippet)

            courses_list.append(
                {
                    "id": course_id,
                    "title": f"Mastering {s_name}",
                    "description": f"Structured, practical course covering {s_name}. {summary}",
                    "skill_id": skill["id"],
                    "role_ids": skill_roles.get(skill["id"], []),
                    "category": cat,
                    "difficulty": diff,
                    "duration_hours": hours,
                    "instructor": instructor,
                    "lesson_count": len(course_lessons),
                    "objectives": [
                        f"Explain core {s_name} concepts and terminology with clarity",
                        f"Apply {s_name} patterns to practical {cat} scenarios",
                        "Recognize common pitfalls, edge cases, and best practices",
                        f"Pass the {s_name} skill verification assessment (70%+)",
                    ],
                    "thumbnail_color": color,
                    "status": "published",
                    "created_at": now,
                    "updated_at": now,
                }
            )
            lessons_list.extend(course_lessons)

            raw_questions = CURATED_QUIZZES.get(s_name) or _generate_generic_quiz(s_name, cat, summary)
            questions = []
            for idx, q in enumerate(raw_questions, start=1):
                questions.append(
                    {
                        "id": f"q_{s_slug.replace('-', '_')}_{idx}",
                        "prompt": q["prompt"],
                        "options": q["options"],
                        "correct_index": q["correct_index"],
                        "explanation": q["explanation"],
                    }
                )
            assessments_list.append(
                {
                    "id": skill["assessment_id"],
                    "skill_id": skill["id"],
                    "title": f"{s_name} Skill Verification Assessment",
                    "description": f"Verify your practical knowledge of {s_name}. Score at least {config.PASSING_SCORE}% to mark this skill as Completed.",
                    "passing_score": config.PASSING_SCORE,
                    "questions": questions,
                    "created_at": now,
                    "updated_at": now,
                }
            )

        storage.write_json("courses", courses_list)
        storage.write_json("lessons", lessons_list)
        storage.write_json("assessments", assessments_list)
