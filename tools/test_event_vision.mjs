import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const vision = require('../event-vision.js');
let checks=0;
const check=(condition,msg)=>{assert.ok(condition,msg);checks++};
const base=vision.makePlan(vision.DEFAULT);
check(base.seats===250&&base.tableCount===25,'default wedding seats all 250');
check(vision.gear(vision.DEFAULT).reduce((t,g)=>t+g.quantity*g.rate,0)===3200,'published-rate example subtotal');
for (const layout of ['banquet','theatre','garden']) for(const guests of [20,58,120,250,500]) for(const width of [8,16,26,60])for(const length of [12,25,34,80]){
 const result=vision.makePlan({...vision.DEFAULT,layout,guests,width,length});const {groups,z}=result;
 check(result.seats+result.missing===guests,'never invent seating');
 check(groups.reduce((t,g)=>t+g.seats,0)===result.seats,'guest total matches groups');
 for(const g of groups){
  check(g.x-g.halfW>=-z.seatX-1e-9&&g.x+g.halfW<=z.seatX+1e-9&&g.z-g.r>=z.seatStart-1e-9&&g.z+g.r<=z.seatEnd+1e-9,'stays within seating bounds');
  check(Math.abs(g.x)>=g.halfW+.7,'central aisle remains clear');
 }
}
let p=vision.makePlan({...vision.DEFAULT,width:9,length:12});
check(p.missing>0,'small venue shows missing seats');
check(!base.canMove('g0',0,base.groups[0].z),'rejects aisle obstruction');
check(!base.canMove('g0',base.groups[1].x,base.groups[1].z),'rejects group overlap');
check(!base.canMove('g0',100,100),'rejects room overflow');
let small=vision.makePlan({...vision.DEFAULT,guests:20,width:30,length:40});
let g=small.groups[0],newX=g.x-1.5;
check(small.canMove(g.id,newX,g.z),'valid table relocation');
let moved=vision.makePlan({...small.settings,moves:{[g.id]:[newX,g.z]}});
check(moved.groups[0].x===newX,'valid positions applied');
const changed=vision.clean({...vision.DEFAULT,event:'engagement',theme:'rose',budget:22000,moves:{g0:[-4,3]},beams:false});
check(JSON.stringify(vision.decode(vision.encode(changed)))===JSON.stringify(changed),'roundtrip share settings incl positions');
check(vision.decode('#v1:moves=%7B')===null,'invalid share rejected');
check(vision.decode('#v1:'+ 'x'.repeat(12000))===null,'oversized share rejected');
const bad=vision.clean({event:'<script>',width:-10,guests:10000,moves:{g0:['a',2],x:[1,2]}});
check(bad.event==='wedding'&&bad.width===8&&bad.guests===500&&Object.keys(bad.moves).length===0,'untrusted inputs constrained');
check(vision.gear({...vision.DEFAULT,stage:false,beams:false}).length===2,'gear reflects toggles');
console.log('PASS:',checks,'layout, geometry bound, pricing and share assertions');
