# CareerCompass

An AI-powered career development workspace for college students and recent graduates. CareerCompass helps students explore technology career paths and build a plan around their skills, interests, and available time.

## Getting started

Requirements: Node.js 20.9+.

```bash
npm install
```

Copy `.env.local.example` to `.env.local` and add a Gemini API key to enable personalized career recommendations:

```text
GEMINI_API_KEY=your_api_key_here
```

Then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Load demo profile** to explore without entering your own details. Sample career paths are available even before an API key is configured.

## What's included

- Student profile and career preferences stored in browser `localStorage` under `career_companion_v1`.
- Four tailored career recommendations served through a server-side Gemini API route.
- Offline sample paths for exploring the discovery experience without an API key.
- Role-specific AI skill assessment and skill gap analysis.
- A four-phase roadmap with task completion, earned-skill tracking, and a recent activity log.
- A live progress dashboard for readiness, completed work, learning hours, milestones, skill growth, and journey steps.
- Responsive app shell and placeholder workspaces for projects and opportunity preparation.

Run a production build with `npm run build`.
