import { useState, useEffect } from 'react';
import { setupApi } from '../api/setup';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Trash2, Edit2, Plus, Check, X, BrainCircuit, Globe, Code, Database, Layout, Smartphone, ChevronRight, Layers, GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

interface Speciality {
    _id: string;
    name: string;
}

interface SubSpeciality {
    _id: string;
    name: string;
    specialityId: string;
}

const DOMAIN_ICONS: Record<string, any> = {
    'Frontend': Layout,
    'Backend': Database,
    'Full Stack': Code,
    'AI': BrainCircuit,
    'Mobile': Smartphone,
    'Web': Globe
};

export const SpecialityManagement = () => {
    const [specialities, setSpecialities] = useState<Speciality[]>([]);
    const [newItem, setNewItem] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');

    // Selection & Sub-specialities
    const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
    const [subSpecialities, setSubSpecialities] = useState<SubSpeciality[]>([]);
    const [newSubItem, setNewSubItem] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    // Auto-select first domain if available and none selected
    useEffect(() => {
        if (specialities.length > 0 && !selectedSpecId) {
            setSelectedSpecId(specialities[0]._id);
        }
    }, [specialities]);

    useEffect(() => {
        if (selectedSpecId) {
            loadSubSpecialities(selectedSpecId);
        } else {
            setSubSpecialities([]);
        }
    }, [selectedSpecId]);

    const loadData = async () => {
        try {
            const res = await setupApi.getSpecialities();
            setSpecialities(res);
        } catch (error) {
            toast.error('Failed to load specialities');
        }
    };

    const loadSubSpecialities = async (specId: string) => {
        try {
            const res = await setupApi.getSubSpecialities(specId);
            setSubSpecialities(res);
        } catch (error) {
            toast.error('Failed to load tracks');
        }
    };

    const handleAdd = async () => {
        if (!newItem.trim()) return;
        try {
            const res = await setupApi.createSpeciality({ name: newItem });
            setNewItem('');
            await loadData();
            // Select the newly added domain
            setSelectedSpecId(res._id);
            toast.success('Domain added');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add domain');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this domain? All associated tracks will be removed.')) return;
        try {
            await setupApi.deleteSpeciality(id);
            const remaining = specialities.filter(s => s._id !== id);
            setSpecialities(remaining);
            if (selectedSpecId === id) {
                setSelectedSpecId(remaining.length > 0 ? remaining[0]._id : null);
            }
            toast.success('Domain deleted');
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const startEdit = (item: Speciality) => {
        setEditingId(item._id);
        setEditName(item.name);
    }

    const saveEdit = async (id: string) => {
        try {
            await setupApi.updateSpeciality(id, { name: editName });
            setEditingId(null);
            loadData();
            toast.success('Updated successfully');
        } catch (error) {
            toast.error('Failed to update');
        }
    }

    // Sub-speciality Actions
    const handleAddSub = async () => {
        if (!newSubItem.trim() || !selectedSpecId) return;
        if (subSpecialities.length >= 3) {
            toast.error('Max 3 tracks allowed per domain');
            return;
        }

        try {
            await setupApi.createSubSpeciality({ name: newSubItem, specialityId: selectedSpecId });
            setNewSubItem('');
            loadSubSpecialities(selectedSpecId);
            toast.success('Track added');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add track');
        }
    };

    const handleDeleteSub = async (id: string) => {
        try {
            await setupApi.deleteSubSpeciality(id);
            if (selectedSpecId) loadSubSpecialities(selectedSpecId);
            toast.success('Track deleted');
        } catch (error) {
            toast.error('Failed to delete track');
        }
    };

    const getIconForName = (name: string) => {
        const key = Object.keys(DOMAIN_ICONS).find(k => name.toLowerCase().includes(k.toLowerCase()));
        return key ? DOMAIN_ICONS[key] : BrainCircuit;
    }

    const selectedDomainName = specialities.find(s => s._id === selectedSpecId)?.name || 'Domain';

    return (
        <div className="w-full max-w-6xl mx-auto space-y-8">
            <div className="text-center space-y-3 mb-8">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 text-xs font-bold uppercase tracking-wider mb-2"
                >
                    <Globe className="w-3 h-3" /> Step 3
                </motion.div>
                <h2 className="text-4xl font-black tracking-tight text-foreground">Core Domains & Tracks</h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Configure your team's technical landscape. Select a **Domain** on the left to manage its **Tracks** on the right.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">

                {/* Left Column: Domains */}
                <Card className="md:col-span-5 bg-card/50 backdrop-blur-xl border-white/10 shadow-2xl flex flex-col overflow-hidden h-full">
                    <div className="p-4 border-b border-white/5 bg-muted/20">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <Layers className="w-4 h-4" /> Domains
                        </h3>
                    </div>

                    <CardContent className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto max-h-[600px]">
                        {/* Domain Input */}
                        <div className="flex gap-2">
                            <Input
                                placeholder="New Domain..."
                                value={newItem}
                                onChange={(e) => setNewItem(e.target.value)}
                                className="bg-background/80 border-white/10"
                                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                            />
                            <Button size="icon" onClick={handleAdd} disabled={!newItem.trim()} className="shrink-0 bg-blue-600 hover:bg-blue-500">
                                <Plus className="w-4 h-4" />
                            </Button>
                        </div>

                        {/* Domain List */}
                        <div className="space-y-2 flex-1">
                            <AnimatePresence>
                                {specialities.map(item => {
                                    const Icon = getIconForName(item.name);
                                    const isSelected = selectedSpecId === item._id;

                                    return (
                                        <motion.div
                                            key={item._id}
                                            layout
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            onClick={() => setSelectedSpecId(item._id)}
                                            className={`group flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${isSelected
                                                    ? 'bg-blue-500/10 border-blue-500/50 shadow-[0_0_15px_-5px_hsl(var(--primary)/0.3)]'
                                                    : 'bg-card/50 border-white/5 hover:bg-muted/30 hover:border-white/10'
                                                }`}
                                        >
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className={`p-2 rounded-lg transition-colors ${isSelected ? 'bg-blue-500 text-white' : 'bg-muted text-muted-foreground group-hover:text-blue-500'}`}>
                                                    <Icon className="w-4 h-4" />
                                                </div>

                                                {editingId === item._id ? (
                                                    <Input
                                                        value={editName}
                                                        onChange={(e) => setEditName(e.target.value)}
                                                        className="h-8 bg-background"
                                                        autoFocus
                                                        onClick={(e) => e.stopPropagation()}
                                                        onKeyDown={(e) => e.key === 'Enter' && saveEdit(item._id)}
                                                    />
                                                ) : (
                                                    <span className={`font-semibold truncate ${isSelected ? 'text-blue-100' : 'text-foreground/80'}`}>
                                                        {item.name}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-1">
                                                {editingId === item._id ? (
                                                    <Button size="icon" className="h-7 w-7 bg-green-500" onClick={(e) => { e.stopPropagation(); saveEdit(item._id); }}>
                                                        <Check className="w-3 h-3" />
                                                    </Button>
                                                ) : (
                                                    <>
                                                        <div className={`flex gap-1 transition-opacity ${isSelected || 'opacity-0 group-hover:opacity-100'}`}>
                                                            <Button size="icon" variant="ghost" className="h-7 w-7 hover:text-blue-400" onClick={(e) => { e.stopPropagation(); startEdit(item); }}>
                                                                <Edit2 className="w-3 h-3" />
                                                            </Button>
                                                            <Button size="icon" variant="ghost" className="h-7 w-7 hover:text-red-400" onClick={(e) => { e.stopPropagation(); handleDelete(item._id); }}>
                                                                <Trash2 className="w-3 h-3" />
                                                            </Button>
                                                        </div>
                                                        {isSelected && <ChevronRight className="w-4 h-4 text-blue-500 animate-pulse" />}
                                                    </>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                            {specialities.length === 0 && (
                                <div className="text-center py-10 text-muted-foreground/50 italic text-sm">
                                    No domains added.
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Right Column: Tracks */}
                <Card className="md:col-span-7 bg-card/50 backdrop-blur-xl border-white/10 shadow-2xl flex flex-col overflow-hidden h-full relative">
                    {/* Background Decor */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

                    <div className="p-4 border-b border-white/5 bg-muted/20 flex justify-between items-center">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <GitBranch className="w-4 h-4" /> Tracks for <span className="text-blue-400">{selectedDomainName}</span>
                        </h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${subSpecialities.length >= 3 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                            {subSpecialities.length}/3
                        </span>
                    </div>

                    <CardContent className="p-6 flex-1 flex flex-col gap-6">
                        {selectedSpecId ? (
                            <>
                                <div className="space-y-4 flex-1">
                                    <AnimatePresence mode="popLayout">
                                        {subSpecialities.map((track, index) => (
                                            <motion.div
                                                key={track._id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                transition={{ delay: index * 0.05 }}
                                                className="flex items-center justify-between p-4 rounded-xl bg-background/50 border border-white/5 shadow-sm group hover:border-blue-500/20 transition-all"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-blue-500/50"></div>
                                                    <span className="font-semibold text-lg">{track.name}</span>
                                                </div>
                                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDeleteSub(track._id)}>
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>

                                    {subSpecialities.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground/40 min-h-[200px] border-2 border-dashed border-white/5 rounded-xl">
                                            <GitBranch className="w-12 h-12 mb-2 opacity-20" />
                                            <p className="text-sm">No tracks defined for this domain.</p>
                                        </div>
                                    )}
                                </div>

                                {/* Track Input */}
                                <div className="pt-6 border-t border-white/5">
                                    <div className="flex gap-3">
                                        <Input
                                            placeholder={`Add track to ${selectedDomainName}...`}
                                            value={newSubItem}
                                            onChange={(e) => setNewSubItem(e.target.value)}
                                            className="bg-background/80 border-white/10 h-11"
                                            disabled={subSpecialities.length >= 3}
                                            onKeyDown={(e) => e.key === 'Enter' && handleAddSub()}
                                        />
                                        <Button onClick={handleAddSub} disabled={!newSubItem.trim() || subSpecialities.length >= 3} className="h-11 px-6 bg-blue-600 hover:bg-blue-500 shrink-0">
                                            <Plus className="w-5 h-5" /> Add Track
                                        </Button>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground mt-2 text-right">
                                        {subSpecialities.length >= 3 ? 'Max tracks reached.' : 'Press Enter to add'}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50">
                                <Globe className="w-16 h-16 mb-4 opacity-10 animate-pulse" />
                                <p className="text-lg font-medium">Select a Domain to Manage Tracks</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
