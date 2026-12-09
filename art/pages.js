import * as unicorn from './traced/unicorn-meadow.js';
import * as mermaid from './traced/mermaid-lagoon.js';
import * as fairy from './traced/fairy-garden.js';
export const PALETTE = [
  ['Coral', '#ff6b6b'], ['Orange', '#ff9f43'], ['Sunshine', '#ffd43b'], ['Lime', '#a9e34b'],
  ['Leaf', '#51cf66'], ['Teal', '#20c997'], ['Sky', '#4dabf7'], ['Blue', '#4263eb'],
  ['Purple', '#9775fa'], ['Pink', '#f783ac'], ['Peach', '#ffd8a8'], ['Brown', '#b07d62'],
  ['Cream', '#fff3bf'], ['White', '#ffffff'], ['Gray', '#adb5bd'], ['Midnight', '#343a40'],
];
const shape = (id, label, tag, attrs) => ({ id, label, tag, attrs });
const path = (id, label, d) => shape(id, label, 'path', { d });
const circle = (id, label, cx, cy, r) => shape(id, label, 'circle', { cx, cy, r });
const ellipse = (id, label, cx, cy, rx, ry) => shape(id, label, 'ellipse', { cx, cy, rx, ry });
const rect = (id, label, x, y, width, height, rx = 0) => shape(id, label, 'rect', { x, y, width, height, rx });
const line = (d, width = 5) => ({ tag: 'path', attrs: { d, 'stroke-width': width } });
const dot = (cx, cy, r = 7) => ({ tag: 'circle', attrs: { cx, cy, r, fill: '#263344', stroke: 'none' } });
function star(id, label, x, y, r = 36) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? r * .46 : r;
    return `${x + Math.cos(a) * radius},${y + Math.sin(a) * radius}`;
  }).join(' ');
  return shape(id, label, 'polygon', { points });
}
const cloud = (id, x, y, scale = 1) => path(id, 'Cloud', `M${x} ${y} c${-20*scale} ${-45*scale} ${20*scale} ${-85*scale} ${60*scale} ${-65*scale} c${15*scale} ${-65*scale} ${105*scale} ${-65*scale} ${120*scale} 0 c${60*scale} ${-10*scale} ${80*scale} ${65*scale} ${25*scale} ${70*scale} Z`);
function flower(id, x, y, r = 26) {
  return [
    ...Array.from({ length: 6 }, (_, i) => {
      const a = i * Math.PI / 3;
      return ellipse(`${id}-petal-${i}`, 'Flower petal', x + Math.cos(a)*r, y + Math.sin(a)*r, r*.75, r*.75);
    }), circle(`${id}-center`, 'Flower center', x, y, r*.6),
  ];
}

