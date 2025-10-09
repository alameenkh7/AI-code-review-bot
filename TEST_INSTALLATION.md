# 🧪 Testing Installation Welcome Message

## Prerequisites

✅ Installation webhook event enabled in GitHub App settings
✅ Issues permission set to "Read & Write"
✅ Your bot is running and accessible

## Test Steps

### Option 1: Test on a New Repository

1. **Create a test repository**:
   ```bash
   # On GitHub, create a new repository named "test-ai-review-bot"
   ```

2. **Install your app on it**:
   - Go to your GitHub App page
   - Click "Install" or "Configure"
   - Select "Only select repositories"
   - Choose "test-ai-review-bot"
   - Click "Install"

3. **Check for welcome issue**:
   - Go to the test repository
   - Click "Issues" tab
   - You should see: "🤖 AI Code Review Bot - Successfully Installed!"

### Option 2: Test by Reinstalling

1. **Uninstall from existing repo**:
   - Go to a test repository
   - Settings → Integrations & services → Applications
   - Find your app → Configure → Uninstall

2. **Reinstall it**:
   - Go to your GitHub App settings
   - Click "Install"
   - Select the same repository
   - Click "Install"

3. **Check for welcome issue** (same as above)

## Debugging

### If no issue appears:

1. **Check your server logs**:
   ```bash
   yarn start:dev
   # Look for: "Received GitHub webhook: installation"
   # Look for: "Posted welcome issue to owner/repo"
   ```

2. **Check GitHub webhook deliveries**:
   - GitHub App settings → Advanced → Recent Deliveries
   - Find the "installation" event
   - Check the response status (should be 200)
   - Click on it to see request/response details

3. **Common issues**:
   - ❌ No "installation" event in deliveries → Event not subscribed
   - ❌ Event shows but server didn't receive → Check webhook URL
   - ❌ 401/403 error → Check GitHub App permissions (Issues: Read & Write)
   - ❌ 500 error → Check server logs for errors

### Expected Logs

When installation succeeds, you should see:

```
[WebhookController] Received GitHub webhook: installation
[WebhookController] App installed on 1 repositories
[GithubService] Created welcome issue in owner/test-repo
[WebhookController] Posted welcome issue to owner/test-repo
```

## Verification Checklist

- [ ] GitHub App has "Installation" event enabled
- [ ] GitHub App has "Issues: Read & Write" permission
- [ ] Server is running and accessible
- [ ] Webhook URL is correct in GitHub App settings
- [ ] Webhook secret matches .env file
- [ ] Installation creates welcome issue successfully

## Expected Result

You should see an issue like this:

---

**Title**: 🤖 AI Code Review Bot - Successfully Installed!

**Body**:
```
## Welcome to AI Code Review Bot by Rearway Technologies! 🎉

Thank you for installing our AI-powered code review assistant.

### ✅ What happens next?

1. Open a pull request (or push to an existing one)
2. Our bot will automatically review your code within minutes
3. You'll receive:
   - 📝 PR Summary - Overview of all changes
   - 🔍 Line-by-line reviews - Specific suggestions with severity levels
   - 📊 Analytics - Track reviews in your dashboard

[... rest of welcome message ...]
```

---

## Next Steps After Successful Test

Once the welcome message works:
1. ✅ Installation flow is complete
2. ✅ User onboarding is professional
3. 🎯 Ready to implement PR Summary feature
4. 🚀 Prepare for marketplace launch

