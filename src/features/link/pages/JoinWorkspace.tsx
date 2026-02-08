import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { ArrowLeft, Loader2, Link as LinkIcon, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/shared/lib/api";
import { cn } from "@/shared/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ReactiveCharacters, InteractionState } from "@/features/auth/components/ReactiveCharacters";
import { useApp } from "@/shared/contexts/AppContext";

// --- Micro-Animation Components ---

const MotionInputContainer = ({ children, className }: { children: React.ReactNode; className?: string }) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
        <motion.div
            initial={false}
            animate={{ scale: isFocused ? 1.02 : 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={cn("relative group", className)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
        >
            <motion.div
                className="absolute inset-0 rounded-xl bg-primary/20 transition-opacity duration-300 blur-sm -z-10"
                animate={{ opacity: isFocused ? 1 : 0 }}
                layoutId="glow"
            />
            {children}
        </motion.div>
    );
};

const MorphingButton = ({
    loading,
    onClick,
    disabled,
    children,
    className
}: {
    loading: boolean;
    onClick?: () => void;
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
}) => {
    return (
        <motion.button
            layout
            type="submit"
            onClick={onClick}
            disabled={disabled}
            initial={{ borderRadius: "0.75rem" }}
            animate={{
                width: loading ? "56px" : "100%",
                borderRadius: loading ? "50px" : "0.75rem",
                backgroundColor: loading ? "var(--primary)" : ""
            }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className={cn(
                "relative h-14 overflow-hidden flex items-center justify-center font-bold text-lg text-white shadow-lg transition-all active:scale-[0.98]",
                !loading && "bg-gradient-to-r from-violet-600 to-primary hover:from-violet-500 hover:to-primary hover:scale-[1.01]",
                loading && "bg-primary cursor-default",
                className
            )}
        >
            <AnimatePresence mode="popLayout">
                {loading ? (
                    <motion.div
                        key="loader"
                        initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.5, rotate: 180 }}
                        transition={{ duration: 0.3 }}
                    >
                        <Loader2 className="w-6 h-6 animate-spin" />
                    </motion.div>
                ) : (
                    <motion.div
                        key="content"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="w-full"
                    >
                        {children}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.button>
    );
};

// --- Main Component ---

const JoinWorkspace = () => {
    const navigate = useNavigate();
    const { refreshWorkspaces, setCurrentWorkspace } = useApp();
    const [loading, setLoading] = useState<boolean>(false);

    // Form State
    const [email, setEmail] = useState("");
    const [name, setName] = useState(""); // Add Name state
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [inviteCode, setInviteCode] = useState("");
    const [errorShake, setErrorShake] = useState(0);

    // Auto-fill from URL and localStorage
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        if (code) {
            setInviteCode(code);
        }

        // Load persisted email
        const savedEmail = localStorage.getItem('login_email');
        if (savedEmail) {
            setEmail(savedEmail);
        }
    }, []);

    // Character Interaction State
    const [charState, setCharState] = useState<InteractionState>('idle');
    const [errorMessage, setErrorMessage] = useState("");

    const triggerShake = (msg?: string) => {
        setErrorShake(prev => prev + 1);
        setCharState('error');
        if (msg) setErrorMessage(msg);
        setTimeout(() => {
            setCharState('idle');
            setErrorMessage("");
        }, 2000);
    };

    // Mode State: 'login' (default) or 'signup' (if code present)
    const [mode, setMode] = useState<'login' | 'signup'>('login');

    useEffect(() => {
        if (inviteCode) {
            setMode('signup'); // Auto-switch to signup if code is present in URL
        } else {
            setMode('login');
        }
    }, [inviteCode]);

    const handleJoin = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setCharState('checking');

        if (!email || !password) {
            triggerShake("Missing Data");
            toast.error("Please enter email and password");
            return;
        }

        if (mode === 'signup' && (!password || !confirmPassword)) {
            triggerShake("Missing Fields");
            toast.error("Please fill in all fields");
            return;
        }

        if (mode === 'signup' && !inviteCode && !name) {
            triggerShake("Missing Name");
            toast.error("Please enter your name");
            return;
        }

        if (mode === 'signup' && password !== confirmPassword) {
            triggerShake("Password Mismatch");
            toast.error("Passwords do not match");
            return;
        }

        setLoading(true);
        try {
            const normalizedEmail = email.toLowerCase().trim();
            let result;

            if (mode === 'signup') {
                if (inviteCode) {
                    // Scenario A: Invite link with code (Joining/Sign Up)
                    const normalizedCode = inviteCode.trim().toUpperCase();
                    result = await apiClient.joinByCode(normalizedCode, normalizedEmail, password);

                    toast.success(`Identity Verified`, {
                        description: `Linked to ${result.workspace.project_name || result.workspace.name}`
                    });
                } else {
                    // Scenario C: New User Registration (No Code)
                    // Use generic register endpoint
                    const registerRes = await apiClient.register({
                        name: name.trim(),
                        email: normalizedEmail,
                        password
                    });

                    result = {
                        user: registerRes.user,
                        workspace: null // No workspace yet
                    };

                    toast.success(`Identity Initialized`, {
                        description: registerRes.message || `Welcome to Cortexa, ${name}`
                    });
                }
            } else {
                // Scenario B: Standard Workspace Login (No code)
                // Using unified login to support both Org Admins and Members
                const loginRes = await apiClient.login({
                    email: normalizedEmail,
                    password
                });

                result = {
                    user: loginRes.user,
                    workspace: loginRes.project || loginRes.organization // Map available context
                };

                toast.success(`Access Granted`, {
                    description: `Re-established link`
                });
            }

            setCharState('success');

            // Persist successful email
            localStorage.setItem('login_email', normalizedEmail);

            await refreshWorkspaces();
            if (result.workspace) {
                setCurrentWorkspace(result.workspace);
            }
            // Always navigate to team-setup as requested
            navigate("/team-setup");

        } catch (error: any) {
            triggerShake("Link Refused");
            toast.error(error.message || "Invalid credentials or link signature.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex bg-background text-foreground overflow-hidden selection:bg-primary/30 selection:text-primary-foreground mesh-gradient-bg">

            {/* Background Texture */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none"></div>

            {/* Deep Ambient Background Animation */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-violet-500/5 blur-[120px] animate-fluid" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[100px] animate-fluid animation-delay-2000" />
            </div>

            {/* Left Panel - Visuals */}
            <div className="hidden lg:flex flex-col justify-center w-[45%] p-12 relative z-10 h-screen border-r border-white/5 bg-background/30 backdrop-blur-sm">

                {/* Brand */}
                <div className="absolute top-12 left-12 flex items-center gap-3 animate-fade-in-up">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-primary flex items-center justify-center shadow-lg shadow-primary/20 border border-white/10">
                        <LinkIcon className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <span className="text-2xl font-bold tracking-tight text-foreground">Cortexa Hub</span>
                </div>

                {/* AI Core Interaction Zone */}
                <div className="relative w-full max-w-lg mb-12 self-center animate-float">
                    <ReactiveCharacters state={charState} errorMessage={errorMessage} />
                </div>

                <div className="text-center px-8 animate-slide-up">
                    <h2 className="text-3xl font-black mb-4 tracking-tight">Link Sequence</h2>
                    <p className="text-muted-foreground font-light leading-relaxed">
                        Establish a secure neural link to an existing <br /> operational domain.
                    </p>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 relative z-10">
                <Button
                    variant="ghost"
                    className="absolute top-6 left-6 lg:left-auto lg:right-6 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => navigate('/welcome')}
                >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Return to Hub
                </Button>

                <div className="w-full max-w-[440px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">

                    {/* Header */}
                    <div className="space-y-4 text-center lg:text-left transition-all duration-500">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 mx-auto lg:mx-0">
                            <ShieldCheck className="w-3 h-3 text-violet-400" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">
                                {mode === 'signup' ? 'Secure Initialization' : 'Secure Protocol'}
                            </span>
                        </div>

                        <div className="space-y-1">
                            <h2 className="text-4xl font-bold tracking-tighter text-white">
                                {mode === 'signup' ? 'Establish Identity' : 'Initiate Handshake'}
                            </h2>
                            <p className="text-muted-foreground/80 font-light text-base">
                                {mode === 'signup' ? 'Create your secure access credentials.' : 'Enter existing unit credentials.'}
                            </p>
                        </div>
                    </div>

                    {/* Card */}
                    <motion.div
                        key={errorShake}
                        animate={{ x: [0, -10, 10, -5, 5, 0] }}
                        transition={{ duration: 0.4 }}
                        className="card-prism p-8 rounded-3xl border-t border-white/10 shadow-2xl relative overflow-hidden group/card"
                    >
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover/card:opacity-10 transition-opacity">
                            <LinkIcon className="w-12 h-12" />
                        </div>

                        <form onSubmit={handleJoin} className="space-y-6 relative z-10">
                            <div className="space-y-5">
                                {/* Name Field - Only for fresh Sign Up (No Code) */}
                                {mode === 'signup' && !inviteCode && (
                                    <div className="space-y-2">
                                        <Label htmlFor="name" className="text-muted-foreground font-medium text-xs ml-1 uppercase tracking-widest">
                                            Identity Name
                                        </Label>
                                        <MotionInputContainer>
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                                                <div className="w-4 h-4 rounded-full border-2 border-current opacity-70" />
                                            </div>
                                            <Input
                                                id="name"
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                onFocus={() => setCharState('idle')}
                                                placeholder="John Doe"
                                                className="h-14 pl-12 bg-black/40 border-white/10 text-white placeholder:text-muted-foreground/30 focus:border-violet-500/50 focus:bg-black/60 rounded-xl transition-all text-sm font-code"
                                                autoFocus
                                            />
                                        </MotionInputContainer>
                                    </div>
                                )}
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-muted-foreground font-medium text-xs ml-1 uppercase tracking-widest">
                                        {mode === 'signup' ? 'Verify Identity (Email)' : 'Assigned Workspace Identity'}
                                    </Label>
                                    <MotionInputContainer>
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                                            <Mail className="w-4 h-4" />
                                        </div>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            onFocus={() => setCharState('email')}
                                            onBlur={() => setCharState('idle')}
                                            placeholder="identity@domain.in"
                                            className="h-14 pl-12 bg-black/40 border-white/10 text-white placeholder:text-muted-foreground/30 focus:border-violet-500/50 focus:bg-black/60 rounded-xl transition-all text-sm font-code"
                                            autoFocus
                                            // readOnly={mode === 'signup' && !!email} // Allow manual entry as per user request
                                            readOnly={false}
                                        />
                                    </MotionInputContainer>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-muted-foreground font-medium text-xs ml-1 uppercase tracking-widest">
                                        {mode === 'signup' ? 'Set Secure Access Phrase' : 'Secure Access Phrase'}
                                    </Label>
                                    <MotionInputContainer>
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                                            <ShieldCheck className="w-4 h-4" />
                                        </div>
                                        <Input
                                            id="password"
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            onFocus={() => setCharState('password')}
                                            onBlur={() => setCharState('idle')}
                                            placeholder="••••••••••••"
                                            className="h-14 pl-12 bg-black/40 border-white/10 text-white placeholder:text-muted-foreground/30 focus:border-violet-500/50 focus:bg-black/60 rounded-xl transition-all text-sm font-code"
                                        />
                                    </MotionInputContainer>
                                </div>



                                {mode === 'signup' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="space-y-2"
                                    >
                                        <Label htmlFor="confirmPassword" className="text-muted-foreground font-medium text-xs ml-1 uppercase tracking-widest">
                                            Confirm Access Phrase
                                        </Label>
                                        <MotionInputContainer>
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                                                <ShieldCheck className="w-4 h-4" />
                                            </div>
                                            <Input
                                                id="confirmPassword"
                                                type="password"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                onFocus={() => setCharState('password')}
                                                onBlur={() => setCharState('idle')}
                                                placeholder="••••••••••••"
                                                className="h-14 pl-12 bg-black/40 border-white/10 text-white placeholder:text-muted-foreground/30 focus:border-violet-500/50 focus:bg-black/60 rounded-xl transition-all text-sm font-code"
                                            />
                                        </MotionInputContainer>
                                    </motion.div>
                                )}
                            </div>

                            <div className="space-y-4 pt-4">
                                <MorphingButton loading={loading} className="w-full uppercase tracking-[0.2em] text-xs">
                                    {mode === 'signup' ? 'Initialize Neural Link' : 'Initialize Handshake'}
                                </MorphingButton>

                                <div className="text-center pt-2">
                                    <Button
                                        type="button"
                                        variant="link"
                                        className="text-muted-foreground hover:text-white transition-colors text-xs font-normal"
                                        onClick={() => {
                                            if (mode === 'login') {
                                                setMode('signup');
                                            } else {
                                                setMode('login');
                                                setInviteCode(''); // Clear code if switching back to login
                                            }
                                        }}
                                    >
                                        {mode === 'login' ? (
                                            <>
                                                Received a Tactical Invite? <span className="text-violet-400 font-bold ml-1">Activate Protocol</span>
                                            </>
                                        ) : (
                                            <>
                                                Identity already established? <span className="text-primary font-bold ml-1">Access Unit</span>
                                            </>
                                        )}
                                    </Button>
                                </div>

                                <p className="text-[10px] text-center text-muted-foreground/50 font-mono italic">
                                    SYNC_PROTOCOL_ENCRYPTED_AES256
                                </p>
                            </div>
                        </form>
                    </motion.div>
                </div>
            </div>
        </div >
    );
};

export default JoinWorkspace;
