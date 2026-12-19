import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const run=args=>{const r=spawnSync(process.execPath,args,{stdio:'inherit',shell:false});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status??1);};
const tests=fs.readdirSync('test').filter(f=>f.endsWith('.test.mjs')).map(f=>'test/'+f);
run(['--test',...tests]);
for(const file of ['src/tablet/app.js','src/tablet/cockpit.js','src/tablet/radar.js','src/tablet/display.js','src/tablet/display-model.js','src/tablet/tablet-layout.js','src/tablet/grid-model.js','src/tablet/grid-ui.js','src/tablet/named-layouts.js','src/tablet/layout-library-ui.js','src/replay-timeline.mjs','src/tablet/replay-ui.js','src/tablet/alerts.js','src/tablet/alert-ui.js','desktop/main.cjs','desktop/preload.cjs','desktop/navigation.js','desktop/renderer.js','desktop/editor.js','src/guided-panel.mjs','scripts/build-evidence.mjs','scripts/audit-package.mjs','scripts/package-docs.cjs'])run(['--check',file]);
for(const file of ['check-doc-links.mjs','verify-images.mjs','audit-public.mjs'])run(['scripts/'+file]);
run(['scripts/data-manifest.mjs','--check']);
for(const file of fs.readdirSync('examples').filter(f=>f.endsWith('.starpanel.json')))run(['scripts/validate-design.mjs','examples/'+file]);
