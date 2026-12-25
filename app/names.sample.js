// Made-up sample. The real truck and driver lists live in www/names.js, which is kept out of the repository.
window.NAMES=(()=>{
const C={Rabotec:{list:'1 Driver One|2 Driver Two|3 Driver Three'},BLOJ:{list:'11 Driver Four|12 Driver Five|13 Driver Six'},AKL:{list:'21 Driver Seven|22 Driver Eight|23 Driver Nine'}};
// Departure times, one line per truck in the order of the lists
const EX={Rabotec:`6:10 7:20 8:35
6:15 7:30
6:20 7:41 9:02`,BLOJ:`6:05 7:12 8:20
6:18 7:25
6:30`,AKL:`6:02 8:10
6:12 8:25
6:25`};
const EXI={Rabotec:['Abore','AB6','EX 1','Clerk One'],BLOJ:['Abore','AB6','EX 2','Clerk Two'],AKL:['Esaase','EMLG10A','EX 3','Clerk Three']};
const WEEK=[['2026-12-20',{Rabotec:{AB6:9},BLOJ:{AB6:7},AKL:{ES8A:5}}]];
return{C,EX,EXI,WEEK}})();
