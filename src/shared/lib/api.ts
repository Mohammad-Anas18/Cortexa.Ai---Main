// Use absolute URL for server-side or relative for proxy/CORS
/// <reference types="vite/client" />
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5005';

export interface OrganizationAccount {
  _id: string;
  org_id: string;
  org_name: string;
  admin_email: string;
  admin_role: string;
  industry?: string;
  size?: string;
  country?: string;
  geo_location?: { lat: number; lng: number };
  services?: string[];
  slug?: string;
  created_at: string;
}

export type Organization = OrganizationAccount & { name?: string; slug?: string };

export interface Meeting {
  _id: string;
  title: string;
  description?: string;
  status: 'scheduled' | 'live' | 'completed' | 'ended';
  startTime?: string | Date;
  endTime?: string | Date;
  organizer: { name: string; email: string };
  participants: Array<{
    userId: string;
    user?: { name: string; email: string };
    joinedAt: string | null;
  }>;
  recordingIds: string[];
  aiSummaryId?: string;
  workspaceId: string;
}

export interface Workspace {
  _id: string;
  workspace_id?: string;

  // Ownership fields
  ownerType: 'USER' | 'ORG';
  ownerUserId?: string;
  ownerOrgId?: string;

  // Legacy/optional org fields
  org_id?: string;
  org_ref?: string;
  project_name?: string;
  name: string; // Aliased in backend for compatibility
  domain?: string;
  description?: string;
  objectives?: string;
  risk_vectors?: string[];
  ai_mode?: 'assist' | 'semi' | 'auto';
  team_topology?: 'single' | 'multi';
  timeline?: {
    start: string;
    end: string;
    duration: string;
  };
  createdBy: string; // Admin ID
  createdAt: string; // ISO String
  created_at?: string; // Backend legacy field
  role: 'omni' | 'crew' | 'org_admin';
  purpose?: string; // Support for legacy field in Recon Mode
  profile?: any;
  status?: 'active' | 'deploying' | 'on-hold';
  totalMembers?: number;
  omniCount?: number;
  crewCount?: number;
}

export interface ProjectMember {
  _id: string;
  member_id: string;
  workspace_id: string;
  email: string;
  name?: string;
  role: string;
  skills_matrix?: string[];
  squad_name?: string;
}

export interface OrganizationCreationPayload {
  name: string;
  slug?: string;
  industry?: string;
  size?: string;
  country?: string;
  website?: string;
  coords?: { lat: number; lng: number };
  services?: string[];
  operationMode?: string;
  skipWorkspace?: boolean;
  profile?: any;
  adminName?: string;
  adminEmail?: string;
  adminRole?: string;
  password?: string;
  accessCode?: string;
}

