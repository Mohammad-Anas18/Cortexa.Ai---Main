/**
 * Signal Intelligence Feature Layout
 * Provides context providers and wrapper for the Work Intelligence experience
 */
import { Outlet } from "react-router-dom";
import { WorkProvider } from "@/features/signal-intelligence/contexts/WorkContext";
import { Navigation } from "@/features/signal-intelligence/components/layout/Navigation";

export default function SignalLayout() {
    return (
        <WorkProvider>
            <div className="min-h-screen bg-background">
                <Navigation />
                {/* Main Content */}
                <main className="min-h-screen lg:pl-72 pt-16 lg:pt-0">
                    <div className="max-w-7xl mx-auto px-5 py-8 lg:px-8 lg:py-10">
                        <Outlet />
                    </div>
                </main>
            </div>
        </WorkProvider>
    );
}
