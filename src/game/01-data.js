const WEAP={
 wood_spear:{n:'Wooden Spear',k:'spear',dmg:7,reach:2.7,spd:1,tier:0,c:0x8a5a2b,t:0xa07a50},
 flame_torch:{n:'Flame Torch',k:'torch',dmg:8,reach:2.0,spd:1.15,tier:0,c:0x5a3a1e,t:0x2a2018,fire:1},
 iron_spear:{n:'Iron Spear',k:'spear',dmg:11,reach:2.8,spd:1,tier:1,c:0x6b4a2a,t:0xb8bcc4},
 rusty_sword:{n:'Rusty Sword',k:'sword',dmg:10,reach:2.1,spd:1.25,tier:1,c:0x4a3020,t:0x9a6a4a},
 goblin_cleaver:{n:'Goblin Cleaver',k:'axe',dmg:14,reach:2.0,spd:.95,tier:2,c:0x3a2a1a,t:0x8a8f88},
 elven_glaive:{n:'Elven Glaive',k:'glaive',dmg:17,reach:3.0,spd:1,tier:3,c:0xd8c8a0,t:0xcfe8ff},
 orc_waraxe:{n:'Orcish War-Axe',k:'axe',dmg:22,reach:2.2,spd:.82,tier:4,c:0x2a1d12,t:0x6d6f70},
 moonsteel_spear:{n:'Moonsteel Spear',k:'spear',dmg:26,reach:3.0,spd:1.05,tier:5,c:0x3b3550,t:0xd6e6ff},
 runeblade:{n:'Runeblade',k:'sword',dmg:30,reach:2.4,spd:1.2,tier:6,c:0x1a1a2a,t:0x8ad8ff},
 dragonbone_halberd:{n:'Dragonbone Halberd',k:'glaive',dmg:40,reach:3.2,spd:.88,tier:7,c:0xe8dcc0,t:0xffd27a}
};
const GEAR={
 leather_cap:{n:'Leather Cap',s:'head',ar:2,tier:0},
 worn_boots:{n:'Worn Boots',s:'feet',ar:1,tier:0,c:0x3a2616},
 padded_tunic:{n:'Padded Tunic',s:'body',ar:3,tier:0,c:0x7a5a3a},
 elven_hood:{n:'Elven Hood',s:'head',ar:3,spd:.04,tier:1},
 leather_boots:{n:'Leather Boots',s:'feet',ar:2,spd:.05,tier:1,c:0x6a4424},
 ranger_jerkin:{n:'Ranger Jerkin',s:'body',ar:5,tier:2,c:0x3d5a2a},
 iron_helm:{n:'Iron Helm',s:'head',ar:5,tier:3},
 chainmail:{n:'Chainmail Shirt',s:'body',ar:8,tier:3,c:0x8a8f96},
 swift_boots:{n:'Boots of Swiftness',s:'feet',ar:3,spd:.12,tier:4,c:0x2a4a6a},
 moonweave_robe:{n:'Moonweave Robe',s:'body',ar:11,hp:25,tier:5,c:0x3a3f7a},
 warden_helm:{n:'Warden Helm',s:'head',ar:8,tier:6},
 dragonscale:{n:'Dragonscale Mail',s:'body',ar:15,hp:40,tier:7,c:0x7a2a22}
};
const ATT={
 thrust:{n:'Spear Thrust',lv:1,mult:1,arc:.6,reach:1,cd:.55,dur:.42,hits:[.16],anim:'thrust',desc:'A swift and true thrust at a single foe.'},
 sweep:{n:'Crescent Sweep',lv:2,mult:.85,arc:1.5,reach:.95,cd:1.1,dur:.55,hits:[.25],multi:1,anim:'sweep',desc:'A great sweeping arc that smiteth every foe before thee.'},
 twin:{n:'Twin Fang',lv:3,mult:.8,arc:.6,reach:1,cd:1.3,dur:.6,hits:[.15,.38],anim:'twin',desc:'Two swift blows struck in but one breath.'},
 lunge:{n:"Hunter's Lunge",lv:4,mult:1.9,arc:.7,reach:1.1,cd:2.6,dur:.5,hits:[.24],dash:1,anim:'thrust',desc:'Rush forth behind a mighty thrust that doth stagger thy foe.'},
 whirl:{n:'Whirlwind',lv:6,mult:1.35,arc:PI,reach:1,cd:4,dur:.7,hits:[.3,.55],multi:1,anim:'spin',desc:'Whirl about and smite all that surround thee, twice over.'},
 sky:{n:'Skybreaker',lv:8,mult:2.6,arc:PI,rad:3.8,cd:7,dur:.85,hits:[.62],multi:1,anim:'sky',leap:1,desc:'Leap on high and come crashing down upon every foe nigh.'}
};
const ATT_ORDER=['thrust','sweep','twin','lunge','whirl','sky'];
const STANCE={
 balanced:{n:'Balanced stance',lv:1,deal:1,take:1,spd:1,desc:'Neither strength nor weakness hath it.'},
 guarded:{n:'Guarded stance',lv:1,deal:.8,take:.65,spd:.85,desc:'Suffer 35% less harm, yet deal 20% less and tread more slowly.'},
 aggressive:{n:'Aggressive stance',lv:3,deal:1.3,take:1.25,spd:1,desc:'Deal 30% more harm, but suffer 25% more in turn.'},
 evasive:{n:'Evasive stance',lv:5,deal:.9,take:1,spd:1.1,dodge:.25,desc:'One chance in four to dodge a blow; thou movest swifter but strikest softer.'}
};
const TECH={
 parry:{n:'Parry',lv:2,cd:5,key:'Q',desc:'For one heartbeat the next blow is turned aside, and thine attacker doth stagger.'},
 mend:{n:'Elven Mend',lv:4,cd:40,key:'E',desc:'Hum an olden song and be healed of 40 wounds o’er 5 seconds.'},
 iron:{n:'Iron Skin',lv:6,cd:25,key:'R',desc:'Suffer 60% less harm for 8 seconds.'}
};
const LV=[
 {n:'The Mossy Cellars',w:6,h:5,dark:0,gob:3,orc:0,pz:1,sec:2,pal:[118,92,64],moss:1,boss:{n:'Grubnak the Goblin Boss',k:'goblin',sc:1.9,hp:110,dmg:8}},
 {n:'The Molten Halls',w:7,h:6,dark:0,gob:4,orc:1,pz:1,sec:2,pal:[66,58,56],moss:0,boss:{n:'Skarr the Orc Brute',k:'orc',sc:1.4,hp:190,dmg:12}},
 {n:'The Blackened Keep',w:8,h:7,dark:1,stairs:1,gob:4,orc:2,pz:2,sec:2,pal:[92,70,52],moss:0,boss:{n:'Vilgrak the Shadow Goblin',k:'goblin',sc:2.1,hp:260,dmg:14,charge:1}},
 {n:'The Orcbone Warrens',w:9,h:7,dark:0,gob:4,orc:3,pz:2,sec:3,pal:[118,92,64],moss:.12,boss:{n:'Gorza Ironjaw',k:'orc',sc:1.65,hp:360,dmg:17,charge:1}},
 {n:'The Lightless Depths',w:10,h:8,dark:1,gob:5,orc:3,pz:2,sec:3,pal:[54,62,86],moss:.35,boss:{n:'Mother Grath, Goblin Witch',k:'goblin',sc:2.2,hp:420,dmg:19,summon:1}},
 {n:'The Iron Catacombs',w:11,h:9,dark:0,gob:5,orc:5,pz:3,sec:3,pal:[92,92,98],moss:0,boss:{n:'Ulgoth the Iron Warlord',k:'orc',sc:1.75,hp:560,dmg:23,charge:1}},
 {n:'The Shadow Labyrinth',w:12,h:10,dark:1,gob:6,orc:5,pz:3,sec:4,pal:[56,46,72],moss:0,boss:{n:'Krell the Twin-Faced',k:'orc',sc:1.75,hp:700,dmg:26,charge:1,summon:1}},
 {n:'The Throne of Deception',w:13,h:11,dark:1,gob:6,orc:7,pz:3,sec:4,pal:[150,104,64],moss:0,boss:{n:'King Morvak the Deceiver',k:'orc',sc:1.85,hp:950,dmg:31,charge:1,summon:1}}
];
function levelDef(i){
 if(i<LV.length)return LV[i];
 const d=i-LV.length+1;
 return {n:'The Endless Depths '+ROM[Math.min(d-1,19)],w:Math.min(15,13+(d>>1)),h:Math.min(13,11+(d>>1)),dark:d%2,stairs:d%3===1?1:0,gob:6+d,orc:7+d,pz:3,sec:4,pal:[[90,84,96],[96,80,70],[72,86,80]][d%3],moss:.3,boss:{n:'Abyssal Warlord '+ROM[Math.min(d-1,19)],k:'orc',sc:1.9,hp:950+d*240,dmg:31+d*4,charge:1,summon:1}};
}
const RIDDLES=[
 ['The more of me thou takest, the more thou leavest behind. What am I?',['Footsteps','Shadows','Coins']],
 ['What hath a neck but no head, and weareth a cork for a hat?',['A bottle','A lute','A candle']],
 ['Ever hungry am I, and ever must I be fed. The finger I lick shall soon turn red.',['Fire','A wolf','Rust']],
 ['What hath many teeth, yet cannot bite?',['A comb','A saw blade','A dragon skull']],
 ['What hath one eye, yet cannot see?',['A needle','A cyclops','A keyhole']],
 ['What runneth but never walketh, hath a mouth but never talketh, hath a bed but never sleepeth?',['A river','A hound','A cart']],
 ['What is so frail that but speaking its name doth break it?',['Silence','Glass','A promise']],
 ['Cities have I, yet no houses; forests, yet no trees; and water, yet no fish.',['A map','A dream','A tapestry']],
 ['What belongeth to thee, yet others use it far more than thou dost?',['Thy name','Thy sword','Thy coin']],
 ['He who maketh it wanteth it not. He who buyeth it needeth it not. He who useth it never seeth it.',['A coffin','A crown','A ring']],
 ['What hath a head and a tail, yet no body?',['A coin','A snake','A comet']],
 ['What groweth wetter the more it drieth?',['A towel','The sea','A sponge']],
 ['What goeth up yet never cometh down?',['Thine age','Smoke','A lark']],
 ['Feed me and I grow; give me water and I perish.',['Fire','A seed','A beast']],
 ['What canst thou catch, yet never throw?',['A cold','A ball','A fish']],
 ['The more there be of me, the less thou seest.',['Darkness','Fog','Gold']]
];
const RUNES=['M14 6V34M14 14L28 6M14 22L28 14','M12 34V6L28 16V34','M14 6V34M14 12L26 20L14 28','M20 6V34M10 14L30 26M10 26L30 14','M20 4L8 20L20 36L32 20Z','M10 6L30 34M30 6L10 34M20 6V34'];
const GEMC={red:0xd02020,green:0x30c040,blue:0x3a6aff},GEMP={red:'blood',green:'the forest',blue:'the sky'};
const RELICS={sun:{n:'Sun Disc',c:0xffc23a,w:'the sun'},moon:{n:'Moon Crescent',c:0xcfe0ff,w:'the moon'},star:{n:'Star Shard',c:0x8af0ff,w:'the star'},ember:{n:'Ember Heart',c:0xff5a24,w:'the ember'}};
const ORD=['First','Then','Next'];
const PZN=[2,3,3,4,4,5,5,6];
const MOSAICS=[
 {n:'The Elven Tree',s:'<rect width="300" height="200" fill="#1d3b5a"/><circle cx="55" cy="45" r="26" fill="#ffd25a"/><path d="M240 28a24 24 0 1 0 20 38a19 19 0 1 1-20-38z" fill="#e8eefc"/><circle cx="200" cy="30" r="3" fill="#fff"/><circle cx="275" cy="95" r="2.5" fill="#fff"/><circle cx="110" cy="20" r="2.5" fill="#fff"/><rect y="150" width="300" height="50" fill="#3f7a2e"/><path d="M0 150Q75 132 150 150T300 150V162H0z" fill="#5aa23c"/><rect x="137" y="95" width="26" height="72" fill="#6a4424"/><circle cx="150" cy="82" r="44" fill="#2f7a3a"/><circle cx="116" cy="100" r="28" fill="#3d8f45"/><circle cx="184" cy="100" r="28" fill="#3d8f45"/><circle cx="150" cy="55" r="27" fill="#4ea852"/><circle cx="134" cy="76" r="6" fill="#d8303a"/><circle cx="171" cy="93" r="6" fill="#d8303a"/><circle cx="161" cy="60" r="6" fill="#d8303a"/><path d="M22 190l14-26 14 26z" fill="#244f1a"/><rect x="259" y="172" width="9" height="16" fill="#efe6d0"/><path d="M247 175a16 12 0 0 1 33 0z" fill="#d8303a"/><circle cx="257" cy="168" r="2.5" fill="#fff"/><circle cx="268" cy="166" r="2" fill="#fff"/>'},
 {n:'Dusk over the Peaks',s:'<rect width="300" height="200" fill="#f08a4a"/><rect width="300" height="95" fill="#c8507a"/><rect width="300" height="45" fill="#6a3a8a"/><circle cx="212" cy="112" r="40" fill="#ffd86a"/><path d="M0 200V120L60 58L112 130L170 68L240 140L300 92V200z" fill="#4a2a5a"/><path d="M60 58L76 78L62 73L46 80z" fill="#f4e8ff"/><path d="M170 68L186 88L170 83L155 90z" fill="#f4e8ff"/><path d="M0 200V160L80 132L150 172L230 142L300 166V200z" fill="#24142f"/><path d="M36 30q8-8 16 0q8-8 16 0M100 52q6-6 12 0q6-6 12 0M250 26q7-7 14 0q7-7 14 0" stroke="#2a1a3a" stroke-width="3.5" fill="none"/>'},
 {n:'The Royal Crest',s:'<rect width="300" height="200" fill="#5a1a1a"/><rect x="5" y="5" width="290" height="190" fill="none" stroke="#d8a840" stroke-width="8"/><circle cx="38" cy="38" r="14" fill="#d8a840"/><circle cx="262" cy="38" r="14" fill="#d8a840"/><circle cx="38" cy="162" r="14" fill="#d8a840"/><circle cx="262" cy="162" r="14" fill="#d8a840"/><path d="M150 34L228 52V108Q228 160 150 186Q72 160 72 108V52z" fill="#1d3a6a" stroke="#d8a840" stroke-width="6"/><path d="M150 52V164" stroke="#e8eef5" stroke-width="11"/><path d="M118 76H182" stroke="#d8a840" stroke-width="10"/><circle cx="150" cy="170" r="8" fill="#d8a840"/><path d="M116 26L128 6L141 20L150 2L159 20L172 6L184 26z" fill="#ffd25a"/><path d="M96 118l-26 34M204 118l26 34" stroke="#6dbb4f" stroke-width="9" stroke-linecap="round"/>'}];

