# 🔧 Self-Hosting Guide

This guide is for developers who want to run their own instance of the AI Code Review Bot.

> **Note**: Most users should install the bot from GitHub Marketplace instead. See [README.md](./README.md) for user installation instructions.

---

## 📋 Prerequisites

- **Node.js** 18+ and Yarn
- **PostgreSQL** 14+
- **Redis** 6+
- **GitHub App** credentials (you'll create this)
- **Anthropic API** key

---

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ai-code-review-bot
```

### 2. Install Dependencies

```bash
yarn install
```

### 3. Create Environment File

```bash
cp .env.example .env
```

### 4. Set Up GitHub App

#### Create a GitHub App

1. Go to **GitHub Settings** → **Developer settings** → **GitHub Apps**
2. Click **"New GitHub App"**
3. Fill in the details:

**Basic Information:**
- **GitHub App name**: `your-app-name` (must be unique)
- **Homepage URL**: `https://your-domain.com`
- **Webhook URL**: `https://your-domain.com/webhook/github`
- **Webhook secret**: Generate a random secret (save this!)

**Permissions:**
- **Repository permissions**:
  - Pull requests: **Read & Write**
  - Contents: **Read**
  - Issues: **Read & Write** (for welcome messages)
  - Metadata: **Read**

**Subscribe to events:**
- [x] Installation
- [x] Pull request
- [x] Pull request review comment

4. Click **"Create GitHub App"**

#### Generate Private Key

1. After creation, scroll to **"Private keys"**
2. Click **"Generate a private key"**
3. Download the `.pem` file
4. Save the private key content for `.env`

#### Install the App

1. Go to your GitHub App settings
2. Click **"Install App"**
3. Select the repositories you want to enable
4. Click **"Install"**

### 5. Get Anthropic API Key

1. Visit [Anthropic Console](https://console.anthropic.com/)
2. Create an account or sign in
3. Go to **API Keys**
4. Create a new API key
5. Copy the key (starts with `sk-ant-`)

### 6. Configure Environment Variables

Edit `.env` with your values:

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
GITHUB_APP_ID=123456                    # From GitHub App settings
GITHUB_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
Your private key content here
-----END PRIVATE KEY-----"              # From downloaded .pem file
GITHUB_WEBHOOK_SECRET=your_webhook_secret   # Secret you generated

# Anthropic (Claude)
ANTHROPIC_API_KEY=sk-ant-your-api-key-here
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
```

### 7. Set Up Database

```bash
# Create PostgreSQL database
createdb ai_review_bot

# Or using psql
psql -U postgres
CREATE DATABASE ai_review_bot;
\q
```

The application will automatically create tables on first run (via TypeORM synchronize in development).

### 8. Start Redis

```bash
# macOS (with Homebrew)
brew services start redis

# Linux
sudo systemctl start redis

# Or run directly
redis-server
```

### 9. Run the Application

```bash
# Development mode with hot reload
yarn start:dev

# Production build
yarn build
yarn start:prod
```

The application should now be running on `http://localhost:3000`

### 10. Expose to Internet (Development)

For development, use a tunneling service to expose your local server:

#### Using ngrok:

```bash
# Install ngrok
brew install ngrok  # macOS
# or download from https://ngrok.com

# Start tunnel
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`) and update your GitHub App's webhook URL to:
```
https://abc123.ngrok.io/webhook/github
```

---

## 🚀 Production Deployment

### Option 1: Railway (Easiest)

1. **Create Railway account**: https://railway.app
2. **New Project** → **Deploy from GitHub**
3. **Add PostgreSQL**:
   - Click **"+ New"** → **Database** → **PostgreSQL**
   - Railway will auto-configure `DATABASE_URL`
4. **Add Redis**:
   - Click **"+ New"** → **Database** → **Redis**
   - Railway will auto-configure `REDIS_URL`
5. **Configure environment variables** in Railway dashboard
6. **Deploy**

**Cost**: ~$20-40/month

### Option 2: Heroku

```bash
# Install Heroku CLI
brew install heroku

# Login
heroku login

# Create app
heroku create your-app-name

# Add PostgreSQL
heroku addons:create heroku-postgresql:mini

# Add Redis
heroku addons:create heroku-redis:mini

# Set environment variables
heroku config:set GITHUB_APP_ID=123456
heroku config:set GITHUB_WEBHOOK_SECRET=your_secret
heroku config:set ANTHROPIC_API_KEY=sk-ant-your-key
# ... (set all other vars)

# Deploy
git push heroku main
```

**Cost**: ~$25-50/month

### Option 3: Docker + AWS/GCP

#### Build Docker Image

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
COPY yarn.lock ./

RUN yarn install --production

COPY . .

RUN yarn build

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

#### Build and Push

```bash
# Build
docker build -t ai-code-review-bot .

# Tag for registry
docker tag ai-code-review-bot:latest your-registry/ai-code-review-bot:latest

# Push
docker push your-registry/ai-code-review-bot:latest
```

#### Docker Compose (Local/VPS)

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      REDIS_HOST: redis
      # Add all other env vars
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:14-alpine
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

Run with:
```bash
docker-compose up -d
```

**Cost**: ~$50-100/month (AWS EC2 + RDS + ElastiCache)

---

## 📊 Database Migrations

For production, disable auto-sync and use migrations:

### Update `src/config/database.config.ts`

```typescript
synchronize: process.env.NODE_ENV === 'development',  // Only in dev
migrations: ['dist/migrations/*.js'],
migrationsRun: true,
```

### Generate Migration

```bash
yarn typeorm migration:generate -n InitialSchema
```

### Run Migration

```bash
yarn typeorm migration:run
```

---

## 🔧 Configuration

### Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | Yes | `development` | Environment mode |
| `PORT` | No | `3000` | Server port |
| `DB_HOST` | Yes | - | PostgreSQL host |
| `DB_PORT` | No | `5432` | PostgreSQL port |
| `DB_USERNAME` | Yes | - | Database user |
| `DB_PASSWORD` | Yes | - | Database password |
| `DB_DATABASE` | Yes | - | Database name |
| `REDIS_HOST` | Yes | - | Redis host |
| `REDIS_PORT` | No | `6379` | Redis port |
| `REDIS_PASSWORD` | No | - | Redis password |
| `GITHUB_APP_ID` | Yes | - | GitHub App ID |
| `GITHUB_PRIVATE_KEY` | Yes | - | GitHub App private key |
| `GITHUB_WEBHOOK_SECRET` | Yes | - | Webhook secret |
| `ANTHROPIC_API_KEY` | Yes | - | Anthropic API key |
| `ANTHROPIC_MODEL` | No | `claude-3-5-sonnet-20241022` | Claude model |

---

## 🧪 Testing

### Run Tests

```bash
# Unit tests
yarn test

# Watch mode
yarn test:watch

# Coverage
yarn test:cov

# E2E tests
yarn test:e2e
```

### Manual Testing

1. Create a test repository
2. Install your GitHub App on it
3. Open a pull request
4. Check logs: `tail -f logs/app.log` (if configured)
5. Verify bot posts review comments

---

## 📈 Monitoring

### Health Check

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "uptime": 12345
}
```

### Logs

Application logs are output to console. For production:

```bash
# Using PM2
pm2 start dist/main.js --name ai-review-bot
pm2 logs ai-review-bot

