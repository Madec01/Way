import {orchestraPose} from '../orch89.js';
import {station, railwayDistance} from '../metropolis.js';
import {viaduc,viaducPose} from '../viaduc91.js';
const frames = Array.from({length:1201},(_,i)=>(i+6550)/100);
const channel = frames.map(t=>railwayDistance(station(t)));
const placements = viaduc.filter(p=>p.kind!=='sentinel').map(p=>({...p,poses:frames.map(t=>viaducPose(p,t))}));
const stays=frames.map(t=>orchestraPose(t,1,'harp'));
process.stdout.write(JSON.stringify({stays,channel,placements,origin:channel[544]}));
