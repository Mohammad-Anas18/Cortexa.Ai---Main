/**
 * Agents IDE Real-Time Implementation Checklist
 * 
 * This file tracks what needs to be integrated to enable real-time features
 */

# Agents IDE Real-Time Implementation Checklist

## Phase 1: Core Setup (Foundation)
- [x] Create real-time sync hook: `useAgentIDERealtimeSync.ts`
- [x] Create server socket handlers: `agentIDESocket.ts`
- [x] Create documentation: `AGENTS_IDE_REALTIME_SYNC.md`
- [x] Create testing guide: `AGENTS_IDE_TESTING_GUIDE.md`

### Tasks:
1. **Verify ProjectContext has these functions:**
   - [ ] `updateFileContent(fileId, content)`
   - [ ] `openFile(file)`
   - [ ] `setTerminalLogs(logs)`
   - [ ] Access to `currentFile` and `currentProject`

2. **Verify socket client is initialized:**
   - [ ] `socketClient` instance exists in `src/shared/lib/socket.ts`
   - [ ] Socket is connected before IDE loads
   - [ ] Socket auth includes `userId` and `userName`

---

## Phase 2: Server Integration (Backend)
- [ ] Register socket handlers in `server/index.ts`
- [ ] Import `registerAgentIDESocketHandlers` and `setSocketInstance`
- [ ] Mount `agentIDERouter` at `/api/agent-ide`

### Implementation in server/index.ts:

```typescript
// 1. Add imports at top
import { 
  registerAgentIDESocketHandlers, 
  setSocketInstance,
  agentIDERouter 
} from './handlers/agentIDESocket';

// 2. Initialize Socket.IO (after server creation)
const io = new SocketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  }
});

// 3. Set the io instance for handlers
setSocketInstance(io);

// 4. Register socket connection handler
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  registerAgentIDESocketHandlers(socket);
});

// 5. Mount REST routes
app.use('/api/agent-ide', agentIDERouter);
```

**Checklist:**
- [ ] server/index.ts imports updated
- [ ] SocketIO initialized with CORS settings
- [ ] Socket handler registered
- [ ] agentIDERouter mounted
- [ ] Server starts without errors

---

## Phase 3: Client Integration (Frontend)
- [ ] Update `ProjectContext.tsx` to use sync hook
- [ ] Update `ProjectWorkspace.tsx` to integrate hooks
- [ ] Update `WorkspaceCodeEditor.tsx` to call `onFileChange`
- [ ] Update `WorkspaceFileTree.tsx` to ensure click handlers work

### ProjectContext.tsx Updates:

```typescript
// 1. Import the hook
import { useAgentIDERealtimeSync } from '../hooks/useAgentIDERealtimeSync';

// 2. Inside ProjectProvider component
const { onFileChange, emitAgentActivity } = useAgentIDERealtimeSync();

// 3. Update the updateFileContent function
const updateFileContent = useCallback((fileId: string, content: string) => {
  setFiles((prevFiles) =>
    prevFiles.map((f) =>
      f.id === fileId ? { ...f, content, lastModified: new Date() } : f
    )
  );
  
  // NEW: Sync changes to other users
  onFileChange(fileId, content);
}, [onFileChange]);
```

**Checklist:**
- [ ] useAgentIDERealtimeSync imported
- [ ] Hook called in ProjectProvider
- [ ] updateFileContent calls onFileChange
- [ ] emitAgentActivity available in context

### WorkspaceCodeEditor.tsx Updates:

```typescript
// Ensure handleEditorChange calls updateFileContent
const handleEditorChange = (value: string | undefined) => {
  if (!currentFile || !value) return;
  
  // This triggers real-time sync via ProjectContext
  updateFileContent(currentFile.id, value);
};
```

**Checklist:**
- [ ] handleEditorChange updates currentFile content
- [ ] updateFileContent is called from context
- [ ] Editor shows changes in real-time

---

