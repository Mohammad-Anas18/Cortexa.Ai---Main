/**
 * Agents IDE - Real-Time Feature Testing & Validation Guide
 * 
 * This document provides comprehensive testing procedures to validate
 * all real-time functionality in the Agents IDE
 */

# Agents IDE Real-Time Testing Guide

## Pre-Testing Checklist

### Environment Setup
- [ ] Both frontend and backend are running
- [ ] Socket.IO is properly initialized
- [ ] Database is accessible and seeded with test project
- [ ] Two browser windows/tabs open
- [ ] Browser DevTools open (F12) on one window for monitoring
- [ ] Network tab open to watch WebSocket traffic

### Required Files Modified
- [ ] ✅ WorkspaceFileTree.tsx - Click handlers fixed
- [ ] ✅ WorkspaceCodeEditor.tsx - Tab management fixed
- [ ] ✅ ProjectContext.tsx - Performance optimized
- [ ] ✅ ProjectWorkspace.tsx - Loading state added
- [ ] ✅ useAgentIDERealtimeSync.ts - New hook created
- [ ] ✅ agentIDESocket.ts - Server handlers created

---

## Test Suite 1: Basic Interactivity (UI Responsiveness)

### Test 1.1: File Tree Navigation
**Objective:** Verify files are clickable and open in editor

**Steps:**
1. Open project in Agents IDE
2. Click on first file in file tree
3. Observe editor panel

**Expected Results:**
- [ ] File tree shows folder/file hierarchy
- [ ] Clicking a file opens it in editor immediately
- [ ] Folder icons toggle when clicking chevron
- [ ] No console errors appear
- [ ] Editor tab shows file name

**Pass/Fail:** _____

**Notes:**
```
If fails: Check pointer-events CSS in WorkspaceFileTree.tsx
Dev Tools Hint: Inspect element, check computed styles for pointer-events
```

---

### Test 1.2: Editor Tab Management
**Objective:** Verify tab switching and closing works

**Steps:**
1. Open multiple files (click 3+ different files)
2. Click on a tab to switch files
3. Click the X button to close a tab

**Expected Results:**
- [ ] Multiple tabs appear in editor
- [ ] Clicking tab switches to that file
- [ ] Close button (X) removes tab
- [ ] Active tab is highlighted
- [ ] Editor content updates immediately
- [ ] No console errors

**Pass/Fail:** _____

**Notes:**
```
If tabs don't appear: Check updateFileContent in ProjectContext
If close fails: Check handleCloseClick handler in WorkspaceCodeEditor
```

---

### Test 1.3: Panel Resizing
**Objective:** Verify resizable panels work smoothly

**Steps:**
1. Locate dividers between panels (file tree/editor, editor/terminal)
2. Drag divider to resize panels
3. Drag back to original position

**Expected Results:**
- [ ] Dividers are draggable
- [ ] Panels resize smoothly
- [ ] Content adjusts to new size
- [ ] No lag or flickering
- [ ] No console errors

**Pass/Fail:** _____

**Notes:**
```
If dividers not responsive: Check ResizablePanelGroup props
Performance Hint: Monitor in DevTools Performance tab while dragging
```

---

### Test 1.4: Terminal Output Display
**Objective:** Verify terminal panel shows logs

**Steps:**
1. Look at terminal panel (bottom section)
2. Verify logs appear automatically
3. Scroll through logs

**Expected Results:**
- [ ] Terminal panel visible
- [ ] Logs appear in real-time (every 6 seconds)
- [ ] Terminal background is readable
- [ ] Logs don't exceed 100 items
- [ ] Scrolling works smoothly

**Pass/Fail:** _____

**Notes:**
```
If no logs: Check terminal logging in ProjectContext (6000ms interval)
If logs stop: Check if logs limit (100) is being enforced
```

---

## Test Suite 2: Real-Time File Synchronization

### Test 2.1: Live File Editing - Single User
**Objective:** Verify file changes are saved and persist

**Steps:**
1. Open file in editor
2. Edit content (add some text)
3. Wait 2 seconds (debounce time)
4. Refresh page (Ctrl+R)

**Expected Results:**
- [ ] Edit content appears immediately in editor
- [ ] After refresh, edited content is still there
- [ ] No console errors during edit
- [ ] Editor shows file as modified (if visual indicator)

**Pass/Fail:** _____

**Notes:**
```
If content not persisted: Check updateFileContent in ProjectContext
Debounce timing: Changes debounced to 1000ms, wait 2 seconds total
```

---

### Test 2.2: Live File Editing - Multi-User
**Objective:** Verify file changes sync between multiple users

