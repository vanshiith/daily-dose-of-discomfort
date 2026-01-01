# Discomfort

A behavior-change app that helps users build consistency through one small, intentionally uncomfortable action per day.

## Core Principles

- **No streaks** - Progress is cumulative and never resets
- **Recovery-first** - Coming back after a lapse is treated as success, not failure
- **One action per day** - Simple, focused, achievable
- **Personalized actions** - AI-generated based on your custom identity
- **One-tap logging** - Minimal friction to record progress

## Tech Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth)
- **AI**: OpenAI GPT-4 for personalized action generation
- **Deployment**: Vercel (recommended)

## Features

✅ User authentication (email/password)
✅ Custom identity descriptions (user-typed)
✅ AI-generated personalized daily actions
✅ One-tap proof logging
✅ Cumulative proof counter (never resets)
✅ Lapse detection with recovery-first messaging
✅ Action caching to avoid regeneration

## Setup Instructions

### 1. Clone and Install

```bash
cd discomfort
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Copy your project URL and anon key
3. Run the SQL in `supabase-schema.sql` in the Supabase SQL Editor
   - This creates tables, RLS policies, and triggers

### 3. Get OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Create an API key
3. Add credits (actions cost ~$0.01 per user per day)

### 4. Configure Environment Variables

Create `.env.local` in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-key
```

**Where to find these:**
- Supabase URL & Keys: Project Settings → API
- OpenAI API Key: platform.openai.com → API Keys

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add environment variables in Vercel dashboard
```

Or connect your GitHub repo to Vercel for automatic deployments.

## Database Schema

```sql
profiles
├─ id (UUID, FK to auth.users)
├─ email
├─ identity_description (user's custom typed identity)
├─ proof_count (cumulative, never decrements)
└─ last_action_date

proofs
├─ id
├─ user_id (FK to profiles)
├─ action_description
├─ date
└─ created_at

daily_actions (cache)
├─ id
├─ user_id (FK to profiles)
├─ action_text (AI-generated)
├─ date
└─ created_at
```

## User Flow

1. **Signup**
   - Email/password
   - Type custom identity description
   - Example: "Someone who doesn't procrastinate and follows through on commitments"

2. **Daily Use**
   - See AI-generated personalized action
   - Tap "I did it" to log
   - View cumulative proof count

3. **After Lapse**
   - Welcome-back screen (no shame)
   - Shows days missed
   - Continue to today's action

## API Routes

- `GET /api/actions/today` - Get or generate today's personalized action
- `POST /api/proofs` - Log a proof
- `GET /api/proofs` - Get user's proof history

## How AI Personalization Works

1. User types their identity (e.g., "Someone who takes care of their health")
2. On first daily visit, system calls OpenAI API with:
   - User's identity description
   - Recent actions (to avoid repetition)
3. GPT-4 generates a specific, uncomfortable 5-minute action
4. Action is cached for 24 hours
5. Next day, process repeats with new context

**Example**:
- Identity: "Someone who doesn't procrastinate"
- Generated action: "Send that email you've been putting off for 3+ days"

## Cost Estimates

- **Supabase**: Free tier supports 50k monthly active users
- **OpenAI**: ~$0.01 per user per day (GPT-4)
- **Vercel**: Free tier for hobby projects
- **Total for 100 daily active users**: ~$30/month

## Development Notes

- All user data is protected by Row Level Security (RLS)
- Authentication handled by Supabase Auth
- Actions cached to minimize API costs
- One proof per day enforced at database level (UNIQUE constraint)

## Deployment Checklist

- [ ] Create Supabase project
- [ ] Run database schema SQL
- [ ] Get OpenAI API key
- [ ] Set environment variables
- [ ] Test signup flow
- [ ] Test action generation
- [ ] Test proof logging
- [ ] Deploy to Vercel
- [ ] Add production environment variables

## Security

- Row Level Security (RLS) enabled on all tables
- User can only access their own data
- Service role key used only in API routes (server-side)
- Passwords hashed by Supabase Auth

## Philosophy

This app is built on the insight that people fail at habits not due to low motivation, but because existing systems punish lapses and create guilt, causing abandonment. Discomfort is explicitly recovery-first and anti-streak.

**Every day you come back is a win, regardless of how many you missed.**
