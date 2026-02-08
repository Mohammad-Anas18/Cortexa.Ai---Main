import React, { useRef, useEffect } from 'react';
import { Send, Paperclip, MoreVertical, Phone, Video, Info, Check, Plus, MessageSquare, Sparkles, Lock, Users, Hash } from 'lucide-react';
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { format } from "date-fns";

interface Message {
    _id: string;
    senderId: string;
    content: string;
    createdAt: string;
    isOwn: boolean;
    senderName?: string;
}

interface ChatAreaProps {
    conversation: any;
    messages: Message[];
    onSendMessage: (text: string) => void;
    currentUserId: string;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
    conversation,
    messages,
    onSendMessage,
    currentUserId
}) => {
    const [inputText, setInputText] = React.useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim()) return;
        onSendMessage(inputText);
        setInputText("");
    };

    if (!conversation) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-[radial-gradient(circle_at_center,rgba(var(--primary-rgb),0.05),transparent_60%)]">
                {/* Visual Backdrop */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 blur-[120px] rounded-full -z-10 animate-pulse-slow" />
                <div className="absolute top-1/4 left-1/4 w-[200px] h-[200px] bg-blue-500/5 blur-[80px] rounded-full -z-10 animate-float" />

                <div className="relative flex flex-col items-center">
                    <div className="relative group cursor-default">
                        <div className="absolute -inset-8 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity duration-1000 animate-spin-slow" />
                        <div className="relative w-32 h-32 rounded-[2.5rem] bg-card/40 backdrop-blur-3xl border border-white/10 flex items-center justify-center shadow-2xl transition-all duration-700 group-hover:scale-110 group-hover:rotate-6">
                            <div className="absolute inset-2 border-2 border-dashed border-primary/20 rounded-[2rem] animate-spin-reverse-slow" />
                            <Sparkles className="w-12 h-12 text-primary animate-pulse" />
                        </div>
                    </div>

                    <div className="text-center mt-12 space-y-3 max-w-sm px-6">
                        <h2 className="text-2xl font-black tracking-tight text-foreground/90 font-sans">
                            Orbix <span className="text-primary">Intelligence</span>
                        </h2>
                        <div className="flex items-center justify-center gap-2 mb-4">
                            <span className="h-[1px] w-8 bg-primary/20" />
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60">Secure Communication Pulse</span>
                            <span className="h-[1px] w-8 bg-primary/20" />
                        </div>
                        <p className="text-sm font-medium text-muted-foreground/60 leading-relaxed">
                            Select a secure encryption node from the team matrix to initiate a high-fidelity uplink.
                        </p>
                    </div>
                </div>

                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 opacity-20 flex gap-12 grayscale">
                    <div className="flex flex-col items-center gap-2">
                        <Lock className="w-5 h-5" />
                        <span className="text-[8px] font-black uppercase tracking-widest">End-to-End</span>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <Users className="w-5 h-5" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Team Matrix</span>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <Hash className="w-5 h-5" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Global Protocol</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-background/5 backdrop-blur-md relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/5 blur-[100px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-blue-500/5 blur-[80px] -z-10" />

            {/* Header */}
            <div className="h-20 px-8 border-b border-border/40 flex items-center justify-between bg-card/5 backdrop-blur-3xl z-20 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-transparent pointer-events-none" />

                <div className="flex items-center gap-5 relative z-10">
                    <div className="relative group cursor-pointer">
                        <div className="absolute -inset-1 bg-gradient-to-br from-primary to-accent rounded-2xl blur opacity-20 group-hover:opacity-40 transition-opacity" />
                        <div className="relative w-12 h-12 rounded-2xl bg-card border border-white/10 flex items-center justify-center text-primary font-black shadow-lg shadow-primary/5 transition-transform group-hover:scale-105">
                            <Hash className="w-5 h-5" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-4 border-[#030712] shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-3">
                            <h3 className="font-black text-lg tracking-tight text-foreground/90">
                                {conversation.name || 'Secure Channel'}
                            </h3>
                            {conversation.scope === 'CROSS_ORG_PARTNER' ? (
                                <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase tracking-[0.15em] border border-blue-500/20">
                                    Strategic Protocol
                                </span>
                            ) : (
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20">
                                    <div className="w-1 h-1 rounded-full bg-primary animate-pulse" />
                                    <span className="text-[9px] font-black uppercase tracking-[0.1em] text-primary">Live Pulse</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest">
                                Uplink ID: {conversation._id.substring(0, 8).toUpperCase()}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                            <span className="text-[10px] font-black text-primary/80 uppercase tracking-widest">
                                {conversation.scope.replace('_', ' ')} Matrix
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 relative z-10">
                    <div className="flex items-center bg-card/40 backdrop-blur-md border border-border/20 rounded-xl p-1 gap-1">
                        <Button size="icon" variant="ghost" className="rounded-lg w-9 h-9 hover:bg-primary/10 text-muted-foreground/60 hover:text-primary transition-all"><Phone className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" className="rounded-lg w-9 h-9 hover:bg-primary/10 text-muted-foreground/60 hover:text-primary transition-all"><Video className="w-4 h-4" /></Button>
                    </div>
                    <div className="h-6 w-[1px] bg-border/40 mx-1" />
                    <Button size="icon" variant="ghost" className="rounded-xl w-10 h-10 hover:bg-card/60 text-muted-foreground transition-all"><Info className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" className="rounded-xl w-10 h-10 hover:bg-card/60 text-muted-foreground transition-all"><MoreVertical className="w-4 h-4" /></Button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-auto p-8 space-y-10 scrollbar-hide bg-[radial-gradient(ellipse_at_top,rgba(var(--primary-rgb),0.02),transparent_70%)]">
                {messages.map((msg, idx) => {
                    const showName = !msg.isOwn && (idx === 0 || messages[idx - 1].senderId !== msg.senderId);
                    return (
                        <div key={msg._id} className={cn("flex gap-5 group animate-in fade-in slide-in-from-bottom-2 duration-700", msg.isOwn ? "flex-row-reverse" : "")}>
                            {!msg.isOwn && (
                                <div className="w-10 h-10 rounded-2xl bg-card border border-border/40 flex items-center justify-center text-[11px] font-black text-primary shadow-sm mt-1 transition-transform group-hover:scale-110 duration-500 group-hover:rotate-3">
                                    {msg.senderName?.substring(0, 2).toUpperCase() || 'OP'}
                                </div>
                            )}
                            <div className={cn(
                                "max-w-[70%] flex flex-col gap-2",
                                msg.isOwn ? "items-end text-right" : "items-start"
                            )}>
                                {showName && (
                                    <div className="flex items-center gap-2 mb-1 px-1">
                                        <div className="w-1 h-1 rounded-full bg-primary" />
                                        <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest">{msg.senderName}</p>
                                    </div>
                                )}
                                <div className={cn(
                                    "relative rounded-[2rem] px-6 py-4 transition-all duration-500",
                                    msg.isOwn
                                        ? "bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground rounded-tr-md shadow-[0_10px_30px_-10px_hsl(var(--primary)/0.3)] hover:shadow-primary/40 hover:-translate-y-0.5"
                                        : "bg-card/40 backdrop-blur-2xl border border-border/20 rounded-tl-md text-foreground/90 hover:bg-card/60 hover:border-primary/20 hover:shadow-[0_8px_30px_rgba(0,0,0,0.1)]"
                                )}>
                                    {/* Bubble Accent Glow */}
                                    {msg.isOwn && <div className="absolute inset-0 bg-white/5 rounded-[2rem] opacity-0 group-hover:opacity-100 transition-opacity" />}

                                    <p className="text-[13.5px] leading-[1.6] font-medium whitespace-pre-wrap relative z-10">{msg.content}</p>
                                </div>
                                <div className={cn(
                                    "flex items-center gap-3 px-3 transition-all duration-500",
                                    msg.isOwn ? "flex-row" : "flex-row-reverse"
                                )}>
                                    <p className="text-[9px] font-black uppercase tracking-[0.1em] text-muted-foreground/40 font-mono">
                                        {format(new Date(msg.createdAt), 'HH:mm:ss')}
                                    </p>
                                    {msg.isOwn && (
                                        <div className="flex items-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            <span className="text-[8px] font-black uppercase tracking-tighter text-emerald-500">Delivered</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Overlay */}
            <div className="p-6 bg-transparent z-20">
                <div className="max-w-4xl mx-auto relative px-2">
                    <form onSubmit={handleSend} className="relative flex items-center bg-card/40 backdrop-blur-3xl border border-border/40 rounded-[2rem] p-2 shadow-2xl transition-all focus-within:border-primary/40 focus-within:shadow-primary/5 group">
                        <Button type="button" size="icon" variant="ghost" className="rounded-full w-10 h-10 text-muted-foreground hover:text-primary transition-colors">
                            <Plus className="w-5 h-5" />
                        </Button>
                        <Input
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Initiate communication pulse..."
                            className="flex-1 bg-transparent border-0 h-12 rounded-none px-4 text-sm font-medium placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0"
                        />
                        <div className="flex items-center gap-1.5 pr-2">
                            <Button type="button" size="icon" variant="ghost" className="rounded-full w-10 h-10 text-muted-foreground hover:text-primary transition-colors">
                                <Paperclip className="w-4 h-4" />
                            </Button>
                            <Button
                                type="submit"
                                size="icon"
                                disabled={!inputText.trim()}
                                className={cn(
                                    "rounded-full w-10 h-10 transition-all duration-500",
                                    inputText.trim()
                                        ? "bg-primary text-primary-foreground scale-100 rotate-0"
                                        : "bg-muted text-muted-foreground scale-0 rotate-45 opacity-0"
                                )}
                            >
                                <Send className="w-4 h-4" />
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ChatArea;
