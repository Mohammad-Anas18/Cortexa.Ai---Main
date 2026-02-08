/**
 * Signal Intelligence Tasks
 * Advanced work signal management and AI-driven task orchestration
 */

import { useApp } from "@/shared/contexts/AppContext";
import { useState } from "react";
import { Card } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import {
  Zap, Activity, TrendingUp, AlertCircle, Target, Brain, Plus
} from "lucide-react";

export default function SignalIntelligenceTasks() {
  const { currentWorkspace } = useApp();
  const [activeTab, setActiveTab] = useState("overview");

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
      <div className="p-6 md:p-8 border-b border-cyan-500/20 bg-gradient-to-r from-cyan-500/5 via-transparent to-teal-500/5 sticky top-0 z-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
            Work Intelligence
          </h1>
          <p className="text-muted-foreground/80">Detect signals, manage missions, and orchestrate intelligent work</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "overview", label: "Overview", icon: Activity },
            { id: "signals", label: "Signals", icon: Zap },
            { id: "missions", label: "Missions", icon: Target },
            { id: "intelligence", label: "Intelligence", icon: Brain },
          ].map((tab: any) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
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
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { label: "Active Signals", value: "24", icon: Zap, color: "cyan" },
                { label: "Pending Decisions", value: "8", icon: Brain, color: "violet" },
                { label: "Mission Progress", value: "67%", icon: Target, color: "amber" },
                { label: "Recommendations", value: "5", icon: TrendingUp, color: "emerald" }
              ].map((metric, i) => (
                <Card key={i} className="p-6 bg-white/[0.02] border-white/5 hover:border-white/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-2">{metric.label}</p>
                      <p className="text-2xl font-bold">{metric.value}</p>
                    </div>
                    <metric.icon className="w-8 h-8 opacity-40" />
                  </div>
                </Card>
              ))}
            </div>

            {/* Active Signals */}
            <div>
              <h3 className="font-semibold text-lg mb-4">Active Work Signals</h3>
              <div className="space-y-3">
                {[
                  { signal: "High-priority task detected", type: "urgent", response: "Escalate" },
                  { signal: "Resource bottleneck", type: "warning", response: "Allocate" },
                  { signal: "Opportunity for automation", type: "info", response: "Review" }
                ].map((item, i) => (
                  <Card key={i} className="p-5 bg-white/[0.02] border-white/5 hover:border-cyan-500/50 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold">{item.signal}</p>
                        <p className="text-xs text-muted-foreground mt-1">{item.type}</p>
                      </div>
                      <Button size="sm" variant="outline">
                        {item.response}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "signals" && (
          <div className="space-y-6">
            <Button className="bg-cyan-500 hover:bg-cyan-600">
              <Plus className="w-4 h-4 mr-2" />
              New Signal
            </Button>
            <div className="text-center py-20 text-muted-foreground">
              <Zap className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p>Signal pool and filtering interface</p>
            </div>
          </div>
        )}

        {activeTab === "missions" && (
          <div className="text-center py-20 text-muted-foreground">
            <Target className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>Mission tracking and orchestration</p>
          </div>
        )}

        {activeTab === "intelligence" && (
          <div className="text-center py-20 text-muted-foreground">
            <Brain className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>AI-powered recommendations and insights</p>
          </div>
        )}
      </div>
    </div>
  );
}
