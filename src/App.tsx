import { Toaster } from "@/shared/components/ui/toaster";
import { Toaster as Sonner } from "@/shared/components/ui/sonner";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "@/features/landing/pages/Landing";
import Auth from "@/features/auth/pages/Auth";
import OrganizationLogin from "@/features/organization/pages/Login";
import ProjectLogin from "@/features/project/pages/Login";
import Welcome from "@/features/onboarding/pages/Welcome";
import JoinWorkspace from "@/features/link/pages/JoinWorkspace";
import TeamConfig from "@/features/onboarding/pages/TeamConfig";
import EmptyDashboard from "@/features/dashboard/pages/EmptyDashboard";
import ProjectLayout from "@/features/project/layouts/ProjectLayout";
import OrganizationLayout from "@/features/organization/layouts/OrganizationLayout";
import OrganizationRegistration from "@/features/organization/pages/Registration";
import ProjectWorkspaceRegistration from "@/features/project/pages/Registration";
import ProjectDashboard from "@/features/project/pages/ProjectDashboard";
import OrganizationDashboard from "@/features/organization/pages/OrganizationDashboard";
import OrgChat from "@/features/organization/pages/OrgChat";
import OrgTasks from "@/features/organization/pages/OrgTasks";
import OrgMeetings from "@/features/organization/pages/OrgMeetings";
import OrgAIBrain from "@/features/organization/pages/OrgAIBrain";
import OrgUpdates from "@/features/organization/pages/OrgUpdates";
import OrgSettings from "@/features/organization/pages/OrgSettings";
import Chat from "@/features/chat/pages/Chat";
import Tasks from "@/features/tasks/pages/Tasks";
import AIBrain from "@/features/ai/pages/AIBrain";
import Team from "@/features/team/pages/Team";
import Profile from "@/features/user/pages/Profile";
import NotFound from "@/shared/pages/NotFound";
import ProjectUpdates from "@/features/project/pages/ProjectUpdates";
import MeetingHome from "@/features/meeting/pages/MeetingHome";
import MeetingRoom from "@/features/meeting/pages/MeetingRoom";
import AuthCallback from "@/features/auth/pages/AuthCallback";

// Agents IDE Feature
import AgentsIDELayout from "@/features/agents-ide/layouts/AgentsIDELayout";
import AgentsProjects from "@/features/agents-ide/pages/Projects";
import AgentsNewProject from "@/features/agents-ide/pages/NewProject";
import AgentsProjectWorkspace from "@/features/agents-ide/pages/ProjectWorkspace";
import AgentsMarketplace from "@/features/agents-ide/pages/AgentMarketplace";

// Signal Intelligence Feature
import SignalLayout from "@/features/signal-intelligence/layouts/SignalLayout";
import WorkState from "@/features/signal-intelligence/pages/WorkState";
import SignalPool from "@/features/signal-intelligence/pages/SignalPool";
import MissionView from "@/features/signal-intelligence/pages/MissionView";
import IntelligencePanel from "@/features/signal-intelligence/pages/IntelligencePanel";
import DecisionLedger from "@/features/signal-intelligence/pages/DecisionLedger";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/login/organization" element={<OrganizationLogin />} />
          <Route path="/login/project" element={<ProjectLogin />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/invite/:code" element={<Welcome />} />
          <Route path="/register/organization" element={<OrganizationRegistration />} />
          <Route path="/register/project" element={<ProjectWorkspaceRegistration />} />
          <Route path="/join-workspace" element={<JoinWorkspace />} />
          <Route path="/team-setup" element={<TeamConfig />} />
          <Route path="/empty-dashboard" element={<EmptyDashboard />} />

          {/* Organization Admin Routes */}
          <Route path="/app/org-admin" element={<OrganizationLayout />}>
            <Route index element={<OrganizationDashboard />} />
            <Route path="chat" element={<OrgChat />} />
            <Route path="tasks" element={<OrgTasks />} />
            <Route path="meetings" element={<OrgMeetings />} />
            <Route path="chatbot" element={<OrgAIBrain />} />
            <Route path="updates" element={<OrgUpdates />} />
            <Route path="settings" element={<OrgSettings />} />
            {/* Add more org admin routes here like settings */}
          </Route>

          {/* Project Workspace Routes */}
          <Route path="/app" element={<ProjectLayout />}>
            <Route index element={<ProjectDashboard />} />
            <Route path="chat" element={<Chat />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="chatbot" element={<AIBrain />} />
            <Route path="team" element={<Team />} />
            <Route path="meetings" element={<MeetingHome />} />
            <Route path="updates" element={<ProjectUpdates />} />
            <Route path="settings" element={<Profile />} />
            <Route path="profile" element={<Profile />} />

            {/* Agents IDE - Full Feature */}
            <Route path="agents-ide" element={<AgentsIDELayout />}>
              <Route index element={<AgentsProjects />} />
              <Route path="new" element={<AgentsNewProject />} />
              <Route path="workspace/:projectId" element={<AgentsProjectWorkspace />} />
              <Route path="marketplace" element={<AgentsMarketplace />} />
            </Route>

            {/* Signal Intelligence - Full Feature */}
            <Route path="tasks/intelligence" element={<SignalLayout />}>
              <Route index element={<WorkState />} />
              <Route path="signals" element={<SignalPool />} />
              <Route path="missions" element={<MissionView />} />
              <Route path="panel" element={<IntelligencePanel />} />
              <Route path="ledger" element={<DecisionLedger />} />
            </Route>
          </Route>
          <Route path="/meeting/:meetingId" element={<MeetingRoom />} />
          <Route path="/oauth-callback" element={<AuthCallback />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
