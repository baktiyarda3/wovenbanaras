const fs = require('fs');
let content1 = fs.readFileSync('src/core/providers/AppContext.tsx', 'utf8');
if (!content1.includes('CMSSearch')) {
   // Already added state, just missing import
}
content1 = content1.replace('CMSSettings\n} from "../../types";', 'CMSSettings,\n  CMSSearch\n} from "../../types";');
content1 = content1.replace('CMSSettings } from "../../types";', 'CMSSettings, CMSSearch } from "../../types";');
fs.writeFileSync('src/core/providers/AppContext.tsx', content1);

let content2 = fs.readFileSync('src/core/services/cmsService.ts', 'utf8');
content2 = content2.replace('CMSSettings\n} from "../../types";', 'CMSSettings,\n  CMSSearch\n} from "../../types";');
content2 = content2.replace('CMSSettings } from "../../types";', 'CMSSettings, CMSSearch } from "../../types";');
fs.writeFileSync('src/core/services/cmsService.ts', content2);
