# 🧪 Agentic System - Integration Testing & Workflow Guide

## Complete End-to-End Workflow

This guide walks you through testing the entire agentic system from mission creation to team notifications.

---

## Pre-Test Checklist ✅

Before testing, ensure:

- [ ] **All 3 services running:**
  ```bash
  # Terminal 1: Backend (npm run dev:server) - Port 3000
  # Terminal 2: Frontend (npm run dev) - Port 5173
  # Terminal 3: AI Service (cd ai_orchestrator && python main.py) - Port 8000
  ```

- [ ] **Environment variables set:**
  ```bash
  MONGODB_URI=mongodb://localhost:27017/cortexa
  OPENAI_API_KEY=sk-... (valid key with credits)
  AI_ORCHESTRATOR_URL=http://localhost:8000
  ```

- [ ] **MongoDB running** and can connect
- [ ] **No TypeScript compilation errors** (check console)
- [ ] **Browser console is clean** (no 404s, CORS errors)

---

## Test Scenario: Build a Dashboard Mission

### 🎯 Part 1: Create Mission (≈1 minute)

**Navigate to:** `http://localhost:5173/app`

1. **Click "Missions" button** in the top navigation
   - Should see Dashboard with "Create Mission" button
   - Or switch view from "Tasks" to "Missions" using the toggle

2. **Click "Create Mission"** button
   - Dialog should open with 3 tabs: Basics, Requirements, Tech Stack

3. **Fill in Basics Tab:**
   - **Title:** "Build Real-Time Analytics Dashboard"
   - **Description:** "Create a modern analytics dashboard with real-time data updates and interactive visualizations"
   - **Business Goal:** "Improve team productivity and visibility"
   - Click **Next**

4. **Fill in Requirements Tab:**
   - Click "Add Requirement"
   - **Description:** "Real-time data streaming from API"
   - **Priority:** `high`
   - Click "Add"
   
   - Click "Add Requirement" again
   - **Description:** "Responsive design for mobile and desktop"
   - **Priority:** `medium`
   - Click "Add"

5. **Fill in Tech Stack Tab:**
   - Type "React" → Press Enter
   - Type "TypeScript" → Press Enter
   - Type "Node.js" → Press Enter
   - Type "PostgreSQL" → Press Enter
   - Type "WebSocket" → Press Enter

6. **Click "Analyze with AI"**
   - ⏳ Loading spinner appears
   - System calls `/api/missions` → creates mission
   - System calls `/api/missions/:id/analyze` → triggers AI analysis
   - Takes **10-30 seconds** (depends on OpenAI)
   - **Watch the flow in DevTools Network tab:**
     - POST /api/missions (201)
     - POST /api/missions/.../analyze (200 with proposal data)

---

### 🤖 Part 2: Review AI Proposal (≈2 minutes)

**Proposal dialog appears automatically** after AI analysis completes.

Verify you see:

#### **Summary Metrics (Top):**
```
📋 Tasks: 8
⏱️  Total Hours: 120
👥 Team Size: 4
🎯 Confidence: 87%
```

#### **Tasks Tab (Default):**
- [ ] List shows 8 generated tasks
- [ ] Each task shows:
  - Title (e.g., "Design Dashboard UI Components")
  - Description
  - Estimated hours
  - Priority badge (P0, P1, P2, P3)

- [ ] **Edit a Task:**
  1. Click pencil icon on first task
  2. Edit form opens inline
  3. Change "Estimated hours" from 16 → 20
  4. Click "Save"
  5. Task updates in list

- [ ] **Delete a Task:**
  1. Click trash icon on a task
  2. Task disappears from list immediately

- [ ] **Add New Task:**
  1. Click "Add Task" button
  2. Form appears
  3. Fill: Title="Write Unit Tests", Hours=24, Priority=P1
  4. Click "Save"
  5. New task appears in list

