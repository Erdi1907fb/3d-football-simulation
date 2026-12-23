'use strict';
// Exercise the actual arm IK and both substitution actors, not just their paths.
const scene=require('../assets/scene'), match=require('../assets/match');
const world=scene.create({teams:match.teams,compact:true,quality:'low'});
try {
 for(const team of [0,1]){
  for(const age of [0,1.05,1.06,1.28,1.55,1.56,4.2]){
   const state=match.sample(2);
   state.substitution={age,team,duration:4.2,out:{number:3,id:'out'},incoming:{number:4,id:'in'}};
   world.update(state,9/16,'auto');
  }
 }
 console.log('14 substitution frames OK');
}finally{world.dispose();}
