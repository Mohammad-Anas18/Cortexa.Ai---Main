# 📋 Agentic System - Deployment Checklist

## Phase 1: Pre-Deployment Setup ⚙️

### Environment Configuration
- [ ] Create/update `.env` file in project root with:
  ```
  MONGODB_URI=mongodb://localhost:27017/cortexa
  # OR for Atlas:
  MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/cortexa
  ```
- [ ] Add `OPENAI_API_KEY=sk-...` from https://platform.openai.com/account/api-keys
- [ ] Set `AI_ORCHESTRATOR_URL=http://localhost:8000`
- [ ] (Optional) Configure SMTP for email notifications:
  ```
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=your-email@gmail.com
  SMTP_PASSWORD=app-password
  ```

### Database Setup
- [ ] **Local MongoDB:**
  ```bash
  # macOS
  brew services start mongodb-community
  
  # Linux
  sudo systemctl start mongod
  
  # Windows
  # MongoDB should auto-start if installed via MSI
  ```

- [ ] **Or MongoDB Atlas:**
  - Create cluster at https://www.mongodb.com/cloud/atlas
  - Get connection string
  - Paste into MONGODB_URI

- [ ] Verify connection:
  ```bash
  mongosh "mongodb://localhost:27017"
  # or
  mongosh "mongodb+srv://..."
  ```

### Dependencies Installation
- [ ] Install Node dependencies:
  ```bash
  npm install
  # or
  pnpm install
  ```

- [ ] Install Python dependencies:
  ```bash
  cd ai_orchestrator
  pip install -r requirements.txt
  # This installs: fastapi, uvicorn, langchain, langgraph, openai, pydantic
  ```

---

## Phase 2: Component Verification ✅

### Backend API Verification
- [ ] Check `server/routes/missions.ts` exists and has 7 endpoints
- [ ] Check `server/routes/advanced-chat.ts` exists and has 13 endpoints
- [ ] Check `server/services/notification.service.ts` exists
- [ ] Verify `server/controllers/advanced-chat.controller.ts` has 11 methods
- [ ] Check `server/models/Mission.ts` has complete schema

### Frontend Component Verification
- [ ] Check `src/features/project/components/MissionCreationDialog.tsx` (350+ lines)
- [ ] Check `src/features/project/components/MissionProposalDialog.tsx` (520+ lines)
- [ ] Check `src/features/chat/pages/AdvancedChat.tsx` (550+ lines)
- [ ] Check `src/features/project/components/MissionsAndChatDashboard.tsx` (290+ lines)
- [ ] Check `src/shared/lib/agentic-api.ts` has 30+ methods
- [ ] Check `src/types/agentic.types.ts` has 25+ interfaces

### AI/ML Component Verification
- [ ] Check `ai_orchestrator/graphs/mission_analysis_graph.py` exists
- [ ] Check `ai_orchestrator/main.py` has:
  - [ ] `/ai/analyze_mission` endpoint
  - [ ] `/ai/approve_mission` endpoint
  - [ ] MissionAnalysisRequest model
  - [ ] MissionAnalysisResponse model

### Documentation Verification
- [ ] Check `QUICK_START_AGENTIC.md` exists
- [ ] Check `AGENTIC_SYSTEM_IMPLEMENTATION.md` exists
- [ ] Check `QUICK_REFERENCE.md` exists
- [ ] Check `IMPLEMENTATION_COMPLETE_SUMMARY.md` exists

---

## Phase 3: Service Startup 🚀

### Startup Order (Use 3 Terminals)

**Terminal 1: Start Backend Service**
```bash
npm run dev:server
# Should output: "Server running on http://localhost:3000"
```
- [ ] Backend service starts without errors
- [ ] No CORS warnings
- [ ] Database connection successful
- [ ] Check: http://localhost:3000/api/health → Should return 200

**Terminal 2: Start Frontend Service**
```bash
npm run dev
# Should output: "Local: http://localhost:5173"
```
- [ ] Vite dev server starts
- [ ] No TypeScript errors
- [ ] No bundle errors
- [ ] Check: http://localhost:5173 → Should show app

**Terminal 3: Start AI Service**
```bash
cd ai_orchestrator
python main.py
# Should output: "Application startup complete"
```
- [ ] FastAPI server starts
- [ ] No Python errors
- [ ] Dependencies loaded successfully
- [ ] Check: http://localhost:8000/docs → Should show Swagger UI

### Verify All Services Running
```bash
# Terminal 4 (or new one):
curl http://localhost:3000/api/health          # Backend
curl http://localhost:5173                     # Frontend
curl http://localhost:8000/docs                # AI Service
```

