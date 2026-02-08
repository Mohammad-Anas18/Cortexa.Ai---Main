import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { ScrollArea } from "@/shared/components/ui/scroll-area";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Label } from "@/shared/components/ui/label";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  Target,
  Zap,
  Edit2,
  Trash2,
  Plus,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface Task {
  id?: string;
  title: string;
  description: string;
  estimated_hours: number;
  assignee_id?: string;
  assignee_name?: string;
  priority: string;
  subtasks?: string[];
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  skills: string[];
  current_load: number;
  availability: number;
}

interface MissionProposal {
  mission_analysis?: {
    deliverables: any[];
    required_skills: string[];
    timeline_estimate_hours: number;
    risks: string[];
    team_recommendation: string;
  };
  team_assignment?: {
    team_lead: TeamMember;
    team_members: TeamMember[];
    skill_gaps: string[];
    recommendations: string;
  };
  generated_tasks: Task[];
}

interface MissionProposalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposal: MissionProposal | null;
  missionTitle: string;
  onApprove: (selectedTeam: string[], modifiedTasks: Task[]) => void;
  onReject: () => void;
  loading?: boolean;
}

export function MissionProposalDialog({
  open,
  onOpenChange,
  proposal,
  missionTitle,
  onApprove,
  onReject,
  loading = false,
}: MissionProposalDialogProps) {
  const [modifiedTasks, setModifiedTasks] = useState<Task[]>([]);
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<string[]>([]);
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editingTaskData, setEditingTaskData] = useState<Task | null>(null);

  useEffect(() => {
    if (proposal?.generated_tasks) {
      setModifiedTasks(proposal.generated_tasks);
    }
    if (proposal?.team_assignment?.team_members) {
      setSelectedTeamMembers(
        proposal.team_assignment.team_members.map((m) => m.id)
      );
    }
  }, [proposal]);

  const handleTaskEdit = (task: Task, index: number) => {
    setEditingTask(`task-${index}`);
    setEditingTaskData({ ...task });
  };

  const handleTaskSave = (index: number) => {
    if (editingTaskData) {
      const updated = [...modifiedTasks];
      updated[index] = editingTaskData;
      setModifiedTasks(updated);
      setEditingTask(null);
      setEditingTaskData(null);
    }
  };

  const handleTaskDelete = (index: number) => {
    setModifiedTasks(modifiedTasks.filter((_, i) => i !== index));
  };

  const handleAddTask = () => {
    const newTask: Task = {
      title: "New Task",
      description: "",
      estimated_hours: 8,
      priority: "P2",
    };
    setModifiedTasks([...modifiedTasks, newTask]);
  };

  const handleTeamMemberToggle = (memberId: string) => {
    setSelectedTeamMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const totalHours = modifiedTasks.reduce((sum, task) => sum + task.estimated_hours, 0);
  const teamLead = proposal?.team_assignment?.team_lead;
  const allTeamMembers = [
    teamLead,
    ...(proposal?.team_assignment?.team_members || []),
  ].filter(Boolean) as TeamMember[];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto glass-card border-white/20">
        <DialogHeader className="sticky top-0 bg-gradient-to-b from-slate-900 to-slate-900/80 pb-4 z-10">
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            ✨ Mission Proposal: {missionTitle}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Review AI-generated task breakdown and team assignments. Make changes as needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 px-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-blue-900/30 to-blue-900/10 border-blue-400/20">
              <CardContent className="pt-4">
                <div className="text-sm text-gray-300 mb-1">Total Tasks</div>
                <div className="text-3xl font-bold text-blue-400">{modifiedTasks.length}</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-900/30 to-green-900/10 border-green-400/20">
              <CardContent className="pt-4">
                <div className="text-sm text-gray-300 mb-1">Est. Hours</div>
                <div className="text-3xl font-bold text-green-400">{totalHours}h</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-900/30 to-purple-900/10 border-purple-400/20">
              <CardContent className="pt-4">
                <div className="text-sm text-gray-300 mb-1">Team Size</div>
                <div className="text-3xl font-bold text-purple-400">{selectedTeamMembers.length}</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-900/30 to-orange-900/10 border-orange-400/20">
              <CardContent className="pt-4">
                <div className="text-sm text-gray-300 mb-1">Confidence</div>
                <div className="text-3xl font-bold text-orange-400">
                  {proposal?.mission_analysis?.confidence_score || 85}%
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs for different sections */}
          <Tabs defaultValue="tasks" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-slate-800/50 border-b border-white/10">
              <TabsTrigger value="tasks" className="data-[state=active]:bg-slate-700">
                <Target className="w-4 h-4 mr-2" />
                Tasks
              </TabsTrigger>
              <TabsTrigger value="team" className="data-[state=active]:bg-slate-700">
                <Users className="w-4 h-4 mr-2" />
                Team
              </TabsTrigger>
              <TabsTrigger value="timeline" className="data-[state=active]:bg-slate-700">
                <Clock className="w-4 h-4 mr-2" />
                Timeline
              </TabsTrigger>
              <TabsTrigger value="risks" className="data-[state=active]:bg-slate-700">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Risks
              </TabsTrigger>
            </TabsList>

            {/* Tasks Tab */}
            <TabsContent value="tasks" className="space-y-4 mt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Generated Tasks</h3>
                <Button
                  onClick={handleAddTask}
                  variant="outline"
                  size="sm"
                  className="border-emerald-400/30 hover:bg-emerald-400/10"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Task
                </Button>
              </div>

              <ScrollArea className="h-[400px] rounded-lg border border-white/10 p-4 space-y-3">
                {modifiedTasks.map((task, index) => (
                  <div
                    key={index}
                    className="bg-slate-800/50 border border-white/10 rounded-lg p-4 space-y-3 hover:border-white/20 transition-colors"
                  >
                    {editingTask === `task-${index}` ? (
                      <div className="space-y-3">
                        <div>
                          <Label className="text-sm text-gray-300">Title</Label>
                          <input
                            type="text"
                            value={editingTaskData?.title || ""}
                            onChange={(e) =>
                              setEditingTaskData({
                                ...editingTaskData,
                                title: e.target.value,
                              } as Task)
                            }
                            className="w-full bg-slate-700/50 border border-white/10 rounded px-3 py-2 text-white text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-gray-300">Description</Label>
                          <textarea
                            value={editingTaskData?.description || ""}
                            onChange={(e) =>
                              setEditingTaskData({
                                ...editingTaskData,
                                description: e.target.value,
                              } as Task)
                            }
                            className="w-full bg-slate-700/50 border border-white/10 rounded px-3 py-2 text-white text-sm"
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-sm text-gray-300">Est. Hours</Label>
                            <input
                              type="number"
                              value={editingTaskData?.estimated_hours || 0}
                              onChange={(e) =>
                                setEditingTaskData({
                                  ...editingTaskData,
                                  estimated_hours: parseFloat(e.target.value),
                                } as Task)
                              }
                              className="w-full bg-slate-700/50 border border-white/10 rounded px-3 py-2 text-white text-sm"
                            />
                          </div>
                          <div>
                            <Label className="text-sm text-gray-300">Priority</Label>
                            <select
                              value={editingTaskData?.priority || "P2"}
                              onChange={(e) =>
                                setEditingTaskData({
                                  ...editingTaskData,
                                  priority: e.target.value,
                                } as Task)
                              }
                              className="w-full bg-slate-700/50 border border-white/10 rounded px-3 py-2 text-white text-sm"
                            >
                              <option value="P0">P0</option>
                              <option value="P1">P1</option>
                              <option value="P2">P2</option>
                              <option value="P3">P3</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleTaskSave(index)}
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            Save
                          </Button>
                          <Button
                            onClick={() => setEditingTask(null)}
                            variant="outline"
                            size="sm"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-semibold text-white">{task.title}</div>
                            <p className="text-sm text-gray-400 mt-1">{task.description}</p>
                          </div>
                          <Badge
                            className={cn(
                              "ml-2",
                              task.priority === "P0" && "bg-red-600",
                              task.priority === "P1" && "bg-orange-600",
                              task.priority === "P2" && "bg-yellow-600",
                              task.priority === "P3" && "bg-green-600"
                            )}
                          >
                            {task.priority}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {task.estimated_hours}h
                          </div>
                          {task.assignee_name && (
                            <div className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {task.assignee_name}
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => handleTaskEdit(task, index)}
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => handleTaskDelete(index)}
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 hover:bg-red-600/20 text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </ScrollArea>
            </TabsContent>

            {/* Team Tab */}
            <TabsContent value="team" className="space-y-4 mt-4">
              <div className="space-y-4">
                {teamLead && (
                  <div className="bg-gradient-to-r from-purple-900/30 to-purple-900/10 border border-purple-400/20 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <Badge className="mb-2 bg-purple-600">Team Lead</Badge>
                        <div className="font-semibold text-white">{teamLead.name}</div>
                        <div className="text-sm text-gray-400">{teamLead.role}</div>
                        <div className="text-sm text-gray-400">{teamLead.email}</div>
                        <div className="mt-2 space-y-1">
                          <div className="text-xs text-gray-400">Skills:</div>
                          <div className="flex flex-wrap gap-1">
                            {teamLead.skills?.map((skill, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <CheckCircle className="w-6 h-6 text-purple-400" />
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <h4 className="font-semibold text-white">Team Members</h4>
                  <ScrollArea className="h-[300px] rounded-lg border border-white/10 p-4 space-y-3">
                    {allTeamMembers.map((member, idx) => !member || member.id === teamLead?.id ? null : (
                      <div
                        key={member.id}
                        className="flex items-center space-x-3 bg-slate-800/50 p-3 rounded-lg border border-white/5 hover:border-white/20 transition-colors"
                      >
                        <Checkbox
                          id={member.id}
                          checked={selectedTeamMembers.includes(member.id)}
                          onCheckedChange={() => handleTeamMemberToggle(member.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <Label htmlFor={member.id} className="text-sm font-medium cursor-pointer">
                            {member.name}
                          </Label>
                          <div className="text-xs text-gray-400">{member.email}</div>
                        </div>
                        <div className="text-xs text-gray-400">
                          Load: {Math.round(member.current_load * 100)}%
                        </div>
                      </div>
                    ))}
                  </ScrollArea>
                </div>

                {proposal?.team_assignment?.skill_gaps && proposal.team_assignment.skill_gaps.length > 0 && (
                  <div className="bg-orange-900/20 border border-orange-400/20 rounded-lg p-3 flex gap-2">
                    <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-orange-300 text-sm">Skill Gaps</div>
                      <p className="text-xs text-orange-200/70">
                        {proposal.team_assignment.skill_gaps.join(", ")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="space-y-4 mt-4">
              <div className="space-y-4">
                <Card className="bg-slate-800/50 border-white/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Clock className="w-5 h-5 text-blue-400" />
                      Estimated Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-400">Total Duration</div>
                        <div className="text-2xl font-bold text-blue-400">
                          {Math.ceil(totalHours / 40)}w {totalHours % 40}h
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Hours per Team</div>
                        <div className="text-2xl font-bold text-green-400">
                          {Math.ceil(totalHours / (selectedTeamMembers.length || 1))}h
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-700/30 rounded p-4 space-y-2">
                      <h4 className="font-semibold text-white">Deliverable Timeline</h4>
                      {proposal?.mission_analysis?.deliverables?.map((deliv, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-gray-300">{deliv.name || deliv}</span>
                          <span className="text-gray-400">Week {idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Risks Tab */}
            <TabsContent value="risks" className="space-y-4 mt-4">
              <div className="space-y-3">
                {proposal?.mission_analysis?.risks && proposal.mission_analysis.risks.length > 0 ? (
                  proposal.mission_analysis.risks.map((risk, idx) => (
                    <div
                      key={idx}
                      className="bg-red-900/20 border border-red-400/20 rounded-lg p-4 flex gap-3"
                    >
                      <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-red-300 text-sm">Risk {idx + 1}</div>
                        <p className="text-sm text-red-200/70">{risk}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-green-900/20 border border-green-400/20 rounded-lg p-4 flex gap-3">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <div>
                      <div className="font-semibold text-green-300">No Major Risks</div>
                      <p className="text-sm text-green-200/70">This mission looks good to go!</p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="sticky bottom-0 bg-gradient-to-t from-slate-900 to-slate-900/80 pt-4 px-6 pb-6">
          <Button
            variant="outline"
            onClick={onReject}
            disabled={loading}
            className="border-red-600/30 hover:bg-red-600/20 text-red-400"
          >
            Reject
          </Button>
          <Button
            onClick={() => onApprove(selectedTeamMembers, modifiedTasks)}
            disabled={loading || modifiedTasks.length === 0 || selectedTeamMembers.length === 0}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
          >
            {loading ? "Processing..." : "Confirm & Launch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
