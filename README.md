# CareerCompass

CareerCompass is an AI-powered career development workspace for college students and recent graduates. It turns a student's skills, interests, target role, and available time into a practical path from career exploration to interview preparation.

## Working demo video

[Watch the final CareerCompass demo](public/final_record.mp4)

## Core features

- **Closed-door hiring committee pre-mortem:** Simulate a six-month-ahead, three-persona hiring debrief with staged evidence-based debate, an official rejection autopsy, and three challengeable objections. Defend a veto in a two-minute no-hints broken-code exercise; a verified defense can flip the committee verdict, and one click turns the objections into roadmap tasks.
- **Profile import:** Upload a PDF resume (up to 5 MB) to extract editable profile details and project summaries. Scan a GitHub username against the live public REST API to import repository metadata and languages. Imported evidence stays in `localStorage`; no account is required.
- **Discover careers:** Generate personalized technology career paths with match scores, India salary ranges, demand, and skill comparisons.
- **Skill assessment:** Take a six-question role-focused diagnostic with deterministic multiple-choice scoring and AI feedback on a practical scenario.
- **Skill gap analysis:** Compare current and target proficiency, rank missing skills, and estimate learning effort.
- **AI learning roadmap:** Generate a four-phase plan with weekly time bounds, milestones, and checkable learning and build tasks.
- **Practical projects:** Explore portfolio-ready project plans with build blueprints, deliverables, status tracking, and resume bullet previews.
- **Progress tracker:** Track readiness, tasks, learning hours, milestones, project status, skill growth, journey steps, and recent activity.
- **Opportunity prep:** Practise role-specific interview questions with AI feedback, review study topics, and complete a resume and application checklist.

## Tech stack

- Next.js App Router and React
- TypeScript
- Tailwind CSS
- Recharts for progress and skill visualizations
- Lucide React for icons
- Browser `localStorage` through `CareerContext` (`career_companion_v1`)
- Google Gemini API through `@google/genai`, called only from server-side API routes

### AI tools, APIs, and models

Gemini requests try **`gemini-2.5-flash`**, **`gemini-2.5-flash-lite`**, and **`gemini-2.0-flash`**, with a single fast retry and failover for temporary 429/500/503/UNAVAILABLE failures. Gemini 2.5 calls set a zero thinking budget for lower latency. Since this project's key previously returned a 404 for `gemini-2.5-flash`, the app also retains the already-proven **`gemini-3.8-flash`** and **`gemini-3.5-flash-lite`** as compatibility fallbacks. The successful model depends on the API key's current access.

Add your own Gemini API key to `.env.local`; the key is never sent to the browser.

## Local setup

```bash
git clone https://github.com/chinmayadatta888-cpu/Career_dev.git
cd Career_dev
npm install
```

Copy `.env.local.example` to `.env.local` and set your key:

```text
GEMINI_API_KEY=your_api_key_here
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Select **Just exploring? Load a sample student profile** to try the workflow. Career path samples are available even before a Gemini key is configured.

Run the production checks with:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