#### **Team Tab:**
- [ ] Shows **Team Lead** (highlighted differently)
  - Name: "Sarah Chen"
  - Role: "Engineering Lead"
  - Skills: React, Backend Architecture, Leadership
  
- [ ] Shows **Team Members** (4 total)
  - Each has checkbox
  - Shows current load (e.g., "45% loaded")
  - Shows availability ("Available this week")
  - Can check/uncheck to modify selection

- [ ] **Modify team:**
  1. Uncheck a team member
  2. Check a different team member
  3. Team selection updates in real-time

#### **Timeline Tab:**
- [ ] Shows:
  - Total Duration: 120 hours
  - Deliverables timeline
  - Each deliverable scheduled to different team members
  - Visual timeline showing 2-week estimate

#### **Risks Tab:**
- [ ] Shows identified risks:
  - "Tight timeline" (if hours high)
  - "Resource constraints" (if many tasks)
  - "Technical complexity" (type of tech)

#### **Dialog Footer:**
- [ ] **Reject** button (gray, not highlighted)
- [ ] **Approve** button (blue, highlighted)
- [ ] Both buttons enabled

---

### ✅ Part 3: Approve Mission (≈30 seconds)

1. **Click "Approve" button**
   - Loading state appears
   - System calls `/api/missions/:id/approve`
   - This should:
     - Create project channel
     - Create all tasks
     - Send notifications to team
     - Create chat channel with team
   
2. **Verify in Console (DevTools Network):**
   - POST /api/missions/.../approve → 200 response

3. **Expected Response (Console log):**
   ```json
   {
     "success": true,
     "mission_id": "550e8400-...",
     "status": "approved",
     "channel_id": "conv_xyz",
     "tasks_created": 8,
     "notifications_sent": 4
   }
   ```

4. **Toast notification appears:** 
   - "✅ Mission approved! Channel created and team notified"

---

## Test Scenario: Chat System

### 💬 Part 4: Verify Chat System (≈2 minutes)

**Navigate to:** `http://localhost:5173/app/chat`

#### **Chat Interface Overview:**
- [ ] Left sidebar shows conversation list
- [ ] Tabs: "All", "DMs", "Groups", "Teams", "Pinned"
- [ ] Search box at top
- [ ] "+" button to create new conversation

#### **Test Direct Message (DM):**

1. **Create DM:**
   - Click "+" button
   - A "New Conversation" dialog/selector appears
   - Select another team member (e.g., "Sarah Chen")
   - Click "Create DM" or similar

2. **Send Message:**
   - Type: "Hello, this is a test message"
   - Press Enter or click Send button
   - Message appears in chat window
   - **Verify in DevTools Network:**
     - POST /api/chat/conversations/.../messages → 201
     - Message has: `senderId`, `content`, `createdAt`, `conversationId`

3. **Verify Real-time Update:**
   - Open developer console
   - Should see Socket.io message event logged
   - Message appears immediately (not delayed)

4. **Test Message Features:**
   - [ ] **Reactions:** Hover over message → Click emoji icon → Select emoji
     - Emoji appears under message
   - [ ] **Edit:** Click "..." menu → Edit
     - Message becomes editable
     - Change text
     - Click "Save Changes"
     - Message updates with "edited" indicator
   - [ ] **Delete:** Click "..." menu → Delete
     - Message disappears

#### **Test Group Chat:**

1. **Create Group:**
   - Click "+" button
   - Select mode: "New Group" (not DM)
   - Select multiple members: Sarah, James, Alex
   - Set group name: "Dashboard Team"
   - Click "Create"

2. **Send Group Message:**
   - Type: "@everyone Let's discuss the dashboard design"
   - Message appears to all participants
   - Verify via DevTools that POST includes all participant IDs

3. **Verify in Tabs:**
   - Switch to "Groups" tab
   - "Dashboard Team" appears in list
   - Click to open
   - Previous message still there

#### **Test Team Channel (Auto-created):**

