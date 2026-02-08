/**
 * Real-time Synchronization Hook for Agents IDE
 * Enables live collaboration, file sync, and activity streaming
 */

import { useEffect, useCallback, useRef } from 'react';
import { useProject } from '@/features/agents-ide/contexts/ProjectContext';
import { socketClient } from '@/shared/lib/socket';
import { useApp } from '@/shared/contexts/AppContext';

interface FileChangeEvent {
  fileId: string;
  projectId: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: Date;
}

interface AgentActivityEvent {
  projectId: string;
  agentId: string;
  action: 'file_change' | 'task_completed' | 'error_found' | 'refactor_suggested';
  details: Record<string, any>;
  timestamp: Date;
}

export function useAgentIDERealtimeSync() {
  const { currentProject, currentFile, updateFileContent } = useProject();
  const { user, currentWorkspace } = useApp();
  const emitTimeoutRef = useRef<NodeJS.Timeout>();

  // Emit file changes to other users
  const onFileChange = useCallback((fileId: string, content: string) => {
    if (!currentProject || !user) return;

    // Debounce emissions to avoid spam (every 1 second max)
    if (emitTimeoutRef.current) clearTimeout(emitTimeoutRef.current);

    emitTimeoutRef.current = setTimeout(() => {
      socketClient.emit('agent_ide:file_change', {
        fileId,
        projectId: currentProject.id,
        userId: user._id,
        userName: user.name,
        content,
        timestamp: new Date(),
      } as FileChangeEvent);
    }, 1000);
  }, [currentProject, user]);

  // Listen for file changes from other users
  useEffect(() => {
    if (!currentProject) return;

    const handleRemoteFileChange = (event: FileChangeEvent) => {
      if (event.projectId !== currentProject.id) return;
      if (event.userId === user?._id) return; // Ignore own changes

      // Update file content from remote user
      updateFileContent(event.fileId, event.content, 'user');

      // Show notification (optional)
      console.log(`File updated by ${event.userName}`);
    };

    const handleAgentActivity = (event: AgentActivityEvent) => {
      if (event.projectId !== currentProject.id) return;

      console.log(`Agent ${event.agentId}: ${event.action}`, event.details);

      // Handle different agent actions
      switch (event.action) {
        case 'file_change':
          // File change already handled above
          break;
        case 'error_found':
          // Show error notification
          console.warn('Agent found error:', event.details);
          break;
        case 'refactor_suggested':
          // Show refactor suggestion
          console.info('Agent suggests refactor:', event.details);
          break;
      }
    };

    socketClient.on('agent_ide:file_change', handleRemoteFileChange);
    socketClient.on('agent_ide:activity', handleAgentActivity);

    // Emit that this user is viewing this project
    socketClient.emit('agent_ide:user_active', {
      projectId: currentProject.id,
      userId: user?._id,
      userName: user?.name,
    });

    return () => {
      socketClient.off('agent_ide:file_change', handleRemoteFileChange);
      socketClient.off('agent_ide:activity', handleAgentActivity);

      if (emitTimeoutRef.current) clearTimeout(emitTimeoutRef.current);
    };
  }, [currentProject, user, updateFileContent]);

  // Emit agent activity
  const emitAgentActivity = useCallback((
    action: AgentActivityEvent['action'],
    details: Record<string, any>
  ) => {
    if (!currentProject) return;

    socketClient.emit('agent_ide:activity', {
      projectId: currentProject.id,
      agentId: 'system', // Can be tracked from server
      action,
      details,
      timestamp: new Date(),
    } as AgentActivityEvent);
  }, [currentProject]);

  return {
    onFileChange,
    emitAgentActivity,
  };
}