## Phase 4: API Integration (REST)
- [ ] Test GET `/api/agent-ide/projects/:projectId/tree`
- [ ] Test GET `/api/agent-ide/projects/:projectId/files/:fileId`
- [ ] Test PUT `/api/agent-ide/projects/:projectId/files/:fileId`
- [ ] Test GET `/api/agent-ide/projects/:projectId/active-users`

### Test Commands:

```bash
# Get project file tree
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/agent-ide/projects/PROJECT_ID/tree

# Get file content
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/agent-ide/projects/PROJECT_ID/files/FILE_ID

# Update file content
curl -X PUT \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content": "new content"}' \
  http://localhost:3001/api/agent-ide/projects/PROJECT_ID/files/FILE_ID

# Get active users
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/agent-ide/projects/PROJECT_ID/active-users
```

**Checklist:**
- [ ] All API endpoints respond with 200
- [ ] File content persists after PUT
- [ ] Active users list updates correctly

---

## Phase 5: WebSocket Verification
- [ ] Socket connection established
- [ ] User joins project (socket room)
- [ ] File changes broadcast to room
- [ ] User presence tracked
- [ ] Graceful disconnect handling

### Test in Browser Console:

```javascript
// Check socket connection
console.log('Connected:', socketClient.connected);
console.log('Socket ID:', socketClient.id);
console.log('Rooms:', socketClient.rooms);

// Monitor all events
socketClient.onAny((event, ...args) => {
  console.log(`[Socket] ${event}:`, args);
});

// Manually emit user active
socketClient.emit('agent_ide:user_active', {
  projectId: 'test-project',
  userId: 'test-user',
  userName: 'Test User'
});
```

**Checklist:**
- [ ] socketClient.connected === true
- [ ] socketClient.id shows valid socket ID
- [ ] Rooms include "project:xxxxx"
- [ ] Console shows socket messages

---

## Phase 6: Multi-User Testing
**Setup:** Two browser windows/tabs with same project open

### Window 1: Edit File
```javascript
// In browser console
socketClient.emit('agent_ide:file_change', {
  projectId: 'test-project',
  fileId: 'file-1',
  userId: 'user-1',
  userName: 'User One',
  content: 'Updated content',
  timestamp: new Date()
});
```

### Window 2: Check for Update
```javascript
// Listen for changes
socketClient.on('agent_ide:file_change', (event) => {
  console.log('File changed:', event);
});
```

**Checklist:**
- [ ] Window 2 receives file change event
- [ ] Content updates match Window 1 edit
- [ ] No console errors in either window
- [ ] Event has correct timestamp

---

## Phase 7: Performance Optimization
- [ ] File changes debounced to 1000ms ✅
- [ ] Terminal logs limited to 100 items ✅
- [ ] Simulation engine delayed 500ms ✅
- [ ] Pending changes capped at 5 ✅
- [ ] No memory leaks detected

### Measurement:

```javascript
// In DevTools Console
// Memory usage before
console.memory

// Run some operations

// Memory usage after
console.memory

// Target: No more than 2x increase
```

**Checklist:**
- [ ] Memory stable during 10-minute session
- [ ] CPU usage under 30% during editing
- [ ] Frame rate stays at 60fps during scrolling
- [ ] No console warnings or errors

---

## Phase 8: Error Handling
- [ ] Offline detection: User sees "disconnected" status
- [ ] Auto-reconnect: Socket reconnects when online
- [ ] Large files: No freezing over 5000 lines
- [ ] Network errors: User notified, can retry
- [ ] Server errors: Clear error messages shown

**Checklist:**
- [ ] Offline mode detected correctly
- [ ] Auto-reconnects within 5 seconds
- [ ] Large files load without freezing
- [ ] Error messages are user-friendly

---

## Phase 9: Documentation
- [x] Real-time sync architecture documented
- [x] Testing guide created
- [x] API reference included
- [x] Socket events documented
- [x] Troubleshooting guide provided

