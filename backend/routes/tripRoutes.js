const router = require('express').Router();
const Booking = require('../models/Booking');

const LOCATIONS = [
  ['pp','ភ្នំពេញ','Phnom Penh','ក្រុងភ្នំពេញ','Phnom Penh City'],['bm','បន្ទាយមានជ័យ','Banteay Meanchey','ក្រុងសិរីសោភ័ណ','Serei Saophoan City'],['bb','បាត់ដំបង','Battambang','ក្រុងបាត់ដំបង','Battambang City'],['kc','កំពង់ចាម','Kampong Cham','ក្រុងកំពង់ចាម','Kampong Cham City'],['kn','កំពង់ឆ្នាំង','Kampong Chhnang','ក្រុងកំពង់ឆ្នាំង','Kampong Chhnang City'],['ks','កំពង់ស្ពឺ','Kampong Speu','ក្រុងច្បារមន','Chbar Mon City'],['km','កំពង់ធំ','Kampong Thom','ក្រុងស្ទឹងសែន','Stung Saen City'],['kp','កំពត','Kampot','ក្រុងកំពត','Kampot City'],['kd','កណ្ដាល','Kandal','ក្រុងតាខ្មៅ','Ta Khmau City'],['ke','កែប','Kep','ក្រុងកែប','Kep City'],['kk','កោះកុង','Koh Kong','ក្រុងខេមរភូមិន្ទ','Khemarak Phoumin City'],['kt','ក្រចេះ','Kratie','ក្រុងក្រចេះ','Kratie City'],['mk','មណ្ឌលគិរី','Mondulkiri','ក្រុងសែនមនោរម្យ','Sen Monorom City'],['om','ឧត្ដរមានជ័យ','Oddar Meanchey','ក្រុងសំរោង','Samraong City'],['pl','ប៉ៃលិន','Pailin','ក្រុងប៉ៃលិន','Pailin City'],['sv','ព្រះសីហនុ','Preah Sihanouk','ក្រុងព្រះសីហនុ','Sihanoukville'],['ph','ព្រះវិហារ','Preah Vihear','ក្រុងព្រះវិហារ','Preah Vihear City'],['pv','ព្រៃវែង','Prey Veng','ក្រុងព្រៃវែង','Prey Veng City'],['ps','ពោធិ៍សាត់','Pursat','ក្រុងពោធិ៍សាត់','Pursat City'],['rk','រតនគិរី','Ratanakiri','ក្រុងបានលុង','Banlung City'],['sr','សៀមរាប','Siem Reap','ក្រុងសៀមរាប','Siem Reap City'],['st','ស្ទឹងត្រែង','Stung Treng','ក្រុងស្ទឹងត្រែង','Stung Treng City'],['sg','ស្វាយរៀង','Svay Rieng','ក្រុងស្វាយរៀង','Svay Rieng City'],['tk','តាកែវ','Takeo','ក្រុងដូនកែវ','Doun Kaev City'],['tm','ត្បូងឃ្មុំ','Tboung Khmum','ក្រុងសួង','Suong City']
].map(([id,km,en,stopKm,stopEn]) => ({ id, name:{km,en}, stop:{km:stopKm,en:stopEn} }));
const makeBus = (km,en,type,seatKind,seatCount) => ({ name:{km,en},type,seatKind,seatCount,image:`images/${type}.svg` });
const BUSES = { van:makeBus('រថយន្តតូច','Mini Van','minivan','seater',15), day:makeBus('ឡានក្រុងពេលថ្ងៃ','Day Bus','daybus','seater',33), night10:makeBus('ឡានក្រុងពេលយប់','Night Bus','nightbus','sleeper',10), night12:makeBus('ឡានក្រុងពេលយប់','Night Bus','nightbus','sleeper',12) };
const NIGHT = [['night10','20:00','00:00',10,false],['night12','20:30','00:30',10,true]];
const ALL_DAY = [['van','07:30','12:00',12,false],['day','13:00','18:30',9,true],...NIGHT];
const scheduleFor = (from,to) => ([from,to].sort().join() === 'kt,rk' ? NIGHT : ALL_DAY);
const SEAT_ROWS = [[0,0,1,1],[1,1,1,0],[1,1,0,1],[1,1,0,1],[1,1,1,1]];
function seatLayout(count){const rows=[];for(let r=0,n=0;n<count;r++)rows.push(SEAT_ROWS[r%SEAT_ROWS.length].map(c=>(c&&n<count?'A'+ ++n:null)));return rows;}
async function getTrip(id){
 const [from,to,date,iText]=String(id).split('_'); const i=Number(iText); const row=from&&to&&scheduleFor(from,to)[i];
 if(!row||!/^\d{4}-\d{2}-\d{2}$/.test(date)) { const e=new Error('TRIP_NOT_FOUND');e.status=404;e.code='TRIP_NOT_FOUND';throw e; }
 const [busId,departure,arrival,price,promotion]=row;const bus=BUSES[busId];const layout=seatLayout(bus.seatCount);
 const sample=layout.flat().filter(Boolean).filter((_,n)=>(n+i+Number(date.slice(8)))%3===0).map((seat,n)=>({seat,gender:n%2?'male':'female'}));
 const bookings=await Booking.find({tripId:id,status:{$ne:'cancelled'}}).select('passengers');
 const booked=bookings.flatMap(b=>b.passengers);const occupied=[...sample,...booked];
 const now=new Date(Date.now()+7*3600*1000).toISOString();const departed=`${date}T${departure}`<=now.slice(0,16);
 return {id,from,to,date,departure,arrival,price,promotion,bus,layout,occupied,departed,available:Math.max(0,bus.seatCount-occupied.length)};
}
router.get('/locations',(req,res)=>res.json(LOCATIONS));
router.get('/trips',async(req,res,next)=>{try{const {from,to,date}=req.query;if(!from||!to||from===to||!date)return res.status(400).json({error:'INVALID_SEARCH'});const rows=await Promise.all(scheduleFor(from,to).map((_,i)=>getTrip(`${from}_${to}_${date}_${i}`)));res.json(rows.filter(x=>!x.departed));}catch(e){next(e);}});
router.get('/trips/:id',async(req,res,next)=>{try{res.json(await getTrip(decodeURIComponent(req.params.id)));}catch(e){next(e);}});
module.exports={router,getTrip};