const space = {
  id: 'space', title: 'Space explorers', icon: '🚀', description: 'A friendly rocket, sleepy moon, and a sky full of stars.',
  regions: [
    rect('sky', 'Space sky', 8, 8, 984, 784, 26),
    path('moon-ground', 'Moon ground', 'M8 625 Q220 545 420 640 Q700 540 992 610 V766 Q992 792 966 792 H34 Q8 792 8 766 Z'),
    ellipse('crater-a', 'Moon crater', 180, 695, 85, 27), ellipse('crater-b', 'Moon crater', 800, 705, 110, 35),
    ellipse('crater-c', 'Small moon crater', 565, 745, 48, 17),
    circle('moon', 'Happy moon', 180, 185, 102),
    circle('moon-spot-a', 'Moon spot', 125, 150, 23), circle('moon-spot-b', 'Moon spot', 216, 120, 17),
    circle('moon-spot-c', 'Moon spot', 237, 224, 20),
    ellipse('planet-ring-back', 'Planet ring', 794, 255, 154, 45),
    circle('planet', 'Ringed planet', 794, 232, 94),
    path('planet-stripe', 'Planet stripe', 'M704 204 Q792 250 884 205 L888 240 Q792 278 702 240 Z'),
    path('planet-ring-front', 'Front of planet ring', 'M646 250 Q720 306 941 255 Q897 317 716 295 Q666 286 646 250 Z'),
    star('star-a', 'Star', 400, 126, 43), star('star-b', 'Star', 590, 105, 29),
    star('star-c', 'Star', 914, 107, 32), star('star-d', 'Star', 85, 414, 34),
    star('star-e', 'Star', 909, 457, 39), star('star-f', 'Star', 684, 448, 30),
    path('comet-tail', 'Comet tail', 'M240 340 L375 268 L337 352 L278 385 Z'),
    circle('comet', 'Comet', 250, 370, 36),
    path('flame-outside', 'Rocket flame', 'M435 565 Q465 675 500 697 Q535 670 565 565 Z'),
    path('flame-inside', 'Rocket flame center', 'M466 568 Q478 632 500 652 Q524 620 534 568 Z'),
    path('fin-left', 'Left rocket fin', 'M435 418 Q354 445 360 568 L441 533 Z'),
    path('fin-right', 'Right rocket fin', 'M565 418 Q646 445 640 568 L559 533 Z'),
    path('rocket-body', 'Rocket body', 'M500 205 Q403 277 423 551 Q499 583 577 551 Q597 277 500 205 Z'),
    path('rocket-nose', 'Rocket nose', 'M500 205 Q452 240 434 313 Q500 338 566 313 Q548 240 500 205 Z'),
    path('rocket-bottom', 'Rocket bottom stripe', 'M423 511 Q500 535 577 511 L577 551 Q500 583 423 551 Z'),
    circle('window-rim', 'Rocket window frame', 500, 402, 66), circle('window', 'Rocket window', 500, 402, 47),
    path('flag-pole', 'Flag pole', 'M299 558 H313 V731 H299 Z'),
    path('flag', 'Explorer flag', 'M313 560 Q350 536 398 564 L389 625 Q350 598 313 620 Z'),
    star('flag-star', 'Flag star', 351, 586, 19),
    circle('tiny-planet', 'Little planet', 750, 102, 28),
  ],
  details: [
    dot(159,186), dot(195,186), line('M157 210 Q177 232 199 210'),
    line('M480 384 Q494 370 510 382', 4), line('M490 430 Q510 440 524 420', 4),
    line('M787 214 Q805 202 823 215', 4),
    line('M122 690 Q170 675 215 690', 4), line('M744 700 Q800 681 855 701', 4),
  ],
};

