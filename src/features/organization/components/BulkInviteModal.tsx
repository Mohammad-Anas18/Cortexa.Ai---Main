import { useState, useRef, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { apiClient } from "@/shared/lib/api";
import { toast } from "sonner";
import { Mail, Loader2, Terminal, Sparkles, Command, X, Plus, Edit2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface BulkInviteModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    workspaceId: string;
    orgId: string;
    workspaceName?: string;
    ownerType?: 'USER' | 'ORG';
    onSuccess?: () => void;
}

interface InviteChip {
    id: string;
    email: string;
    valid: boolean;
}

export function BulkInviteModal({
    open,
    onOpenChange,
    workspaceId,
    orgId,
    workspaceName = "Workspace",
    ownerType = "ORG",
    onSuccess,
}: BulkInviteModalProps) {
    const [invites, setInvites] = useState<InviteChip[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // AI Hint Logic
    const emailHint = `user@${workspaceName.toLowerCase().replace(/\s+/g, '')}.in`;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const validateEmail = (email: string) => emailRegex.test(email);

    const addInvite = (email: string) => {
        const trimmed = email.trim();
        if (!trimmed) return;

        // Check duplicates
        if (invites.some(i => i.email.toLowerCase() === trimmed.toLowerCase())) {
            toast.error("Duplicate vector detected");
            return;
        }

        const isValid = validateEmail(trimmed);

        setInvites(prev => [...prev, {
            id: crypto.randomUUID(),
            email: trimmed,
            valid: isValid
        }]);
        setInputValue("");
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (['Enter', ',', ' '].includes(e.key)) {
            e.preventDefault();
            addInvite(inputValue);
        } else if (e.key === 'Backspace' && !inputValue && invites.length > 0) {
            // Edit the last one if backspace on empty input
            const last = invites[invites.length - 1];
            editInvite(last.id);
        }
    };

    const removeInvite = (id: string) => {
        setInvites(prev => prev.filter(i => i.id !== id));
    };

    const editInvite = (id: string) => {
        const invite = invites.find(i => i.id === id);
        if (invite) {
            setInputValue(invite.email);
            removeInvite(id);
            inputRef.current?.focus();
        }
    };

    const handleSendInvites = async () => {
        const validInvites = invites.filter(i => i.valid);

        if (validInvites.length === 0) {
            // Try to add current input if valid
            if (inputValue && validateEmail(inputValue)) {
                // proceed with just this one
                validInvites.push({ id: 'temp', email: inputValue, valid: true });
            } else {
                toast.error("Please add at least one valid neural signature (email)");
                return;
            }
        }

        try {
            setLoading(true);
            const result = await apiClient.bulkInvite(workspaceId, {
                emails: validInvites.map(i => i.email),
                role: 'crew',
                orgId,
            });

            toast.success(
                `Transmission Successful: ${result.sent} Uplink(s) Established`,
                {
                    description: result.failed > 0 ? `${result.failed} vectors failed to initialize` : undefined,
                }
            );

            setInvites([]);
            setInputValue("");
            onOpenChange(false);
            onSuccess?.();
        } catch (error: any) {
            toast.error("Transmission Failed", {
                description: error.message || "Neural link blocked. Retry.",
            });
        } finally {
            setLoading(false);
        }
    };

    // Auto-focus logic
    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [open]);

    const validCount = invites.filter(i => i.valid).length;
    const invalidCount = invites.filter(i => !i.valid).length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-black/95 backdrop-blur-3xl border border-white/10 shadow-[0_0_80px_rgba(37,99,235,0.15)] p-0 gap-0 rounded-3xl overflow-hidden max-w-2xl animate-in zoom-in-95 fade-in-0 duration-300">
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-80" />
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />

                <div className="p-8 pb-0 relative z-10">
                    <DialogHeader className="mb-8">
                        <DialogTitle className="flex justify-between items-start">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/20 flex items-center justify-center relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-gradient-to-tr from-primary/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                        <Terminal className="w-5 h-5 text-primary relative z-10" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xl font-black uppercase tracking-tight text-white/90">
                                            Neural Uplink
                                        </span>
                                        <span className="text-[10px] font-bold tracking-[0.2em] text-primary/80 uppercase">
                                            Terminal v2.0
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onOpenChange(false)}
                                className="rounded-full hover:bg-white/10 text-white/50 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </DialogTitle>
                    </DialogHeader>

                    {/* Hint Box */}
                    <div className="mb-8 rounded-xl bg-white/[0.03] border border-dashed border-white/10 p-5 flex items-start gap-4 hover:bg-white/[0.05] transition-colors group">
                        <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-500 shrink-0 mt-0.5 group-hover:scale-110 transition-transform duration-300">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="space-y-2.5 w-full">
                            <div className="flex justify-between items-center">
                                <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                    Protocol Recommendation
                                </p>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                Format vectors as <span className="text-white font-mono break-all">{emailHint}</span> for instant synchronization.
                            </p>
                        </div>
                    </div>

                    {/* Input Area */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-end px-1">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">
                                Target Vectors (Emails)
                            </label>
                            {(validCount > 0 || invalidCount > 0) && (
                                <div className="flex gap-2">
                                    {validCount > 0 && (
                                        <span className="text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                                            {validCount} READY
                                        </span>
                                    )}
                                    {invalidCount > 0 && (
                                        <span className="text-[10px] font-mono font-bold text-rose-500 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">
                                            {invalidCount} INVALID
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        <div
                            className="min-h-[200px] bg-black/40 border border-white/10 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 rounded-2xl p-4 transition-all duration-300 flex flex-wrap content-start gap-2 relative group"
                            onClick={() => inputRef.current?.focus()}
                        >
                            {/* Decorative Grid Background */}
                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none rounded-2xl" />

                            {invites.map((invite) => (
                                <div
                                    key={invite.id}
                                    className={cn(
                                        "group/chip relative pl-3 pr-1 py-1.5 rounded-full flex items-center gap-2 border text-xs font-mono transition-all animate-in zoom-in duration-200 hover:scale-[1.02]",
                                        invite.valid
                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                            : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                                    )}
                                >
                                    <span className="select-none pointer-events-none">
                                        {invite.valid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                                    </span>
                                    <span className="max-w-[200px] truncate" onClick={(e) => { e.stopPropagation(); editInvite(invite.id); }}>
                                        {invite.email}
                                    </span>

                                    <div className="flex items-center gap-0.5 ml-1 pl-1 border-l border-white/10">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); editInvite(invite.id); }}
                                            className={cn(
                                                "p-1 rounded-full hover:bg-white/10 transition-colors",
                                                invite.valid ? "hover:text-emerald-200" : "hover:text-rose-200"
                                            )}
                                        >
                                            <Edit2 className="w-3 h-3" />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); removeInvite(invite.id); }}
                                            className={cn(
                                                "p-1 rounded-full hover:bg-white/10 transition-colors",
                                                invite.valid ? "hover:text-emerald-200" : "hover:text-rose-200"
                                            )}
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                            ))}

                            <input
                                ref={inputRef}
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={invites.length === 0 ? "Type email and press Enter..." : ""}
                                className="flex-1 min-w-[200px] bg-transparent border-0 outline-none text-white placeholder:text-white/20 font-mono text-sm py-1.5"
                            />
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="p-6 mt-6 flex justify-between items-center bg-white/[0.02] border-t border-white/5 backdrop-blur-xl">
                    <p className="text-[10px] text-muted-foreground font-mono">
                        <span className="text-primary">*</span> PRESS ENTER TO ADD
                    </p>
                    <div className="flex gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                            className="h-12 px-6 rounded-xl text-muted-foreground hover:text-white hover:bg-white/5 font-mono text-xs uppercase tracking-wider"
                        >
                            Abort
                        </Button>
                        <Button
                            onClick={handleSendInvites}
                            disabled={loading || (invites.length === 0 && !inputValue)}
                            className="h-12 px-8 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold shadow-[0_0_20px_rgba(37,99,235,0.2)] hover:shadow-[0_0_30px_rgba(37,99,235,0.4)] hover:scale-[1.02] transition-all relative overflow-hidden group"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                            <div className="flex items-center gap-2 relative z-10">
                                {loading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Mail className="w-4 h-4" />
                                )}
                                <span className="uppercase tracking-widest text-xs">
                                    {loading ? 'Transmitting...' : 'Initialize Uplink'}
                                </span>
                            </div>
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
