// Defines the harbour, grounds, clock, and shared balancing constants.
export const PALETTE = { ink:'#0b1520', paper:'#eadbb7', brass:'#c79855', danger:'#dd6558', foam:'#c5e2dc' };
export const GROUNDS = ['Gullwater Shallows','The Kelp Steps','Wreck of the Moth','The Black Channel',"Widow's Reef",'The Storm Gate'].map((name,i)=>({id:i+1,number:['I','II','III','IV','V','VI'][i],name,depth:[i*8,20+i*15],palette:{sky:['#a2bdbe','#8aa6ac','#738d9d','#596d83','#525f78','#343d56'][i],water:['#427d7a','#316d6c','#285465','#263e58','#29354e','#202c43'][i]},unlockContract:i? 'Complete contract '+(i*2):'Open harbour waters',travelMinutes:5+i*7}));
export const CONFIG = {title:'SALTLEDGER',width:1280,height:720,dayStart:360,dayEnd:1200,stormFrontMinute:900,stormMinute:1050,debtTarget:4200,minutesPerSecond:2,schoolSize:14,hookWindow:1.3,castSpeed:130,sinkSpeed:2.4,reelSpeed:7,holdCapacity:30,saveKey:'saltledger-v1'};
export const getGround = id => GROUNDS.find(g=>g.id===id);
export default CONFIG;
