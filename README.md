# 🤖 AI Code Review Bot

An intelligent GitHub-integrated bot that automatically reviews pull requests, analyzes code quality, detects potential issues, and provides smart improvement suggestions using AI.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Testing](#testing)
- [Development](#development)

## 🎯 Overview

This bot automates code reviews for GitHub repositories by:
1. Listening to pull request events via webhooks
2. Fetching changed files and analyzing them with AI
3. Posting intelligent review comments with severity levels
4. Tracking all analyses for audit and cost monitoring

## ✨ Features

- **🔍 Automated Code Analysis**: AI-powered analysis of code changes
- **💬 Smart Comments**: Context-aware suggestions with severity levels (info, warning, critical)
- **🔐 Secure Authentication**: GitHub App authentication with JWT
- **⚡ Queue-Based Processing**: Background job processing with BullMQ and Redis
- **📊 Analytics Dashboard**: Track AI usage, token consumption, and review metrics
- **🎯 Smart Filtering**:
  - File type filtering (.js, .ts, .py, .java, .go)
  - Duplicate comment prevention
  - Minimum change threshold (5 lines)
- **♻️ Retry Logic**: Automatic retry on failures with exponential backoff
- **📝 Audit Logging**: Complete audit trail of all AI analyses

## 🏗️ Architecture

```
┌─────────────┐
│   GitHub    │
│  (Webhook)  │
└──────┬──────┘
       │
       v
┌─────────────────────────────────────────┐
│         NestJS Application              │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │   Webhook Controller             │  │
│  │   - Signature Verification       │  │
│  │   - Event Processing             │  │
│  └─────────────┬────────────────────┘  │
│                │                        │
│                v                        │
│  ┌──────────────────────────────────┐  │
│  │   BullMQ Queue (Redis)           │  │
│  │   - Job Management               │  │
│  │   - Rate Limiting                │  │
│  └─────────────┬────────────────────┘  │
│                │                        │
│                v                        │
│  ┌──────────────────────────────────┐  │
│  │   Review Processor               │  │
│  │   - Fetch PR Files               │  │
│  │   - AI Analysis                  │  │
│  │   - Comment Filtering            │  │
│  └─────────────┬────────────────────┘  │
│                │                        │
│                v                        │
│  ┌──────────────────────────────────┐  │
│  │   GitHub Service                 │  │
│  │   - Post Comments                │  │
│  └──────────────────────────────────┘  │
│                                         │
└─────────────────────────────────────────┘
       │                        │
       v                        v
┌──────────────┐        ┌──────────────┐
│  PostgreSQL  │        │   OpenAI API │
│  (Database)  │        │   (AI Model) │
└──────────────┘        └──────────────┘
```

## 🛠️ Technology Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL with TypeORM
- **Queue**: BullMQ with Redis
- **AI**: OpenAI API (GPT-4 Turbo)
- **GitHub**: GitHub App with REST API
- **Testing**: Jest
- **Validation**: class-validator, class-transformer

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and Yarn
- PostgreSQL 14+
- Redis 6+
- GitHub App credentials
- OpenAI API key

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd ai-code-review-bot
```

2. **Install dependencies**
```bash
yarn install
```

3. **Create environment file**
```bash
cp .env.example .env
```

4. **Configure environment variables** (see [Configuration](#configuration))

5. **Setup database**
```bash
# Create PostgreSQL database
createdb ai_review_bot

# The application will auto-sync tables in development mode
```

6. **Start Redis**
```bash
redis-server
```

7. **Run the application**
```bash
# Development mode with hot reload
yarn start:dev

# Production mode
yarn build
yarn start:prod
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Application
NODE_ENV=development
PORT=3000

# Database (PostgreSQL)
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=your_username
DB_PASSWORD=your_password
DB_DATABASE=ai_review_bot

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# GitHub App Configuration
GITHUB_APP_ID=your_app_id
GITHUB_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----"
GITHUB_WEBHOOK_SECRET=your_webhook_secret

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-4-turbo
```



### GitHub App Setup

1. **Create a GitHub App**
   - Go to GitHub Settings → Developer settings → GitHub Apps
   - Click "New GitHub App"

2. **Configure the App**
   - **Webhook URL**: `https://your-domain.com/webhook/github`
   - **Webhook Secret**: Generate a random secret
   - **Permissions**:
     - Pull requests: Read & Write
     - Contents: Read
     - Metadata: Read
   - **Subscribe to events**:
     - Pull request

3. **Download Private Key**
   - After creation, generate and download the private key
   - Add the content to `GITHUB_PRIVATE_KEY` in `.env`

4. **Install the App**
   - Install the app on your target repositories

## 📚 API Documentation

### Webhook Endpoint

**POST** `/webhook/github`

Receives GitHub webhook events for pull requests.

**Headers**:
- `x-hub-signature-256`: GitHub signature for verification
- `x-github-event`: Event type (e.g., "pull_request")

### Review APIs

**GET** `/reviews/:prId`

Get all review comments for a specific pull request.

**Response**:
```json
{
  "pullRequest": {
    "id": "uuid",
    "number": 42,
    "title": "Fix bug",
    "author": "username",
    "status": "open",
    "createdAt": "2024-01-01T00:00:00Z"
  },
  "comments": [
    {
      "id": "uuid",
      "filePath": "src/index.ts",
      "lineNumber": 42,
      "comment": "Consider handling null cases",
      "severity": "warning",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "totalComments": 1
}
```

### Analysis Logs

**GET** `/logs/:prId`

Get AI analysis logs for a specific pull request.

**Response**:
```json
{
  "pullRequest": {
    "id": "uuid",
    "number": 42,
    "title": "Fix bug"
  },
  "logs": [
    {
      "id": "uuid",
      "modelUsed": "gpt-4-turbo",
      "tokenUsage": 1500,
      "durationMs": 2340,
      "status": "success",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "totalLogs": 1
}
```

### Admin APIs

**GET** `/admin/repositories`

List all connected repositories.

**GET** `/admin/repositories/:repoId/pull-requests`

List all pull requests for a repository.

**GET** `/admin/stats`

Get comprehensive analytics.

**Response**:
```json
{
  "repositories": {
    "total": 5
  },
  "pullRequests": {
    "total": 150
  },
  "aiAnalysis": {
    "totalAnalyses": 145,
    "successful": 140,
    "failed": 5,
    "successRate": 97
  },
  "tokens": {
    "totalUsed": 245000,
    "estimatedCost": 7.35
  },
  "performance": {
    "avgDurationMs": 2400
  }
}
```

## 🧪 Testing

### Run Unit Tests
```bash
yarn test
```

### Run Tests with Coverage
```bash
yarn test:cov
```

### Run E2E Tests
```bash
yarn test:e2e
```

## 🔧 Development

### Project Structure

```
src/
├── ai/                    # AI service for code analysis
│   ├── ai.service.ts
│   ├── ai.service.spec.ts
│   └── ai.module.ts
├── api/                   # REST API controllers
│   ├── admin.controller.ts
│   ├── reviews.controller.ts
│   ├── logs.controller.ts
│   └── api.module.ts
├── config/                # Configuration
│   ├── env.validation.ts
│   └── database.config.ts
├── entities/              # TypeORM entities
│   ├── repository.entity.ts
│   ├── pull-request.entity.ts
│   ├── review-comment.entity.ts
│   └── ai-analysis-log.entity.ts
├── github/                # GitHub integration
│   ├── github-auth.service.ts
│   ├── github.service.ts
│   └── github.module.ts
├── queue/                 # BullMQ queue processing
│   ├── review.processor.ts
│   └── queue.module.ts
├── services/              # Database services
│   ├── repository.service.ts
│   ├── pull-request.service.ts
│   ├── review-comment.service.ts
│   ├── ai-analysis-log.service.ts
│   └── services.module.ts
├── webhook/               # Webhook handling
│   ├── webhook.controller.ts
│   └── webhook.module.ts
├── app.module.ts
└── main.ts
```

### Business Logic

**File Filtering**:
- Only reviews: `.js`, `.ts`, `.py`, `.java`, `.go`
- Minimum 5 lines of changes
- Must have a valid diff patch

**Duplicate Prevention**:
- Checks existing comments before posting
- Filters by file path and line number

**Rate Limiting**:
- Queue concurrency: 3 jobs
- Rate limit: 10 jobs per minute
- 1-second delay between AI calls

**Retry Strategy**:
- 3 retry attempts on failure
- Exponential backoff (5s base delay)

## 🚀 Deployment

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
COPY yarn.lock ./

RUN yarn install --production

COPY . .

RUN yarn build

CMD ["node", "dist/main.js"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: ai_review_bot
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:6-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong database passwords
- [ ] Enable SSL for database connections
- [ ] Set up monitoring (e.g., Sentry, DataDog)
- [ ] Configure log aggregation
- [ ] Set up backup for PostgreSQL
- [ ] Use Redis persistence
- [ ] Configure reverse proxy (nginx)
- [ ] Enable HTTPS
- [ ] Set up CI/CD pipeline

## 📊 Monitoring

The bot logs all activities:
- Webhook events received
- Queue jobs processed
- AI analysis results
- GitHub API calls
- Errors and failures

Monitor via:
- Application logs
- Admin stats endpoint: `GET /admin/stats`
- BullMQ dashboard (optional)
- Database queries for audit trail

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For issues and questions:
- Open an issue on GitHub
- Check existing documentation
- Review the code comments

---

Built with ❤️ using NestJS and OpenAI
