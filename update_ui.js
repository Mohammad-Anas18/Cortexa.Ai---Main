const fs = require('fs');
const path = require('path');

const specPath = 'src/features/onboarding/components/SpecialityManagement.tsx';
const cssPath = 'src/index.css';

const newSpecContent = `import { useState, useEffect } from 'react';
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

            <Card className="bg-card/40 backdrop-blur-2xl border-white/10 shadow-2xl overflow-hidden relative min-h-[650px] flex flex-col md:flex-row">
                {/* Global Decor */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] -mr-32 -mt-32 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-violet-500/10 rounded-full blur-[100px] -ml-32 -mb-32 pointer-events-none"></div>

                {/* LEFT PANE: DOMAINS */}
                <div className="w-full md:w-[40%] border-r border-white/10 bg-black/20 flex flex-col relative z-10">
                    <div className="p-6 border-b border-white/5 bg-white/5 backdrop-blur-md">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                            <Layers className="w-4 h-4 text-blue-400" /> Core Domains
                        </h3>
                    </div>

                    <div className="p-4 border-b border-white/5 bg-black/10">
                        <div className="flex gap-2">
                            <Input
                                placeholder="Add new domain..."
                                value={newItem}
                                onChange={(e) => setNewItem(e.target.value)}
                                className="bg-white/5 border-white/10 focus:border-blue-500/50 h-10 transition-all font-medium"
                                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                            />
                            <Button size="icon" onClick={handleAdd} disabled={!newItem.trim()} className="shrink-0 h-10 w-10 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/20">
                                <Plus className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                        <AnimatePresence>
                            {specialities.map(item => {
                                const Icon = getIconForName(item.name);
                                const isSelected = selectedSpecId === item._id;

                                return (
                                    <motion.div
                                        key={item._id}
                                        layout
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        onClick={() => setSelectedSpecId(item._id)}
                                        className={\`group flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden \${isSelected
                                            ? 'bg-blue-500/10 border-blue-500/30'
                                            : 'bg-transparent border-transparent hover:bg-white/5 hover:border-white/5'
                                            }\`}
                                    >
                                        {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"></div>}
                                        
                                        <div className="flex items-center gap-3 pl-2">
                                            <div className={\`p-2 rounded-lg transition-colors \${isSelected ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-muted-foreground group-hover:text-blue-400'}\`}>
                                                <Icon className="w-4 h-4" />
                                            </div>

                                            {editingId === item._id ? (
                                                <Input
                                                    value={editName}
                                                    onChange={(e) => setEditName(e.target.value)}
                                                    className="h-8 bg-black/50 border-blue-500/50"
                                                    autoFocus
                                                    onClick={(e) => e.stopPropagation()}
                                                    onKeyDown={(e) => e.key === 'Enter' && saveEdit(item._id)}
                                                />
                                            ) : (
                                                <span className={\`font-semibold text-sm truncate max-w-[140px] \${isSelected ? 'text-white' : 'text-muted-foreground group-hover:text-foreground'}\`}>
                                                    {item.name}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {editingId === item._id ? (
                                                <Button size="icon" className="h-7 w-7 bg-emerald-500 hover:bg-emerald-600" onClick={(e) => { e.stopPropagation(); saveEdit(item._id); }}>
                                                    <Check className="w-3 h-3" />
                                                </Button>
                                            ) : (
                                                <>
                                                    <Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-white/10" onClick={(e) => { e.stopPropagation(); startEdit(item); }}>
                                                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                                                    </Button>
                                                    <Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-red-500/20 hover:text-red-400" onClick={(e) => { e.stopPropagation(); handleDelete(item._id); }}>
                                                        <Trash2 className="w-3 h-3" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                        {specialities.length === 0 && (
                            <div className="py-12 text-center text-muted-foreground/40 text-sm italic">
                                Use the input above to add your first domain.
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT PANE: TRACKS */}
                <div className="w-full md:w-[60%] flex flex-col relative z-0 bg-gradient-to-br from-white/[0.02] to-transparent">
                    <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                        <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest mb-1">Active Context</span>
                            <div className="flex items-center gap-2">
                                <GitBranch className="w-5 h-5 text-violet-400" />
                                <span className="text-lg font-bold text-foreground">
                                    {selectedDomainName} <span className="text-muted-foreground font-normal">Tracks</span>
                                </span>
                            </div>
                        </div>
                        <div className={\`px-3 py-1 rounded-full border text-xs font-bold font-mono \${subSpecialities.length >= 3 ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'}\`}>
                            {subSpecialities.length} / 3
                        </div>
                    </div>

                    <div className="flex-1 p-8 flex flex-col relative">
                        {/* Empty State Decor for Right Pane */}
                         {(!selectedSpecId || subSpecialities.length === 0) && (
                             <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
                                 <GitBranch className="w-64 h-64 text-violet-500" />
                             </div>
                         )}

                        {selectedSpecId ? (
                            <>
                                <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2">
                                    <AnimatePresence mode="popLayout">
                                        {subSpecialities.map((track, index) => (
                                            <motion.div
                                                key={track._id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                transition={{ delay: index * 0.05 }}
                                                className="group flex items-center justify-between p-4 rounded-xl bg-card border border-white/5 shadow-sm hover:border-violet-500/30 hover:shadow-lg hover:shadow-violet-500/5 transition-all duration-300"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-8 h-8 rounded-full bg-violet-500/10 flex items-center justify-center text-violet-400 font-bold text-xs ring-1 ring-white/10">
                                                        {index + 1}
                                                    </div>
                                                    <span className="font-semibold text-lg text-foreground/90">{track.name}</span>
                                                </div>
                                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all" onClick={() => handleDeleteSub(track._id)}>
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>

                                    {subSpecialities.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center text-center z-10 min-h-[200px]">
                                            <h4 className="text-xl font-bold text-foreground mb-2">No Tracks Defined</h4>
                                            <p className="text-muted-foreground max-w-xs">Specific specialized paths for {selectedDomainName}.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-8 pt-6 border-t border-white/5 z-20 bg-background/0">
                                    <div className="flex gap-3 items-center">
                                        <div className="relative flex-1">
                                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                                               <Plus className="w-4 h-4 text-muted-foreground" />
                                            </div>
                                            <Input
                                                placeholder="Add specialized track..."
                                                value={newSubItem}
                                                onChange={(e) => setNewSubItem(e.target.value)}
                                                className="pl-9 h-12 bg-white/5 border-white/10 focus:border-violet-500/50 text-lg shadow-inner"
                                                disabled={subSpecialities.length >= 3}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAddSub()}
                                            />
                                        </div>
                                        <Button onClick={handleAddSub} disabled={!newSubItem.trim() || subSpecialities.length >= 3} className="h-12 px-8 bg-violet-600 hover:bg-violet-500 text-white font-semibold shadow-lg shadow-violet-500/20 shrink-0">
                                            Add Track
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
                                <p className="text-lg">Select a domain from the left to configure tracks.</p>
                            </div>
                        )}
                    </div>
                </div>
            </Card>
        </div>
    );
};
`;

// Write SpecialityManagement.tsx
fs.writeFileSync(specPath, newSpecContent);
console.log('Fixed SpecialityManagement.tsx');

// Fix index.css
const cssContent = fs.readFileSync(cssPath, 'utf8');
const marker = '.perspective-1000';
const idx = cssContent.indexOf(marker);
if (idx !== -1) {
    const freshCss = `
.perspective-1000 {
  perspective: 1000px;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
`;
    // Cut off everything after the marker and append fresh CSS
    const cleanHeader = cssContent.substring(0, idx);
    fs.writeFileSync(cssPath, cleanHeader + freshCss);
    console.log('Fixed index.css');
} else {
    console.log('Could not find marker in index.css');
}
