import { useState, useEffect } from "react";
import { useProject } from "@/features/agents-ide/contexts/ProjectContext";
import Editor from "@monaco-editor/react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { X, Circle, Save, RotateCcw, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";

export function WorkspaceCodeEditor() {
  const {
    currentProject,
    currentFile,
    openFiles,
    openFile,
    closeFile,
    updateFileContent,
  } = useProject();
  const { theme, setTheme } = useTheme();
  const [editorTheme, setEditorTheme] = useState<string>(theme === "dark" ? "vs-dark" : "light");

  useEffect(() => {
    setEditorTheme(theme === "dark" ? "vs-dark" : "light");
  }, [theme]);

  const handleTabClick = (file: any, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openFile(file);
  };

  const handleCloseClick = (fileId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    closeFile(fileId);
  };

  const handleThemeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setTheme(theme === "dark" ? "light" : "dark");
  };

  if (!currentProject) return null;

  const handleEditorChange = (value: string | undefined) => {
    if (currentFile && value !== undefined) {
      updateFileContent(currentFile.id, value, "user");
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Tab Bar */}
      <div className="flex items-center border-b border-border bg-card/50 overflow-x-auto pointer-events-auto">
        <div className="flex items-center pointer-events-auto">
          {openFiles.map((file) => {
            const isActive = file.id === currentFile?.id;

            return (
              <button
                key={file.id}
                onClick={(e) => handleTabClick(file, e)}
                type="button"
                className={cn(
                  "group flex items-center gap-2 px-3 py-2 border-r border-border transition-all active:scale-95",
                  "pointer-events-auto cursor-pointer min-w-max",
                  isActive
                    ? "bg-background text-foreground font-medium"
                    : "bg-card/30 text-muted-foreground hover:bg-card/50"
                )}
              >
                {/* Modified indicator */}
                {file.isModified ? (
                  <Circle className={cn(
                    "w-2 h-2 fill-current flex-shrink-0",
                    file.modifiedBy === "agent" ? "text-success" : "text-primary"
                  )} />
                ) : (
                  <span className="w-2 flex-shrink-0" />
                )}

                <span className="text-sm truncate max-w-[150px]">{file.name}</span>

                <button
                  onClick={(e) => handleCloseClick(file.id, e)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-muted ml-1 pointer-events-auto"
                  type="button"
                  title="Close file"
                >
                  <X className="w-3 h-3 flex-shrink-0" />
                </button>
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1 px-2 pointer-events-auto">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 pointer-events-auto"
            onClick={handleThemeClick}
            title="Toggle Theme"
            type="button"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>

          {currentFile && (
            <>
              <div className="w-px h-4 bg-border mx-1" />
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 pointer-events-auto" type="button">
                <Save className="w-3.5 h-3.5" />
                Save
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 pointer-events-auto" type="button">
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1">
        {currentFile ? (
          <Editor
            height="100%"
            language={getLanguage(currentFile.name)}
            value={currentFile.content || ""}
            theme={theme === "dark" ? "vs-dark" : "light"}
            onChange={handleEditorChange}
            options={{
              fontSize: 13,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: "on",
              glyphMargin: true,
              folding: true,
              lineDecorationsWidth: 10,
              lineNumbersMinChars: 3,
              renderLineHighlight: "line",
              scrollbar: {
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10,
              },
              padding: { top: 16 },
            }}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <p className="text-sm">Select a file to edit</p>
              <p className="text-xs mt-1">or let an agent start working</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getLanguage(fileName: string): string {
  if (fileName.endsWith(".tsx")) return "typescript";
  if (fileName.endsWith(".ts")) return "typescript";
  if (fileName.endsWith(".jsx")) return "javascript";
  if (fileName.endsWith(".js")) return "javascript";
  if (fileName.endsWith(".json")) return "json";
  if (fileName.endsWith(".css")) return "css";
  if (fileName.endsWith(".scss")) return "scss";
  if (fileName.endsWith(".html")) return "html";
  if (fileName.endsWith(".md")) return "markdown";
  return "plaintext";
}
