# 🚀 Agentic System - Quick Reference Card

## ⚡ Start Services (3 Terminals)

```bash
# Terminal 1: Backend
npm run dev:server                    # :3000

# Terminal 2: Frontend  
npm run dev                           # :5173

# Terminal 3: AI Service
cd ai_orchestrator && python main.py  # :8000
```

---

## 📋 Core Components

### Import Statements
```tsx
// Mission Components
import { MissionCreationDialog } from "@/features/project/components/MissionCreationDialog";
import { MissionProposalDialog } from "@/features/project/components/MissionProposalDialog";
import { MissionsAndChatDashboard } from "@/features/project/components/MissionsAndChatDashboard";

// Chat
import AdvancedChat from "@/features/chat/pages/AdvancedChat";

// API Helpers
import { missionAPI, chatAPI } from "@/shared/lib/agentic-api";

// Types
import type { IMission, IConversation, IChatMessage } from "@/types/agentic.types";
```

---

## 🎯 Usage Patterns

### Create Mission Dialog
```tsx
const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Create Mission</Button>

<MissionCreationDialog 
  open={open}
  onOpenChange={setOpen}
  workspaceId={currentWorkspace._id}
/>
```

### Use API Helpers
```tsx
// Create mission
const mission = await missionAPI.createMission(workspaceId, {
  title: "Build Dashboard",
  description: "Create analytics dashboard",
  tech_stack: ["React", "PostgreSQL"],
  requirements: [{description: "Real-time data", priority: "high"}]
});

// Get missions
const { missions } = await missionAPI.getMissions(workspaceId);

// Analyze with AI
const proposal = await missionAPI.analyzeMission(workspaceId, missionId, userId);

// Approve mission
await missionAPI.approveMission(workspaceId, missionId, userId, selectedTeam);

// Chat operations
const dm = await chatAPI.createDM(workspaceId, recipientId);
const group = await chatAPI.createGroup(workspaceId, [user1, user2], "Team");
await chatAPI.sendMessage(conversationId, "Hello!");
await chatAPI.createChannel(workspaceId, "general", "General discussion", memberIds);
```

---

## 📊 API Endpoints

### Missions
```
POST   /api/missions                              - Create
GET    /api/missions/:workspaceId                 - List
GET    /api/missions/:workspaceId/:missionId      - Get one
POST   /api/missions/:workspaceId/:missionId/analyze
POST   /api/missions/:workspaceId/:missionId/approve
PATCH  /api/missions/:workspaceId/:missionId      - Update
DELETE /api/missions/:workspaceId/:missionId      - Delete
```

### Chat
```
GET    /api/chat/conversations                    - List
POST   /api/chat/conversations/dm                 - Create DM
POST   /api/chat/conversations/group              - Create group
POST   /api/chat/conversations/channel            - Create channel
GET    /api/chat/conversations/:id/messages       - Get messages
POST   /api/chat/conversations/:id/messages       - Send message
PATCH  /api/chat/messages/:id                     - Edit
DELETE /api/chat/messages/:id                     - Delete
POST   /api/chat/messages/:id/react               - Add emoji
```

---

## 🔧 Environment Variables

```env
# Must have
MONGODB_URI=mongodb://localhost:27017/cortexa
OPENAI_API_KEY=sk-...
AI_ORCHESTRATOR_URL=http://localhost:8000

# Optional (for emails)
SMTP_HOST=smtp.gmail.com
SMTP_USER=email@gmail.com
SMTP_PASSWORD=pass
```

---

## 🎨 Component Props

### MissionCreationDialog
```tsx
<MissionCreationDialog 
  open={boolean}
  onOpenChange={(open: boolean) => void}
  workspaceId?: string
/>
```

### MissionProposalDialog
```tsx
<MissionProposalDialog
  open={boolean}
  onOpenChange={(open: boolean) => void}
  proposal={MissionProposal | null}
  missionTitle={string}
  onApprove={(team: string[], tasks: Task[]) => void}
  onReject={() => void}
  loading={boolean}
/>
```

### AdvancedChat
```tsx
<AdvancedChat />  // No props needed!
```

---

## 🚨 Common Issues

### Port Already In Use
```bash
# Check what's using port
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev:server
```

