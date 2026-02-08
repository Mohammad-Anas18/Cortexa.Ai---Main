
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/components/ui/button';
import { RoleManagement } from '../components/RoleManagement';
import { SpecialityManagement } from '../components/SpecialityManagement';
import { PositionManagement } from '../components/PositionManagement';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const steps = [
    { number: 1, title: 'Define Roles', description: 'Establish the hierarchy and roles within your team.' },
    { number: 2, title: 'Position Levels', description: 'Define seniority and designations.' },
    { number: 3, title: 'Core Domains', description: 'Set up the primary technical domains and tracks.' }
];

const TeamConfig = () => {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);

    const [isCompleting, setIsCompleting] = useState(false);

    const handleNext = () => {
        if (currentStep < 3) {
            setCurrentStep(c => c + 1);
        } else {
            setIsCompleting(true);
            setTimeout(() => {
                navigate('/app');
            }, 1500); // Small delay for effect
        }
    };

    const handleBack = () => {
        if (currentStep > 1) setCurrentStep(c => c - 1);
        else navigate('/welcome'); // Back to hub
    };

    return (
        <div className="min-h-screen bg-background flex flex-col items-center p-6 lg:p-12 relative overflow-hidden">
            {/* ... background ... */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] animate-fluid opacity-60 mix-blend-screen" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03]"></div>
            </div>

            <div className="w-full max-w-6xl z-10 flex flex-col gap-8">
                {/* ... header ... */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-4xl font-black tracking-tight mb-2">
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-400">Team Configuration</span> Protocol
                        </h1>
                        <p className="text-muted-foreground">Initialize your team's structural parameters.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" onClick={() => navigate('/welcome')}>Cancel</Button>
                    </div>
                </div>

                {/* Stepper */}
                <div className="flex justify-between items-center relative after:absolute after:top-1/2 after:left-0 after:right-0 after:h-px after:bg-border after:-z-10">
                    {steps.map((step) => (
                        <div key={step.number} className={`flex flex-col items-center gap-2 bg-background z-10 px-2 ${currentStep === step.number ? 'scale-110' : 'opacity-70'} transition-all`}>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold transition-all ${currentStep >= step.number
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                                }`}>
                                {currentStep > step.number ? <CheckCircle2 className="w-6 h-6" /> : step.number}
                            </div>
                            <span className={`text-xs font-semibold uppercase tracking-wider ${currentStep === step.number ? 'text-primary' : 'text-muted-foreground'}`}>
                                {step.title}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Content Area */}
                <div className="min-h-[500px] relative">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            {currentStep === 1 && <RoleManagement />}
                            {currentStep === 2 && <PositionManagement />}
                            {currentStep === 3 && <SpecialityManagement />}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Footer Navigation */}
                <div className="flex justify-between items-center pt-8 border-t border-border/50">
                    <Button variant="outline" size="lg" onClick={handleBack} disabled={isCompleting} className="gap-2">
                        <ArrowLeft className="w-4 h-4" /> {currentStep === 1 ? 'Back to Hub' : 'Previous Step'}
                    </Button>
                    <Button
                        size="lg"
                        onClick={handleNext}
                        disabled={isCompleting}
                        className={`gap-2 ${currentStep === 3 ? 'bg-gradient-to-r from-violet-600 to-primary hover:from-violet-500 hover:to-primary/90' : 'bg-primary hover:bg-primary/90'} text-primary-foreground transition-all duration-300 min-w-[140px]`}
                    >
                        {isCompleting ? (
                            <>Protocol Initializing...</>
                        ) : (
                            <>
                                {currentStep === 3 ? 'Launch Workspace' : 'Next Step'} <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default TeamConfig;
