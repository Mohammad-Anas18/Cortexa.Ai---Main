# Quick Start - Agentic System Implementation

## 5-Minute Integration Guide

Get the agentic system up and running in your workspace!

## ✅ Prerequisites

- ✓ Node.js 16+ and Python 3.8+
- ✓ MongoDB running locally or remote
- ✓ OpenAI API key
- ✓ Basic understanding of React and Express

## 🚀 Step 1: Install Dependencies

```bash
# Frontend & Backend
npm install

# Python AI Orchestrator
cd ai_orchestrator
pip install langchain langgraph fastapi uvicorn openai
cd ..
```

## 🔧 Step 2: Configure Environment

Create `.env` in project root:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/cortexa

# AI Service
AI_ORCHESTRATOR_URL=http://localhost:8000
AI_SERVICE_API_KEY=test_key_dev

# OpenAI
OPENAI_API_KEY=sk-...your_key...

# SMTP (optional for emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password

# App
APP_URL=http://localhost:5173
NODE_ENV=development
```

Create `ai_orchestrator/.env`:

```env
OPENAI_API_KEY=sk-...your_key...
AI_SERVICE_HOST=0.0.0.0
AI_SERVICE_PORT=8000
AI_SERVICE_API_KEY=test_key_dev
BACKEND_URL=http://localhost:3000
```

## 🎯 Step 3: Start Services

**Terminal 1: Backend**
```bash
npm run dev:server
# Runs on http://localhost:3000
```

**Terminal 2: Frontend**
```bash
npm run dev
# Runs on http://localhost:5173
```

**Terminal 3: AI Service**
```bash
cd ai_orchestrator
python main.py
# Runs on http://localhost:8000
```

## 📱 Step 4: Add Components to Your App

### Add Mission Button to Your Page

```tsx
import { useState } from "react";
import { MissionCreationDialog } from "@/features/project/components/MissionCreationDialog";
import { Button } from "@/shared/components/ui/button";
import { Sparkles } from "lucide-react";

export function YourProjectPage() {
  const [missionDialogOpen, setMissionDialogOpen] = useState(false);

  return (
    <>
      <Button 
        onClick={() => setMissionDialogOpen(true)}
        className="bg-gradient-to-r from-blue-600 to-cyan-600"
      >
        <Sparkles className="w-4 h-4 mr-2" />
        Create Mission
      </Button>

      <MissionCreationDialog 
        open={missionDialogOpen}
        onOpenChange={setMissionDialogOpen}
      />
    </>
  );
}
```

### Add Chat to Layout

```tsx
import AdvancedChat from "@/features/chat/pages/AdvancedChat";

export function YourMainLayout() {
  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-64">
        {/* Your existing sidebar */}
      </div>

      {/* Main content */}
      <div className="flex-1">
        <AdvancedChat />
      </div>
    </div>
  );
}
```

## 🔌 Step 5: Integrate API Client

Use the provided helpers:

```tsx
import { missionAPI, chatAPI } from "@/shared/lib/agentic-api";

// Create mission
const mission = await missionAPI.createMission(workspaceId, {
  title: "Build API",
  description: "Create REST API with auth",
  tech_stack: ["Node.js", "PostgreSQL"],
  requirements: [{
    description: "User authentication",
    priority: "high"
  }]
});

// Get conversations
const convos = await chatAPI.getConversations(workspaceId);

// Send message
await chatAPI.sendMessage(conversationId, "Hello team!");

// Start DM
const dm = await chatAPI.createDM(workspaceId, recipientUserId);
```

## 🧪 Step 6: Test the Flow

1. **Create a Mission**
   - Click "Create Mission" button
   - Fill in title: "Build Dashboard"
   - Description: "Create user dashboard with analytics"
   - Add requirements and tech stack
   - Click "Analyze with AI"

2. **Review AI Proposal**
   - Check generated tasks
   - Review team assignments
   - Edit if needed (add/remove tasks)
   - Confirm team members
   - Click "Confirm & Launch"

3. **See Results**
   - Check notifications
   - Open project channel in chat
   - View created tasks
   - See team members assigned

4. **Use Advanced Chat**
   - Start new DM with colleague
   - Create group chat
   - Send messages
   - Use reactions and emojis

## 📚 File Structure

```
├── src/
│   ├── features/
│   │   ├── project/components/
│   │   │   ├── MissionCreationDialog.tsx  ← Mission creation form
│   │   │   └── MissionProposalDialog.tsx  ← AI proposal review
│   │   └── chat/pages/
│   │       └── AdvancedChat.tsx           ← Chat interface
│   ├── shared/
│   │   ├── lib/
│   │   │   └── agentic-api.ts             ← API helpers
│   │   └── types/
│   │       └── agentic.types.ts           ← TypeScript types
│   └── types/
│       └── agentic.types.ts
├── server/
│   ├── models/
│   │   └── Mission.ts                     ← Mission schema
│   ├── routes/
│   │   ├── missions.ts                    ← Mission endpoints
│   │   ├── advanced-chat.ts               ← Chat endpoints
│   │   └── chat.ts
│   ├── controllers/
│   │   └── advanced-chat.controller.ts    ← Chat logic
│   └── services/
│       └── notification.service.ts        ← Notifications
└── ai_orchestrator/
    ├── main.py                            ← FastAPI app
    └── graphs/
        └── mission_analysis_graph.py      ← AI workflow
