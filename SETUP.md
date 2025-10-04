# Quick Setup Guide

## Prerequisites

Before you begin, ensure you have:
- Node.js 18+ and Yarn installed
- PostgreSQL 14+ running
- Redis 6+ running
- GitHub App created (see below)
- OpenAI API key

## Step 1: Install Dependencies

```bash
yarn install
```

## Step 2: Setup GitHub App

1. Go to **GitHub Settings** → **Developer settings** → **GitHub Apps** → **New GitHub App**

2. Fill in the details:
   - **GitHub App name**: Your bot name (e.g., "AI Code Review Bot")
   - **Homepage URL**: Your app URL
   - **Webhook URL**: `https://your-domain.com/webhook/github`
   - **Webhook secret**: Generate a strong random secret

3. Set **Permissions**:
   - **Repository permissions**:
     - Pull requests: **Read & write**
     - Contents: **Read-only**
     - Metadata: **Read-only**

4. **Subscribe to events**:
   - ✅ Pull request

5. After creating:
   - Note down the **App ID**
   - Generate and download the **Private Key** (PEM file)

6. Install the app on your repositories

## Step 3: Setup OpenAI

1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy and save it securely

## Step 4: Configure Environment

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and fill in:

```env
# Application
NODE_ENV=development
PORT=3000

# Database - Create this database first!
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=ai_review_bot

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# GitHub App
GITHUB_APP_ID=123456
GITHUB_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----
Your private key content here
-----END RSA PRIVATE KEY-----"
GITHUB_WEBHOOK_SECRET=your_webhook_secret

# OpenAI
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_MODEL=gpt-4-turbo
```

## Step 5: Setup Database

```bash
# Create PostgreSQL database
createdb ai_review_bot

# Or using psql
psql -U postgres -c "CREATE DATABASE ai_review_bot;"
```

The application will auto-create tables on first run (in development mode).

## Step 6: Start Services

### Terminal 1 - Start PostgreSQL (if not already running)
```bash
# macOS with Homebrew
brew services start postgresql

# Linux
sudo systemctl start postgresql

# Docker
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:14
```

### Terminal 2 - Start Redis
```bash
# Direct
redis-server

# Docker
docker run -d -p 6379:6379 redis:6-alpine
```

### Terminal 3 - Start Application
```bash
yarn start:dev
```

## Step 7: Test the Setup

The application should start with output similar to:

```
🚀 AI Code Review Bot running on: http://localhost:3000
📝 Webhook endpoint: http://localhost:3000/webhook/github
📊 Admin stats: http://localhost:3000/admin/stats
```

Test the health:

```bash
# Check admin stats
curl http://localhost:3000/admin/stats

# Expected response:
{
  "repositories": { "total": 0 },
  "pullRequests": { "total": 0 },
  "aiAnalysis": {
    "totalAnalyses": 0,
    "successful": 0,
    "failed": 0,
    "successRate": 0
  },
  "tokens": {
    "totalUsed": 0,
    "estimatedCost": 0
  },
  "performance": {
    "avgDurationMs": 0
  }
}
```

## Step 8: Expose Webhook (for local testing)

Use ngrok or similar to expose your local server:

```bash
# Install ngrok: https://ngrok.com/download
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Update your GitHub App webhook URL to: https://abc123.ngrok.io/webhook/github
```

## Step 9: Test with a Pull Request

1. Open a test PR in a repository where your app is installed
2. Check the application logs - you should see:
   ```
   Received GitHub webhook: pull_request
   Processing PR #1 in owner/repo
   Queued review job for PR #1
   ```

3. Watch the queue process:
   ```
   Processing PR review job for owner/repo#1
   Found X changed files
   Reviewing Y files (filtered from X)
   Generated Z comments from AI
   Successfully posted Z comments to GitHub
   PR review completed in Xms with Y tokens
   ```

4. Check the PR on GitHub - you should see AI comments!

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
pg_isready

# Check connection
psql -U postgres -d ai_review_bot -c "SELECT 1;"
```

### Redis Connection Issues

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG
```

### Webhook Not Triggering

1. Check GitHub App settings → Advanced → Recent Deliveries
2. Look for failed webhook deliveries
3. Check the payload and response
4. Verify webhook URL is accessible
5. Check webhook secret matches

### Build Errors

```bash
# Clean and rebuild
rm -rf dist node_modules
yarn install
yarn build
```

### OpenAI API Errors

- Verify API key is valid
- Check you have credits in your OpenAI account
- Check rate limits: https://platform.openai.com/account/rate-limits

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production`
2. Use strong passwords and secrets
3. Enable SSL/TLS for database
4. Use managed PostgreSQL (AWS RDS, etc.)
5. Use managed Redis (AWS ElastiCache, etc.)
6. Set up monitoring and logging
7. Configure backups
8. Use a process manager (PM2, systemd)
9. Set up reverse proxy (nginx)
10. Enable HTTPS

See `README.md` for detailed deployment instructions.

## Need Help?

- Check the logs in the console
- Review `README.md` for comprehensive documentation
- Check GitHub App settings
- Verify environment variables
- Test database/Redis connections
