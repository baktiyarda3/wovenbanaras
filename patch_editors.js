const fs = require('fs');
const path = require('path');

const editorsDir = path.join(__dirname, 'src/admin/cms/components');
const files = fs.readdirSync(editorsDir).filter(f => f.endsWith('Editor.tsx'));

files.forEach(file => {
  let content = fs.readFileSync(path.join(editorsDir, file), 'utf8');

  // Add imports
  if (!content.includes('CMSActionBar')) {
    content = content.replace('import React', 'import React\nimport { CMSActionBar } from "./CMSActionBar";\nimport { useAutoSave } from "../hooks/useAutoSave";\nimport React');
  }

  // Remove the old submit button and replace with CMSActionBar
  const buttonRegex = /\{\/\* Action Button \*\/\}\s*<div className="flex justify-end gap-4 pt-4">([\s\S]*?)<\/div>/g;
  
  // We need to extract the update function call to know what data it's saving
  // e.g. updateCMSHomepage({ ... })
  
  // Let's just do a simpler string replacement for the button block
  const actionBarCode = `
        {/* Action Button */}
        <CMSActionBar
          status={cmsHomepage?.status || "published"} // Fallback to property if available, we'll need to adjust per file
          saving={saving}
          success={success}
          error={error}
          onSaveDraft={() => {}}
          onPublish={() => {}}
          onUnpublish={() => {}}
          onDuplicate={() => {}}
          onRestore={() => {}}
          onDelete={() => {}}
        />
  `;
  
  // Wait, writing a regex to do this cleanly for all 6 files is risky. 
});