**Setup:**
- Keep two browser windows open side-by-side
- Both logged in, same project open
- Same file open in both editors

**Steps Window 1:**
1. Click in editor (bottom window)
2. Add text: "// Real-time sync test"
3. Wait 2 seconds

**Check Window 2:**
4. Should see the text appear in editor
5. Text should appear without needing to refresh

**Expected Results:**
- [ ] Window 2 sees Window 1's changes within 2 seconds
- [ ] No refresh needed
- [ ] WebSocket Network tab shows messages
- [ ] Both windows show identical content
- [ ] No console errors in either window

**Pass/Fail:** _____

**Debugging:**
```html
<!-- Check WebSocket in DevTools Network tab -->
Look for messages like:
- "agent_ide:file_change" 
- "agent_ide:user_active"

<!-- Check console for errors -->
console.log: Socket.IO connection status
console.log: File change events received
```

**If fails:**
- [ ] Verify Socket.IO is connected: Check DevTools Network → WS
- [ ] Check browser console for errors
- [ ] Verify both windows have same projectId
- [ ] Check server logs for socket.io errors

---

### Test 2.3: File Conflict Resolution
**Objective:** Verify last-write-wins conflict resolution

**Setup:**
- Two windows with same file open
- Network simulator (DevTools Throttling)

**Steps:**
1. In DevTools, set throttle to "Offline"
2. Window 1: Edit file, wait for debounce
3. Window 2: Edit same file, wait for debounce
4. Switch DevTools back to "No throttling"
5. Wait 5 seconds

**Expected Results:**
- [ ] Both windows can edit while offline
- [ ] When reconnected, latest version wins
- [ ] No data corruption
- [ ] No console errors
- [ ] Content is readable after conflict

**Pass/Fail:** _____

**Notes:**
```
Conflict handling: Server uses timestamp for last-write-wins
If one window's changes lost: This is expected behavior for LWW
Future: Could implement CRDT for true collaborative editing
```

---

## Test Suite 3: Agent Activity & Real-Time Updates

### Test 3.1: Agent Activity Emission
**Objective:** Verify agent activities are tracked and shown

**Steps:**
1. Start an agent task (if available)
2. Watch terminal panel
3. Check for agent activity indicators

**Expected Results:**
- [ ] Terminal shows agent execution logs
- [ ] Logs appear in real-time (not all at once)
- [ ] Log entries have timestamps
- [ ] Terminal scrolls to show new logs
- [ ] No console errors

**Pass/Fail:** _____

**Notes:**
```
Agent activity emitted by: emitAgentActivity() in useAgentIDERealtimeSync
Check console with: console.log('Agent activity:', event)
```

---

### Test 3.2: Agent File Changes
**Objective:** Verify when agent modifies files, changes appear immediately

**Steps:**
1. Start an agent refactoring task
2. Agent should modify code files
3. Watch editor to see changes

**Expected Results:**
- [ ] When agent saves file changes, editor updates
- [ ] Tab shows modified indicator
- [ ] Other users see changes immediately
- [ ] No data loss
- [ ] Terminal shows agent actions

**Pass/Fail:** _____

**Notes:**
```
Emitted by: Agent calls emitAgentActivity('file_change', {...})
Received by: 'agent_ide:activity' listener in useAgentIDERealtimeSync
```

---

## Test Suite 4: Presence & User Tracking

### Test 4.1: User Presence Detection
**Objective:** Verify multiple users are tracked correctly

**Steps:**
1. Window 1: Open project
2. Window 2: Open same project
3. Check for "active users" indicator
4. Close Window 2
5. Check indicator updates

**Expected Results:**
- [ ] Active users count shows in UI
- [ ] Count increases when user joins (shows 2)
- [ ] Count decreases when user leaves (shows 1)
- [ ] Updates happen within 1-2 seconds
- [ ] No console errors

**Pass/Fail:** _____

**Notes:**
```
Presence tracked by: 'agent_ide:user_active' and 'agent_ide:user_left' events
Display in: Project header or sidebar (implement if needed)
Data structure: activeUsers = Set<userId>
```

---

### Test 4.2: User Activity Notifications
**Objective:** Verify notifications when other users join/leave

**Steps:**
1. Window 1: Already in project
2. Window 2: Open project (watch Window 1)
3. Should see notification in Window 1
4. Close Window 2
5. Should see another notification in Window 1

**Expected Results:**
- [ ] Notification appears when user joins
- [ ] Notification shows user's name
- [ ] Notification appears when user leaves
- [ ] Notifications don't spam (max 1 per second)
- [ ] User can dismiss notifications

