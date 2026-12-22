"use strict";
const paths={
 home:"M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z",
 calendar:"M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 14h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2",
 areas:"M3 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM3 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM14 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2Z",
 chart:"M4 20v-6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6ZM10 20V9a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v11ZM16 20V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v15Z",
 plus:"M12 5v14M5 12h14",close:"M6 6l12 12M6 18 18 6",down:"m6 9 6 6 6-6",right:"m9 6 6 6-6 6",left:"m15 6-6 6 6 6",arrow:"M4 12h16m-7-7 7 7-7 7",
 check:"m5 12 4.5 4.5L19 7",pause:"M8 5v14M16 5v14",play:"M6 4.8Q6 3 8 4l12 7q1.5 1 0 2L8 20Q6 21 6 19Z",
 clock:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2",
 bell:"M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 2 4 0",
 sliders:"M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
 gear:"M10 3h4l.6 2.3 2 .9L19 5l2 3.5-1.8 1.8v3.4l1.8 1.8-2 3.5-2.4-1.2-2 .9L14 21h-4l-.6-2.3-2-.9L5 19l-2-3.5 1.8-1.8v-3.4L3 8.5 5 5l2.4 1.2 2-.9ZM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0Z",
 edit:"M4 16 16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1ZM14 6l4 4",
 repeat:"M3 11V9q0-3 3-3h14l-3-3m0 6 3-3M21 13v2q0 3-3 3H4l3 3m0-6-3 3",
 journal:"M4 5q0-2 2-2h13v18H6a2 2 0 0 1-2-2ZM4 19q0-2 2-2h13M8 7h7m-7 4h4",
 steps:"M3 6l2 2 3-4m4 2h9M3 13l2 2 3-4m4 2h9M4 20h2m6 0h9",
 skip:"M5 5v14l10-7ZM19 5v14",
 leaf:"M20 3Q19 6 12 6C1 6 2 19 11 19Q22 19 20 3ZM3 21l12-11",
 more:"M5 12h.1M12 12h.1M19 12h.1",search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6"
};
function icon(name,size=22){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" stroke="currentColor" fill="${name==="play"?"currentColor":"none"}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==="more"?3.6:name==="check"?2.6:1.9}"><path d="${paths[name]}"/></svg>`;
}
const art={
 leaf:["#def1d6","#86c943","#429258",[
 ".........xxx",".......xxllx","..xx..xlhlsx",".xllxxlllsx.",".xhlssxssx..","..xlssxxx...","...xxxsx....",".....xsx....",".....xsx....","...xxxxxxx..","..xllllsssx.","...xxxxxxx.."]],
 drop:["#e1f2fa","#67c6f4","#378ed8",[
 ".....xx.....","....xllx....","....xllx....","...xlhllx...","..xlhhlllx..","..xlhlllsx..",".xlhhlllssx.",".xlhllllssx.",".xlllllsssx.","..xllssssx..","...xssssx...","....xxxx...."]],
 house:["#ffebd6","#fa9658","#cc633e",[
 ".....xx..xx.","....xllxxsx.","...xlhllxsx.","..xlhllllxx.",".xllxxxxllx.","xllxhhhhxllx","xsxhhhhhhsxx",".xxhhxxhhx..","..xhxllxhx..","..xhxslxhx..","..xhxssxhx..","..xxxxxxxx.."]],
 book:["#ece6fb","#ab98ef","#826acb",[
 ".........x..",".xxxxxxxxxx.","xlllllllssx.","xlhhhhhllsx.","xlllllllssx.","xlhhllllssx.","xlllllllssx.","xsllllllssx.","xxxxxxxxxx..","xhhhhhhhhx..","xhhhhhhhhhx.",".xxxxxxxxxx."]],
 heart:["#ffe4e9","#ff879d","#de536c",[
 "............","..xxx..xxx..",".xlllx xlllx.".replace(" ",""),"xlhhlllllllx","xlhlllllllsx","xllllllllssx",".xllllllssx.","..xllllssx..","...xllssx...","....xssx....",".....xx.....","............"]],
 case:["#f6e8d6","#ca9561","#9d6241",[
 "....xxxx....","...xhhhhx...","...xxxxxx...",".xxxxxxxxxx.","xllllllllllx","xllxxxxxxllx","xxxllhlllxxx","xssxxhhxxssx","xslllxxlllsx","xsllllllllsx",".xxxxxxxxxx.","............"]],
 star:["#fff2c8","#ffcc43","#ef9528",[
 ".....xx.....","....xllx....","....xhlx....","..xxlhllxx..","xxlhhlllllxx","xlllllllslsx",".xsllllllsx.","..xlllllsx..","..xllllssx..",".xllsxxlssx.",".xsxx..xxsx.",".xx......xx."]],
 cup:["#f6e5d2","#f1a365","#b55939",[
 "...x...x....","..x...x.....","...x...x....","............","xxxxxxxxxx..","xhhhhhhhhxxx","xlhlllllsxhx","xlhlllllsxhx","xllllllssxx.",".xssssssx...","..xxxxxx....",".xxxxxxxxx.."]],
 moon:["#e8e5fc","#ffd673","#ef993a",[
 ".....xxx....","...xxllx....","..xlhhx.....",".xlhllx.....",".xlhllx.....","xlllllsx....","xlllllssxx.x","xsllllllhsxx",".xsllllllsx.",".xxssllssx..","...xssssx...","....xxxx...."]],
 apple:["#fce5dc","#ff7261","#db4945",[
 ".....x..xx..",".....xxxllx.","......xxx...",".xxxxx.xxxx.","xlhlllxslllx","xhhlllllllsx","xllllll llssx".replace(" ",""),"xllllllllssx",".xllllllssx.",".xllllllssx.","..xssxxssx..","...xx..xx..."]],
 sun:["#fff1cc","#ffcf4d","#f79931",[
 ".....xx.....",".x........x.","...xxxxxx...","..xlhhllsx..","..xlhlllsx..","x.xlllllsx.x","x.xllllssx.x","..xlllsssx..","..xlsssssx..","...xxxxxx...",".x........x.",".....xx....."]],
 cat:["#e5e6f6","#46425e","#252539",[
 ".x........x.",".xx......xx.",".xlxxxxxxlx.",".xllllllllx.",".xllllllllx.",".xlwllllwlx.",".xlwllllwlx.",".xsllllllsx.","..xssssssx..","..xrrrrrrxx.","..xssssssxrx","..xxxxxxxx.."]]
};
function sprite(name,size=30){
 const [bg,l,s,rows]=art[name]||art.leaf;
 const palette={x:"#34323b",l,s,h:"#fffbe8",r:"#f15c37",w:"#ffdc79"};
 let pixels="";
 rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(palette[c])pixels+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[c]}"/>`;}));
 return `<svg class="pixel" aria-hidden="true" width="${size}" height="${size}" shape-rendering="crispEdges" viewBox="0 0 12 12">${pixels}</svg>`;
}
function badge(name){return `<span class="badge" style="--tint:${art[name]?.[0]}">${sprite(name,26)}</span>`}

