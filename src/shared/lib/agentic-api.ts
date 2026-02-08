/**
 * API Client helper methods for new features
 */

export const missionAPI = {
    /**
     * Create a new mission
     */
    async createMission(workspaceId: string, data: any) {
        const response = await fetch(`/api/missions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...data,
                workspaceId
            })
        });
        if (!response.ok) throw new Error('Failed to create mission');
        return response.json();
    },

    /**
     * Get missions for workspace
     */
    async getMissions(workspaceId: string, status?: string) {
        const url = new URL(`/api/missions/${workspaceId}`, window.location.origin);
        if (status) url.searchParams.append('status', status);
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch missions');
        return response.json();
    },

    /**
     * Get single mission
     */
    async getMission(workspaceId: string, missionId: string) {
        const response = await fetch(`/api/missions/${workspaceId}/${missionId}`);
        if (!response.ok) throw new Error('Failed to fetch mission');
        return response.json();
    },

    /**
     * Analyze mission with AI
     */
    async analyzeMission(workspaceId: string, missionId: string, userId: string) {
        const response = await fetch(`/api/missions/${workspaceId}/${missionId}/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        if (!response.ok) throw new Error('Failed to analyze mission');
        return response.json();
    },

    /**
     * Approve mission proposal
     */
    async approveMission(
        workspaceId: string,
        missionId: string,
        userId: string,
        selectedTeam: string[],
        approve: boolean = true
    ) {
        const response = await fetch(`/api/missions/${workspaceId}/${missionId}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId,
                approve,
                selectedTeam
            })
        });
        if (!response.ok) throw new Error('Failed to approve mission');
        return response.json();
    },

    /**
     * Update mission
     */
    async updateMission(workspaceId: string, missionId: string, updates: any) {
        const response = await fetch(`/api/missions/${workspaceId}/${missionId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });
        if (!response.ok) throw new Error('Failed to update mission');
        return response.json();
    },

    /**
     * Delete mission
     */
    async deleteMission(workspaceId: string, missionId: string) {
        const response = await fetch(`/api/missions/${workspaceId}/${missionId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete mission');
        return response.json();
    }
};

export const chatAPI = {
    /**
     * Get all conversations
     */
    async getConversations(workspaceId: string, scope?: string, search?: string) {
        const url = new URL(`/api/chat/conversations`, window.location.origin);
        url.searchParams.append('workspaceId', workspaceId);
        if (scope) url.searchParams.append('scope', scope);
        if (search) url.searchParams.append('search', search);

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch conversations');
        return response.json();
    },

    /**
     * Create or get DM
     */
    async createDM(workspaceId: string, recipientId: string) {
        const response = await fetch(`/api/chat/conversations/dm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspaceId, recipientId })
        });
        if (!response.ok) throw new Error('Failed to create DM');
        return response.json();
    },

    /**
     * Create group conversation
     */
    async createGroup(
        workspaceId: string,
        participantIds: string[],
        name?: string,
        description?: string
    ) {
        const response = await fetch(`/api/chat/conversations/group`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                workspaceId,
                participantIds,
                name,
                description
            })
        });
        if (!response.ok) throw new Error('Failed to create group');
        return response.json();
    },

    /**
     * Create team channel
     */
    async createChannel(
        workspaceId: string,
        name: string,
        description?: string,
        participantIds?: string[],
        projectId?: string
    ) {
        const response = await fetch(`/api/chat/conversations/channel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                workspaceId,
                name,
                description,
                participantIds,
                projectId
            })
        });
        if (!response.ok) throw new Error('Failed to create channel');
        return response.json();
    },

    /**
     * Get messages
     */
    async getMessages(conversationId: string, limit: number = 50, skip: number = 0) {
        const url = new URL(`/api/chat/conversations/${conversationId}/messages`, window.location.origin);
        url.searchParams.append('limit', limit.toString());
        url.searchParams.append('skip', skip.toString());

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch messages');
        return response.json();
    },

    /**
     * Send message
     */
    async sendMessage(conversationId: string, content: string, attachments?: any[]) {
        const response = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content, attachments })
        });
        if (!response.ok) throw new Error('Failed to send message');
        return response.json();
    },

    /**
     * Edit message
     */
    async editMessage(messageId: string, content: string) {
        const response = await fetch(`/api/chat/messages/${messageId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
        });
        if (!response.ok) throw new Error('Failed to edit message');
        return response.json();
    },

    /**
     * Delete message
     */
    async deleteMessage(messageId: string) {
        const response = await fetch(`/api/chat/messages/${messageId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete message');
        return response.json();
    },

    /**
     * Add users to conversation
     */
    async addUsers(conversationId: string, userIds: string[]) {
        const response = await fetch(`/api/chat/conversations/${conversationId}/add-users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userIds })
        });
        if (!response.ok) throw new Error('Failed to add users');
        return response.json();
    },

    /**
     * Remove user from conversation
     */
    async removeUser(conversationId: string, userId: string) {
        const response = await fetch(`/api/chat/conversations/${conversationId}/remove-user`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        if (!response.ok) throw new Error('Failed to remove user');
        return response.json();
    },

    /**
     * Search messages
     */
    async searchMessages(conversationId: string, query: string) {
        const url = new URL(
            `/api/chat/conversations/${conversationId}/search`,
            window.location.origin
        );
        url.searchParams.append('q', query);

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to search messages');
        return response.json();
    },

    /**
     * React to message
     */
    async reactToMessage(messageId: string, emoji: string) {
        const response = await fetch(`/api/chat/messages/${messageId}/react`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emoji })
        });
        if (!response.ok) throw new Error('Failed to react to message');
        return response.json();
    }
};
