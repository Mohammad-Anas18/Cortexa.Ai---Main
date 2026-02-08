/**
 * Agents IDE - Agent Control Center
 * Professional AI agent and workflow management interface
 */

import { useApp } from "@/shared/contexts/AppContext";
import { useState } from "react";
import { Card } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import {
  Cpu, Code, Play, Settings, Plus, CheckCircle2, Clock, TrendingUp
} from "lucide-react";

export default function AgentsIDE() {
  const { currentWorkspace } = useApp();
  const [activeTab, setActiveTab] = useState("workflows");

  if (!currentWorkspace) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Please select a workspace</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-gradient-to-br from-background via-background/95 to-background">
      {/* Header */}
      <div className="p-6 md:p-8 border-b border-violet-500/20 bg-gradient-to-r from-violet-500/5 via-transparent to-purple-500/5 sticky top-0 z-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-400">
            Agents IDE
          </h1>
          <p className="text-muted-foreground/80">Create, manage and orchestrate intelligent AI agents</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "workflows", label: "Workflows", icon: Code },
            { id: "agents", label: "Agents", icon: Cpu },
            { id: "executions", label: "Executions", icon: Play },
            { id: "logs", label: "Logs", icon: Settings },
          ].map((tab: any) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? "bg-violet-500/20 text-violet-400 border border-violet-500/30"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 md:p-8">
        {activeTab === "workflows" && (
          <div className="space-y-6">
            <Button className="bg-violet-500 hover:bg-violet-600">
              <Plus className="w-4 h-4 mr-2" />
              New Workflow
            </Button>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { label: "Total Workflows", value: "12", icon: Code, color: "violet" },
                { label: "Successful Runs", value: "284", icon: CheckCircle2, color: "emerald" },
                { label: "Avg Runtime", value: "2.3s", icon: Clock, color: "amber" },
                { label: "Success Rate", value: "98.5%", icon: TrendingUp, color: "pink" }
              ].map((stat, i) => (
                <Card key={i} className="p-6 bg-white/[0.02] border-white/5 hover:border-white/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-2">{stat.label}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                    <stat.icon className="w-8 h-8 opacity-40" />
                  </div>
                </Card>
              ))}
            </div>

            {/* Workflows List */}
            <div>
              <h3 className="font-semibold text-lg mb-4">Active Workflows</h3>
              <div className="space-y-3">
                {[
                  { name: "Data Pipeline", status: "running", progress: 67 },
                  { name: "Document Processing", status: "running", progress: 42 },
                  { name: "Analysis Task", status: "idle", progress: 100 }
                ].map((workflow, i) => (
                  <Card key={i} className="p-5 bg-white/[0.02] border-white/5 hover:border-violet-500/50 cursor-pointer">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">{workflow.name}</h4>
                      <span className={`px-3 py-1 text-xs rounded-full ${
                        workflow.status === "running"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-amber-500/20 text-amber-400"
                      }`}>
                        {workflow.status}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-purple-500"
                        style={{ width: `${workflow.progress}%` }}
                      />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "agents" && (
          <div className="space-y-6">
            <Button className="bg-violet-500 hover:bg-violet-600">
              <Plus className="w-4 h-4 mr-2" />
              Create Agent
            </Button>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: "Content Generator", model: "GPT-4", status: "active" },
                { name: "Data Analyst", model: "Claude 3", status: "active" },
                { name: "Code Assistant", model: "Llama 2", status: "idle" }
              ].map((agent, i) => (
                <Card key={i} className="p-5 bg-white/[0.02] border-white/5 hover:border-white/10">
                  <h4 className="font-semibold mb-2">{agent.name}</h4>
                  <p className="text-sm text-muted-foreground mb-4">{agent.model}</p>
                  <span className={`text-xs px-2 py-1 rounded ${
                    agent.status === "active"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                  }`}>
                    {agent.status}
                  </span>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "executions" && (
          <div className="text-center py-20">
            <Play className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">Workflow execution history</p>
          </div>
        )}

        {activeTab === "logs" && (
          <div className="text-center py-20">
            <Code className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">System logs and debugging information</p>
          </div>
        )}
      </div>
    </div>
  );
}
