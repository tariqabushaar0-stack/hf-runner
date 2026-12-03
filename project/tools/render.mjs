import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
mkdirSync('renders',{recursive:true});
const result=spawnSync(process.platform==='win32'?'npx.cmd':'npx',['--yes','hyperframes@0.9.106','render','-o','renders/mutah-v2.mp4','--fps','30'],{stdio:'inherit',shell:process.platform==='win32'});
if(result.error){console.error(result.error.message);process.exit(1)}
process.exit(result.status??1);