- [ ] All 3 endpoints respond with 200 status
- [ ] No connection refused errors
- [ ] No timeout errors

---

## Phase 4: Application Testing 🧪

### Test Mission Workflow
1. [ ] **Navigate to app:** Open http://localhost:5173
2. [ ] **See dashboard:** Should show "Missions & Chat" with empty state
3. [ ] **Create mission:**
   - Click "Create Mission" button
   - Enter title: "Test Dashboard"
   - Enter description: "Build a test dashboard"
   - Add requirement: "Real-time updates" (high priority)
   - Add tech: "React", "MongoDB"
   - Click "Analyze"
4. [ ] **AI analysis runs:**
   - Loading spinner appears
   - Takes 10-30 seconds
   - Proposal dialog appears
5. [ ] **Review proposal:**
   - See task list
   - See team recommendations
   - See timeline
   - See risks
6. [ ] **Approve mission:**
   - Click "Approve" button
   - Should see confirmation
   - Mission appears in dashboard
7. [ ] **Verify database:**
   ```bash
   mongosh
   > use cortexa
   > db.missions.findOne()
   ```
   - Should see mission document
   - Should see ai_analysis field
   - Should see assigned_members array

### Test Chat Workflow
1. [ ] **Navigate to chat:** Click "Chat" tab or icon
2. [ ] **See chat interface:** Sidebar with conversation list
3. [ ] **Create DM:**
   - Click "+" button
   - Select user
   - Type message
   - Send button works
4. [ ] **Create group:**
   - Click "+" → "New Group"
   - Select multiple users
   - Create
5. [ ] **Send messages:**
   - Type message in input
   - Press Enter or click send
   - Message appears
   - Timestamps show correctly
6. [ ] **Test features:**
   - [ ] Message search works
   - [ ] Message reactions work (emoji)
   - [ ] Edit message works
   - [ ] Delete message works
   - [ ] Conversation list updates in real-time

### Test Notification System
1. [ ] **Mission creation notification:**
   - Create new mission
   - Assigned members receive notification
   - Check browser console (if WebSocket)
   - Check email (if SMTP configured)
2. [ ] **Message notifications:**
   - Send message to group
   - All members notified
   - Toast appears on their screen

---

## Phase 5: Integration Verification 🔗

### API Endpoints Verification

**Mission Endpoints** (GET /api/missions/:workspaceId to start)
```bash
# List missions
curl http://localhost:3000/api/missions/{workspaceId} \
  -H "Authorization: Bearer {token}"

# Create mission
curl -X POST http://localhost:3000/api/missions \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"workspace_id":"...", "title":"Test"}'

# Analyze mission
curl -X POST http://localhost:3000/api/missions/{workspaceId}/{missionId}/analyze \
  -H "Authorization: Bearer {token}"
```

- [ ] All endpoints return valid JSON
- [ ] Status codes are correct (200, 201, 400, 404, 500)
- [ ] Error messages are clear
- [ ] Response times are reasonable (<1s)

**Chat Endpoints** (GET /api/chat/conversations)
```bash
curl http://localhost:3000/api/chat/conversations?workspace={id} \
  -H "Authorization: Bearer {token}"
```

- [ ] Returns conversation list
- [ ] Populated with participants
- [ ] Includes message counts
- [ ] Handles pagination

### Data Validation
- [ ] Mission documents have all required fields
- [ ] Conversations have participants array
- [ ] Messages have sender and timestamp
- [ ] Reactions format is correct (emoji: [userIds])
- [ ] No null or undefined values where not expected

---

## Phase 6: Performance & Quality Checks 📈

### Performance Verification
- [ ] **Page load time:** <3 seconds
- [ ] **Mission analysis:** <30 seconds
- [ ] **Chat message send:** <100ms
- [ ] **Database queries:** <500ms
- [ ] **No console errors:** DevTools console is clean
- [ ] **No TypeScript errors:** All files compile

### Browser Compatibility
- [ ] [ ] Chrome (latest)
- [ ] [ ] Firefox (latest)
- [ ] [ ] Safari (latest)
- [ ] [ ] Edge (latest)

### Responsive Design
- [ ] [ ] Desktop (1920x1080)
- [ ] [ ] Tablet (768x1024)
- [ ] [ ] Mobile (375x667)

### Security Checks
- [ ] [ ] API requires authentication token
- [ ] [ ] CORS headers properly set
- [ ] [ ] SQL injection: Not applicable (MongoDB)
- [ ] [ ] XSS: React escapes content
- [ ] [ ] CSRF: Token validation in place
- [ ] [ ] No sensitive data in frontend code
- [ ] [ ] API keys never logged

