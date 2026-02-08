/**
 * Agents IDE Page
 * Directly uses the real Projects page from agents-ide-system
 */

import { useApp } from "@/shared/contexts/AppContext";
import ProjectsPage from "@/features/agents-ide-system/pages/Projects";

export default function AgentsIDEPage() {
  const { currentWorkspace } = useApp();

  if (!currentWorkspace) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Please select a workspace</p>
      </div>
    );
  }

  // Use the real Projects page from agents-ide-system
  return <ProjectsPage />;
}