# Using systemd
journalctl -u ai-review-bot -f
```

### Recommended Monitoring Tools

- **Sentry**: Error tracking
- **DataDog**: Performance monitoring
- **LogDNA/LogRocket**: Log aggregation
- **UptimeRobot**: Uptime monitoring

---

## 🔒 Security

### Production Checklist

- [ ] Use strong database passwords
- [ ] Enable SSL for database connections
- [ ] Rotate GitHub webhook secret regularly
- [ ] Keep Anthropic API key secure (never commit to git)
- [ ] Enable HTTPS (use Let's Encrypt)
- [ ] Set up reverse proxy (nginx)
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up firewall rules
- [ ] Regular security updates

### SSL/HTTPS Setup

Use nginx as reverse proxy:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🐛 Troubleshooting

### Bot not responding to PRs

1. **Check webhook delivery**:
   - GitHub App → Advanced → Recent Deliveries
   - Look for failed requests

2. **Check logs**:
   ```bash
   yarn start:dev
   # Look for errors in console
   ```

3. **Verify webhook signature**:
   - Ensure `GITHUB_WEBHOOK_SECRET` matches GitHub App settings

### Database connection errors

```bash
# Test PostgreSQL connection
psql -h localhost -U your_username -d ai_review_bot
```

### Redis connection errors

```bash
# Test Redis connection
redis-cli ping
# Should return: PONG
```

### AI analysis failing

1. **Check Anthropic API key**:
   ```bash
   curl https://api.anthropic.com/v1/messages \
     -H "x-api-key: $ANTHROPIC_API_KEY" \
     -H "anthropic-version: 2023-06-01"
   ```

2. **Check API rate limits**: Anthropic has rate limits per tier

3. **Review logs**: Check `src/ai/ai.service.ts` error messages

---

## 📦 Project Structure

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

---

## 🤝 Contributing

See main [README.md](./README.md#contributing) for contribution guidelines.

---

## 📄 License

MIT License - see [LICENSE](./LICENSE) file for details.

---

## 🆘 Need Help?

- **Email**: support@rearway.com
- **Issues**: [GitHub Issues](https://github.com/rearway/ai-code-review-bot/issues)
- **Docs**: [https://www.rearway.com/docs](https://www.rearway.com/docs)

---

**Built with ❤️ by [Rearway Technologies](https://www.rearway.com)**
