
import { useState, useEffect } from 'react';
import { setupApi } from '../api/setup';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Trash2, Plus, Briefcase, ChevronUp, User, Award, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

interface Position {
    _id: string;
    name: string;
    level: number;
}

export const PositionManagement = () => {
    const [positions, setPositions] = useState<Position[]>([]);
    const [newItem, setNewItem] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const res = await setupApi.getPositions();
            setPositions(res);
        } catch (error) {
            toast.error('Failed to load positions');
        }
    };

    const handleAdd = async () => {
        if (!newItem.trim()) return;
        try {
            await setupApi.createPosition({ name: newItem, level: positions.length + 1 });
            setNewItem('');
            loadData();
            toast.success('Position added');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add position');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this position?')) return;
        try {
            await setupApi.deletePosition(id);
            loadData();
            toast.success('Position deleted');
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-3 mb-8">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 text-violet-500 text-xs font-bold uppercase tracking-wider mb-2"
                >
                    <Briefcase className="w-3 h-3" /> Step 2
                </motion.div>
                <h2 className="text-4xl font-black tracking-tight text-foreground">Position Levels</h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Define the seniority levels and designations within your workspace.
                </p>
            </div>

            <Card className="bg-card/50 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden relative min-h-[500px]">
                {/* Decorative Background */}
                <div className="absolute top-0 left-0 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl -ml-32 -mt-32 pointer-events-none"></div>
                <div className="absolute bottom-0 right-0 w-64 h-64 bg-fuchsia-500/5 rounded-full blur-3xl -mr-32 -mb-32 pointer-events-none"></div>

                <CardContent className="p-8 space-y-8">
                    {/* Input Area */}
                    <div className="flex gap-4 p-4 bg-muted/30 rounded-2xl border border-white/5 shadow-inner max-w-2xl mx-auto backdrop-blur-md">
                        <Input
                            placeholder="e.g. Senior Engineer, Team Lead, Intern..."
                            value={newItem}
                            onChange={(e) => setNewItem(e.target.value)}
                            className="bg-background/80 border-transparent focus:border-violet-500/50 h-12 text-lg shadow-sm placeholder:text-muted-foreground/50"
                            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                        />
                        <Button onClick={handleAdd} disabled={!newItem.trim()} size="lg" className="h-12 px-8 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-500/20 transition-all hover:scale-105">
                            <Plus className="w-5 h-5 mr-2" /> Add Level
                        </Button>
                    </div>

                    {/* List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <AnimatePresence>
                            {positions.map((item, index) => (
                                <motion.div
                                    key={item._id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: -20 }}
                                    transition={{ duration: 0.2 }}
                                    className="group relative"
                                >

                                    <div className="flex flex-col p-5 rounded-xl border border-white/5 bg-gradient-to-br from-card to-card/50 hover:from-card/80 hover:to-muted/50 transition-all duration-300 shadow-sm hover:shadow-[0_0_20px_-5px_hsl(var(--primary)/0.3)] hover:-translate-y-1 group-hover:border-violet-500/30 h-full justify-between relative overflow-hidden">

                                        {/* Hover Gradient Bar */}
                                        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                                        <div className="flex justify-between items-start mb-4">
                                            <div className="p-2.5 rounded-lg bg-violet-500/10 text-violet-500 group-hover:bg-violet-500/20 transition-colors">
                                                <User className="w-5 h-5" />
                                            </div>
                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-all duration-200" onClick={() => handleDelete(item._id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>

                                        <div>
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                                                <Badge variant="outline" className="h-5 px-1.5 border-violet-500/20 text-violet-500 bg-violet-500/5">
                                                    Lvl {index + 1}
                                                </Badge>
                                            </span>
                                            <h3 className="font-bold text-lg text-foreground/90 tracking-tight leading-tight">{item.name}</h3>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                        {positions.length === 0 && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="col-span-full py-16 text-center text-muted-foreground flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl bg-white/5"
                            >
                                <div className="w-16 h-16 rounded-full bg-violet-500/10 flex items-center justify-center mb-4">
                                    <TrendingUp className="w-8 h-8 text-violet-500/50" />
                                </div>
                                <h3 className="text-lg font-semibold text-foreground mb-1">No Positions Defined</h3>
                                <p className="text-sm max-w-xs mx-auto mb-6">Start by adding separation levels like "Junior", "Senior", or "Lead" to structure your team.</p>
                            </motion.div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