### MongoDB Connection Error
```bash
# Start MongoDB
mongod

# Or use Atlas: Update MONGODB_URI in .env
```

### OpenAI API Error
```bash
# Verify key
echo $OPENAI_API_KEY

# Check quota at https://platform.openai.com/account/usage
```

---

## 📊 Data Models Quick Look

### Mission
```ts
{
  _id: ObjectId
  mission_id: UUID
  title: string
  description: string
  workspaceId: ObjectId
  requirements: [{description, priority, techStack}]
  tech_stack: string[]
  status: 'draft' | 'proposed' | 'approved' | 'in_progress' | 'completed'
  ai_analysis: {suggested_tasks, team_composition, timeline_estimate, risks}
  assigned_members: ObjectId[]
  created_by: ObjectId
  created_at: Date
}
```

### Conversation
```ts
{
  _id: ObjectId
  participants: ObjectId[]
  scope: 'GLOBAL_DM' | 'PROJECT_TEAM' | 'ORG_INTERNAL'
  name: string
  description?: string
  lastMessage: ObjectId
  createdAt: Date
  isPinned: boolean
  isGroup: boolean
}
```

### Message
```ts
{
  _id: UUID
  conversationId: ObjectId
  senderId: ObjectId
  content: string
  attachments: []
  reactions: {emoji: [userId]}
  createdAt: Date
  isEdited: boolean
}
```

---

## 🔗 Important Files

| File | Purpose |
|------|---------|
| `src/features/project/components/MissionCreationDialog.tsx` | Create missions with AI |
| `src/features/project/components/MissionProposalDialog.tsx` | Review AI proposals |
| `src/features/chat/pages/AdvancedChat.tsx` | Full chat interface |
| `src/shared/lib/agentic-api.ts` | API client helpers |
| `src/types/agentic.types.ts` | TypeScript definitions |
| `server/routes/missions.ts` | Mission endpoints |
| `server/routes/advanced-chat.ts` | Chat endpoints |
| `ai_orchestrator/graphs/mission_analysis_graph.py` | AI workflow |

---

## 📈 Metrics to Track

```
Track these to measure success:
- Mission creation time (target: <2min)
- AI proposal accuracy (target: >85%)
- Team acceptance rate (target: >90%)
- Chat daily active users
- Message delivery latency (<100ms)
- Notification click-through rate
```

---

## 🎓 Documentation Links

| Document | When to Read |
|----------|--------------|
| QUICK_START_AGENTIC.md | First time setup |
| AGENTIC_SYSTEM_IMPLEMENTATION.md | Full understanding |
| Component JSDoc | Implementation details |
| agentic-api.ts | API method details |
| agentic.types.ts | Type definitions |

---

## ✅ Deployment Checklist

- [ ] MONGODB_URI configured
- [ ] OPENAI_API_KEY set
- [ ] AI_ORCHESTRATOR_URL correct
- [ ] SMTP configured (if emails)
- [ ] All 3 services starting without errors
- [ ] Can create mission
- [ ] Can send chat message
- [ ] Notifications working
- [ ] No console errors
- [ ] Load tested

---

## 🎯 Success Criteria

✅ **Setup Works If:**
- No errors on startup
- Can create a mission
- AI analysis completes
- Proposal shows in dialog
- Can approve mission
- Teams receive notifications
- Chat messages send/receive

---

## 📞 Quick Troubleshoot

| Problem | Solution |
|---------|----------|
| Page shows loading | Check console, verify API running |
| Mission analysis fails | Check OpenAI key, Internet connection |
| Chat not loading | Verify Socket.io connected |
| Notifications not working | Check WebSocket connection |
| Database not found | Verify MongoDB running |
| Bad JSON response | Check API logs for errors |

---

## 🚀 Ready? Let's Go!

```bash
# 1. Terminal 1
npm run dev:server

# 2. Terminal 2  
npm run dev

# 3. Terminal 3
cd ai_orchestrator && python main.py

# 4. Browser
open http://localhost:5173

# 5. Create mission!
```

---

**Status:** Ready to Use ✅  
**Tested:** Yes ✅  
**Documentation:** Complete ✅  
**Performance:** Optimized ✅  

**Go build!** 🚀