1. **Navigate to Teams tab**
   - Should see "Dashboard Team (from Mission)" or similar
   - This was auto-created when mission was approved

2. **Verify Channel Structure:**
   - Channel name matches mission topic
   - Has team members as participants
   - May have "general" sub-channel for discussions

3. **Send Channel Message:**
   - Type a message about dashboard progress
   - Message distributed to all team members
   - DevTools shows POST to `/api/chat/conversations/.../messages`

#### **Test Chat Search:**

1. **Click search icon**
2. **Type:** "dashboard"
3. **Results appear:**
   - Previous messages containing "dashboard"
   - Timestamp for each
4. **Click result:**
   - Jumps to that message in conversation

---

## Verification Checklist 📋

### Backend Verification

- [ ] **API Health Check:**
  ```bash
  curl http://localhost:3000/api/health
  # Response: { "status": "ok" }
  ```

- [ ] **Database Check:**
  ```bash
  mongosh
  > use cortexa
  > db.missions.findOne()
  > db.conversations.count()
  > db.messages.count()
  ```
  - [ ] Mission document exists with `ai_analysis` field
  - [ ] Conversation document created for team
  - [ ] Message documents created for chat

- [ ] **API Endpoint Verification:**
  ```bash
  # Get missions
  curl "http://localhost:3000/api/missions/{workspaceId}" \
    -H "Authorization: Bearer {token}"
  
  # Get conversations
  curl "http://localhost:3000/api/chat/conversations" \
    -H "Authorization: Bearer {token}"
  ```

### Frontend Verification

- [ ] **No console errors** (F12 → Console)
- [ ] **No TypeScript errors** (Terminal: check npm run dev output)
- [ ] **No network errors** (F12 → Network, check for 401, 500)
- [ ] **CSS loads correctly** (all styles visible)
- [ ] **Images load** (avatars, icons show)

### AI/ML Verification

- [ ] **AI Service running:**
  ```bash
  curl http://localhost:8000/docs
  # Should show Swagger UI
  ```

- [ ] **Mission analysis completed:**
  - Check database: `db.missions.findOne({}).ai_analysis`
  - Should have: `suggested_tasks`, `team_composition`, `timeline_estimate`

- [ ] **Check AI Service logs:**
  - Look for: "POST /ai/analyze_mission called"
  - Should see LangGraph execution logs
  - Should see OpenAI API calls

### Real-time Verification (Socket.io)

- [ ] **WebSocket connected:**
  - DevTools → Network → WS filter
  - Should see `http://localhost:3000/socket.io/` connection
  - "Status: 101 Web Socket Protocol Handshake"

- [ ] **Message sent real-time:**
  - Send message
  - Check "message:new" event in Network tab
  - Message appears immediately (< 100ms)

---

## Expected Timeline

| Step | Duration | Activity |
|------|----------|----------|
| 1 | 1 min | Create mission |
| 2 | 30 sec | Fill in requirements |
| 3 | 20 sec | Add tech stack |
| 4 | 20 sec | Click "Analyze" |
| 5 | **10-30 sec** | **AI processing** (longest step) |
| 6 | 2 min | Review proposal, edit tasks/team |
| 7 | 30 sec | Click "Approve" |
| 8 | Instant | Channel created, notifications sent |
| 9 | 2 min | Test chat features |
| **Total** | **~7-20 minutes** | Complete workflow |

---

## Troubleshooting Errors

### ❌ Error: "Failed to analyze mission"

**Check:**
1. OpenAI API key valid?
   - [ ] Visit https://platform.openai.com/api_keys
   - [ ] Ensure key starts with `sk-`
   - [ ] Check quota and usage

2. AI service running?
   ```bash
   ps aux | grep "python main.py"
   curl http://localhost:8000/docs
   ```

3. Network connectivity?
   - [ ] Can reach OpenAI API? `curl https://api.openai.com`
   - [ ] VPN blocking? Try without VPN

