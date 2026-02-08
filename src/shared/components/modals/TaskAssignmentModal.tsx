// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import {
    Sparkles, CheckCircle2, Clock, User, Target, Zap,
    ChevronDown, ChevronUp, Loader2, RefreshCw, Send, AlertCircle
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { toast } from 'sonner';

interface Subtask {
    title: string;
    description: string;
    estimated_hours: number;
    order: number;
    status?: string;
}

interface GeneratedTask {
    title: string;
    description: string;
    assigned_to: string;
    assignee_name: string;
    assignee_role: string;
    assignee_email?: string;
    priority: 'P0' | 'P1' | 'P2' | 'P3';
    estimated_hours: number;
    category: string;
    tags: string[];
    subtasks: Subtask[];
    ai_rationale: string;
    ai_confidence: number;
}

interface TaskAssignmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    workspaceId: string;
    workspaceName: string;
    onTasksConfirmed?: () => void;
}

const PRIORITY_COLORS = {
    P0: 'bg-red-500/10 text-red-500 border-red-500/20',
    P1: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    P2: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    P3: 'bg-gray-500/10 text-gray-500 border-gray-500/20'
};

const PRIORITY_LABELS = {
    P0: 'Critical',
    P1: 'High',
    P2: 'Medium',
    P3: 'Low'
};

