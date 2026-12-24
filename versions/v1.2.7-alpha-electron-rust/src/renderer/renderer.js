const root=document.getElementById("app")!;
let expanded=false;
root.innerHTML=`<main class="island" id="island"><section class="idle"><strong>WinIsland</strong><span id="version"></span></section><section class="music" hidden><button data-c="prev">‹</button><div class="meta"><b id="title">暂无音乐</b><small id="artist">等待系统媒体会话</small></div><button data-c="toggle">▶</button><button data-c="next">›</button></section></main>`;
window.winIsland.version().then(v=>(document.getElementById("version")!.textContent=` ${v}`));
root.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>window.winIsland.mediaCommand((b as HTMLElement).dataset.c!)));
const island=document.getElementById("island")!; island.addEventListener("dblclick",()=>{expanded=!expanded; island.classList.toggle("expanded",expanded)});
