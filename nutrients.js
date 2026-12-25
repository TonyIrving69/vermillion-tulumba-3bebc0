// Näringsämnen. Ordningen är densamma som i datafilernas värdelistor – lägg nya sist.
// ref: [kvinna, man] dagligt rekommenderat intag 25–50 år, NNR 2023. max/min räknas i app.js.
const NUT=[
['kcal','Energi','kcal','e'],['prot','Protein','g','m'],['carb','Kolhydrater','g','m'],['fat','Fett','g','m'],
['sat','Mättat fett','g','f',null,3],['mono','Enkelomättat fett','g','f',null,3],['poly','Fleromättat fett','g','f',null,3],
['sug','Sockerarter','g','k',null,2],['add','Tillsatt socker','g','k',null,2],['fib','Fiber','g','k',null,2],
['salt','Salt','g','o'],['chol','Kolesterol','mg','f'],['alc','Alkohol','g','o'],['o3','Omega-3 (ALA+EPA+DHA)','g','f',null,3],
['A','Vitamin A','µg','v',[700,800]],['D','Vitamin D','µg','v',[10,10]],['E','Vitamin E','mg','v',[10,11]],['K','Vitamin K','µg','v',[65,75]],
['C','Vitamin C','mg','v',[95,110]],['B1','Tiamin (B1)','mg','v',[.9,1.1]],['B2','Riboflavin (B2)','mg','v',[1.6,1.6]],['B3','Niacin (B3)','mg','v',[14,18]],
['B6','Vitamin B6','mg','v',[1.6,1.8]],['B9','Folat (B9)','µg','v',[330,330]],['B12','Vitamin B12','µg','v',[4,4]],
['Ca','Kalcium','mg','n',[950,950]],['P','Fosfor','mg','n',[520,520]],['Ka','Kalium','mg','n',[3500,3500]],['Mg','Magnesium','mg','n',[300,350]],
['Fe','Järn','mg','n',[15,9]],['Zn','Zink','mg','n',[9.7,12.7]],['I','Jod','µg','n',[150,150]],['Se','Selen','µg','n',[75,90]],
['o6','Omega-6','g','f'],['ALA','Omega-3 ALA','g','f'],['EPA','Omega-3 EPA','g','f'],['DHA','Omega-3 DHA','g','f'],['sol','Lösliga fibrer','g','k'],['ins','Olösliga fibrer','g','k'],
['his','Histidin','g','a'],['ile','Isoleucin','g','a'],['leu','Leucin','g','a'],['lys','Lysin','g','a'],['mec','Metionin + cystein','g','a'],['pht','Fenylalanin + tyrosin','g','a'],['thr','Treonin','g','a'],['trp','Tryptofan','g','a'],['val','Valin','g','a'],
['arg','Arginin','g','b'],['ala','Alanin','g','b'],['asp','Asparaginsyra','g','b'],['glu','Glutaminsyra','g','b'],['gly','Glycin','g','b'],['pro','Prolin','g','b'],['ser','Serin','g','b']
].map(([k,name,u,grp,ref],i)=>({k,name,u,grp,ref,i}));
// Essentiella aminosyror: vuxnas behov, mg per kg kroppsvikt och dag (WHO/FAO/UNU 2007)
const AAREQ={his:10,ile:20,leu:39,lys:30,mec:15,pht:25,thr:15,trp:4,val:26};
const AA0=39;   // aminosyrorna räknas i app.js: protein × profil (aminosyror.json, mg per g protein)
const IX=Object.fromEntries(NUT.map(n=>[n.k,n.i]));
// NNR 2023 (RI/AI) där andra åldrar än 25–50 avviker: {ämne: {från ålder: [kvinna, man]}}
const REFAGE={A:{0:[650,750],18:[700,800],71:[650,750]},D:{0:[10,10],71:[20,20]},E:{0:[11,12],18:[10,11],51:[9,11]},K:{0:[60,65],18:[65,75],51:[60,70]},
C:{0:[90,105],18:[95,110]},B1:{0:[1,1.2],18:[.9,1.2],25:[.9,1.1],71:[.8,1]},B3:{0:[16,18],18:[14,18],51:[13,17],71:[12,15]},B6:{0:[1.5,1.8],18:[1.6,1.8],71:[1.6,1.7]},
B9:{0:[310,320],18:[330,330]},Ca:{0:[1150,1150],18:[1000,1000],25:[950,950]},P:{0:[640,640],18:[550,550],25:[520,520]},Ka:{0:[2850,3400],18:[3500,3500]},
Mg:{0:[250,300],18:[300,350]},Fe:{0:[15,11],18:[15,9],51:[8,9],71:[7,9]},Zn:{0:[12.2,14],18:[9.7,12.7],51:[9.5,12.4],71:[9.3,12.1]},I:{0:[120,140],18:[150,150]},Se:{0:[70,85],18:[75,90],71:[75,85]}};
const refFor=(n,age)=>{const b=age&&REFAGE[n.k];if(!b)return n.ref;return b[Math.max(...Object.keys(b).map(Number).filter(a=>a<=age))]};
if(typeof module!=='undefined')module.exports={NUT,IX};