```

## 🎓 Understanding the Flow

### Mission Flow
```
1. User creates mission with requirements
   ↓
2. LangGraph analyzes mission
   ├─ Extracts deliverables
   ├─ Identifies needed skills
   └─ Estimates timeline
   ↓
3. Fetches available employees
   └─ Gets skills, roles, availability
   ↓
4. AI assigns optimal team
   ├─ Matches skills to requirements
   ├─ Balances workload
   └─ Identifies gaps
   ↓
5. Generates detailed task breakdown
   ├─ Creates subtasks
   ├─ Estimates hours
   └─ Assigns to team members
   ↓
6. Shows proposal to creator
   ├─ Creator reviews/edits
   └─ Creator approves
   ↓
7. Resources created (if approved)
   ├─ Channel created
   ├─ Tasks created
   ├─ Team notified
   └─ Channel opens
```

### Chat Flow
```
1. User clicks "+" in messaging
   ↓
2. Chooses: DM, Group, or View Teams
   ↓
3. If DM: Select user → Opens conversation
   If Group: Select users → Creates group → Opens conversation
   If Teams: Lists project channels
   ↓
4. In conversation: Type and send messages
   ├─ Messages appear in real-time
   ├─ Can react with emojis
   ├─ Can edit own messages
   └─ Can delete own messages
```

## 🚨 Common Issues & Solutions

### Issue: Port 3000/8000 already in use
```bash
# Kill process on port
lsof -i :3000  # Check what's using it
kill -9 <PID>   # Kill process

# Or use different port
PORT=3001 npm run dev:server
```

### Issue: MongoDB connection failed
```bash
# Make sure MongoDB is running
mongod

# Or use MongoDB Atlas
# Update MONGODB_URI in .env to your Atlas connection
```

### Issue: OpenAI API errors
```bash
# Verify API key is correct
echo $OPENAI_API_KEY

# Make sure you have API credits
# Check at https://platform.openai.com/account/usage/overview
```

### Issue: WebSocket connection errors
```bash
# Make sure Socket.io is properly configured
# Check browser console for connection errors
# Verify CORS settings in server/index.ts
```

## 📖 Component APIs

### MissionCreationDialog Props
```tsx
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId?: string;  // Optional, uses currentWorkspace if not provided
}
```

### MissionProposalDialog Props
```tsx
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposal: MissionProposal | null;
  missionTitle: string;
  onApprove: (selectedTeam: string[], modifiedTasks: Task[]) => void;
  onReject: () => void;
  loading?: boolean;
}
```

### AdvancedChat Component
```tsx
// Drop-in component, handles its own state:
import AdvancedChat from "@/features/chat/pages/AdvancedChat";

<AdvancedChat /> // No props needed!
```

## 💡 Tips & Tricks

1. **Test with mock data**: Edit `ai_orchestrator/graphs/mission_analysis_graph.py` to return hardcoded responses

2. **Enable detailed logging**:
   ```bash
   DEBUG=true npm run dev:server
   ```

3. **Use React Query for caching**:
   ```tsx
   import { useQuery } from "@tanstack/react-query";
   
   const { data: missions } = useQuery({
     queryKey: ["missions", workspaceId],
     queryFn: () => missionAPI.getMissions(workspaceId)
   });
   ```

4. **Real-time updates with Socket.io**:
   ```tsx
   useEffect(() => {
     socketClient.on("mission:created", (mission) => {
       setMissions(prev => [...prev, mission]);
     });
   }, []);
   ```

## 🔄 Next Steps

After integration, consider:
- [ ] Add email notification templates
- [ ] Implement message read receipts
- [ ] Add file sharing to chat
- [ ] Create mission analytics dashboard
- [ ] Setup automated testing
- [ ] Deploy to production
- [ ] Monitor AI model performance

## 📞 Support

For issues or questions:
1. Check existing logs: `npm run logs`
2. Review error messages in browser console
3. Check MongoDB for data integrity
4. Verify API responses in Network tab
5. Try clearing cache: Ctrl+Shift+Delete

## 🎉 You're Done!

You now have a production-ready:
- ✅ AI-powered mission management system
- ✅ Enterprise chat platform
- ✅ Real-time notifications
- ✅ Team collaboration tools
- ✅ Task assignment automation

**Happy Building!** 🚀

---

**Last Updated:** February 2026  
**Version:** 1.0.0