**Pass/Fail:** _____

**Notes:**
```
Current status: Presence detection implemented, notifications need UI
Next step: Add toast notification component to show user join/leave
Implementation: Use useAgentIDERealtimeSync listener
```

---

## Test Suite 5: Performance & Stability

### Test 5.1: Large File Editing
**Objective:** Verify performance with large files (5000+ lines)

**Steps:**
1. Create/open large file in project
2. Edit file content
3. Monitor performance

**Expected Results:**
- [ ] Editor doesn't freeze
- [ ] Scrolling is smooth (60fps)
- [ ] Changes sync successfully
- [ ] Memory usage stays reasonable
- [ ] No console errors or warnings

**Pass/Fail:** _____

**Measurement:**
```
DevTools → Performance tab
- Target FPS: 60 (60fps for smooth interaction)
- Memory: Should not exceed 200MB increase
- CPU: Should not exceed 30% usage for editing
```

---

### Test 5.2: Rapid File Switching
**Objective:** Verify rapid changes don't cause issues

**Steps:**
1. Quickly click between 10+ different files
2. Each file should load in editor
3. Monitor system performance

**Expected Results:**
- [ ] All file switches complete
- [ ] No missing content
- [ ] No console errors
- [ ] Performance doesn't degrade
- [ ] Terminal logs continue normally

**Pass/Fail:** _____

**Notes:**
```
Performance optimization:
- File changes debounced to 1000ms (prevents spam)
- Terminal logs limited to 100 items
- Pending changes capped at 5
```

---

### Test 5.3: Long-Running Project Session
**Objective:** Verify stability over extended use

**Steps:**
1. Keep project open for 10+ minutes
2. Make periodic edits
3. Monitor memory/performance

**Expected Results:**
- [ ] No memory leaks visible
- [ ] Performance stays consistent
- [ ] WebSocket stays connected
- [ ] Edits still sync properly
- [ ] Terminal continues to update
- [ ] No console errors accumulate

**Pass/Fail:** _____

**Memory Monitoring:**
```
DevTools → Memory tab
- Take heap snapshot at start
- Take heap snapshot at end
- Compare sizes (should not exceed 2x)
- Look for detached DOM nodes
```

---

## Test Suite 6: Error Handling & Edge Cases

### Test 6.1: Network Disconnection
**Objective:** Verify graceful handling of network loss

**Steps:**
1. DevTools → Network tab
2. Set throttle to "Offline"
3. Try to edit file
4. Switch back to "Online"
5. Wait for sync

**Expected Results:**
- [ ] Offline editing still works locally
- [ ] Changes queue for sync
- [ ] When online, changes sync automatically
- [ ] No data loss
- [ ] User is notified of status
- [ ] No console errors (just warnings OK)

**Pass/Fail:** _____

**Notes:**
```
Current implementation: Basic offline support via socket.io
Future enhancement: Implement Service Worker for full offline support
```

---

### Test 6.2: Server Error Handling
**Objective:** Verify errors are handled gracefully

**Steps:**
1. Stop backend server
2. Try to edit file
3. Watch for error messages
4. Restart server
5. Verify recovery

**Expected Results:**
- [ ] Graceful error message shown
- [ ] User can retry
- [ ] No crashes in frontend
- [ ] Console shows meaningful error
- [ ] After server restart, sync works again

**Pass/Fail:** _____

---

### Test 6.3: Invalid Project ID
**Objective:** Verify handling of missing/invalid projects

**Steps:**
1. Try to access non-existent project ID
2. Observe error handling

**Expected Results:**
- [ ] Clear error message displayed
- [ ] Redirect to projects list or dashboard
- [ ] No console errors
- [ ] No infinite loops
- [ ] UI remains responsive

**Pass/Fail:** _____

---

## Test Suite 7: Browser Compatibility

### Test 7.1: Chrome/Chromium
**Steps:**
1. Open in Chrome
2. Run Test Suite 2.2 (Multi-user file sync)
3. Check all features work

**Pass/Fail:** _____

### Test 7.2: Firefox
**Steps:**
1. Open in Firefox
2. Run Test Suite 2.2 (Multi-user file sync)
3. Check all features work

**Pass/Fail:** _____

### Test 7.3: Safari
**Steps:**
1. Open in Safari
2. Run Test Suite 2.2 (Multi-user file sync)
3. Check all features work

**Pass/Fail:** _____

**Note:** May have different WebSocket handling, check console for issues

---

## Debugging Guide

### Check WebSocket Connection Status

