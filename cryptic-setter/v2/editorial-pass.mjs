import {json,parse} from './grid.mjs';
import {teach} from './mechanisms.mjs';
import assert from 'node:assert/strict';
// Revised surfaces require fresh blind solves before replacing frozen signoffs.
const changes = [
'POSTCODE|cryptic|Which letters and numbers help letters find their way home?|Which letters and numbers help letters find their way home?||A postcode uses letters and numbers to direct a different kind of letter to an address.|Think of the last line of a British address.',
'GRIN|deletion|Smile when the daily grind comes to an early end|Smile|comes to an early end|grind-4|Cut the last letter from GRIND.',
'TEAPOT|charade|Brewing vessel for a drink and the poker winnings|Brewing vessel||TEA+POT|A hot drink followed by the money in the middle of a poker table.',
'SANDAL|charade|Footwear for the beach? Grit gets on Al|Footwear for the beach||SAND+AL|Put fine grains from the beach before AL.',
'RAINCOAT|charade|Shower protection from a downpour and a layer of paint|Shower protection||RAIN+COAT|Join wet weather to a single layer of paint.',
'CRANE|double|Bird doubling as a lifting machine?|Bird||lifting machine|Think of a long neck at a building site.',
'SPOT|hidden|Notice part of this pottery|Notice|part of|this pottery|Read across the gap between the two final words.',
'CURRENT|double|Present hazard for a swimmer?|Present||hazard for a swimmer|Think of what is happening now and what might carry you out to sea.',
'CEREAL|homophone|Breakfast sounds like a story that runs for weeks|Breakfast|sounds like|SERIAL|Say the word for a story published in instalments.',
'SPRAY|double|Fine mist on a small branch|Fine mist||a small branch|Think of a cloud of droplets and a sprig of flowers.',
'TRAIN|double|Coach pulling a string of carriages?|Coach||a string of carriages|Read coach as a verb, then think of a railway station.'
];
const approved=Object.values(json('signoffs.json')).flatMap(p=>p.snapshot.entries);
const edits=changes.map(line=>{
 const c=parse(line,'candidate');
 const old=approved.filter(e=>e.answer===c.answer);
 assert.equal(old.length,1);assert.equal(c.device,old[0].device);
 return {...old[0],clue:c.clue,guide:teach(c)};
});
console.log(JSON.stringify({status:'pending fresh blind solves',edits},null,2));