export const TaskAssignmentModal: React.FC<TaskAssignmentModalProps> = ({
    isOpen,
    onClose,
    workspaceId,
    workspaceName,
    onTasksConfirmed
}) => {
    const [tasks, setTasks] = useState<GeneratedTask[]>([]);
    const [loading, setLoading] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [expandedTasks, setExpandedTasks] = useState<Set<number>>(new Set());
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen && workspaceId) {
            generateTasks();
        }
    }, [isOpen, workspaceId]);

    const generateTasks = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5005'}/api/tasks/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspaceId })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to generate tasks');
            }

            setTasks(data.tasks || []);
            // Auto-expand first task
            setExpandedTasks(new Set([0]));

            toast.success(`Generated ${data.tasks.length} AI-powered tasks`);
        } catch (err: any) {
            console.error('Task generation error:', err);
            setError(err.message);
            toast.error('Failed to generate tasks');
        } finally {
            setLoading(false);
        }
    };

    const confirmTasks = async () => {
        setConfirming(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5005'}/api/tasks/confirm`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspaceId, tasks })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to save tasks');
            }

            toast.success(`Successfully assigned ${data.count} tasks to team members`);

            if (onTasksConfirmed) {
                onTasksConfirmed();
            }

            onClose();
        } catch (err: any) {
            console.error('Task confirmation error:', err);
            toast.error('Failed to save tasks');
        } finally {
            setConfirming(false);
        }
    };

    const toggleTaskExpansion = (index: number) => {
        const newExpanded = new Set(expandedTasks);
        if (newExpanded.has(index)) {
            newExpanded.delete(index);
        } else {
            newExpanded.add(index);
        }
        setExpandedTasks(newExpanded);
    };

    const totalHours = tasks.reduce((sum, task) => sum + task.estimated_hours, 0);
    const totalSubtasks = tasks.reduce((sum, task) => sum + task.subtasks.length, 0);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col bg-background border-border">
                <DialogHeader className="pb-6 border-b border-border/50">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2.5 bg-primary/10 rounded-xl">
                            <Sparkles className="w-6 h-6 text-primary animate-pulse" />
                        </div>
                        <div className="flex-1">
                            <DialogTitle className="text-2xl font-black tracking-tight text-foreground">
                                AI Task Assignment
                            </DialogTitle>
                            <DialogDescription className="text-xs font-bold text-muted-foreground uppercase tracking-[0.2em] mt-1">
                                Intelligent workload distribution for {workspaceName}
                            </DialogDescription>
                        </div>
                    </div>

                    {!loading && tasks.length > 0 && (
                        <div className="grid grid-cols-3 gap-3 mt-4">
                            <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <Target className="w-4 h-4 text-primary" />
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Tasks</span>
                                </div>
                                <p className="text-2xl font-black text-foreground">{tasks.length}</p>
                            </div>
                            <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Subtasks</span>
                                </div>
                                <p className="text-2xl font-black text-foreground">{totalSubtasks}</p>
                            </div>
                            <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <Clock className="w-4 h-4 text-blue-500" />
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Est. Hours</span>
                                </div>
                                <p className="text-2xl font-black text-foreground">{totalHours}h</p>
                            </div>
                        </div>
                    )}
                </DialogHeader>

                <div className="flex-1 overflow-y-auto py-6 space-y-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                                Analyzing workspace and team...
                            </p>
                            <p className="text-xs text-muted-foreground mt-2">
                                AI is generating optimal task assignments
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                            <p className="text-sm font-bold text-red-500 uppercase tracking-widest mb-4">
                                {error}
                            </p>
                            <Button onClick={generateTasks} variant="outline">
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Try Again
                            </Button>
                        </div>
                    ) : tasks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <Zap className="w-12 h-12 text-muted-foreground mb-4" />
                            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                                No tasks generated
                            </p>
                        </div>
                    ) : (
                        tasks.map((task, index) => (
                            <div
                                key={index}
                                className="bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/30 transition-all"
                            >
                                {/* Task Header */}
                                <div
                                    className="p-5 cursor-pointer"
                                    onClick={() => toggleTaskExpansion(index)}
                                >
                                    <div className="flex items-start justify-between gap-4 mb-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Badge className={cn("text-[8px] font-black px-2 py-0.5 border", PRIORITY_COLORS[task.priority])}>
                                                    {PRIORITY_LABELS[task.priority]}
                                                </Badge>
                                                <Badge variant="outline" className="text-[8px] font-black px-2 py-0.5">
                                                    {task.category}
                                                </Badge>
                                            </div>
                                            <h3 className="text-lg font-black text-foreground tracking-tight mb-1">
                                                {task.title}
                                            </h3>
                                            <p className="text-sm text-muted-foreground line-clamp-2">
                                                {task.description}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {expandedTasks.has(index) ? (
                                                <ChevronUp className="w-5 h-5 text-muted-foreground" />
                                            ) : (
                                                <ChevronDown className="w-5 h-5 text-muted-foreground" />
                                            )}
                                        </div>
                                    </div>

                                    {/* Assignment Info */}
                                    <div className="flex items-center gap-4 text-xs">
                                        <div className="flex items-center gap-2">
                                            <User className="w-4 h-4 text-primary" />
                                            <span className="font-bold text-foreground">{task.assignee_name}</span>
                                            <span className="text-muted-foreground">•</span>
                                            <span className="text-muted-foreground">{task.assignee_role}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-blue-500" />
                                            <span className="font-bold text-foreground">{task.estimated_hours}h</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                            <span className="font-bold text-foreground">{task.subtasks.length} subtasks</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Expanded Content */}
                                {expandedTasks.has(index) && (
                                    <div className="border-t border-border/50 bg-muted/20 p-5 space-y-4">
                                        {/* AI Rationale */}
                                        <div className="bg-primary/5 border border-primary/10 rounded-xl p-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Sparkles className="w-4 h-4 text-primary" />
                                                <span className="text-[9px] font-black text-primary uppercase tracking-widest">
                                                    AI Rationale
                                                </span>
                                                <Badge className="bg-primary/20 text-primary border-primary/30 text-[7px] font-black px-1.5 py-0">
                                                    {task.ai_confidence}% Confidence
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-foreground/80 italic">
                                                {task.ai_rationale}
                                            </p>
                                        </div>

                                        {/* Subtasks */}
                                        <div>
                                            <h4 className="text-xs font-black text-foreground uppercase tracking-widest mb-3">
                                                Subtasks ({task.subtasks.length})
                                            </h4>
                                            <div className="space-y-2">
                                                {task.subtasks.map((subtask, subIndex) => (
                                                    <div
                                                        key={subIndex}
                                                        className="bg-card border border-border/50 rounded-lg p-3 flex items-start gap-3"
                                                    >
                                                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary">
                                                            {subtask.order}
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-sm font-bold text-foreground mb-1">
                                                                {subtask.title}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {subtask.description}
                                                            </p>
                                                            <div className="flex items-center gap-2 mt-2">
                                                                <Clock className="w-3 h-3 text-muted-foreground" />
                                                                <span className="text-[10px] font-bold text-muted-foreground">
                                                                    {subtask.estimated_hours}h
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Tags */}
                                        {task.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {task.tags.map((tag, tagIndex) => (
                                                    <Badge
                                                        key={tagIndex}
                                                        variant="outline"
                                                        className="text-[9px] font-bold px-2 py-0.5"
                                                    >
                                                        {tag}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer Actions */}
                {!loading && tasks.length > 0 && (
                    <div className="border-t border-border/50 pt-6 flex items-center justify-between gap-4">
                        <Button
                            variant="outline"
                            onClick={generateTasks}
                            disabled={confirming}
                            className="gap-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Regenerate Tasks
                        </Button>
                        <div className="flex gap-3">
                            <Button
                                variant="ghost"
                                onClick={onClose}
                                disabled={confirming}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={confirmTasks}
                                disabled={confirming}
                                className="gap-2 bg-primary hover:bg-primary/90"
                            >
                                {confirming ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Assigning Tasks...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4" />
                                        Confirm & Assign Tasks
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
