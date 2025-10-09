# 📸 Screenshot Guide for Marketplace

Create these 5 screenshots to showcase CodeGuardian AI (or your chosen name).

---

## Screenshot 1: PR Review in Action (PRIMARY)
**Must-have - This is what users see first**

### What to Show:
- A pull request with bot comments on code
- At least 2-3 review comments visible
- Different severity levels (🔴 Critical, ⚠️ Warning, ℹ️ Info)
- Clean, professional code example

### How to Capture:
1. Create test repository
2. Open a PR with intentional issues:
   ```javascript
   // Example: Security issue
   const query = `SELECT * FROM users WHERE id = ${userId}`;

   // Example: Performance issue
   for (let i = 0; i < items.length; i++) {
     for (let j = 0; j < items.length; j++) {
       // O(n²) algorithm
     }
   }
   ```
3. Wait for bot to review
4. Take screenshot of PR Files tab showing comments
5. Crop to focus on comments

### Annotations to Add:
- Arrow pointing to critical issue: "Catches Security Vulnerabilities"
- Highlight severity icons
- Circle bot username/avatar

### Tools:
- Snagit, CleanShot X, or Skitch
- Figma for annotations

---

## Screenshot 2: Security Issue Detection
**Shows value proposition**

### What to Show:
- Close-up of a critical security issue being flagged
- Bot comment explaining the vulnerability
- Suggested fix

### Example Issues to Capture:
- SQL injection
- XSS vulnerability
- Hardcoded API key
- Insecure password hashing

### Annotations:
- Title: "🔴 Finds Critical Security Issues"
- Highlight the explanation text
- Box around suggested fix

---

## Screenshot 3: Multiple Reviews Overview
**Shows comprehensive analysis**

### What to Show:
- PR overview with multiple bot comments
- GitHub "Files changed" tab with multiple review threads
- Mix of severity levels

### Annotations:
- Title: "Comprehensive Code Analysis"
- Count badge: "12 suggestions in 2 minutes"
- Highlight different file types being reviewed

---

## Screenshot 4: Installation Success
**Shows ease of setup**

### What to Show:
- Welcome issue posted by bot
- Clean, friendly message
- Repository context visible

### Annotations:
- Title: "⚡ Instant Setup - No Configuration"
- Arrow: "Ready to use immediately"
- Highlight welcome message

---

## Screenshot 5: Performance Suggestion
**Shows code quality improvements**

### What to Show:
- Warning-level comment about performance
- Code with inefficiency
- Bot's suggestion for improvement

### Example Code:
```javascript
// Inefficient
const results = array.filter(x => x > 10).map(x => x * 2).filter(x => x < 100);

// Bot suggests combining filters
```

### Annotations:
- Title: "⚡ Performance Optimizations"
- Badge: "Warning - Can be improved"

---

## 🎨 Screenshot Specifications

**Technical Requirements:**
- **Resolution**: 1920x1080px (minimum 1280x720px)
- **Format**: PNG
- **File size**: Under 5MB each
- **Quality**: High resolution, sharp text

**Design Guidelines:**
- Use consistent annotation style across all screenshots
- Colors: Blue (#2563EB) for highlights, Red (#EF4444) for important
- Font: Sans-serif (Arial, Inter, or system font)
- Clean, minimal annotations - don't clutter

---

## 🛠️ Tools for Taking Screenshots

### MacOS:
- Cmd+Shift+4 (native)
- CleanShot X ($29, highly recommended)
- Snagit ($50)

### Windows:
- Windows+Shift+S (native)
- Snagit ($50)
- Greenshot (free)

### Linux:
- Flameshot (free)
- Shutter (free)
- GNOME Screenshot (native)

### Browser Extensions:
- Awesome Screenshot (Chrome/Firefox)
- Full Page Screen Capture (Chrome)

---

## ✏️ Annotation Tools

### Free:
- **Figma** - Import screenshots, add shapes/text
- **Skitch** - Simple annotations
- **GIMP** - Open source image editor
- **Canva** - Add text and arrows

### Paid:
- **Snagit** - Best all-in-one ($50)
- **CleanShot X** - Mac only, elegant ($29)
- **Camtasia** - Video + screenshots ($299)

---

## 📋 Screenshot Workflow

### Step 1: Prepare Test Repository
```bash
# Create test repo with various code issues
# Add files with:
# - Security vulnerabilities
# - Performance issues
# - Code quality problems
# - Different languages (JS, Python, etc.)
```

### Step 2: Install Your Bot
- Install on test repo
- Verify welcome message appears

### Step 3: Create Test PR
- Add files with intentional issues
- Wait 2 minutes for bot review
- Don't merge yet - keep PR open for screenshots

### Step 4: Capture Screenshots
- Use high-resolution display if available
- Zoom browser to 100% (not zoomed in/out)
- Capture clean sections without personal info
- Take multiple angles of same feature

### Step 5: Edit and Annotate
- Crop to focus on important parts
- Add 1-3 annotations per screenshot
- Use consistent style
- Keep it clean and professional

### Step 6: Export
- Save as PNG
- 1920x1080px
- Under 5MB
- Descriptive filename: `screenshot-1-pr-review.png`

---

## 🎯 Quick Example Setup

Create file `vulnerable-code.js` in test PR:

```javascript
const express = require('express');
const app = express();

// Security issue - SQL injection
app.get('/user/:id', (req, res) => {
  const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
  db.query(query); // Bot will flag this
});

// Performance issue - inefficient loop
function processItems(items) {
  const results = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < items.length; j++) {
      if (items[i].id === items[j].parentId) {
        results.push(items[i]); // O(n²) - bot will suggest improvement
      }
    }
  }
  return results;
}

// Code quality - unused variable
const unusedVar = "this is never used";

// Best practice - missing error handling
async function fetchData() {
  const response = await fetch('https://api.example.com/data');
  return response.json(); // No try/catch
}

module.exports = app;
```

Open PR with this file → Bot reviews → Capture screenshots!

---

## 📸 Example Screenshot Names

Save your screenshots with clear names:
```
codeguardian-1-pr-review-overview.png
codeguardian-2-security-detection.png
codeguardian-3-multiple-comments.png
codeguardian-4-welcome-message.png
codeguardian-5-performance-suggestion.png
```

---

## ✅ Before/After Checklist

**Before submitting:**
- [ ] All text is readable (not blurry)
- [ ] No personal information visible (emails, tokens)
- [ ] Annotations are clear and professional
- [ ] Consistent style across all screenshots
- [ ] Images are 1920x1080 or higher
- [ ] File sizes under 5MB
- [ ] Bot username/branding is visible
- [ ] Code examples are realistic and clear

---

## 🎨 Pro Tips

1. **Use dark theme** - Looks more professional
2. **Hide browser bookmarks bar** - Cleaner look
3. **Close unnecessary tabs** - Focus on content
4. **Use realistic repository names** - Not "test-repo-123"
5. **Show timestamps** - Proves it's "instant"
6. **Include GitHub UI** - Users recognize the interface
7. **Zoom appropriately** - 100% or 110%, no more
8. **Natural code** - Real-looking examples, not foo/bar

---

Ready to create amazing screenshots! 🚀