---

## Phase 7: Deployment Preparation 🚢

### Code Quality
- [ ] [ ] No `console.log` in production code
- [ ] [ ] No `debugger` statements
- [ ] [ ] No TODO comments in critical paths
- [ ] [ ] All TypeScript passes `tsc --noEmit`
- [ ] [ ] ESLint shows no errors

### Documentation
- [ ] [ ] README.md is up to date
- [ ] [ ] QUICK_START_AGENTIC.md is current
- [ ] [ ] API endpoints documented
- [ ] [ ] Component props typed
- [ ] [ ] Error handling documented

### Backup & Version Control
- [ ] [ ] All files committed to git
- [ ] [ ] .env files are in .gitignore
- [ ] [ ] Database backup exists
- [ ] [ ] No sensitive keys in repository

### Environment-Specific
- [ ] [ ] .env.production created
- [ ] [ ] .env.staging created
- [ ] [ ] Database indexes created
- [ ] [ ] Cache strategy defined

---

## Phase 8: Go Live! 🎉

### Pre-Launch
- [ ] Run verification script:
  ```bash
  npx ts-node verify-agentic-setup.ts
  ```
  - [ ] All checks pass
  - [ ] No ❌ items
  - [ ] Warnings reviewed and accepted

- [ ] Final smoke test:
  1. [ ] Create mission
  2. [ ] Analyze with AI
  3. [ ] Approve mission
  4. [ ] Send chat message
  5. [ ] Receive notification

### Launch Steps
1. [ ] Announce feature to team
2. [ ] Document in release notes:
   - Mission creation feature
   - AI-powered analysis
   - Advanced chat system
   - New notification system
3. [ ] Create training materials
4. [ ] Schedule support window

### Post-Launch Monitoring (First 24 hours)
- [ ] [ ] Monitor error logs
- [ ] [ ] Track API response times
- [ ] [ ] Check database size growth
- [ ] [ ] Collect user feedback
- [ ] [ ] Be ready to rollback if needed

---

## Troubleshooting Guide 🔧

### Service Won't Start

**Backend (npm run dev:server)**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Check port
lsof -i :3000
kill -9 <PID>

# Try different port
PORT=3001 npm run dev:server
```

**Frontend (npm run dev)**
```bash
# Clear Vite cache
rm -rf .vite

# Rebuild
npm run dev
```

**AI Service (python main.py)**
```bash
# Verify Python version
python --version  # Should be 3.8+

# Reinstall dependencies
pip install --upgrade pip
pip install -r ai_orchestrator/requirements.txt

# Try with different port
PORT=8001 python main.py
```

### Database Connection Issues
```bash
# Test MongoDB connection
mongosh "mongodb://localhost:27017"

# Check if running
ps aux | grep mongod

# View logs
tail -f /var/log/mongodb/mongod.log
```

### AI Analysis Fails
- [ ] Check OpenAI API key validity
- [ ] Verify account has credits
- [ ] Check rate limits: https://platform.openai.com/account/rate-limits
- [ ] Verify internet connection
- [ ] Check AI service logs

### Chat Not Working
- [ ] Verify Socket.io connected: Check DevTools Network tab
- [ ] Check browser console for errors
- [ ] Verify workspaceId is passed correctly
- [ ] Check MongoDB conversation collection exists

---

## Success Criteria ✨

Your deployment is **successful** if:

✅ All 3 services start without errors  
✅ Can create and analyze a mission  
✅ AI proposal appears within 30 seconds  
✅ Can approve mission  
✅ Chat messages send and receive  
✅ Notifications appear in real-time  
✅ No console errors  
✅ Database has proper documents  
✅ All API endpoints respond correctly  
✅ UI is responsive and performant  

---

## Next Steps 🚀

After successful deployment:

1. **Gather feedback** from initial users
2. **Monitor logs** for 24-48 hours
3. **Optimize** based on actual usage patterns
4. **Plan** next features:
   - [ ] CrewAI integration for multi-agent workflows
   - [ ] Advanced analytics dashboard
   - [ ] File sharing with mission deliverables
   - [ ] Voice/video calling in chat
   - [ ] Custom workflow automation
   - [ ] Mobile app version

5. **Scale** when ready:
   - Add caching layer (Redis)
   - Implement CDN for static assets
   - Set up database replication
   - Configure auto-scaling

---

**Status:** Ready for Deployment ✅  
**Last Updated:** 2024  
**Maintained By:** Your Team  

Good luck! 🎯
