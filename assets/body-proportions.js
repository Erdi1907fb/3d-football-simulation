/* V260 realistic athlete proportions (one place for every rig that uses the shared actor skeleton).
 * The legacy rig had ~25% short legs (hip at 0.40 of the height instead of ~0.50) and short arms. The legs (thigh,
 * shin) and arms (upper arm, forearm) are lengthened here, the upper body is lifted by the extra leg length, and the
 * whole body is scaled back uniformly so every player keeps exactly his real height (head ~13% of the height,
 * shoulders/hips narrower as in real anthropometry). Animation code keeps authoring in legacy units: an absolute
 * waist height goes through waist(), a crouch/drop distance through drop(). */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90Proportions=f();})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 /* V441 measured against adult anthropometry (Drillis-Contini, Winter): the hip joint sat at 0.468 of the height (real ~0.51),
    the shoulder joints were 48 cm apart (real 37-39), the upper arm was 23 cm (real ~30) and the neck 5 cm too long. That
    wide, short-legged figure was the main reason the players looked like caricatures. Heads keep their height above the
    grass, so headers, jumps and eye lines are unchanged. */
 const LEG=1.50,ARM_UPPER=.35/.22,ARM_LOWER=.315/.26,HIP=.77,KNEE=.40,ANKLE=.05,SHOULDER=1.43,ELBOW=1.21,WRIST=.95,TOP=1.914,PIVOT=.20/* waist height whose legs would have zero length: hip .15 below the waist + ankle .05 */;
 const NECK=.055/* head and upper neck come down */,SHOULDER_X=.212,CLAVICLE_X=.085,SHOULDER_IN=.27-SHOULDER_X,HEAD_Y=.81-NECK;
 const LIFT=(HIP-ANKLE)*(LEG-1),SCALE=TOP/(TOP+LIFT-NECK),SEG=(HIP-ANKLE)*LEG/2,THIGH_K=SEG/(HIP-KNEE),SHIN_K=SEG/(KNEE-ANKLE)/* equal thigh and shank (Drillis-Contini: knee midway between hip and ankle) */;
 const waist=y=>y>PIVOT?PIVOT+(y-PIVOT)*LEG:y,drop=d=>d*LEG,ramp=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
 /* Bind-pose remap of the shared full-body mesh: leg bones stretch between ankle and hip, arm bones between shoulder
    and wrist, everything else (pelvis up, head) is lifted rigidly. Returns [dy, dDy/dy] for a vertex bound to `bone`. */
 function boneShift(bone,y){
  if(/^(thigh|calf|foot|ball)_/.test(bone)){if(y<=ANKLE)return[0,1];if(y>=HIP)return[LIFT,1];if(y<=KNEE)return[(y-ANKLE)*(SHIN_K-1),SHIN_K];return[(KNEE-ANKLE)*(SHIN_K-1)+(y-KNEE)*(THIGH_K-1),THIGH_K];}
  if(/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)_/.test(bone)){if(y>=SHOULDER)return[LIFT,1];if(y>=ELBOW)return[LIFT-(SHOULDER-y)*(ARM_UPPER-1),ARM_UPPER];const yy=Math.max(y,WRIST);return[LIFT-(SHOULDER-ELBOW)*(ARM_UPPER-1)-(ELBOW-yy)*(ARM_LOWER-1),y>=WRIST?ARM_LOWER:1];}
  if(bone==='head')return[LIFT-NECK,1];
  if(bone==='neck_01')return[LIFT-NECK*ramp(1.55,1.70,y),1-NECK/.15*.6];
  return[LIFT,1];
 }
 /* Sideways part of the same remap: the arms move in rigidly with the narrower shoulder girdle, the upper torso narrows
    towards them while the neck, the collar and the waist keep their place. x is signed (left arm = +x). */
 function boneShiftX(bone,x,y){const s=Math.sign(x);
  if(/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)_/.test(bone))return(bone.endsWith('_l')?-1:1)*SHOULDER_IN;
  if(/^clavicle_|^spine_|^neck/.test(bone))return-s*SHOULDER_IN*ramp(.075,.25,Math.abs(x))*ramp(1.00,1.30,y);
  return 0;
 }
 /* V441 step length (metres) at a given pace, one law for the engine's step count and the drawn feet. Measured people: 0.68 m walking at
    1.3 m/s (1.9 steps a second), about 1 m jogging, 1.6 m at 5 m/s (3.1 a second), 2 m in a sprint. The old straight line gave runners 15 % too
    many steps (tripping look) and slow walkers 0.6 m strides. Shorter, quicker steps while accelerating or braking. */
 const STEP=[[0,.34],[.4,.42],[.8,.55],[1.3,.685],[1.8,.80],[2.6,.98],[3.5,1.21],[4.2,1.40],[5,1.61],[6,1.81],[7,1.96],[8,2.06],[9.5,2.14]];
 function stride(v,acc=0){v=Math.max(0,Math.min(9.5,v||0));let i=1;while(STEP[i][0]<v)i++;const a=STEP[i-1],b=STEP[i];return(a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0]))*(1-.18*Math.min(1,Math.abs(acc||0)/4)*Math.min(1,v/1.5));}
 return Object.freeze({stride,LEG,ARM_UPPER,ARM_LOWER,LIFT,SCALE,TOP,NECK,THIGH:SEG,SHIN:SEG,UPPER_ARM:.35,FOREARM:.315,HAND:.315,SHOULDER_X,CLAVICLE_X,SHOULDER_IN,HEAD_Y,REST_WAIST:waist(.92),waist,drop,boneShift,boneShiftX});
});