const garden = {
  id: 'garden', title: 'Garden friends', icon: '🌷', description: 'A mushroom cottage, a butterfly, and a very happy snail.',
  regions: [
    rect('sky', 'Garden sky', 8, 8, 984, 784, 26),
    circle('sun', 'Sun', 833, 140, 68),
    ...Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return path(`sun-ray-${i}`,'Sun ray',`M${833+Math.cos(a)*92} ${140+Math.sin(a)*92} L${833+Math.cos(a-.09)*119} ${140+Math.sin(a-.09)*119} L${833+Math.cos(a+.09)*119} ${140+Math.sin(a+.09)*119} Z`);}),
    cloud('cloud-a', 65, 130, 1), cloud('cloud-b', 400, 145, .8),
    path('hill-back', 'Far garden hill', 'M8 520 Q260 378 510 518 Q780 385 992 510 V792 H8 Z'),
    path('hill-front', 'Near garden hill', 'M8 650 Q300 550 580 630 Q860 530 992 635 V766 Q992 792 966 792 H34 Q8 792 8 766 Z'),
    path('cottage', 'Mushroom cottage', 'M330 380 Q500 400 670 380 L645 632 Q500 671 355 632 Z'),
    path('roof', 'Mushroom cap', 'M250 380 Q276 285 380 238 Q499 169 620 238 Q723 285 750 380 Q500 436 250 380 Z'),
    ellipse('roof-spot-a', 'Mushroom spot', 379, 319, 43, 29), ellipse('roof-spot-b', 'Mushroom spot', 518, 270, 42, 28), ellipse('roof-spot-c', 'Mushroom spot', 642, 332, 38, 26),
    path('door', 'Cottage door', 'M461 641 V543 Q500 483 539 543 V641 Z'),
    circle('window-left-rim', 'Left window frame', 402, 476, 42), circle('window-left', 'Left window glass', 402, 476, 29),
    circle('window-right-rim', 'Right window frame', 598, 476, 42), circle('window-right', 'Right window glass', 598, 476, 29),
    path('path', 'Garden path', 'M461 645 H539 L630 792 H350 Z'),
    path('butterfly-left-top', 'Butterfly wing', 'M185 325 Q98 206 102 326 Q115 379 181 383 Z'),
    path('butterfly-right-top', 'Butterfly wing', 'M197 325 Q283 206 281 326 Q265 379 201 383 Z'),
    path('butterfly-left-bottom', 'Butterfly wing', 'M180 366 Q100 362 127 436 Q169 459 184 399 Z'),
    path('butterfly-right-bottom', 'Butterfly wing', 'M203 366 Q283 362 254 436 Q216 459 200 399 Z'),
    ellipse('butterfly-body', 'Butterfly body', 192, 368, 15, 67),
    circle('butterfly-dot-a', 'Wing spot', 137, 322, 17), circle('butterfly-dot-b', 'Wing spot', 244, 322, 17),
    path('flower-stem-left', 'Flower stem', 'M153 583 H166 V729 H153 Z'),
    path('flower-leaf-left', 'Flower leaf', 'M155 665 Q77 608 91 662 Q105 694 155 687 Z'),
    ...flower('flower-left',160,580,32),
    path('flower-stem-right', 'Flower stem', 'M842 483 H856 V649 H842 Z'),
    path('flower-leaf-right', 'Flower leaf', 'M850 580 Q910 519 922 562 Q919 596 851 602 Z'),
    ...flower('flower-right',850,480,28),
    path('snail-body', 'Snail body', 'M694 700 Q701 654 737 667 Q777 693 872 693 Q897 688 916 654 Q949 633 953 677 Q955 729 895 738 H737 Q705 732 694 700 Z'),
    circle('snail-shell', 'Snail shell', 798, 668, 65),
    path('snail-center', 'Snail shell center', 'M790 691 Q744 669 783 633 Q825 612 840 656 Q852 688 817 690 Q793 690 798 667 Q803 653 816 665 Q822 676 811 675 Z'),
    path('snail-eye-left', 'Snail eye stalk', 'M913 666 L898 624 Q894 606 907 605 Q921 604 922 620 L927 663 Z'),
    path('snail-eye-right', 'Snail eye stalk', 'M936 661 L944 615 Q947 601 959 605 Q970 610 965 624 L950 668 Z'),
    ellipse('stone-a', 'Garden stone', 90, 750, 37, 18), ellipse('stone-b', 'Garden stone', 255, 700, 31, 17),
  ],
  details: [
    dot(812,137), dot(848,137), line('M814 163 Q831 178 850 162'),
    line('M399 449 V502 M376 476 H428',4), line('M598 449 V502 M572 476 H625',4), dot(523,581,5),
    line('M184 304 Q168 279 155 285 M199 304 Q217 279 229 285',4),
    dot(907,618,4), dot(957,619,4), line('M921 689 Q933 701 944 687',4),
  ],
};

