/**
 * Agents IDE Real-Time Sync Implementation Guide
 *
 * This document describes how real-time collaboration works in the Agents IDE
 */

# Agents IDE Real-Time Synchronization

## Overview

The real-time synchronization system enables:
- **Live file editing** - Changes sync across all users viewing the same project
- **Agent activity streaming** - See agent actions as they happen (file changes, refactors, error detection)
- **Presence tracking** - Know who's currently working on the project
- **Terminal output** - Real-time agent execution logs

## Architecture

### Client-Side (React)

#### 1. useAgentIDERealtimeSync Hook
Located in: `src/features/agents-ide/hooks/useAgentIDERealtimeSync.ts`

```tsx
// Usage in a component
const { onFileChange, emitAgentActivity } = useAgentIDERealtimeSync();

// When user edits file
const handleEditorChange = (newContent: string) => {
  setFileContent(newContent);
  onFileChange(currentFile.id, newContent); // Syncs to other users
};

// When agent completes action
const handleAgentRefactor = (suggestions) => {
  emitAgentActivity('refactor_suggested', { suggestions });
};
```

**Key Features:**
- Debounced file change emissions (1 second max frequency)
- Automatic listening for remote changes
- Presence broadcasting (shows who's viewing the project)
- Structured activity event handling

#### 2. ProjectContext Integration
The `ProjectContext` manages:
- File content state
- Currently viewed project
- Terminal logs
- Agent activities

Updates needed:
```tsx
// In ProjectContext component
useEffect(() => {
  const { onFileChange } = useAgentIDERealtimeSync();
  
  // Hook into editor changes
  const handleEditorChange = (fileId: string, content: string) => {
    updateFileContent(fileId, content);
    onFileChange(fileId, content); // Real-time sync
  };
}, []);
```

### Server-Side (Node.js/Socket.IO)

#### 1. Socket Handlers
Located in: `server/handlers/agentIDESocket.ts`

**Events Emitted:**
```javascript
// Client → Server
'agent_ide:user_active'       // User joins project
'agent_ide:file_change'       // File content updated
'agent_ide:activity'          // Agent action occurred

// Server → Client
'agent_ide:user_joined'       // Another user joined
'agent_ide:file_change'       // Remote file change
'agent_ide:activity'          // Agent activity broadcast
'agent_ide:user_left'         // User disconnected
```

**Handler Implementation:**
```typescript
export function registerAgentIDESocketHandlers(socket) {
  socket.on('agent_ide:user_active', (data) => {
    socket.join(`project:${data.projectId}`);
    
    // Broadcast to others in project
    io_instance.to(`project:${data.projectId}`).emit('agent_ide:user_joined', {
      userId: data.userId,
      userName: data.userName,
      activeUsers: getProjectActiveUsers(data.projectId),
    });
  });

  socket.on('agent_ide:file_change', (data) => {
    // Broadcast to other users
    socket.to(`project:${data.projectId}`).emit('agent_ide:file_change', data);
    
    // Persist to database
    saveFileChange(data.projectId, data.fileId, data.content);
  });
}
```

#### 2. REST API Routes
Endpoints for file operations:

```
GET  /api/agent-ide/projects/:projectId/tree              # Get file tree
GET  /api/agent-ide/projects/:projectId/files/:fileId     # Get file content
PUT  /api/agent-ide/projects/:projectId/files/:fileId     # Update file
GET  /api/agent-ide/projects/:projectId/active-users      # Get active users
```

### Data Flow

#### File Edit Flow
```
User Types → Editor onChange → updateFileContent() → onFileChange()
  ↓
Socket emits 'agent_ide:file_change' → Server broadcasts to other users
  ↓
Other users' 'agent_ide:file_change' listener → updateFileContent()
  ↓
All users see live updates in real-time
```

#### Agent Activity Flow
```
Agent completes action → emitAgentActivity() 
  ↓
Socket emits 'agent_ide:activity' → Server broadcasts
  ↓
'agent_ide:activity' listener → Process action (show notification, update UI)
```

## Integration Steps

### Step 1: Update ProjectContext

In `src/features/agents-ide/contexts/ProjectContext.tsx`:

```tsx
import { useAgentIDERealtimeSync } from '../hooks/useAgentIDERealtimeSync';

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const { onFileChange } = useAgentIDERealtimeSync();

  const updateFileContent = useCallback((fileId: string, content: string) => {
    setFiles((prevFiles) => 
      prevFiles.map((f) =>
        f.id === fileId ? { ...f, content, lastModified: new Date() } : f
      )
    );
    
    // Sync to other users
    onFileChange(fileId, content);
  }, [onFileChange]);

  return (
    <ProjectContext.Provider value={{ /* ... */ updateFileContent }}>
      {children}
    </ProjectContext.Provider>
  );
}
```

### Step 2: Update Server Main Entry

In `server/index.ts`:

```typescript
import { registerAgentIDESocketHandlers, setSocketInstance, agentIDERouter } from './handlers/agentIDESocket';

const io = new SocketIO(server);
setSocketInstance(io);

// Register socket handlers
io.on('connection', (socket) => {
  registerAgentIDESocketHandlers(socket);
});

// Register REST routes
app.use('/api/agent-ide', agentIDERouter);
```

### Step 3: Update Components

In `WorkspaceCodeEditor.tsx`:

```tsx
const handleEditorChange = (value: string | undefined) => {
  if (!currentFile || !value) return;
  
  updateFileContent(currentFile.id, value);
  // This now handles real-time sync automatically via ProjectContext
};
```

## Real-Time Features Enabled

### 1. Live File Editing
- Multiple users can edit the same file simultaneously
- Changes debounced to 1000ms intervals to prevent spam
- Server maintains single source of truth

### 2. Agent Activity Streaming
- Track agent actions in real-time:
  - File changes made by agent
  - Refactoring suggestions
  - Error detection and fixes
  - Task completion

### 3. Presence Awareness
- See who else is working on the project
- Active user count in project header
- User is broadcasted when joining/leaving

### 4. Terminal Streaming
- Agent execution logs appear in real-time
- Terminal panel updates as agent runs code
- Filter and search terminal output

### 5. Conflict Resolution
Current approach (Last-Write-Wins):
```typescript
// Server keeps timestamp, latest write wins
if (data.timestamp > lastUpdateTime) {
  updateFile(data);
}
```

Advanced approach (Operational Transformation):
- Implement CRDT (Conflict-free Replicated Data Type)
- Merge algorithm: `newContent = apply(ot1, apply(ot2, baseContent))`

## Performance Optimization

### Debouncing
File changes debounced to 1000ms:
```typescript
emitTimeoutRef.current = setTimeout(() => {
  socketClient.emit('agent_ide:file_change', {
    fileId, content, timestamp: Date.now()
  });
}, 1000);
```

### Log Limiting
Terminal logs limited to 100 items in ProjectContext:
```typescript
setTerminalLogs((prev) => [...prev.slice(-99), newLog]);
```

### Batch Broadcasting
Multiple changes batched before broadcast:
```typescript
socket.emit('agent_ide:file_change', changes.map(c => ({
  fileId: c.fileId,
  content: c.content,
  timestamp: Date.now()
})));
```

## Testing Real-Time Features

### Test 1: File Sync
1. Open project in 2 browser windows side-by-side
2. Edit file in first window
3. Should see changes appear in second window within 1 second

### Test 2: Presence
1. Open project in 2 windows
2. Check active users count
3. Close one window
4. Should see user count decrease
5. Should see "User left" notification

### Test 3: Agent Activity
1. Start an agent task
2. Watch terminal output stream in real-time
3. Should see agent file changes reflected in editor

### Test 4: Conflict Resolution
1. Disconnect user 1 (simulate network issue)
2. User 2 edits same file
3. Reconnect user 1
4. File should have user 2's latest content

## WebSocket Events Reference

### Client Events Emitted
```typescript
// User joins project
socketClient.emit('agent_ide:user_active', {
  projectId: string;
  userId: string;
  userName: string;
});

// File changed
socketClient.emit('agent_ide:file_change', {
  fileId: string;
  projectId: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: Date;
});

// Agent activity
socketClient.emit('agent_ide:activity', {
  projectId: string;
  agentId: string;
  action: 'file_change' | 'task_completed' | 'error_found';
  details: Record<string, any>;
  timestamp: Date;
});
```

### Server Events Received
```typescript
// Listen to file changes
socketClient.on('agent_ide:file_change', event => {
  // Update editor when another user changes file
  updateFileContent(event.fileId, event.content);
});

// Listen to user presence
socketClient.on('agent_ide:user_joined', event => {
  // Show notification and update active users
  showNotification(`${event.userName} joined the project`);
  setActiveUsers(event.activeUsers);
});

// Listen to agent activity
socketClient.on('agent_ide:activity', event => {
  // Handle different agent actions
  switch (event.action) {
    case 'refactor_suggested':
      showRefactorSuggestion(event.details);
      break;
  }
});
```

## Troubleshooting

### Issue: Changes not syncing
**Solution:**
1. Check browser console for Socket.IO errors
2. Verify socket connection: `socketClient.connected`
3. Check server logs for emission errors
4. Verify userId is properly set in socket auth

### Issue: Terminal not updating
**Solution:**
1. Check projectId matches on all panels
2. Verify setTerminalLogs is being called
3. Check log limit (100 items) isn't preventing new logs

### Issue: Presence not showing
**Solution:**
1. Ensure 'agent_ide:user_active' is emitted on component mount
2. Check socket rooms: `io.sockets.adapter.rooms`
3. Verify disconnect handler cleans up properly

## Future Enhancements

1. **Operational Transformation** - Implement CRDT for true collaborative editing
2. **File Diff Viewer** - Show changes between versions
3. **Version History** - Keep edit history with timestamps
4. **Code Review Mode** - Comments and suggestions on code
5. **Keyboard Shortcuts** - Save (Ctrl+S), Format (Shift+Alt+F), etc.
6. **Theme Sync** - Share editor theme across team
7. **Cursor Positions** - See where other users are editing
