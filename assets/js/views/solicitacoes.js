/* Solicitações administrativas — fila e aprovação. */
(window.Views = window.Views || {}).solicitacoes = function (el) {
  window.setTitle("Solicitações", "Fila administrativa");
  let filtro = "pendente";
  const TIPO = { reserva: ["building", "Reserva"], usuario: ["user", "Usuário"], documento: ["file", "Documento"], aviso: ["megaphone", "Aviso"] };

  function render() {
    let lista = DB.solicitacoes.filter(s => inUnit(s));
    if (filtro !== "todas") lista = lista.filter(s => s.status === filtro);
    lista.sort((a, b) => b.data.localeCompare(a.data));
    const podeAprovar = can("aprovar", "solicitacoes");

    const linhas = lista.map(s => {
      const t = TIPO[s.tipo] || ["inbox", s.tipo];
      const acoes = (podeAprovar && s.status === "pendente")
        ? `<button class="btn small gold" data-ap="${s.id}">Aprovar</button><button class="btn small ghost" data-rc="${s.id}">Recusar</button>`
        : "";
      return `<tr>
        <td><div class="row" style="gap:10px"><div class="ii" style="width:34px;height:34px;border-radius:9px;background:var(--azul-050);color:var(--azul);display:grid;place-items:center">${ic(t[0])}</div>
          <div><div style="font-weight:600">${s.titulo}</div><div class="tiny muted-3">${t[1]} · ${unidade(s.u).curto}</div></div></div></td>
        <td><span class="row" style="gap:8px">${ava(s.solicitante, "sm")} ${nome(s.solicitante)}</span></td>
        <td>${fmtData(s.data)}</td>
        <td>${statusBadge(s.status)}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:6px">${acoes}</div></td>
      </tr>`;
    }).join("");

    const pend = DB.solicitacoes.filter(s => inUnit(s) && s.status === "pendente").length;
    el.innerHTML = `
      <div class="page-head"><h2>Solicitações</h2><p>${pend} pendente(s) em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
      <div class="seg" style="margin-bottom:16px">
        ${["pendente", "aprovada", "recusada", "todas"].map(f => `<button class="${filtro === f ? "on" : ""}" data-f="${f}">${({ pendente: "Pendentes", aprovada: "Aprovadas", recusada: "Recusadas", todas: "Todas" })[f]}</button>`).join("")}
      </div>
      ${lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
        <thead><tr><th>Solicitação</th><th>Solicitante</th><th>Data</th><th>Status</th><th></th></tr></thead>
        <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("inbox") + "<p>Nenhuma solicitação neste filtro.</p></div>"}`;

    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filtro = b.dataset.f; render(); });
    el.querySelectorAll("[data-ap]").forEach(b => b.onclick = () => decidir(b.dataset.ap, "aprovada"));
    el.querySelectorAll("[data-rc]").forEach(b => b.onclick = () => decidir(b.dataset.rc, "recusada"));
  }

  function decidir(id, status) {
    const s = DB.solicitacoes.find(x => x.id === id); s.status = status;
    if (s.tipo === "reserva" && s.ref) { const r = DB.reservas.find(x => x.id === s.ref); if (r) r.status = status; }
    Store.save(); logAudit(status === "aprovada" ? "Aprovou solicitação" : "Recusou solicitação", s.titulo);
    toast(status === "aprovada" ? "Solicitação aprovada." : "Solicitação recusada.", "ok"); render();
  }

  render();
};
