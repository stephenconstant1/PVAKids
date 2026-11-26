import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {cityStops,cityLandmarks} from '../src/city.js';
import {missions} from '../src/content.js';
execFileSync(process.execPath,['scripts/prepare-runner-art.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/prepare-rear-runs.mjs'],{stdio:'inherit'});
const source=JSON.parse(readFileSync(new URL('../career/lessons.json',import.meta.url),'utf8'));
if(source.length!==32||missions.length!==32)throw Error('Career Mode requires exactly 32 original lessons.');
for(let i=0;i<32;i++){
 const a=source[i],b=missions[i];
 if(a.id!==i+1||a.id!==b.id||a.title!==b.title||a.coreIdea!==b.coreIdea||JSON.stringify(a.terms)!==JSON.stringify(b.terms))throw Error(`Level ${i+1}: source lesson needed or source wording changed. Update career/lessons.json from the original lesson files.`);
 if(!a.sourceFiles.every(file=>existsSync(file)))throw Error(`Level ${i+1} is missing source materials.`);
}
const stops=JSON.parse(readFileSync('career/destinations.json','utf8'));
if(stops.length!==32)throw Error('Exactly 32 lesson-to-city mappings are required.');
for(let i=0;i<32;i++){const d=stops[i],original=cityStops.find(stop=>stop.lessonId===i+1);if(d.lessonId!==i+1||d.name!==original?.name||d.title!==missions[i].title||d.sourceLocation!==(missions[i].location||missions[i].sector)||!Number.isFinite(d.x)||!Number.isFinite(d.y))throw Error(`Level ${i+1}: source lesson needed — city location mapping mismatch.`);}
const art=JSON.parse(readFileSync('career/landmark-art.json','utf8'));
if(art.length!==cityLandmarks.length||new Set(art.map(a=>a.tile)).size!==8||cityLandmarks.some(l=>!art.some(a=>a.id===l.id&&Number.isInteger(a.tile)&&a.tile>=0&&a.tile<8))||!existsSync('assets/crew/CMI_moneybread-city-building-landmarks-sheet.png'))throw Error('Every existing city landmark must have its own building artwork.');
const motion=JSON.parse(readFileSync('career/run-motion.json','utf8'));
if(createHash('sha256').update(readFileSync(motion.source)).digest('hex')!==motion.sourceSha256)throw Error('Running FBX reference changed; regenerate motion data.');
const rigs=JSON.parse(readFileSync('career/runner-rigs.json','utf8'));
for(const kind of ['run','jump','duck']){
 const cycles=JSON.parse(readFileSync(`career/${kind}-cycles.json`,'utf8'));
 for(const id of ['jordan','maya','kai','sofia','eli','ruby']){
  const c=cycles[id],png=readFileSync(c.image);
  const count=kind==='duck'?6:16;
  if(c.frameCount!==count||c.frames.length!==count||c.frames.some((f,i)=>f.index!==i||f.groundY<c.groundY)||
   png.readUInt32BE(16)!==c.cellWidth*c.columns||png.readUInt32BE(20)!==c.cellHeight*2||
   createHash('sha256').update(readFileSync(c.source)).digest('hex')!==c.sourceSha256)
   throw Error(`${id}: supplied ${kind} sheet or measured frame metadata changed.`);
 }
}
for(const id of ['jordan','maya','kai','sofia','eli','ruby']){const rig=rigs[id];if(!rig?.source||createHash('sha256').update(readFileSync(rig.source)).digest('hex')!==rig.sourceSha256)throw Error(`Original ${id} running reference changed; review identity and animation metadata before building.`);}
const incomeComicArt=JSON.parse(readFileSync('career/lesson-two-art.json','utf8'));
if(incomeComicArt.scenes.length!==9)throw Error('Lesson 2 needs all nine illustrated scenes.');
for(const scene of incomeComicArt.scenes){const bytes=readFileSync(scene.image);if(!scene.image.startsWith('assets/crew/income-comic/CMI_')||bytes.readUInt32BE(16)!==scene.width||bytes.readUInt32BE(20)!==scene.height||scene.width<1400||scene.height<1000||createHash('sha256').update(bytes).digest('hex')!==scene.sha256)throw Error('Lesson 2 artwork needs review: '+scene.id);}
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','tsconfig.json'],{stdio:'inherit'});
// Version the comic and practice renderer together with their current assets and budget rules.
const uiOutput='src/moneybread/ui.js';
writeFileSync(uiOutput,readFileSync(uiOutput,'utf8').replace("from './job-practice.js'","from './job-practice.js?v=46.40'").replace("from './job-comic.js'","from './job-comic.js?v=46.40'"));
const comicOutput='src/moneybread/job-comic.js';
writeFileSync(comicOutput,readFileSync(comicOutput,'utf8').replace("from './comic-notes.js'","from './comic-notes.js?v=46.40'"));
// GitHub Pages serves both / and /money-ops/. Keep both entry points identical.
if(existsSync('money-ops'))for(const file of ['README.md','docs','Running (1).fbx','MOVEMENT_METRICS.md','RUNNER_ASSETS.md','assets/crew','assets/environments','assets/cast','assets/runner','assets/review','career','scripts','tests','src/moneybread','index.html','CMI_moneybread-city-illustrated-map.svg','CMI_money-ops-favicon.svg','src/app.js','src/scene-caption.js','src/lesson-guide-picker.js','src/arcade-preview.js','src/breadcrumb.js','src/character-action-art.js','src/job-journey.js','src/play.js','src/lesson-one-bonus.js','src/lesson-one-comic.js','src/lesson-two-comic.js','src/lesson-comic.js','src/waterfront-climb.js','src/engine.js','src/content.js','src/curriculum-language.js','src/characters.js','src/runner.js','src/needs-wants.js','src/uploaded-action-art.js','src/uploaded-action-cycles.js','src/patron-art.js','src/downtown-data.js','src/downtown-runner.js','src/downtown-ui.js','src/rear-run.js','src/rear-run-manifest.js','src/runner-art.js','src/runner-art-manifest.js','src/runner-vocabulary.js','src/runner-config.js','src/runner-state.js','src/city.js','style.css','package.json','package-lock.json','tsconfig.json']){
 mkdirSync('money-ops/'+file.split('/').slice(0,-1).join('/'),{recursive:true});
 cpSync(file,'money-ops/'+file,{recursive:true});
}
console.log('Built TypeScript city simulation and interface; verified all 32 original lessons; synchronized both static entry points.');
