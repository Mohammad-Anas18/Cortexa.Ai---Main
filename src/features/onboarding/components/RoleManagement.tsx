
import { useState, useEffect } from 'react';
import { setupApi } from '../api/setup';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Trash2, Plus, Shield, Layout, Server, Brain, Smartphone, PenTool, Database, Globe, Cloud, Code, Terminal, Cpu, Layers, Box, Command, Zap, Crown, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/shared/components/ui/dialog";
import { motion, AnimatePresence } from 'framer-motion';

// Map of available icons
const ICON_MAP: Record<string, any> = {
    Layout, Server, Brain, Smartphone, PenTool, Database, Globe, Cloud, Code, Terminal, Cpu, Layers, Box, Command, Zap
};

interface Role {
    _id: string;
    name: string;
    isCustom: boolean;
    icon: string;
}

export const RoleManagement = () => {
    const [roles, setRoles] = useState<Role[]>([]);
    const [newRole, setNewRole] = useState('');
    const [selectedIcon, setSelectedIcon] = useState('Code');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [activeCardId, setActiveCardId] = useState<string | null>(null);

    useEffect(() => {
        loadRoles();
    }, []);

    const loadRoles = async () => {
        try {
            const res = await setupApi.getRoles();
            setRoles(res);
        } catch (error) {
            toast.error('Failed to load roles');
        }
    };

    const handleAdd = async () => {
        if (!newRole.trim()) return;
        try {
            await setupApi.createRole({ name: newRole, icon: selectedIcon });
            setNewRole('');
            setSelectedIcon('Code');
            setIsDialogOpen(false);
            loadRoles();
            toast.success('Role added successfully');
        } catch (error: any) {
            toast.error(error.message || 'Failed to add role');
        }
    };

    const handleDelete = async (id: string, isCustom: boolean) => {
        if (!isCustom) {
            toast.error('Cannot delete default roles');
            return;
        }
        try {
            await setupApi.deleteRole(id);
            loadRoles();
            if (activeCardId === id) setActiveCardId(null);
            toast.success('Role deleted');
        } catch (error) {
            toast.error('Failed to delete role');
        }
    };

    const IconComponent = ({ name, className }: { name: string, className?: string }) => {
        const Icon = ICON_MAP[name] || ICON_MAP['Code'];
        return <Icon className={className} />;
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="text-center space-y-3 mb-8">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-2"
                >
                    <Crown className="w-3 h-3" /> Step 1
                </motion.div>
                <h2 className="text-4xl font-black tracking-tight text-foreground">Team Architecture</h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Define the structural hierarchy and key roles that power your organization.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence>
                    {roles.map((role, index) => {
                        const isSelected = activeCardId === role._id;
                        return (
                            <motion.div
                                key={role._id}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ delay: index * 0.1 }}
                                onClick={() => setActiveCardId(isSelected ? null : role._id)} // Toggle logic
                                className="cursor-pointer"
                            >
                                <div className="group relative h-full">
                                    {/* Glow Effect - Active when selected */}
                                    <div className={`absolute -inset-0.5 bg-gradient-to-r ${role.isCustom ? 'from-pink-500 to-purple-600' : 'from-blue-500 to-cyan-500'} rounded-2xl opacity-0 ${isSelected ? 'opacity-100 blur-md' : 'group-hover:opacity-75 blur'} transition duration-500`}></div>

                                    <Card className={`relative h-full p-6 flex flex-col justify-between bg-card/90 backdrop-blur-xl border border-white/10 shadow-xl overflow-hidden transition-all duration-500 ${isSelected ? 'ring-2 ring-primary border-primary/50 scale-[1.02] shadow-[0_0_30px_-10px_rgba(var(--primary),0.5)]' : 'hover:-translate-y-1'}`}>

                                        {/* Selection Indicator */}
                                        <AnimatePresence>
                                            {isSelected && (
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    exit={{ scale: 0 }}
                                                    className="absolute top-3 right-3 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center z-20 shadow-lg"
                                                >
                                                    <Sparkles className="w-3 h-3" />
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Background Decor */}
                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                            <IconComponent name={role.icon} className="w-24 h-24 transform rotate-12" />
                                        </div>

                                        <div className="space-y-4 z-10">
                                            <div className="flex justify-between items-start">
                                                <div className={`p-3 rounded-xl ${role.isCustom ? 'bg-gradient-to-br from-pink-500/20 to-purple-500/20 text-pink-500' : 'bg-gradient-to-br from-blue-500/20 to-cyan-500/20 text-blue-500'} border border-white/5 shadow-inner transition-transform duration-300 ${isSelected ? 'scale-110' : ''}`}>
                                                    <IconComponent name={role.icon} className="w-6 h-6" />
                                                </div>
                                                {role.isCustom && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={(e) => { e.stopPropagation(); handleDelete(role._id, role.isCustom); }}
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mt-2 -mr-2"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                            </div>

                                            <div>
                                                <h3 className="font-bold text-xl mb-1 tracking-tight">{role.name}</h3>
                                                <Badge variant={role.isCustom ? "outline" : "secondary"} className={`text-[10px] uppercase tracking-wider font-bold ${role.isCustom ? 'border-pink-500/30 text-pink-500' : 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20'}`}>
                                                    {role.isCustom ? 'Custom Role' : 'Core Role'}
                                                </Badge>
                                            </div>
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-border/50">
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                                                <Shield className="w-3 h-3" />
                                                {role.isCustom ? 'Verified Access' : 'System Critical'}
                                            </div>
                                        </div>
                                    </Card>
                                </div>
                            </motion.div>
                        );
                    })}

                    {/* Add New Role Card */}
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: roles.length * 0.1 }}
                                className="h-full min-h-[180px]"
                            >
                                <Card className="h-full border-2 border-dashed border-border/60 bg-transparent hover:bg-muted/30 hover:border-primary/50 transition-all cursor-pointer flex flex-col items-center justify-center gap-3 group">
                                    <div className="w-12 h-12 rounded-full bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                                        <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                                    </div>
                                    <p className="font-semibold text-muted-foreground group-hover:text-primary transition-colors">Add Custom Role</p>
                                </Card>
                            </motion.div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle className="text-xl flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-primary" />
                                    Create New Role
                                </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6 py-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Role Designation</label>
                                    <Input
                                        placeholder="e.g. Cybersecurity Analyst"
                                        value={newRole}
                                        onChange={(e) => setNewRole(e.target.value)}
                                        className="bg-muted/30 border-border/60 text-lg"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Visual Identity (Icon)</label>
                                    <div className="grid grid-cols-5 gap-3 p-3 bg-muted/20 rounded-xl border border-border/50">
                                        {Object.keys(ICON_MAP).map((iconName) => (
                                            <button
                                                key={iconName}
                                                onClick={() => setSelectedIcon(iconName)}
                                                className={`aspect-square rounded-xl flex items-center justify-center transition-all duration-300 ${selectedIcon === iconName
                                                    ? 'bg-primary text-primary-foreground shadow-lg scale-110'
                                                    : 'bg-background hover:bg-muted hover:scale-105 text-muted-foreground'
                                                    }`}
                                            >
                                                <IconComponent name={iconName} className="w-5 h-5" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <Button className="w-full h-12 text-base font-semibold" onClick={handleAdd} disabled={!newRole.trim()}>
                                    Initialize Role
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </AnimatePresence>
            </div>
        </div>
    );
};
