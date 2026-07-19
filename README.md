# YouTube Category Viewer

A Next.js MVP app that fetches YouTube videos by category and displays them ranked by view count (highest to lowest).

## Tech Stack

- **Next.js 16** + TypeScript — App Router, Server Components
- **Tailwind CSS 4** — Utility-first styling
- **PostgreSQL** + **Prisma** — Database ORM
- **YouTube Data API v3** — Video data source
- **Lucide React** — Icons

> Note: The user requested Vite, but Next.js has its own optimized build system (Webpack/Turbopack). Using Vite alongside Next.js would be redundant and cause conflicts. This project uses Next.js's native tooling which is production-ready and recommended.

## Features

- 🎬 Browse YouTube videos by category
- 📊 Ranked by view count (highest first)
- 🔄 One-click sync with YouTube API
- 📱 Responsive grid layout
- ⚡ Real-time category filtering
- 🎯 Rank badges, view/like/comment stats

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/mckim903/youtube-category-viewer.git
cd youtube-category-viewer
npm install
```

### 2. Database Setup

Set up PostgreSQL locally or use a cloud provider (Supabase, Railway, Neon):

```bash
# Update .env.local with your DB connection string
DATABASE_URL="postgresql://user:password@localhost:5432/youtube_viewer"
```

Run Prisma migrations:

```bash
npx prisma migrate dev --name init
```

### 3. YouTube API Key

Get your API key from [Google Cloud Console](https://console.cloud.google.com/):

1. Create a project
2. Enable **YouTube Data API v3**
3. Create credentials → API Key
4. Add to `.env.local`:

```env
YOUTUBE_API_KEY=your_youtube_api_key_here
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. First Sync

Click the **"Sync"** button in the top-right to fetch videos from YouTube API.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/categories` | GET | List all video categories |
| `/api/videos` | GET | List videos (optional `?categoryId=` filter) |
| `/api/sync` | POST | Fetch & store latest videos from YouTube |

## YouTube Categories Supported

- Music, Gaming, Sports, Entertainment
- News & Politics, Science & Technology
- Education, Comedy, Film & Animation
- And 20+ more categories

## Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel --prod
```

Add environment variables in Vercel Dashboard:
- `DATABASE_URL`
- `YOUTUBE_API_KEY`

### Self-Hosted

```bash
npm run build
npm start
```

## License

MIT

---

Built by Hui with AI assistance 🦉