/**
 * Agents IDE Feature Layout
 * Provides context providers and wrapper for the full Agents IDE experience
 */
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { WorkforceProvider } from "@/features/agents-ide/contexts/WorkforceContext";
import { ProjectProvider } from "@/features/agents-ide/contexts/ProjectContext";
import { CommandPalette } from "@/features/agents-ide/components/command-palette/CommandPalette";
import { useKeyboardShortcuts } from "@/features/agents-ide/hooks/useKeyboardShortcuts";

function AgentsIDEContent() {
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

    // Enable keyboard shortcuts - safely used here as it's inside ProjectProvider
    useKeyboardShortcuts();

    return (
        <div className="h-full w-full overflow-y-auto">
            <Outlet />
            <CommandPalette
                open={commandPaletteOpen}
                onOpenChange={setCommandPaletteOpen}
            />
        </div>
    );
}

export default function AgentsIDELayout() {
    return (
        <WorkforceProvider>
            <ProjectProvider>
                <AgentsIDEContent />
            </ProjectProvider>
        </WorkforceProvider>
    );
}
