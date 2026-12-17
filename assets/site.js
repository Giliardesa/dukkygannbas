/* Código comum às páginas */
(function(){
const C = window.CONFIG, P = window.PRODUTOS;
const imgSrc = p => p.src || `https://lh3.googleusercontent.com/d/${p.id}=w900`;
const imgAlt = p => p.id ? `https://drive.google.com/thumbnail?id=${p.id}&sz=w900` : "";
const wa = msg => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg || C.mensagemWhats)}`;

// contatos
document.querySelectorAll(".js-wa").forEach(a=>{a.href=wa();a.target="_blank";a.rel="noopener"});
document.querySelectorAll(".js-ig").forEach(a=>{a.href=`https://www.instagram.com/${C.instagram}/`;a.target="_blank";a.rel="noopener"});
const set=(sel,html)=>document.querySelectorAll(sel).forEach(e=>e.innerHTML=html);
set(".js-ig-text","@"+C.instagram);
set(".js-wa-text",`<a href="${wa()}" target="_blank" rel="noopener">${C.whatsappLabel}</a>`);
set(".js-addr",C.endereco);
set(".js-mail",`<a href="mailto:${C.emailVendas}">${C.emailVendas}</a><br><small style="color:var(--muted);font-weight:400">Trabalhe conosco: <a href="mailto:${C.emailGeral}">${C.emailGeral}</a></small>`);
document.querySelectorAll(".js-kit").forEach(a=>{a.href=wa("Olá! Vim pelo site e gostaria de um orçamento do "+a.dataset.kit+".");a.target="_blank";a.rel="noopener"});
document.querySelectorAll(".js-yr").forEach(e=>e.textContent=new Date().getFullYear());

// cards de produto
window.renderProdutos = (el, lista) => {
  el.innerHTML = lista.map(p=>`
    <article class="prod" data-c="${p.c}">
      <div class="inner">
        <div class="img"><img loading="lazy" src="${imgSrc(p)}" data-alt="${imgAlt(p)}" alt="${p.n}"
          onerror="if(this.dataset.alt&&this.src!==this.dataset.alt){this.src=this.dataset.alt}"><div class="shine"></div></div>
        <div class="info"><span class="cat">${p.c}</span><h3>${p.n}</h3></div>
      </div>
    </article>`).join("");
};

// inclinação 3D nos cards
document.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse")return;
  const card=e.target.closest?.(".prod"); if(!card)return;
  const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  card.querySelector(".inner").style.transform=`rotateY(${(x-.5)*14}deg) rotateX(${(.5-y)*14}deg)`;
  card.style.setProperty("--x",x*100+"%");card.style.setProperty("--y",y*100+"%");
});
document.addEventListener("pointerout",e=>{
  const card=e.target.closest?.(".prod"); if(card&&!card.contains(e.relatedTarget))card.querySelector(".inner").style.transform="";
});

// nav
const nav=document.getElementById("nav");
const onScroll=()=>nav.classList.toggle("scrolled",scrollY>30||document.body.dataset.solidNav==="1");
addEventListener("scroll",onScroll,{passive:true}); onScroll();
const menu=document.getElementById("menu");
document.getElementById("menuBtn").onclick=()=>menu.classList.toggle("open");
menu.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>menu.classList.remove("open")));

// animação de entrada + contadores
window.observeReveal = () => {
  const io=new IntersectionObserver(es=>es.forEach(en=>{
    if(!en.isIntersecting)return; en.target.classList.add("in"); io.unobserve(en.target);
    en.target.querySelectorAll(".count").forEach(c=>{
      const to=+c.dataset.to,from=to>1000?to-40:0,t0=performance.now();
      (function step(t){const k=Math.min(1,(t-t0)/1600),e=1-Math.pow(1-k,3);c.textContent=Math.round(from+(to-from)*e);if(k<1)requestAnimationFrame(step)})(t0);
    });
  }),{threshold:.12});
  document.querySelectorAll(".rv:not(.in)").forEach((el,i)=>{el.style.transitionDelay=(i%4)*80+"ms";io.observe(el)});
};
})();