```javascript
// Run in browser console
socketClient.connected  // Should be true
socketClient.id        // Should show socket ID
socketClient.rooms     // Should show ["project:xxxxx"]

// Listen to socket events
socketClient.onAny((event, ...args) => {
  console.log('Socket event:', event, args);
});
```

### Monitor File Change Events

```javascript
// Run in browser console
socketClient.on('agent_ide:file_change', (event) => {
  console.log('File changed:', {
    fileId: event.fileId,
    userId: event.userId,
    timestamp: event.timestamp,
    contentLength: event.content?.length
  });
});
```

### Check Server Socket Connections

```bash
# In server terminal
# Look for socket.io logs
# Should show connection messages when clients connect

# Check how many clients connected to a project room
io.of('/').in('project:xxxxx').allSockets()
```

### Monitor Network Traffic

In DevTools → Network tab:
1. Filter by "WS" (WebSocket)
2. Click on socket.io connection
3. Go to "Messages" tab
4. See all socket.io messages in real-time

Look for messages like:
- `agent_ide:file_change`
- `agent_ide:user_active`
- `agent_ide:user_joined`
- `agent_ide:user_left`

### Check React Component Re-renders

```javascript
// In ProjectWorkspace.tsx, add:
console.log('ProjectWorkspace re-rendered', { currentProject, currentFile });

// Monitor state updates
useEffect(() => {
  console.log('Files changed:', files);
}, [files]);
```

---

## Test Result Summary

| Test | Suite | Test Name | Status | Notes |
|------|-------|-----------|--------|-------|
| 1.1 | Interactivity | File Tree Navigation | PASS/FAIL | ___ |
| 1.2 | Interactivity | Editor Tab Management | PASS/FAIL | ___ |
| 1.3 | Interactivity | Panel Resizing | PASS/FAIL | ___ |
| 1.4 | Interactivity | Terminal Output | PASS/FAIL | ___ |
| 2.1 | Real-Time Sync | Single User Editing | PASS/FAIL | ___ |
| 2.2 | Real-Time Sync | Multi-User Editing | PASS/FAIL | ___ |
| 2.3 | Real-Time Sync | Conflict Resolution | PASS/FAIL | ___ |
| 3.1 | Agent Activity | Activity Emission | PASS/FAIL | ___ |
| 3.2 | Agent Activity | Agent File Changes | PASS/FAIL | ___ |
| 4.1 | Presence | Presence Detection | PASS/FAIL | ___ |
| 4.2 | Presence | Activity Notifications | PASS/FAIL | ___ |
| 5.1 | Performance | Large File Editing | PASS/FAIL | ___ |
| 5.2 | Performance | Rapid File Switching | PASS/FAIL | ___ |
| 5.3 | Performance | Long Session Stability | PASS/FAIL | ___ |
| 6.1 | Error Handling | Network Disconnection | PASS/FAIL | ___ |
| 6.2 | Error Handling | Server Error Handling | PASS/FAIL | ___ |
| 6.3 | Error Handling | Invalid Project ID | PASS/FAIL | ___ |

---

## Known Issues & Workarounds

### Issue 1: Silent WebSocket Connection Failure
**Symptom:** No errors but changes don't sync
**Workaround:** Check browser console for 401/403 errors, verify auth token
**Fix:** Ensure socket auth includes userId

### Issue 2: Terminal Logs Not Updating
**Symptom:** Terminal shows old logs or stops updating
**Workaround:** Refresh page, check if 100-item limit reached
**Fix:** Clear terminal logs cache or increase limit temporarily

### Issue 3: File Content Mismatch
**Symptom:** Different content in different windows
**Workaround:** Refresh page to get latest from server
**Fix:** Implement version control with timestamps

---

## Success Criteria

The Agents IDE real-time functionality is **COMPLETE** when:

✅ **Test Suite 1 (Interactivity):** All 4 tests pass
✅ **Test Suite 2 (Real-Time Sync):** All 3 tests pass
✅ **Test Suite 5 (Performance):** All 3 tests pass
✅ **Test Suite 6 (Errors):** At least 2 of 3 tests pass
✅ **No critical console errors** during testing
✅ **WebSocket connection** stable for 10+ minutes
✅ **File changes sync** within 2 seconds between users

---

## Next Steps After Testing

If all tests pass:
1. Deploy to staging environment
2. Have team members conduct UAT
3. Collect feedback on UX
4. Implement any refinements
5. Deploy to production

If tests fail:
1. Review debugging guide
2. Check specific component code
3. Look at server logs
4. Fix identified issues
5. Re-run tests

---

**Last Updated:** December 2024
**Status:** Ready for Testing
**Version:** 1.0