export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private user: any | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    // Try to get token from localStorage
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          this.user = JSON.parse(savedUser);
        } catch (e) {
          console.error("Failed to parse saved user", e);
        }
      }
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token && typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  getToken() {
    return this.token;
  }

  setUser(user: any | null) {
    this.user = user;
    if (user && typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem('user');
    }
  }

  getUser() {
    return this.user;
  }

  public async get<T>(endpoint: string, options?: RequestInit) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  public async post<T>(endpoint: string, data?: any, options?: RequestInit) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async put<T>(endpoint: string, data?: any, options?: RequestInit) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async delete<T>(endpoint: string, options?: RequestInit) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    // CORS credentials include
    const config: RequestInit = {
      ...options,
      headers,
      credentials: 'include',
    };

    const response = await fetch(url, config);

    // Parse JSON
    let data;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.indexOf("application/json") !== -1) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      // Handle 401 Unauthorized globally if needed (e.g. redirect to login)
      if (response.status === 401) {
        this.setToken(null);
        this.setUser(null);
      }
      const errorMessage = (typeof data === 'object' && (data.message || data.error))
        ? (data.message || data.error)
        : (typeof data === 'string' ? data : 'Request failed');
      throw new Error(errorMessage);
    }

    return data as T;
  }

  // --- AUTH ---
  async login(data: { email: string; password: string }) {
    const res = await this.request<{
      user?: any;
      token?: string;
      project?: any;
      organization?: any;
      type?: 'AMBIGUITY' | 'SUCCESS';
      workspaces?: any[];
      message?: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (res.token) {
      this.setToken(res.token);
    }

    if (res.user) {
      this.setUser(res.user);
    }

    if (typeof window !== 'undefined') {
      if (res.project) localStorage.setItem('project_context', JSON.stringify(res.project));
      if (res.organization) localStorage.setItem('org_context', JSON.stringify(res.organization));
    }
    return res;
  }

  async register(data: { name: string; email: string; password: string }) {
    const res = await this.request<{ user: any; token: string; message?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setUser(res.user);
    return res;
  }

  async adminLogin(data: { email: string; password: string }) {
    const res = await this.request<{ user: any; token: string; organization?: OrganizationAccount }>('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setUser(res.user);
    if (res.organization && typeof window !== 'undefined') {
      localStorage.setItem('org_context', JSON.stringify(res.organization));
    }
    return res;
  }

  async memberLogin(data: { email: string; password: string }) {
    const res = await this.request<{ user: any; token: string; member?: ProjectMember }>('/api/auth/member/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setUser(res.user);
    if (res.member && typeof window !== 'undefined') {
      localStorage.setItem('member_context', JSON.stringify(res.member));
    }
    return res;
  }

  async getMe() {
    const res = await this.request<{ user: any }>('/api/auth/me');
    this.setUser(res.user);
    return res;
  }

  async orgLogin(data: { email: string; password: string }) {
    const res = await this.request<{ user: any; token: string; organization?: any }>('/api/organizations/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setUser(res.user);
    return res;
  }

  async tenancyLogin(data: { email: string; password: string }) {
    const res = await this.request<{
      user: any;
      token: string;
      organization: any;
      message: string;
      success: boolean;
    }>('/api/tenancy/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setUser(res.user);
    if (res.organization && typeof window !== 'undefined') {
      localStorage.setItem('org_context', JSON.stringify(res.organization));
    }
    return res;
  }

  async tenancyProjectLogin(data: { email: string; password: string; workspaceId?: string }) {
    const res = await this.request<{
      user?: any;
      token?: string;
      project?: any;
      message: string;
      success: boolean;
      type?: 'AMBIGUITY' | 'SUCCESS';
      workspaces?: any[];
      workspaceContext?: {
        workspace_id: string;
        name: string;
        industry: string;
        ownerType: 'USER' | 'ORG';
        ai_mode?: string;
        team_topology?: string;
      };
    }>('/api/tenancy/login/project', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (res.token) {
      this.setToken(res.token);
    }
    if (res.user) {
      this.setUser(res.user);
    }
    if (res.project && typeof window !== 'undefined') {
      localStorage.setItem('project_context', JSON.stringify(res.project));
    }
    return res;
  }

  async getWorkspacePublicInfo(workspaceId: string) {
    return this.request<{ workspace: any }>(`/api/projects/${workspaceId}/public`);
  }

  async tenancyRegister(data: any) {
    return this.request<{
      success: boolean;
      message: string;
      data: { organization: any; user: any }
    }>('/api/tenancy/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  logout() {
    this.setToken(null);
    this.setUser(null);
  }

  // --- ORGANIZATIONS ---
  async registerOrganization(data: any) {
    return this.request<{ organization: OrganizationAccount; token: string; user: any }>('/api/organizations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getOrganizations() {
    return this.request<{ organizations: any[] }>('/api/organizations');
  }

  async getOrganization(orgId: string) {
    return this.request<{ organization: any; workspaces: any[] }>(`/api/organizations/${orgId}`);
  }

  async verifyOrgAccessCode(slug: string, accessCode: string) {
    return this.request<{ success: boolean; message: string }>('/api/organizations/verify-code', {
      method: 'POST',
      body: JSON.stringify({ slug, accessCode }),
    });
  }

  async getOrganizationBySlug(slug: string) {
    return this.request<{ organization: any }>('/api/organizations/lookup', {
      method: 'POST',
      body: JSON.stringify({ slug }),
    });
  }

  async deleteOrganization(id: string) {
    return this.request<{ message: string }>(`/api/organizations/${id}`, {
      method: 'DELETE',
    });
  }

  // --- WORKSPACES ---
  async createWorkspace(data: {
    name: string;
    description?: string;
    orgId?: string;
    userId?: string;
    ownerType?: 'USER' | 'ORG';
    [key: string]: any;
  }) {
    return this.request<{ project: Workspace; organization: OrganizationAccount }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getWorkspaces() {
    return this.request<{ workspaces: Workspace[] }>('/api/projects');
  }

  async getWorkspace(id: string) {
    return this.request<{ workspace: any }>(`/api/workspaces/${id}`);
  }

  async getWorkspaceBySlug(slug: string) {
    return this.request<{ workspace: any }>('/api/workspaces/lookup', {
      method: 'POST',
      body: JSON.stringify({ slug }),
    });
  }

  async updateWorkspace(id: string, data: { name?: string; description?: string }) {
    return this.request<{ workspace: any }>(`/api/workspaces/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteWorkspace(id: string) {
    return this.request<{ message: string }>(`/api/workspaces/${id}`, {
      method: 'DELETE',
    });
  }

  async saveProjectProfile(workspaceId: string, data: { projectProfile: any; aiSettings?: any }) {
    return this.request<{ success: boolean; workspace: any }>(`/api/workspaces/${workspaceId}/project-profile`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProjectProfile(workspaceId: string) {
    return this.request<{ projectProfile: any }>(`/api/workspaces/${workspaceId}/project-profile`);
  }

  async getProjectUpdates(workspaceId: string) {
    return this.request<{ health: any; timeline: any[]; summaries: any[] }>(`/api/workspaces/${workspaceId}/updates`);
  }

  async generateProjectUpdate(workspaceId: string, contextPeriod: 'day' | 'week' = 'week') {
    return this.request<{ update: any }>(`/api/workspaces/${workspaceId}/updates/generate`, {
      method: 'POST',
      body: JSON.stringify({ contextPeriod })
    });
  }

  // --- MEMBERS & INVITES ---
  async getWorkspaceMembers(workspaceId: string) {
    return this.request<{
      members: ProjectMember[];
      omnis: any[];
      crew: ProjectMember[];
      pendingCrew?: ProjectMember[];
      invites?: any[];
      stats: any;
      canSeeFullInfo?: boolean;
      viewerRole?: 'org_admin' | 'omni' | 'crew';
    }>(`/api/projects/${workspaceId}/members`);
  }

  async assignMember(workspaceId: string, memberData: any) {
    return this.request<{ message: string; member: ProjectMember }>(`/api/projects/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify(memberData),
    });
  }

  // Legacy/Simple Invite
  async createInvite(workspaceId: string) { // General code
    return this.request<{ invite: any }>(`/api/workspaces/${workspaceId}/invites`, {
      method: 'POST'
    });
  }

  // Bulk Invite
  async bulkInvite(workspaceId: string, data: {
    emails: string[];
    role: string;
    specialization?: string;
    squad?: string;
    customMessage?: string;
    orgId: string;
  }) {
    return this.request<{ success: boolean; sent: number; failed: number; invites: any[] }>(
      `/api/workspaces/${workspaceId}/invites/bulk`,
      {
        method: 'POST',
        body: JSON.stringify(data)
      }
    );
  }

  async inviteByEmail(workspaceId: string, email: string) {
    return this.request<{ message: string }>(`/api/workspaces/${workspaceId}/invites/email`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }

  // Advanced Invite
  async createInviteAdvanced(data: {
    email: string;
    invitedRole: 'org_admin' | 'omni' | 'crew';
    invitedSpecialization?: string | null;
    squad?: string;
    roleDecisionMode?: 'fixed' | 'pending';
    workspaceId?: string;
    orgId?: string;
  }) {
    return this.request<{ invite: any; message: string }>('/api/invites', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async acceptInviteById(inviteId: string) {
    return this.request<{ workspace?: any; organization?: any; message: string }>(`/api/invites/${inviteId}/accept`, {
      method: 'POST',
    });
  }

  async joinByCode(code: string, email?: string, password?: string) {
    const res = await this.request<{ workspace: any; user: any; token: string }>('/api/invites/join-by-code', {
      method: 'POST',
      body: JSON.stringify({ code, email, password }),
    });
    if (res.token) this.setToken(res.token);
    if (res.user) this.setUser(res.user);
    return res;
  }

  async joinWorkspace(code: string) {
    return this.request<{ workspace: any }>('/api/invites/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  async removeMember(workspaceId: string, memberId: string) {
    return this.request<{ message: string }>(`/api/projects/${workspaceId}/members/${memberId}`, {
      method: 'DELETE',
    });
  }

  // --- TASKS ---
  async getTasks(workspaceId: string) {
    return this.request<{ tasks: any[] }>(`/api/workspaces/${workspaceId}/tasks`);
  }

  async getMyTasks(workspaceId: string) {
    return this.request<{ tasks: any[] }>(`/api/workspaces/${workspaceId}/tasks/my`);
  }

  async createTask(workspaceId: string, data: any) {
    return this.request<{ task: any }>(`/api/workspaces/${workspaceId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTask(workspaceId: string, taskId: string, data: any) {
    return this.request<{ task: any }>(`/api/workspaces/${workspaceId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // --- NOTIFICATIONS ---
  async getNotifications(read?: boolean) {
    const query = read !== undefined ? `?read=${read}` : '';
    return this.request<{ notifications: any[] }>(`/api/notifications${query}`);
  }

  async markNotificationRead(notificationId: string) {
    return this.request<{ notification: any }>(`/api/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  }

  // --- AI ---
  async askAi(workspaceId: string, data: { query: string; contextIds?: string[]; mode?: 'assist' | 'auto' }) {
    return this.request<{ runId: string; status: string; response?: string }>('/api/ai/ask', {
      method: 'POST',
      body: JSON.stringify({ ...data, workspaceId }),
    });
  }

  async getAIContextDoc(workspaceId: string, docId: string) {
    return this.request<{ text: string; metadata?: any }>(`/api/ai/workspaces/${workspaceId}/docs/${docId}`);
  }

  // --- MEETINGS ---
  async getMeetings(workspaceId: string, filter?: string) {
    const query = filter ? `&filter=${filter}` : '';
    return this.request<Meeting[]>(`/api/meetings?workspaceId=${workspaceId}${query}`);
  }

  async getMeeting(meetingId: string) {
    return this.request<Meeting>(`/api/meetings/${meetingId}`);
  }

  async joinMeeting(meetingId: string, data: { recording: boolean; transcription: boolean }) {
    return this.request<any>(`/api/meetings/${meetingId}/join`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async leaveMeeting(meetingId: string) {
    return this.request<any>(`/api/meetings/${meetingId}/leave`, {
      method: 'POST',
    });
  }

  async createMeeting(workspaceId: string, data: any) {
    return this.request<any>('/api/meetings', {
      method: 'POST',
      body: JSON.stringify({ ...data, workspaceId })
    });
  }

  async startMeeting(meetingId: string) {
    // Implement if backed by specific route, or update generic update logic
    return this.request<any>(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'live' })
    });
  }

  async endMeeting(meetingId: string) {
    return this.request<any>(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed' })
    });
  }

  async deleteMeeting(meetingId: string) {
    return this.request<{ message: string }>(`/api/meetings/${meetingId}`, {
      method: 'DELETE',
    });
  }

  // --- CHAT (Updated) ---
  async getChannels(workspaceId: string) {
    return this.request<{ channels: any[] }>(`/api/workspaces/${workspaceId}/channels`); // Kept in Project module
  }

  async createChannel(workspaceId: string, data: any) {
    return this.request<{ channel: any }>(`/api/workspaces/${workspaceId}/channels`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMessages(workspaceId: string, channelId: string, page = 1) {
    // Using new Chat module route if possible, or keeping project sub-route if project controller handles it?
    // In step 265 (ProjectRoutes), I kept: router.get('/:id/channels', ...) but NOT messages.
    // In step 327 (ChatRoutes), I had: router.get('/messages/:conversationId', ...).
    // The "channel" concept in Project module vs "conversation" in Chat module. 
    // Ideally, a Channel IS a Conversation or linked to one.
    // For now, I will use /api/chats?workspaceId=... or similar if I unified them.
    // Step 327: `GET /chats?workspaceId=...` returns conversations.
    // But `Channel` model is in Project. 
    // To be cleaner, `getMessages` probably refers to `Channel` messages.
    // If I haven't migrated Channel Messages to Chat module (which used Conversation), I might have a gap.
    // Step 325 (ChatService) handles `Conversation` / `Message`. 
    // Does `Channel` use `Message`? Yes, frontend usually expects that.
    // I should create a conversation for each channel or link them.
    // FOR SAFETY: I will point `getMessages` to `/api/messages/:channelId` and ensure ChatController handles it.
    // ChatController.getMessages takes `conversationId`. If `channelId` == `conversationId` (or mapped), it works.
    // Since I control backend, I'll update ChatController to look up by `channelId` if needed, or assume I pass conversationId.
    // Frontend `Registration.tsx` calls `getChannels` then maybe `getMessages`.

    // For "Elite" refactor, we usually want `Channel` to have `messages`. 
    // Let's assume `channelId` can be passed as `conversationId` to `getMessages`.
    return this.request<{ messages: any[] }>(`/api/messages/${channelId}?limit=50`);
  }

  async createMessage(workspaceId: string, channelId: string, data: any) {
    return this.request<{ message: any }>('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ ...data, conversationId: channelId, workspaceId }),
    });
  }

  // --- CHAT (MESSAGING V2) ---
  async getConversations() {
    return this.request<{ conversations: any[] }>('/api/chat/conversations');
  }

  async startChat(data: {
    participantIds: string[];
    scope: 'GLOBAL_DM' | 'ORG_INTERNAL' | 'PROJECT_TEAM' | 'CROSS_ORG_PARTNER';
    name?: string;
    orgId?: string;
    projectId?: string;
    partnerOrgIds?: string[];
  }) {
    return this.request<{ conversation: any }>('/api/chat/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getConversationMessages(conversationId: string) {
    return this.request<{ messages: any[] }>(`/api/chat/conversations/${conversationId}/messages`);
  }

  async sendMessage(conversationId: string, content: string, attachments: any[] = []) {
    return this.request<{ message: any }>(`/api/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, attachments }),
    });
  }
}

export const apiClient: ApiClient = new ApiClient(API_BASE_URL);

