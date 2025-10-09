# 🤖 AI Code Review Bot by Rearway Technologies

An intelligent AI-powered code review assistant that automatically analyzes pull requests and provides actionable improvement suggestions using Claude AI.

---

## 🚀 For Users - Getting Started

### Quick Installation (3 clicks!)

1. **Install from GitHub Marketplace**
   - Visit the GitHub Marketplace
   - Search for "AI Code Review Bot"
   - Click "Install"

2. **Select Repositories**
   - Choose which repositories to enable
   - Click "Install & Authorize"

3. **That's it!** 🎉
   - Open any pull request
   - The bot will automatically review it within minutes
   - No configuration needed - works out of the box

### What You'll Get

Every time you open a pull request, you'll receive:

- **🔍 Line-by-Line Reviews** - Specific suggestions directly on your code with severity levels:
  - 🔴 **Critical** - Security issues, bugs
  - ⚠️ **Warning** - Performance issues, best practices
  - ℹ️ **Info** - Code quality improvements

### Supported Languages

✅ JavaScript & TypeScript
✅ Python
✅ Java
✅ Go
✅ And more!

### Need Help?

- **Documentation**: [https://www.rearway.com/docs](https://www.rearway.com/docs)
- **Support**: support@rearway.com
- **Feature Requests**: Open an issue on GitHub

---

## 🏢 About Rearway Technologies

Built with ❤️ by [Rearway Technologies](https://www.rearway.com) - your partner in AI-powered development tools.

---

## 🔧 For Developers - Self-Hosting

Want to run your own instance? See [SELF_HOSTING.md](./SELF_HOSTING.md) for detailed setup instructions.

---

## ✨ Features

### 🔍 **Automated Code Analysis**
AI-powered analysis of code changes using Claude AI

### 💬 **Smart Comments**
Context-aware suggestions with severity levels (info, warning, critical)

### 🔐 **Secure Authentication**
GitHub App authentication with JWT

### ⚡ **Queue-Based Processing**
Background job processing with BullMQ and Redis for reliable delivery

### 🎯 **Smart Filtering**
- File type filtering (.js, .ts, .py, .java, .go)
- Duplicate comment prevention
- Minimum change threshold (5 lines)

### ♻️ **Retry Logic**
Automatic retry on failures with exponential backoff

### 📝 **Audit Logging**
Complete audit trail of all AI analyses

---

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
│  PostgreSQL  │        │  Claude API  │
│  (Database)  │        │   (AI Model) │
└──────────────┘        └──────────────┘
```

---

## 🛠️ Technology Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL with TypeORM
- **Queue**: BullMQ with Redis
- **AI**: Anthropic Claude API
- **GitHub**: GitHub App with REST API
- **Testing**: Jest

---

## 🧪 Testing

```bash
# Unit tests
yarn test

# Test coverage
yarn test:cov

# E2E tests
yarn test:e2e
```

---

## 🤝 Contributing

We welcome contributions! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Submit a pull request

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🆘 Support

For issues and questions:
- 📧 Email: support@rearway.com
- 🐛 Issues: [GitHub Issues](https://github.com/rearway/ai-code-review-bot/issues)
- 📖 Docs: [https://www.rearway.com/docs](https://www.rearway.com/docs)

---

**Powered by Claude AI • Built by [Rearway Technologies](https://www.rearway.com)**