const ocean = {
  id: 'ocean', title: 'Ocean adventure', icon: '🐢', description: 'A curious turtle, a tiny submarine, and colorful sea friends.',
  regions: [
    rect('water', 'Ocean water', 8, 8, 984, 784, 26),
    path('sand', 'Seabed', 'M8 652 Q290 589 540 656 Q775 603 992 648 V766 Q992 792 966 792 H34 Q8 792 8 766 Z'),
    circle('bubble-a', 'Water bubble', 93, 129, 31), circle('bubble-b', 'Water bubble', 145, 67, 19), circle('bubble-c', 'Water bubble', 688, 86, 29), circle('bubble-d', 'Water bubble', 934, 315, 26),
    path('sub-tail', 'Submarine tail', 'M568 297 L649 259 V396 L568 358 Z'),
    rect('sub-periscope', 'Periscope stem', 353, 173, 30, 102, 12),
    path('sub-periscope-top', 'Periscope top', 'M353 190 V155 Q353 131 378 131 H422 V162 H385 V190 Z'),
    rect('sub-body', 'Submarine body', 155, 254, 450, 165, 82),
    path('sub-belly', 'Submarine stripe', 'M157 347 H603 Q593 419 523 419 H236 Q169 414 157 347 Z'),
    circle('sub-window-a-rim', 'Submarine window frame', 263, 320, 46), circle('sub-window-a', 'Submarine window', 263, 320, 31),
    circle('sub-window-b-rim', 'Submarine window frame', 390, 320, 46), circle('sub-window-b', 'Submarine window', 390, 320, 31),
    circle('sub-window-c-rim', 'Submarine window frame', 517, 320, 46), circle('sub-window-c', 'Submarine window', 517, 320, 31),
    ellipse('turtle-flipper-a', 'Turtle flipper', 738, 443, 52, 28), ellipse('turtle-flipper-b', 'Turtle flipper', 855, 583, 52, 28),
    ellipse('turtle-flipper-c', 'Turtle flipper', 865, 444, 47, 28), ellipse('turtle-flipper-d', 'Turtle flipper', 733, 583, 47, 28),
    path('turtle-tail', 'Turtle tail', 'M714 503 L673 530 L714 543 Z'),
    ellipse('turtle-head', 'Turtle head', 922, 506, 48, 39),
    ellipse('turtle-shell', 'Turtle shell', 799, 513, 102, 82),
    path('shell-middle', 'Turtle shell center', 'M768 472 H829 L857 513 L829 555 H768 L740 513 Z'),
    path('shell-top', 'Turtle shell top', 'M751 445 Q797 425 844 445 L829 472 H768 Z'),
    path('shell-bottom', 'Turtle shell bottom', 'M768 555 H829 L846 581 Q800 600 750 581 Z'),
    path('fish-tail', 'Fish tail', 'M811 209 L878 150 V260 Z'), ellipse('fish-body', 'Fish body', 762, 206, 75, 48),
    path('fish-stripe', 'Fish stripe', 'M751 160 Q785 205 751 252 L774 253 Q814 205 774 160 Z'),
    path('fish-fin', 'Fish fin', 'M719 169 L735 127 L773 160 Z'),
    path('little-fish-tail', 'Little fish tail', 'M178 529 L120 486 V563 Z'), ellipse('little-fish-body', 'Little fish body', 222, 525, 61, 38),
    path('little-fish-fin', 'Little fish fin', 'M214 488 L238 456 L257 497 Z'),
    path('seaweed-left', 'Tall seaweed', 'M80 714 Q27 631 68 574 Q102 534 75 490 Q138 531 111 594 Q77 644 117 714 Z'),
    path('seaweed-middle', 'Seaweed', 'M131 721 Q115 656 154 619 Q186 586 165 551 Q228 597 188 638 Q154 675 171 721 Z'),
    path('seaweed-right', 'Seaweed', 'M936 743 Q909 682 945 637 Q981 598 948 561 Q1000 595 980 646 Q953 691 976 743 Z'),
    star('starfish', 'Starfish', 400, 675, 72),
    ellipse('shell-a', 'Seashell', 559, 733, 56, 31),
    ellipse('pearl', 'Pearl', 560, 735, 18),
    ellipse('rock', 'Seabed rock', 277, 747, 46, 23),
  ],
  details: [
    dot(930,497), line('M929 520 Q943 528 951 515',4), dot(720,199), line('M707 218 Q719 231 729 217',4),
    dot(249,516), line('M245 538 Q257 546 266 531',4),
    line('M380 664 Q400 683 420 663',4),dot(386,649,5),dot(410,649,5),
    line('M516 729 Q536 689 559 706 Q583 689 605 729',4),
    line('M70 99 Q78 88 90 88 M676 69 Q684 61 693 62',4),
    line('M245 301 L275 328 M372 301 L402 328 M500 301 L530 328',4),
  ],
};

