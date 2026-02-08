
const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '../src/features/meeting');

function getAllFiles(dirPath, arrayOfFiles) {
    files = fs.readdirSync(dirPath);

    arrayOfFiles = arrayOfFiles || [];

    files.forEach(function (file) {
        if (fs.statSync(dirPath + "/" + file).isDirectory()) {
            arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
        } else {
            if (file.endsWith('.ts') || file.endsWith('.tsx')) {
                arrayOfFiles.push(path.join(dirPath, "/", file));
            }
        }
    });

    return arrayOfFiles;
}

const files = getAllFiles(targetDir);

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    // 1. UI Components -> Shared
    content = content.replace(/from "(\@\/components\/ui\/.*)"/g, 'from "@/shared/components/ui/$1"');
    // Fix the double prefix if regex captured @/
    content = content.replace(/@\/shared\/components\/ui\/@\/components\/ui\//g, '@/shared/components/ui/');

    // Better regex:
    // @/components/ui/X -> @/shared/components/ui/X
    content = content.replace(/from "@\/components\/ui\/(.*)"/g, 'from "@/shared/components/ui/$1"');

    // 2. Feature Components -> Features
    // @/components/meeting/X -> @/features/meeting/components/meeting/X
    // @/components/X -> @/features/meeting/components/X (if not ui)

    // First, handle meeting specific components
    content = content.replace(/from "@\/components\/meeting\/(.*)"/g, 'from "@/features/meeting/components/meeting/$1"');

    // Then general components (excluding shared/ui) - BE CAREFUL
    // If we already replaced ui, we should match others.
    // Actually, let's just do known folders.

    // hooks
    content = content.replace(/from "@\/hooks\/(.*)"/g, 'from "@/features/meeting/hooks/$1"');

    // data
    content = content.replace(/from "@\/data\/(.*)"/g, 'from "@/features/meeting/data/$1"');

    // types
    content = content.replace(/from "@\/types\/(.*)"/g, 'from "@/features/meeting/types/$1"');

    // lib
    content = content.replace(/from "@\/lib\/(.*)"/g, 'from "@/features/meeting/lib/$1"');

    // Catch-all for components that are NOT ui
    // We need to be careful not to double replace
    if (content.includes('@/components/')) {
        // This is tricky. Let's do explicit replacements for generic components if any.
        // The source had `components/meeting`, `components/theme`, `components/ui`.
        // Theme -> Shared probably? Or local?
        // Let's assume local for now: @/components/theme -> @/features/meeting/components/theme
        content = content.replace(/from "@\/components\/theme\/(.*)"/g, 'from "@/features/meeting/components/theme/$1"');
    }

    // Also usage of `@/components/meeting/MeetingOrchestrator`
    // covered by step 2 above.

    if (content !== original) {
        fs.writeFileSync(file, content, 'utf8');
        console.log(`Updated: ${file}`);
    }
});
