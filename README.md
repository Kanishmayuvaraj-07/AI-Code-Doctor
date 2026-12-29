# AI Code Doctor – Smart Code Debugging Assistant

A full-stack web application that helps students and developers detect bugs, understand code line by line, optimize performance, and generate test cases using the Google Gemini API.

## Features

1. **Dashboard** — Displays total code analyses, bugs detected, tool & language usage breakdowns, quick tool launchers, and recent activity.
2. **AI Code Debugger** — Paste Python, Java, JavaScript, or C++ code to detect syntax, logical, and runtime errors with highlighted error lines, plain-English explanations, corrected code, and one-click copy/apply.
3. **AI Code Explainer** — Breaks down code overview, functions, variables, parameters, and a beginner-friendly line-by-line walkthrough with key takeaways.
4. **AI Code Optimizer** — Analyzes Big-O time and space complexity before and after optimization, lists concrete improvements, and produces clean optimized code.
5. **Test Case Generator** — Automatically creates normal, edge-case, boundary, and error-handling test cases with expected outputs plus a runnable test script.
6. **Debugging History** — Saves every analysis session per user with search, tool filters, language filters, reload-in-editor, and session deletion.
7. **User Authentication** — Protected routes with real signup, login, logout, salted `scrypt` password hashing, and HMAC-signed session tokens held strictly in memory.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons
- **Backend:** Node.js, Express.js REST APIs
- **AI:** Google Gemini API (`@google/genai` Interactions API on the server)
- **Persistence:** Built-in server-side JSON store (`data/store.json`, created automatically at runtime) — because Firebase provisioning was declined during setup, the app uses local server persistence out of the box without requiring external database keys.

## Project Structure

```text
├── server.ts                  # Express server & Vite middleware entry point
├── server/
│   ├── auth.ts                # scrypt password hashing & bearer token middleware
│   ├── gemini.ts              # Google Gemini Interactions API client & JSON schemas
│   ├── store.ts               # Atomic file-backed persistence for users & history
│   └── validation.ts          # Request input validation helpers
├── src/
│   ├── App.tsx                # Authenticated workspace shell & navigation
│   ├── index.css              # Tailwind v4 theme & typography tokens
│   ├── shared/types.ts        # Shared TypeScript interfaces for client & server
│   ├── services/api.ts        # Typed REST API client
│   ├── data/samples.ts        # Starter snippets for Python, Java, JavaScript, C++
│   └── components/
│       ├── AuthView.tsx
│       ├── CodeEditor.tsx
│       ├── CodeViewer.tsx
│       ├── DashboardView.tsx
│       ├── DebuggerView.tsx
│       ├── ExplainerView.tsx
│       ├── HistoryView.tsx
│       ├── OptimizerView.tsx
│       ├── Sidebar.tsx
│       ├── TestGeneratorView.tsx
│       ├── ToastProvider.tsx
│       └── TopBar.tsx
├── .env.example
└── README.md
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (or configure secrets in **Settings > Secrets** when running in AI Studio):
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```

   Optionally, set a persistent `SESSION_SECRET` (at least 16 characters) in your deployment environment so session tokens remain valid across server restarts. If omitted, a random in-memory secret is generated automatically at startup.

3. **Run in development mode:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Build and run for production:**
   ```bash
   npm run build
   npm start
   ```

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Server health & Gemini key configuration check |
| `POST` | `/api/auth/signup` | No | Register a new account |
| `POST` | `/api/auth/login` | No | Authenticate and receive a Bearer token |
| `POST` | `/api/auth/logout` | Yes | Revoke the active Bearer token |
| `GET` | `/api/auth/me` | Yes | Fetch the signed-in user profile |
| `GET` | `/api/stats` | Yes | Aggregate dashboard KPIs and recent sessions |
| `GET` | `/api/history` | Yes | List user sessions (supports `tool`, `language`, `q` filters) |
| `GET` | `/api/history/:id` | Yes | Retrieve a single saved session |
| `DELETE` | `/api/history/:id` | Yes | Delete a saved session |
| `POST` | `/api/analyze/debug` | Yes | Run AI Code Debugger via Gemini |
| `POST` | `/api/analyze/explain` | Yes | Run AI Code Explainer via Gemini |
| `POST` | `/api/analyze/optimize` | Yes | Run AI Code Optimizer via Gemini |
| `POST` | `/api/analyze/tests` | Yes | Run Test Case Generator via Gemini |

## Optional: Connecting Firebase Later

If you later decide to migrate persistence and authentication to Firebase Firestore and Firebase Auth:
1. Create a project in the Firebase Console and enable **Authentication** (Email/Password and/or Google) and **Cloud Firestore**.
2. Install the Firebase client SDK (`npm install firebase`) and initialize it with your project's web config.
3. Replace the REST persistence calls in `server/store.ts` or wire client reads/writes directly to Firestore collections (`users/{uid}/sessions/{sessionId}`) protected by strict security rules ensuring `request.auth.uid == userId`.
