/* Mini-card do usuário (hover no desktop / toque no celular) com dados públicos. */
(function () {
  let pop;
  function ensure() {
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "user-pop";
      pop.style.cssText = "position:fixed;z-index:300;display:none;width:244px;background:var(--paper);border:1px solid var(--line);border-radius:14px;box-shadow:var(--sh-3);overflow:hidden";
      document.body.appendChild(pop);
      pop.addEventListener("mouseleave", hide);
    }
    return pop;
  }
  function content(id) {
    const u = (window.getUser && getUser(id)); if (!u) return "";
    const coms = (u.comunidades || []).map(c => unidade(c).curto).join(", ") || "—";
    const pats = DB.pastorais.filter(p => p.coordGeral === id || Object.values(p.coords || {}).includes(id) || (p.membros || []).includes(id)).map(p => p.nome);
    const foto = u.img ? `background-image:url('${u.img}')` : "background:#d9552b";
    const ini = u.nome.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    return `<div style="height:58px;background:linear-gradient(135deg,var(--azul),var(--ouro))"></div>
      <div style="padding:0 14px 14px;margin-top:-26px">
        <div style="width:52px;height:52px;border-radius:50%;border:3px solid var(--paper);${foto};background-size:cover;background-position:center;display:grid;place-items:center;color:#fff;font-weight:600">${u.img ? "" : ini}</div>
        <div style="font-weight:600;margin-top:7px">${u.nome}</div>
        <div class="tiny muted-3">${(window.META && META.PERFIS[u.perfil]) ? META.PERFIS[u.perfil].label : ""}</div>
        <div class="small" style="margin-top:8px"><span class="muted-3">Comunidade:</span> ${coms}</div>
        ${pats.length ? `<div class="small" style="margin-top:3px"><span class="muted-3">Pastorais:</span> ${pats.join(", ")}</div>` : ""}
      </div>`;
  }
  function show(el) {
    const id = el.getAttribute("data-user"); const c = content(id); if (!c) return;
    const p = ensure(); p.innerHTML = c; p.style.display = "block";
    const r = el.getBoundingClientRect();
    let left = r.left, top = r.bottom + 6;
    if (left + 244 > window.innerWidth - 10) left = window.innerWidth - 254;
    if (top + 190 > window.innerHeight) top = Math.max(10, r.top - 196);
    p.style.left = Math.max(10, left) + "px"; p.style.top = top + "px";
  }
  function hide() { if (pop) pop.style.display = "none"; }
  document.addEventListener("mouseover", e => { const el = e.target.closest("[data-user]"); if (el) show(el); });
  document.addEventListener("mouseout", e => {
    const el = e.target.closest("[data-user]");
    if (el && !(e.relatedTarget && e.relatedTarget.closest && (e.relatedTarget.closest("#user-pop") || e.relatedTarget.closest("[data-user]") === el))) hide();
  });
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-user]");
    if (el) { e.stopPropagation(); show(el); }
    else if (!e.target.closest("#user-pop")) hide();
  });
  window.addEventListener("scroll", hide, true);
  // nome clicável
  window.uname = (id) => (window.getUser && getUser(id))
    ? `<span data-user="${id}" style="cursor:pointer;border-bottom:1px dotted var(--line-2)">${nome(id)}</span>`
    : (window.nome ? nome(id) : id);
})();
