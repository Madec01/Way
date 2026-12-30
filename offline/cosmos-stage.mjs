import {motion,ballet} from '../cosmos-motion.js';
import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync('tracks/attraction2/tides.json'));
const stamps=[...new Set([...Array.from({length:333},(_,i)=>i/2),...d.drops,...d.percussion,166.25351])].sort((a,b)=>a-b);
fs.writeFileSync('/tmp/stage83.json',JSON.stringify(stamps.map(t=>ballet(motion(d,t),568/320))));
