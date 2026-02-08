import { useState, useEffect } from "react";
import { useApp } from "@/shared/contexts/AppContext";
import { apiClient } from "@/shared/lib/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { Label } from "@/shared/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Plus, X, Loader2, Sparkles } from "lucide-react";
import { MissionProposalDialog } from "./MissionProposalDialog";

interface MissionFormData {
  title: string;
  description: string;
  requirements: Array<{ description: string; priority: "high" | "medium" | "low"; techStack: string[] }>;
  tech_stack: string[];
  business_goal: string;
}

interface MissionCreationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId?: string;
}

export function MissionCreationDialog({
  open,
  onOpenChange,
  workspaceId: propWorkspaceId,
}: MissionCreationDialogProps) {
  const { currentWorkspace, user } = useApp();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<MissionFormData>({
    title: "",
    description: "",
    requirements: [],
    tech_stack: [],
    business_goal: "",
  });

  const [techInput, setTechInput] = useState("");
  const [requirementInput, setRequirementInput] = useState("");
  const [requirementPriority, setRequirementPriority] = useState<"high" | "medium" | "low">("medium");

  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [proposal, setProposal] = useState(null);
  const [missionId, setMissionId] = useState<string | null>(null);
  const [showProposalDialog, setShowProposalDialog] = useState(false);

  const workspaceId = propWorkspaceId || currentWorkspace?._id;

  const handleAddTech = () => {
    if (techInput.trim()) {
      setFormData({
        ...formData,
        tech_stack: [...formData.tech_stack, techInput.trim()],
      });
      setTechInput("");
    }
  };

  const handleRemoveTech = (index: number) => {
    setFormData({
      ...formData,
      tech_stack: formData.tech_stack.filter((_, i) => i !== index),
    });
  };

  const handleAddRequirement = () => {
    if (requirementInput.trim()) {
      setFormData({
        ...formData,
        requirements: [
          ...formData.requirements,
          {
            description: requirementInput.trim(),
            priority: requirementPriority,
            techStack: [],
          },
        ],
      });
      setRequirementInput("");
    }
  };

  const handleRemoveRequirement = (index: number) => {
    setFormData({
      ...formData,
      requirements: formData.requirements.filter((_, i) => i !== index),
    });
  };

  const handleAnalyzeMission = async () => {
    if (!formData.title || !formData.description) {
      toast.error("Please fill in title and description");
      return;
    }

    setAnalyzeLoading(true);
    try {
      // Create mission first
      const createdMission = await apiClient.post(`/api/missions`, {
        workspaceId,
        title: formData.title,
        description: formData.description,
        requirements: formData.requirements,
        tech_stack: formData.tech_stack,
        business_goal: formData.business_goal,
        created_by: user?._id,
      });

      const missionId = createdMission.mission._id || createdMission.mission.mission_id;
      setMissionId(missionId);

      // Analyze mission with AI
      const analysisResult = await apiClient.post(
        `/api/missions/${workspaceId}/${missionId}/analyze`,
        {
          userId: user?._id,
        }
      );

      if (analysisResult.success) {
        setProposal(analysisResult.proposal);
        setShowProposalDialog(true);
      } else {
        toast.error(analysisResult.error || "Failed to analyze mission");
      }
    } catch (error: any) {
      console.error("Mission analysis error:", error);
      toast.error(error.message || "Failed to analyze mission");
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const handleApproveProposal = async (selectedTeam: string[], modifiedTasks: any[]) => {
    if (!missionId || !workspaceId) return;

    try {
      setAnalyzeLoading(true);
      const approvalResult = await apiClient.post(
        `/api/missions/${workspaceId}/${missionId}/approve`,
        {
          userId: user?._id,
          approve: true,
          selectedTeam,
          modifications: { tasks: modifiedTasks },
        }
      );

      if (approvalResult.success) {
        toast.success(`Mission "${formData.title}" created and team notified!`);
        setShowProposalDialog(false);
        onOpenChange(false);
        
        // Navigate to mission view
        navigate(`/missions/${missionId}`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to approve mission");
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const handleRejectProposal = async () => {
    if (!missionId || !workspaceId) return;

    try {
      await apiClient.post(
        `/api/missions/${workspaceId}/${missionId}/approve`,
        {
          userId: user?._id,
          approve: false,
        }
      );

      toast.info("Mission proposal rejected");
      setShowProposalDialog(false);
      setProposal(null);
      setMissionId(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to reject proposal");
    }
  };

  return (
    <>
      <Dialog open={open && !showProposalDialog} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass-card border-white/20">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Create New Mission</DialogTitle>
            <DialogDescription>
              Define your mission requirements and let AI analyze the best team composition and task breakdown.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-800/50">
              <TabsTrigger value="basic">Basics</TabsTrigger>
              <TabsTrigger value="requirements">Requirements</TabsTrigger>
              <TabsTrigger value="tech">Tech Stack</TabsTrigger>
            </TabsList>

            {/* Basic Info Tab */}
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Mission Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., E-Commerce Platform Redesign"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="bg-slate-700/50 border-white/10"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Detailed description of what needs to be accomplished..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="bg-slate-700/50 border-white/10"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="goal">Business Goal</Label>
                <Input
                  id="goal"
                  placeholder="e.g., Increase conversion by 25% within Q1"
                  value={formData.business_goal}
                  onChange={(e) => setFormData({ ...formData, business_goal: e.target.value })}
                  className="bg-slate-700/50 border-white/10"
                />
              </div>
            </TabsContent>

            {/* Requirements Tab */}
            <TabsContent value="requirements" className="space-y-4 mt-4">
              <div className="space-y-3">
                <Label>Add Requirements</Label>
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Describe a requirement..."
                    value={requirementInput}
                    onChange={(e) => setRequirementInput(e.target.value)}
                    className="bg-slate-700/50 border-white/10 min-h-20"
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={requirementPriority}
                    onChange={(e) => setRequirementPriority(e.target.value as "high" | "medium" | "low")}
                    className="bg-slate-700/50 border border-white/10 rounded px-3 py-2 text-white"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                  <Button onClick={handleAddRequirement} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Requirement
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Current Requirements</Label>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {formData.requirements.map((req, idx) => (
                    <div key={idx} className="flex items-start gap-2 bg-slate-700/30 p-3 rounded border border-white/5">
                      <div className="flex-1">
                        <Badge className={req.priority === "high" ? "bg-red-600" : req.priority === "medium" ? "bg-yellow-600" : "bg-green-600"}>
                          {req.priority}
                        </Badge>
                        <p className="text-sm text-gray-300 mt-2">{req.description}</p>
                      </div>
                      <Button
                        onClick={() => handleRemoveRequirement(idx)}
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Tech Stack Tab */}
            <TabsContent value="tech" className="space-y-4 mt-4">
              <div className="space-y-3">
                <Label>Add Technology</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., React, Node.js, PostgreSQL"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleAddTech()}
                    className="bg-slate-700/50 border-white/10"
                  />
                  <Button onClick={handleAddTech} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Selected Technologies</Label>
                <div className="flex flex-wrap gap-2">
                  {formData.tech_stack.map((tech, idx) => (
                    <Badge key={idx} variant="secondary" className="px-3 py-1">
                      {tech}
                      <button
                        onClick={() => handleRemoveTech(idx)}
                        className="ml-2 hover:text-red-400"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAnalyzeMission}
              disabled={analyzeLoading || !formData.title || !formData.description}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
            >
              {analyzeLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Analyze with AI
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Proposal Dialog */}
      <MissionProposalDialog
        open={showProposalDialog}
        onOpenChange={setShowProposalDialog}
        proposal={proposal}
        missionTitle={formData.title}
        onApprove={handleApproveProposal}
        onReject={handleRejectProposal}
        loading={analyzeLoading}
      />
    </>
  );
}
