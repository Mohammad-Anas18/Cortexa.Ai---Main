import React from 'react';
import { Search, Plus, Hash, Lock, Users, Handshake, MessageSquare } from 'lucide-react';
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

interface ConversationListProps {
    workspaces: any[];
    selectedWorkspaceId: string | null;
    onWorkspaceSelect: (id: string) => void;
    workspaceMembers: any[];
    onMemberSelect: (memberId: string) => void;
    currentUser: any;
    activeConversationId?: string;
    onConversationSelect: (conv: any) => void;
}

export const ConversationList: React.FC<ConversationListProps> = ({
    workspaces,
    selectedWorkspaceId,
    onWorkspaceSelect,
    workspaceMembers,
    onMemberSelect,
    currentUser,
    activeConversationId,
    onConversationSelect
}) => {
    return (
        <div className="w-full md:w-80 border-r border-border/40 bg-card/20 backdrop-blur-xl flex flex-col h-full overflow-hidden">
            {/* Elite Profile Header */}
            <div className="p-5 border-b border-border/40 bg-background/20 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-50" />
                <div className="flex items-center gap-4 relative z-10">
                    <div className="relative">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-accent p-0.5 shadow-lg shadow-primary/20">
                            <div className="w-full h-full rounded-[14px] bg-card flex items-center justify-center overflow-hidden">
                                {currentUser?.avatar ? (
                                    <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-sm font-black text-primary">{currentUser?.name?.substring(0, 2).toUpperCase()}</span>
                                )}
                            </div>
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-4 border-[#030712] shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h2 className="font-black text-sm tracking-tight text-foreground truncate">{currentUser?.name || 'Operative'}</h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-pulse" />
                            <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.15em]">Global Uplink</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Scrollable Matrix */}
            <div className="flex-1 overflow-auto p-4 space-y-8 scrollbar-hide">

                {/* Projects Section */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2 px-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
                        <h3 className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em]">Project Matrix</h3>
                    </div>
                    <div className="space-y-2">
                        {workspaces.map(ws => (
                            <button
                                key={ws._id}
                                onClick={() => onWorkspaceSelect(ws._id)}
                                className={cn(
                                    "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-black tracking-tight transition-all duration-500 relative group overflow-hidden border",
                                    selectedWorkspaceId === ws._id
                                        ? "bg-primary text-primary-foreground shadow-[0_10px_30px_-10px_hsl(var(--primary)/0.4)] border-primary/20 scale-[1.02]"
                                        : "bg-card/30 backdrop-blur-sm border-border/10 hover:border-primary/30 hover:bg-primary/[0.03] text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <div className={cn(
                                    "w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-500 group-hover:scale-110",
                                    selectedWorkspaceId === ws._id ? "bg-white/20 text-white" : "bg-primary/10 text-primary border border-primary/10"
                                )}>
                                    <Hash className="w-4 h-4" />
                                </div>
                                <span className="flex-1 text-left truncate">{ws.name}</span>
                                {selectedWorkspaceId === ws._id && (
                                    <div className="w-1.5 h-4 bg-white/40 rounded-full blur-[1px] shadow-[0_0_8px_white]" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Selective Operatives Section */}
                {selectedWorkspaceId && (
                    <div className="space-y-4 pt-4 border-t border-border/10 animate-in fade-in slide-in-from-top-4 duration-700">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                                <h3 className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em]">Available Operatives</h3>
                            </div>
                            <span className="text-[10px] font-black bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full border border-emerald-500/20 backdrop-blur-md">
                                {workspaceMembers.length}
                            </span>
                        </div>
                        <div className="grid gap-2">
                            {workspaceMembers.map((member: any) => (
                                <button
                                    key={member._id}
                                    onClick={() => onMemberSelect(member._id)}
                                    className="group relative flex items-center gap-3 p-3 rounded-2xl bg-card/20 backdrop-blur-sm border border-border/20 hover:border-primary/30 hover:bg-primary/[0.04] transition-all duration-500 hover:shadow-[0_8px_30px_rgba(0,0,0,0.1)] overflow-hidden"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <div className="relative z-10">
                                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 border border-white/10 flex items-center justify-center p-0.5 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                                            <div className="w-full h-full rounded-lg bg-card/60 flex items-center justify-center text-[11px] font-black text-primary group-hover:bg-primary group-hover:text-white transition-all">
                                                {member.name.substring(0, 2).toUpperCase()}
                                            </div>
                                        </div>
                                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-md bg-emerald-500 border-2 border-[#030712] shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
                                    </div>
                                    <div className="flex-1 text-left overflow-hidden relative z-10">
                                        <p className="text-xs font-black tracking-tight text-foreground/90 group-hover:text-primary transition-colors truncate">
                                            {member.name}
                                        </p>
                                        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 mt-0.5">
                                            {member.role || 'Operative'}
                                        </p>
                                    </div>
                                    <div className="relative z-10 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-x-2 group-hover:translate-x-0">
                                        <Plus className="w-4 h-4 text-primary" />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
