function dailyChoice(days,today,preference,unlocked) {
  const tier = preference==='hard' && unlocked && days[today]?.hard ? 'hard' : 'standard';
  const key = Object.keys(days).filter(d=>d<=today && days[d]?.[tier]).sort().at(-1);
  return key ? {key,id:days[key][tier],tier,stale:key!==today,hasHard:!!days[today]?.hard} : null;
}
if(typeof module!=='undefined')module.exports={dailyChoice};