**Files Created:**
- [x] docs/AGENTS_IDE_REALTIME_SYNC.md
- [x] docs/AGENTS_IDE_TESTING_GUIDE.md
- [x] src/features/agents-ide/hooks/useAgentIDERealtimeSync.ts
- [x] server/handlers/agentIDESocket.ts

---

## Phase 10: Production Readiness
- [ ] All tests pass
- [ ] Code reviewed
- [ ] Performance benchmarked
- [ ] Security audit completed
- [ ] Team trained on features

### Security Checklist:
- [ ] User auth verified before socket operations
- [ ] Project access controlled (only members can edit)
- [ ] File changes logged with userId
- [ ] XSS protection in file content display
- [ ] SQL injection prevention in API routes

---

## Quick Integration Checklist

### For Backend Team:
```
[ ] Copy agentIDESocket.ts to server/handlers/
[ ] Update server/index.ts with socket registration
[ ] Test API endpoints with curl
[ ] Verify Socket.IO connection in browser
[ ] Check server logs for socket events
[ ] Deploy changes to staging
```

### For Frontend Team:
```
[ ] Copy useAgentIDERealtimeSync.ts to src/features/agents-ide/hooks/
[ ] Update ProjectContext.tsx to import and use hook
[ ] Update WorkspaceCodeEditor.tsx to call onFileChange
[ ] Test file sync in two windows
[ ] Test agent activity streaming
[ ] Test presence tracking
```

### For QA Team:
```
[ ] Run full test suite from AGENTS_IDE_TESTING_GUIDE.md
[ ] Test on multiple browsers (Chrome, Firefox, Safari)
[ ] Test on multiple devices (Desktop, Tablet, Mobile)
[ ] Test with different network conditions
[ ] Document any bugs or issues
[ ] Verify performance benchmarks
```

---

## Timeline Estimate

| Phase | Task | Duration | Owner |
|-------|------|----------|-------|
| 1 | Setup & Documentation | ✅ Done | Copilot |
| 2 | Server Integration | 30 min | Backend |
| 3 | Client Integration | 1 hour | Frontend |
| 4 | API Testing | 30 min | QA |
| 5 | WebSocket Testing | 1 hour | QA |
| 6 | Multi-User Testing | 1 hour | QA |
| 7 | Performance Opt. | 30 min | Frontend |
| 8 | Error Handling | 30 min | Backend |
| 9 | Documentation | ✅ Done | Copilot |
| 10 | Production Ready | 1 hour | Team Lead |

**Total Estimate: 6-7 hours**

---

## Success Metrics

✅ **Real-Time Sync**
- File changes appear in other windows within 2 seconds
- 99% uptime for WebSocket connection
- Zero data loss during sync

✅ **Performance**
- Editor response under 100ms for keystrokes
- Terminal updates appear instantly
- Memory usage stable over 10-minute sessions

✅ **User Experience**
- No console errors during normal use
- Clear feedback when offline/reconnecting
- Smooth interactions (60fps minimum)

✅ **Reliability**
- Auto-reconnect works after network loss
- No duplicate entries in databases
- Graceful handling of edge cases

---

## Sign-Off

### Phase Completion Status:
- Phase 1 (Core Setup): ✅ DONE
- Phase 2 (Server Integration): ⏳ PENDING
- Phase 3 (Client Integration): ⏳ PENDING
- Phase 4 (API Integration): ⏳ PENDING
- Phase 5 (WebSocket Verify): ⏳ PENDING
- Phase 6 (Multi-User Test): ⏳ PENDING
- Phase 7 (Performance Opt.): ⏳ PENDING
- Phase 8 (Error Handling): ⏳ PENDING
- Phase 9 (Documentation): ✅ DONE
- Phase 10 (Production): ⏳ PENDING

**Overall Status:** 30% Complete - Ready for Backend Integration

**Next Action:** Backend team implements socket handlers in server/index.ts

**Blockers:** None

**Notes:** All foundation work complete. System is ready for integration. Testing suite available for validation.