const christmas = {
  id:'christmas', title:'Christmas tree celebration', icon:'🎄', description:'Decorate a big Christmas tree, presents, and a cheerful snowman.',
  regions:[
    rect('sky','Christmas night sky',8,8,984,784,26),circle('moon','Winter moon',870,118,55),
    path('snow','Snowy ground','M8 650 Q240 605 475 658 Q730 600 992 650 V766 Q992 792 966 792 H34 Q8 792 8 766 Z'),
    rect('trunk','Christmas tree trunk',464,608,72,123,8),
    path('tree-bottom','Lower tree branches','M500 305 L733 656 Q500 699 267 656 Z'),
    path('tree-middle','Middle tree branches','M500 212 L684 507 Q500 543 316 507 Z'),
    path('tree-top','Upper tree branches','M500 112 L623 349 Q500 378 377 349 Z'),
    star('tree-star','Tree topper star',500,113,52),
    path('garland-top','Upper ribbon','M407 292 Q490 330 592 289 L609 323 Q500 365 390 325 Z'),
    path('garland-middle','Middle ribbon','M364 430 Q493 483 642 435 L663 470 Q495 525 343 469 Z'),
    path('garland-bottom','Lower ribbon','M314 575 Q500 640 688 580 L711 615 Q502 686 291 614 Z'),
    ...[[470,230],[540,275],[436,393],[567,393],[493,435],[383,534],[588,541],[467,570],[532,613]].map(([x,y],i)=>circle(`ornament-${i}`,'Tree ornament',x,y,20)),
    rect('gift-left','Left present',98,636,170,112,8),rect('gift-left-lid','Left present lid',88,616,190,32,6),rect('gift-left-ribbon','Left present ribbon',166,616,30,132),
    ellipse('bow-left-a','Present bow',152,604,31,17),ellipse('bow-left-b','Present bow',209,604,31,17),
    rect('gift-right','Right present',590,673,164,91,8),rect('gift-right-lid','Right present lid',581,650,182,32,6),rect('gift-right-ribbon','Right present ribbon',658,650,30,114),
    ellipse('bow-right-a','Present bow',644,637,30,17),ellipse('bow-right-b','Present bow',699,637,30,17),
    ellipse('snowman-body','Snowman body',861,632,72,85),circle('snowman-head','Snowman head',861,515,53),
    rect('hat-top','Snowman top hat',822,424,78,66,8),rect('hat-brim','Snowman hat brim',801,478,120,20,7),rect('hat-band','Hat ribbon',822,457,78,19),
    path('scarf','Snowman scarf','M815 555 Q861 577 908 554 L912 580 Q861 602 810 580 Z'),
    path('scarf-tail','Scarf tail','M871 587 L899 582 L907 637 L880 642 Z'),
    path('nose','Snowman carrot','M854 521 L801 533 L855 542 Z'),
    ...[[100,130],[250,245],[735,180],[925,330],[125,423]].map(([x,y],i)=>star(`snowflake-${i}`,'Snow star',x,y,25)),
    path('candy-cane','Candy cane','M166 551 V427 Q166 377 212 377 Q258 377 258 421 V450 H232 V421 Q232 403 212 403 Q192 403 192 427 V551 Z'),
    path('cane-stripe-a','Candy cane stripe','M166 455 L192 440 V469 L166 484 Z'),path('cane-stripe-b','Candy cane stripe','M166 515 L192 500 V529 L166 544 Z'),
  ],
  details:[dot(843,514,5),dot(879,514,5),line('M838 550 Q859 564 883 548',4),dot(854,615),dot(854,649),dot(854,681),
    line('M796 614 L761 565 M784 597 L758 593 M920 613 L951 562 M933 592 L960 588',5)],
};

const traced = ({ default: meta, regions, ink }) => ({ ...meta, ink, details: [],
  regions: regions.map(([id, label, d]) => path(id, label, d)) });
export const pageSize = (page) => ({ width: page?.width || 1000, height: page?.height || 800 });
export const PAGES = [traced(unicorn), traced(mermaid), traced(fairy), space, garden, ocean, christmas];
export const pageById = (id) => PAGES.find((page) => page.id === id);
