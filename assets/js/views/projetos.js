/* Projetos & Eventos — status, responsável, compartilhados entre unidades. */
(window.Views = window.Views || {}).projetos = function (el) {
  window.setTitle("Projetos & Eventos", "Iniciativas da paróquia");
  let filtro = "todos";

  function render() {
    let lista = DB.projetos.filter(p => inUnit(p));
    if (filtro !== "todos") lista = lista.filter(p => p.status === filtro);
    lista.sort((a, b) => (a.status === "concluido") - (b.status === "concluido") || a.ini.localeCompare(b.ini));

    const cards = lista.map(p => {
      const compart = (p.us || []).length > 1;
      const acoes = [];
      if (can("editar", "projetos")) acoes.push(`<button class="icon-btn" data-ed="${p.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "projetos")) acoes.push(`<button class="icon-btn" data-del="${p.id}" title="Excluir">${ic("trash")}</button>`);
      return `<div class="card"><div class="card-b">
        <div class="spread" style="align-items:flex-start">
          <div class="row" style="gap:8px">
            <span class="badge ${p.tipo === "evento" ? "gold" : "azul"}">${p.tipo === "evento" ? "Evento" : "Projeto"}</span>
            ${statusBadge(p.status)}
          </div>
          <div class="row" style="gap:4px">${acoes.join("")}</div>
        </div>
        <h3 style="font-size:15px;margin:10px 0 4px">${p.nome}</h3>
        <p class="muted small">${p.desc}</p>
        <div class="row wrap" style="gap:6px;margin:10px 0">
          ${compart ? `<span class="badge info">${ic("layers","")} Compartilhado</span>` : ""}
          ${(p.us || []).map(u => `<span class="badge" style="background:${unidade(u).cor}1a;color:${unidade(u).cor}">${unidade(u).curto}</span>`).join("")}
        </div>
        <div class="spread" style="border-top:1px solid var(--line);padding-top:10px">
          <span class="row small" style="gap:8px">${ava(p.resp, "sm")} ${nome(p.resp)}</span>
          <span class="tiny muted-3">${fmtDataCurta(p.ini)} → ${fmtDataCurta(p.fim)}</span>
        </div>
      </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Projetos & Eventos</h2><p>Iniciativas de ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "projetos") ? `<button class="btn" id="novo">${ic("plus")} Novo projeto</button>` : ""}
      </div>
      <div class="seg" style="margin-bottom:16px">
        ${["todos", "planejamento", "andamento", "concluido"].map(f =>
          `<button class="${filtro === f ? "on" : ""}" data-f="${f}">${({ todos: "Todos", planejamento: "Planejamento", andamento: "Em andamento", concluido: "Concluídos" })[f]}</button>`).join("")}
      </div>
      ${lista.length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("gift") + "<p>Nenhum projeto neste filtro.</p></div>"}`;

    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filtro = b.dataset.f; render(); });
    const n = el.querySelector("#novo"); if (n) n.onclick = () => form();
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(DB.projetos.find(x => x.id === b.dataset.ed)));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir", "Remover este projeto/evento?", () => {
      DB.projetos = DB.projetos.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu projeto"); toast("Removido.", "ok"); render();
    }, "Excluir"));
  }

  function form(p) {
    const ed = !!p;
    const resps = DB.usuarios.filter(u => u.ativo);
    const selU = new Set(ed ? p.us : (App.unidadeId === "all" ? ["par"] : [App.unidadeId]));
    const body = `
      <label class="field"><span>Nome</span><input id="f-n" value="${ed ? p.nome : ""}" placeholder="Ex.: Festa Junina Paroquial" /></label>
      <label class="field"><span>Descrição</span><textarea id="f-d">${ed ? p.desc : ""}</textarea></label>
      <div class="grid-3">
        <label class="field"><span>Tipo</span><select id="f-t"><option value="projeto" ${ed && p.tipo === "projeto" ? "selected" : ""}>Projeto</option><option value="evento" ${ed && p.tipo === "evento" ? "selected" : ""}>Evento</option></select></label>
        <label class="field"><span>Status</span><select id="f-s">
          <option value="planejamento" ${ed && p.status === "planejamento" ? "selected" : ""}>Planejamento</option>
          <option value="andamento" ${ed && p.status === "andamento" ? "selected" : ""}>Em andamento</option>
          <option value="concluido" ${ed && p.status === "concluido" ? "selected" : ""}>Concluído</option></select></label>
        <label class="field"><span>Responsável</span><select id="f-r">${resps.map(u => `<option value="${u.id}" ${ed && p.resp === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Início</span><input type="date" id="f-i" value="${ed ? p.ini : new Date().toISOString().slice(0, 10)}" /></label>
        <label class="field"><span>Término</span><input type="date" id="f-f" value="${ed ? p.fim : ""}" /></label>
      </div>
      <label class="field"><span>Unidades envolvidas</span></label>
      <div class="checks">${DB.unidades.map(u => `<label><input type="checkbox" value="${u.id}" ${selU.has(u.id) ? "checked" : ""}> ${u.nome}</label>`).join("")}</div>`;
    openModal(ed ? "Editar" : "Novo projeto/evento", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Criar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const us = [...m.querySelectorAll(".checks input:checked")].map(i => i.value);
      if (!us.length) return toast("Selecione ao menos uma unidade.", "err");
      const payload = { nome: n, desc: m.querySelector("#f-d").value.trim(), tipo: m.querySelector("#f-t").value, status: m.querySelector("#f-s").value,
        resp: m.querySelector("#f-r").value, ini: m.querySelector("#f-i").value, fim: m.querySelector("#f-f").value || m.querySelector("#f-i").value, us };
      if (ed) { Object.assign(p, payload); logAudit("Editou projeto", n); } else { DB.projetos.unshift({ id: Store.id("pr"), ...payload }); logAudit("Criou projeto", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
