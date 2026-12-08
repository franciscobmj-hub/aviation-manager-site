/* Garmin G3000 PRIME for the Pilatus PC-12 PRO, Pilot's Guide, Fig. 4-2.
   Screen-space cartography transcribed from the visible example. Geometry is
   local to this figure, not geographic navigation or obstacle data. */
globalThis.OlatheMapArt = (() => {
  'use strict';
  const source = Object.freeze({x:203,y:67,width:405,height:518,ownshipX:405,ownshipY:426});
  const origin = {x:source.ownshipX-source.x,y:source.ownshipY-source.y};
  const bounds = Object.freeze({left:-origin.x,top:-origin.y,width:source.width,height:source.height});
  const landmarks = Object.freeze([
    Object.freeze({name:'OLATH',x:161-origin.x,y:99-origin.y}),
    Object.freeze({name:'Olathe',x:133-origin.x,y:135-origin.y})
  ]);
  const landColors = ['#747c4b','#727443','#7a7c4d'];
  const fieldPaths = [
    'M0,0 204,0 208,24 208,30 194,42 182,47 174,64 178,90 196,103 204,116 204,120 194,130 176,128 170,131 164,148 160,152 150,154 146,163 146,177 140,185 145,190 152,184 164,191 162,204 168,212 168,248 156,266 160,277 168,280 168,286 144,280 130,267 126,262 126,253 132,238 120,224 116,224 108,239 108,255 104,260 82,260 64,269 64,280 69,284 103,286 112,300 110,306 100,316 88,320 78,334 76,346 57,346 50,338 44,340 34,352 34,377 29,382 18,374 0,373 0,307 14,306 18,309 20,313 12,323 12,335 19,338 30,323 32,301 46,266 28,247 23,234 10,232 0,239Z M224,0 270,0 272,21 266,27 264,37 260,42 252,39 252,18 241,14 231,20 222,11Z M342,0 404,0 404,127 398,131 404,136 398,145 398,150 404,154 404,175 388,174 380,164 378,153 372,148 368,148 354,160 346,190 352,201 348,208 352,222 352,237 350,240 336,238 334,242 344,249 344,276 360,296 356,306 350,305 348,292 336,279 330,261 326,243 330,229 330,224 320,219 320,198 300,200 300,247 294,257 294,274 286,288 288,303 280,313 284,326 277,332 272,318 274,266 262,249 276,240 276,222 268,206 272,206 283,216 289,216 286,193 292,182 318,178 326,164 326,154 320,148 290,149 298,137 298,128 292,115 290,98 299,90 302,100 314,108 316,119 322,124 333,126 342,116 340,98 343,94 360,94 364,89 362,78 375,74 386,58 386,48 375,28 370,28 356,42 328,40 328,32 336,28 340,19 338,10Z M210,115 217,114 225,122 235,122 238,126 224,136 212,126Z M153,118 148,124 141,120 136,122 149,134 158,126Z M126,192 105,202 104,206 108,208 115,204 130,208 138,200Z M16,401 43,418 52,412 56,402 65,408 78,410 98,421 96,428 83,422 78,432 80,441 92,447 89,450 70,454 62,440 43,436 36,438 42,445 36,455 36,487 43,492 61,486 73,486 76,496 70,518 0,517 0,409 9,408Z M400,432 404,432 404,440 389,444 388,437Z',
    'M212,66 228,66 234,78 213,72Z M382,190 387,190 392,196 404,197 404,214 380,210Z M126,192 134,198 130,208 112,202 114,196Z M238,221 244,220 248,225 242,236 236,235Z M224,238 236,242 234,265 231,268 223,268 220,264 218,247Z M336,239 348,241 346,248 347,258 342,256 344,249 334,242Z M170,286 179,290 194,286 200,307 211,314 218,312 226,302 232,304 234,330 228,338 228,348 236,354 240,364 230,378 228,385 236,392 236,409 240,421 240,457 248,476 252,472 254,454 268,441 270,418 284,409 286,398 296,396 300,392 302,368 292,358 305,334 318,348 323,348 328,340 339,342 340,352 346,358 356,354 356,346 360,342 371,348 383,342 404,342 404,348 398,351 396,361 404,364 404,389 376,396 360,407 356,420 358,426 368,432 363,438 350,448 337,444 327,446 316,453 316,458 328,474 364,474 376,466 391,470 397,464 404,464 404,515 394,510 376,508 371,518 367,518 364,512 359,518 132,518 130,479 134,459 153,454 162,444 201,444 204,441 204,400 196,393 196,378 184,376 177,382 168,366 159,372 136,372 120,360 110,362 104,359 124,336 124,307 128,300 136,304 136,325 129,346 144,350 172,340 198,339 180,310 176,308 169,316 164,314 172,306Z M200,348 190,354 193,358 210,356 207,350Z M108,371 112,372 110,382 94,380 96,372 104,374Z M92,388 98,393 100,401 112,408 110,412 102,410 97,418 92,412Z M94,428 103,430 110,428 112,433 106,438 96,438Z'
  ];
  const roads = [
    'M1 58 Q10 72 18 83 L20 126 25 264 170 265 211 265',
    'M21 151 L107 152 199 154 290 154 405 156',
    'M290 154 L291 143 405 143',
    'M141 -2 L129 14 110 35 Q98 51 98 64 L98 104 94 140 94 180 90 217 87 261 60 284 0 307',
    'M87 261 L126 241 144 247 167 252 173 262',
    'M126 266 L125 327 124 378 123 451 123 518',
    'M128 266 L128 344 127 406 127 454',
    'M127 355 L174 355 238 357 305 357 405 358',
    'M128 518 Q127 493 133 468 L148 412 166 346 178 297',
    'M326 -2 L302 33 285 55 279 72 268 111 260 147 251 181 235 235 Q228 245 216 257 L187 290 155 322 123 357 90 391 64 416 40 438 0 470',
    'M283 62 L253 99 229 126 209 148 193 169 Q178 199 175 230 L175 252 179 272'
  ];
  const mainBlueLine = 'M355 -1 Q306 28 257 64 Q215 97 186 137 Q154 182 132 237 Q109 295 103 358 Q97 411 103 466 Q106 493 115 519';
  const westBlueLine = 'M1 110 Q28 129 59 157 Q100 187 132 237';
  const towers = [[104,154],[267,121],[262,175],[170,283]];
  let vectors;
  function paths(){
    if(!vectors)vectors={
      land:fieldPaths.map(d=>new Path2D(d)),roads:roads.map(d=>new Path2D(d)),
      west:new Path2D(westBlueLine),
      north:new Path2D('M355 -1 Q306 28 257 64 Q215 97 186 137 Q154 182 132 237'),
      south:new Path2D('M132 237 Q109 295 103 358 Q97 411 103 466 Q106 493 115 519'),
      boundary:new Path2D(mainBlueLine),
      tower:new Path2D('M-4.9 8.6 L-.3 -2.3 4.7 8.6 M-3.4 6.2 L2.4 2.7 M3.6 6.3 L-2.4 2.6 M-3.6 7.7 L3.4 7.7 M-6.2 -1.8 L-3.3 -1.8 M-5.3 -6.7 L-2.8 -4.4 M0 -9.1 L0 -6.2 M5.3 -6.9 L3.1 -4.6 M6.5 -1.9 L3.7 -1.9'),
      fix:new Path2D('M0 -3.7 L4.6 2.5 -4.6 2.5Z'),
      city:new Path2D('M3.9 0 A3.9 3.9 0 1 1 -3.9 0 A3.9 3.9 0 1 1 3.9 0Z'),
      shield:new Path2D('M-7.3 -5.9 L-6.1 -6.3 Q-3.4 -5.4 0 -6.2 Q3.5 -5.2 6.3 -6.3 L7.2 -5.6 7.3 -1.3 Q6.9 3.8 0 7.2 Q-6.5 4.1 -7.2 -.8Z')
    };
    return vectors;
  }
  function line(ctx,path,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(path);
  }
  function text(ctx,str,x,y,font,fill,outline){
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;
    ctx.strokeStyle=outline;ctx.lineWidth=1.8;ctx.strokeText(str,x,y);
    ctx.fillStyle=fill;ctx.fillText(str,x,y);
  }
  function drawTowers(ctx,art,unit){
    for(const [x,y] of towers){
      ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
      ctx.lineCap='square';line(ctx,art.tower,'#684322',1.95);
      line(ctx,art.tower,'#8e402a',1.2);ctx.fillStyle='#85412a';ctx.beginPath();
      ctx.arc(0,-2.4,2.1,0,2*Math.PI);ctx.fill();ctx.restore();
    }
  }
  function drawMarkers(ctx,art,unit){
    ctx.save();ctx.translate(124.75,265.3);ctx.scale(unit,unit);
    ctx.fillStyle='#bdc3ba';ctx.strokeStyle='#555746';ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(-8.25,-4.7,16.5,9.4,1.7);ctx.fill();ctx.stroke();ctx.restore();
    ctx.save();ctx.translate(45,434);ctx.scale(unit,unit);
    ctx.fillStyle='#28548c';ctx.fill(art.shield);line(ctx,art.shield,'#67776c',.7);
    ctx.beginPath();ctx.moveTo(-6.3,-4);ctx.quadraticCurveTo(0,-3.2,6.3,-4);
    ctx.strokeStyle='#b4c3c2';ctx.lineWidth=1.5;ctx.stroke();
    text(ctx,'35',0,.9,'bold 7px Arial,sans-serif','#adc8db','#395484');ctx.restore();
    for(const [x,y] of [[161,99],[185.5,88.6]]){
      ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);ctx.fillStyle='#a2c8ad';ctx.fill(art.fix);line(ctx,art.fix,'#435345',1.35);
      if(x===161)text(ctx,'OLATH',0,-9.5,'bold 9px "Arial Narrow",Arial,sans-serif','#e1dfc3','#5a5e49');
      ctx.restore();
    }
    ctx.save();ctx.translate(133,135);ctx.scale(unit,unit);ctx.fillStyle='#829785';ctx.fill(art.city);
    line(ctx,art.city,'#48564b',1.25);
    text(ctx,'Olathe',17.7,-8.8,'bold 10px "Arial Narrow",Arial,sans-serif','#a9c8a3','#596d4a');
    ctx.restore();
  }
  function paint(ctx,magnification=1){
    const art=paths(),unit=Number.isFinite(magnification)&&magnification>0?1/magnification:1;
    ctx.save();ctx.translate(-origin.x,-origin.y);ctx.beginPath();
    ctx.rect(0,0,bounds.width,bounds.height);ctx.clip();
    ctx.fillStyle=landColors[0];ctx.fillRect(0,0,bounds.width,bounds.height);
    art.land.forEach((path,i)=>{ctx.fillStyle=landColors[i+1];ctx.fill(path,'evenodd');});
    ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
    for(const path of art.roads)line(ctx,path,'#686d4e',.85*unit);
    drawMarkers(ctx,art,unit);
    line(ctx,art.boundary,'rgba(94,124,116,.38)',3*unit);
    line(ctx,art.south,'#54849a',3.7*unit);
    ctx.lineCap='butt';ctx.setLineDash([3.3*unit,3.8*unit]);
    line(ctx,art.west,'#608b95',3.45*unit);line(ctx,art.north,'#608b95',3.45*unit);
    ctx.setLineDash([]);drawTowers(ctx,art,unit);ctx.restore();
  }
  return Object.freeze({paint,pxPerNm:115,bounds,source,landmarks});
})();
