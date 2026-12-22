# Digital ACE - Learn Data Analysis

Welcome to Digital ACE — your personal learning companion for data analysis, programming, and career skills.

---

## 🚀 Quick Start

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

The app opens at `http://localhost:5173`.

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

### Tests

```bash
npm test -- --run
```

---

## 📱 Features

### Login Page
- Aurora drifting background with animated wave tracks
- Sliding pill tabs to switch between **Sign in** and **Register**
- Gradient headline and stylized form inputs
- Works with any valid email + any non-empty password (mock mode)

### Dashboard
- **5 metric cards** showing: Easy to use (85%), Tasks completed (78%), Search time reduced (40%), Would recommend (88%), Rating (4.5/5)
- Light mode: white text on cards; Dark mode: emerald-green text
- "View roadmap" link and weekly progress chart
- 9-day streak counter and 12 hrs/week target

### Progress Tracker
- **7-step journey map**: Excel → SQL → Python → Visualization → Power BI → Real-World Projects → Review
- **Reset roadmap progress** button (red danger) — resets all completed steps back to start
- Completion percentage and next action displayed
- Weekly target and streak tracking

### Resource Library
- Browse curated learning resources by category
- Filter by topic, skill, level, format, cost
- **"Great for Gigs"** banner button (opens external gig-preparation resources)
- Resource cards with title, provider, level, format, estimated hours
- Verified links open in new tab with `noopener,noreferrer`

### Profile Onboarding (5 steps)
1. **Personal Info** — Name, university, degree, semester
2. **Choose your goal** — Data Analyst, Software Developer, AI/ML Engineer, Web Developer, Cybersecurity, Cloud Engineer, or Other
3. **Rate your skills** — Select comfort level (Beginner/Intermediate/Advanced) for each skill
4. **Learning preferences** — Hours/week, format (interactive/video/reading), language, budget
5. **Expectations & challenges** — Share your goals and current difficulties

Click **"Generate my roadmap"** to complete onboarding and get your personalized 7-step roadmap.

### Theme Toggle
- Click the **moon/sun icon** in the top right navbar to switch between light and dark mode
- Preference saves to your browser storage
- In light mode: dashboard text is white; in dark mode: emerald-primary green

### Navbar (Top Right)
- **Theme toggle** — Switch light/dark mode
- **Notifications bell** — View alerts
- **Account menu** — See your email and role, navigate to profile/settings

### Roadmap Page
- Visual progress bars for each step
- Steps status: `not_started`, `in_progress`, `completed`
- Click step titles to navigate or update status

---

## 💡 How to Use

1. **Visit the site** at `http://localhost:5173` (or the deployed URL)
2. **Sign in** — Use the login page with aurora background
   - Or register for a new account
3. **Complete onboarding** — The profile wizard guides you through 5 steps:
   - Pick your learning goal
   - Rate your existing skills
   - Set your weekly study time
   - Share what you want to achieve
4. **Explore the dashboard** — View your metric cards, progress streak, and quick links
5. **Browse resources** — Visit the Resource Library to find articles, tutorials, and courses
6. **Track your roadmap** — Monitor your 7-step journey and reset anytime
7. **Toggle themes** — Use the moon/sun icon for light or dark mode

---

## 📸 Screenshots

Below are the actual screenshots from the running project (rendered on GitHub):

| Page | Screenshot |
|---|---|
| **Login** | ![Login Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/login.png) - Aurora background with wave tracks, pill tabs, gradient headline |
| **Dashboard** | ![Dashboard Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/dashboard.png) - Metric cards, light/dark mode, roadmap link |
| **Progress** | ![Progress Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/progress.png) - 7-step journey map, reset button, completion percentage |
| **Resource Library** | ![Resources Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/resources.png) - Category chips, resource cards, "Great for Gigs" banner |
| **Profile Wizard** | ![Profile Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/profile.png) - 5-step onboarding with goal chips and textareas |
| **Topbar** | ![Topbar Page](https://raw.githubusercontent.com/erroradityamishra/digital-ace/main/public/navbar.png) - Theme toggle, search, notifications, account menu |

*Add high-res screenshots to `public/` folder and commit them to update the images.*

---

## 🛠️ Available Commands

| Command | What it does |
|---|---|
| `npm install` | Install all dependencies |
| `npm run dev` | Start development server at `localhost:5173` |
| `npm run build` | Build production bundle (output in `dist/`) |
| `npm run lint` | Check code for linting errors |
| `npm test -- --run` | Run the test suite (48 tests) |

---

## 📝 Notes

- The app works offline with mock data by default
- No backend setup required — all data persists in localStorage
- Toggle light/dark mode via the navbar icon
- Reset your roadmap anytime from the Progress page
- All resource links are verified HTTPS URLs

---

*Digital ACE — Learn data analysis, build projects, and prepare for gigs.*
