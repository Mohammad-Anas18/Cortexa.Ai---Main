import React, { useState, useEffect } from "react";
import { useApp } from "@/shared/contexts/AppContext";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Badge } from "@/shared/components/ui/badge";
import { ScrollArea } from "@/shared/components/ui/scroll-area";
import { 
  Rocket, 
  MessageSquare, 
  Users, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Loader2,
  Plus,
  ChevronRight
} from "lucide-react";
import { missionAPI } from "@/shared/lib/agentic-api";
import { MissionCreationDialog } from "./MissionCreationDialog";
import { toast } from "sonner";

interface Mission {
  _id: string;
  mission_id: string;
  title: string;
  description: string;
  status: string;
  approval_status: string;
  assigned_members: string[];
  estimated_duration_hours?: number;
  created_at: Date;
  created_by: { full_name: string };
}

/**
 * Integrated Missions & Chat Dashboard
 * Shows missions with status, team members, and quick actions
 * Easily drag into any page
 */
export function MissionsAndChatDashboard() {
  const { currentWorkspace, user } = useApp();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(false);
  const [missionDialogOpen, setMissionDialogOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState("active");

  useEffect(() => {
    if (currentWorkspace?._id) {
      loadMissions();
    }
  }, [currentWorkspace?._id]);

  const loadMissions = async () => {
    try {
      setLoading(true);
      const result = await missionAPI.getMissions(currentWorkspace._id);
      setMissions(result.missions || []);
    } catch (error) {
      toast.error("Failed to load missions");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-gray-600";
      case "proposed":
        return "bg-blue-600";
      case "approved":
        return "bg-purple-600";
      case "in_progress":
        return "bg-orange-600";
      case "completed":
        return "bg-green-600";
      case "archived":
        return "bg-red-600";
      default:
        return "bg-gray-600";
    }
  };

  const getApprovalStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case "rejected":
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return null;
    }
  };

  const activeMissions = missions.filter(m => 
    m.status === "in_progress" || m.status === "proposed"
  );
  const completedMissions = missions.filter(m => m.status === "completed");
  const draftMissions = missions.filter(m => m.status === "draft");

  const displayMissions = 
    selectedTab === "active" ? activeMissions :
    selectedTab === "completed" ? completedMissions :
    draftMissions;

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Rocket className="w-6 h-6 text-blue-400" />
              Missions & Teams
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              AI-powered mission management and team collaboration
            </p>
          </div>
          <Button 
            onClick={() => setMissionDialogOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Mission
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-slate-800/50 border-white/10">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-400">Active Missions</div>
              <div className="text-3xl font-bold text-blue-400 mt-2">
                {activeMissions.length}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-white/10">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-400">Completed</div>
              <div className="text-3xl font-bold text-green-400 mt-2">
                {completedMissions.length}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-white/10">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-400">Team Members</div>
              <div className="text-3xl font-bold text-purple-400 mt-2">
                {new Set(missions.flatMap(m => m.assigned_members)).size}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-white/10">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-400">Total Hours</div>
              <div className="text-3xl font-bold text-orange-400 mt-2">
                {missions.reduce((sum, m) => sum + (m.estimated_duration_hours || 0), 0)}h
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Missions Tabs */}
        <Card className="bg-slate-800/50 border-white/10">
          <CardHeader>
            <CardTitle>Your Missions</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedTab} onValueChange={setSelectedTab}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="draft">Drafts</TabsTrigger>
              </TabsList>

              <TabsContent value="active">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                  </div>
                ) : displayMissions.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No active missions. Create one to get started!</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {displayMissions.map(mission => (
                        <MissionCard key={mission._id} mission={mission} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </TabsContent>

              <TabsContent value="completed">
                {displayMissions.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No completed missions yet.</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {displayMissions.map(mission => (
                        <MissionCard key={mission._id} mission={mission} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </TabsContent>

              <TabsContent value="draft">
                {displayMissions.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No draft missions.</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {displayMissions.map(mission => (
                        <MissionCard key={mission._id} mission={mission} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Chat Quick Access */}
        <Card className="bg-gradient-to-br from-slate-800/50 to-purple-900/20 border-purple-400/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              Team Chat
            </CardTitle>
            <CardDescription>
              Collaborate with your team in mission channels
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="border-purple-400/30 hover:bg-purple-400/10 w-full"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Open Messaging
              <ChevronRight className="w-4 h-4 ml-auto" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Mission Creation Dialog */}
      <MissionCreationDialog 
        open={missionDialogOpen}
        onOpenChange={setMissionDialogOpen}
      />
    </>
  );
}

/**
 * Mission Card Component
 */
function MissionCard({ mission }: { mission: Mission }) {
  return (
    <div className="bg-slate-700/30 border border-white/5 rounded-lg p-4 hover:border-white/20 transition-colors cursor-pointer group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">
            {mission.title}
          </h3>
          <p className="text-xs text-gray-400 mt-1 line-clamp-2">
            {mission.description}
          </p>
        </div>
        <div className="flex gap-2 ml-3">
          <Badge className={`${getStatusColor(mission.status)} text-xs capitalize`}>
            {mission.status}
          </Badge>
          {getApprovalStatusIcon(mission.approval_status)}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <div className="flex items-center gap-2">
          {mission.assigned_members.length > 0 && (
            <>
              <Users className="w-3 h-3" />
              <span>{mission.assigned_members.length} team members</span>
            </>
          )}
        </div>
        {mission.estimated_duration_hours && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{mission.estimated_duration_hours}h</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default MissionsAndChatDashboard;
