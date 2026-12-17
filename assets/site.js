/* Código comum às páginas */
(function(){
const C = window.CONFIG, P = window.PRODUTOS;
const imgSrc = p => p.src || `https://lh3.googleusercontent.com/d/${p.id}=w1000`;
const imgAlt = p => p.id ? `https://drive.google.com/thumbnail?id=${p.id}&sz=w1000` : "";
const wa = msg => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg || C.mensagemWhats)}`;
const img = p => `<img loading="lazy" draggable="false" src="${imgSrc(p)}" data-alt="${imgAlt(p)}" alt="${p.n}" onerror="if(this.dataset.alt&&this.src!==this.dataset.alt){this.src=this.dataset.alt}">`;

// contatos
document.querySelectorAll(".js-wa").forEach(a=>{a.href=wa();a.target="_blank";a.rel="noopener"});
document.querySelectorAll(".js-ig").forEach(a=>{a.href=`https://www.instagram.com/${C.instagram}/`;a.target="_blank";a.rel="noopener"});
const set=(sel,html)=>document.querySelectorAll(sel).forEach(e=>e.innerHTML=html);
set(".js-ig-text","@"+C.instagram);
set(".js-wa-text",`<a href="${wa()}" target="_blank" rel="noopener">${C.whatsappLabel}</a>`);
set(".js-addr",C.endereco);
set(".js-mail",`<a href="mailto:${C.emailVendas}">${C.emailVendas}</a><br><small style="color:var(--soft)">Trabalhe conosco: <a href="mailto:${C.emailGeral}">${C.emailGeral}</a></small>`);
document.querySelectorAll(".js-kit").forEach(a=>{a.href=wa("Olá! Vim pelo site e gostaria de um orçamento do "+a.dataset.kit+".");a.target="_blank";a.rel="noopener"});
document.querySelectorAll(".js-yr").forEach(e=>e.textContent=new Date().getFullYear());

// produtos
window.renderProdutos = (el, lista) => {
  el.innerHTML = lista.map(p=>`<article class="prod" data-c="${p.c}"><div class="ph">${img(p)}</div><span class="cat">${p.c}</span><h3>${p.n}</h3></article>`).join("");
};
window.renderColecao = (el, lista) => {
  el.innerHTML = lista.map(p=>`<div class="col-item"><span class="cat">${p.c}</span><h3>${p.n}</h3><div class="ph">${img(p)}</div></div>`).join("");
};

// nav
const nav=document.getElementById("nav");
const onScroll=()=>nav.classList.toggle("scrolled",scrollY>30||document.body.dataset.solidNav==="1");
addEventListener("scroll",onScroll,{passive:true}); onScroll();
const menu=document.getElementById("menu");
document.getElementById("menuBtn").onclick=()=>menu.classList.toggle("open");
menu.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>menu.classList.remove("open")));

// títulos com entrada palavra por palavra
document.querySelectorAll(".split").forEach(h=>{
  h.innerHTML = h.innerHTML.split(/(<br>)/).map(part=>part==="<br>"?part:part.split(" ").filter(Boolean)
    .map((w,i)=>`<span class="w"><span style="transition-delay:${i*90}ms">${w}</span></span>`).join(" ")).join("");
});

// animação de entrada
window.observeReveal = () => {
  const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);} }),{threshold:.15});
  document.querySelectorAll(".rv:not(.in),.split:not(.in)").forEach(el=>io.observe(el));
};
})();
