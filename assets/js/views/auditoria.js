/* Auditoria — log de operações administrativas. */
(window.Views = window.Views || {}).auditoria = function (el) {
  window.setTitle("Auditoria", "Registro de operações");
  let busca = "";

  function render() {
    let lista = DB.auditoria.filter(a => App.unidadeId === "all" || a.u === App.unidadeId);
    if (busca) { const q = busca.toLowerCase(); lista = lista.filter(a => (a.acao + " " + a.alvo + " " + nome(a.usuario)).toLowerCase().includes(q)); }

    const linhas = lista.map(a => `<tr>
      <td class="tiny muted-3 nowrap">${a.data}</td>
      <td><span class="row" style="gap:8px">${ava(a.usuario, "sm")} ${nome(a.usuario)}</span></td>
      <td><strong>${a.acao}</strong>${a.alvo ? ` — <span class="muted">${a.alvo}</span>` : ""}</td>
      <td><span class="badge" style="background:${unidade(a.u).cor}1a;color:${unidade(a.u).cor}">${unidade(a.u).curto}</span></td>
    </tr>`).join("");

    const podeReset = window.paroLevel() || App.role === "admin_plataforma";
    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Auditoria</h2><p>${lista.length} registro(s). Cada operação guarda usuário, data, unidade e ação.</p></div>
        ${podeReset ? `<button class="btn ghost" id="reset">${ic("refresh")} Restaurar dados demo</button>` : ""}
      </div>
      <div class="card" style="margin-bottom:14px"><div class="card-b">
        <div style="position:relative;max-width:360px">
          <input id="f-busca" placeholder="Buscar por usuário, ação…" value="${busca}" style="padding-left:34px" />
          <span style="position:absolute;left:10px;top:9px;color:var(--ink-3)">${ic("search")}</span>
        </div>
      </div></div>
      ${lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
        <thead><tr><th>Data/Hora</th><th>Usuário</th><th>Operação</th><th>Unidade</th></tr></thead>
        <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("history") + "<p>Sem registros.</p></div>"}`;

    const fb = el.querySelector("#f-busca"); fb.oninput = () => { busca = fb.value; const p = fb.selectionStart; render(); const nb = el.querySelector("#f-busca"); nb.focus(); nb.setSelectionRange(p, p); };
    const rs = el.querySelector("#reset"); if (rs) rs.onclick = () => confirmar("Restaurar dados de demonstração",
      "Isto apaga todas as alterações feitas nesta demonstração e recarrega os dados fictícios originais. Continuar?", () => {
        Store.reset(); toast("Dados de demonstração restaurados.", "ok");
        if (!window.unitsFor(App.role).includes(App.unidadeId)) App.unidadeId = window.unitsFor(App.role)[0];
        rerender();
      }, "Restaurar");
  }

  render();
};