**Fix:** Verify OPENAI_API_KEY in both `.env` and `ai_orchestrator` directory

---

### ❌ Error: "Failed to create mission"

**Check:**
1. MongoDB running?
   ```bash
   mongosh
   # If connection refused, start MongoDB
   ```

2. Database accessible?
   - [ ] MONGODB_URI correct in .env
   - [ ] Database exists: `show databases` in mongosh

3. Backend running?
   ```bash
   npm run dev:server
   # Should output: "Server running on http://localhost:3000"
   ```

**Fix:** Start backend and MongoDB, check connection strings

---

### ❌ Error: "Chat messages not sending"

**Check:**
1. Socket.io connected?
   - DevTools → Network → search "socket.io"
   - Should see WebSocket connection (101)

2. Chat API working?
   ```bash
   curl -X POST http://localhost:3000/api/chat/conversations/dms \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json"
   ```

3. Conversation exists?
   ```bash
   mongosh
   > db.conversations.findOne()
   ```

**Fix:** Restart backend, check Socket.io configuration

---

### ⚠️ Error: "Slow mission analysis (>60 seconds)"

**Causes:**
1. OpenAI API rate limited (free tier)
2. Network latency
3. Large organization with many employees
4. GPT-4 model slower than GPT-3.5

**Fix:** 
- Use GPT-3.5-turbo instead (faster, cheaper) in `ai_orchestrator/graphs/mission_analysis_graph.py`
- Reduce number of employees sent to AI
- Check OpenAI status page for outages

---

## Performance Benchmarks

Target performance metrics:

| Metric | Target | Actual |
|--------|--------|--------|
| Create Mission | <2 sec | ✅ |
| AI Analysis | <30 sec | ⏳ (depends on OpenAI) |
| Approve Mission | <5 sec | ✅ |
| Send Chat Message | <100 ms | ✅ (via Socket.io) |
| Load Conversations | <1 sec | ✅ |
| Page Load Time | <3 sec | ✅ |

---

## Success Criteria ✨

You've successfully integrated the agentic system if:

✅ Mission creation dialog works  
✅ AI analysis returns proposal within 30 seconds  
✅ Can edit tasks in proposal  
✅ Can select/deselect team members  
✅ Can approve mission  
✅ Chat channel auto-created with team  
✅ Can send/receive messages in real-time  
✅ Chat supports DMs, groups, and team channels  
✅ Notifications appear in real-time  
✅ No console errors  
✅ All API endpoints respond correctly  

---

## Next Steps After Successful Testing

1. **Gather User Feedback**
   - Ask team what they think
   - Any UI improvements needed?
   - Performance acceptable?

2. **Load Test**
   - Create 10 missions simultaneously
   - Monitor database and API performance
   - Check memory usage

3. **Security Audit**
   - Verify authentication on all endpoints
   - Check for SQL injection (N/A - MongoDB)
   - Verify XSS protection (React)
   - Check CORS settings

4. **Deployment Preparation**
   - Create production .env
   - Set up CI/CD pipeline
   - Create rollback plan
   - Document for operations team

---

## Support & Questions

If something doesn't work:

1. **Check logs:**
   - Backend: Terminal running `npm run dev:server`
   - Frontend: Browser DevTools Console (F12)
   - AI service: Terminal running `python main.py`

2. **Check networking:**
   - DevTools → Network tab
   - Filter by failed requests (red)
   - Read error responses

3. **Review documentation:**
   - QUICK_START_AGENTIC.md (setup)
   - AGENTIC_SYSTEM_IMPLEMENTATION.md (architecture)
   - QUICK_REFERENCE.md (API methods)

4. **Debug workflow:**
   - Add `console.log()` in React components
   - Add `print()` in Python
   - Add `console.error()` in Node.js

---

**Status:** Ready for Integration Testing ✅  
**Last Updated:** 2024  
**Expected Duration:** 7-20 minutes for complete workflow  

Happy testing! 🚀
