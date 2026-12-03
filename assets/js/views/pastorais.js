/* Pastorais & Grupos — coordenador, membros, reuniões. */
(window.Views = window.Views || {}).pastorais = function (el) {
  window.setTitle("Pastorais & Grupos", "Organização pastoral");

  function render() {
    const lista = DB.pastorais.filter(p => App.unidadeId === "all" || p.u === App.unidadeId);
    const cards = lista.map(p => {
      const acoes = [];
      if (can("editar", "pastorais")) acoes.push(`<button class="icon-btn" data-ed="${p.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "pastorais")) acoes.push(`<button class="icon-btn" data-del="${p.id}" title="Excluir">${ic("trash")}</button>`);
      return `<div class="card"><div class="card-b">
        <div class="spread" style="align-items:flex-start">
          <div class="row" style="gap:10px">
            <div class="ii" style="background:${unidade(p.u).cor}1a;color:${unidade(p.u).cor};width:40px;height:40px;border-radius:10px;display:grid;place-items:center">${ic("users")}</div>
            <div><h3 style="font-size:15px">${p.nome}</h3><div class="tiny muted-3">${unidade(p.u).curto}</div></div>
          </div>
          <div class="row" style="gap:4px">${acoes.join("")}</div>
        </div>
        <p class="muted small" style="margin:10px 0">${p.desc}</p>
        <div class="row" style="gap:10px;border-top:1px solid var(--line);padding-top:10px">
          ${ava(p.coord, "sm")}
          <div class="grow"><div class="small" style="font-weight:600">${nome(p.coord)}</div><div class="tiny muted-3">Coordenador(a)</div></div>
          <div class="center"><div style="font-weight:700;font-size:16px">${p.membros}</div><div class="tiny muted-3">membros</div></div>
        </div>
        <div class="small muted" style="margin-top:10px">${ic("clock", "")} Reunião: ${p.reuniao}</div>
      </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Pastorais & Grupos</h2><p>${lista.length} grupo(s) em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "pastorais") ? `<button class="btn" id="nova">${ic("plus")} Nova pastoral</button>` : ""}
      </div>
      ${lista.length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("users") + "<p>Nenhuma pastoral nesta unidade.</p></div>"}`;

    const n = el.querySelector("#nova"); if (n) n.onclick = () => form();
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(DB.pastorais.find(x => x.id === b.dataset.ed)));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir pastoral", "Remover este grupo?", () => {
      DB.pastorais = DB.pastorais.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu pastoral"); toast("Removido.", "ok"); render();
    }, "Excluir"));
  }

  function form(p) {
    const ed = !!p;
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const coords = DB.usuarios.filter(u => u.ativo);
    const body = `
      <label class="field"><span>Nome da pastoral/grupo</span><input id="f-n" value="${ed ? p.nome : ""}" placeholder="Ex.: Pastoral da Juventude" /></label>
      <label class="field"><span>Descrição</span><textarea id="f-d" placeholder="Finalidade do grupo">${ed ? p.desc : ""}</textarea></label>
      <div class="grid-2">
        <label class="field"><span>Unidade</span><select id="f-u">${us.map(u => `<option value="${u.id}" ${ed && p.u === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
        <label class="field"><span>Coordenador(a)</span><select id="f-c">${coords.map(u => `<option value="${u.id}" ${ed && p.coord === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Nº de membros</span><input type="number" id="f-m" value="${ed ? p.membros : 1}" min="1" /></label>
        <label class="field"><span>Reuniões</span><input id="f-r" value="${ed ? p.reuniao : ""}" placeholder="Ex.: Sextas, 19h30" /></label>
      </div>`;
    openModal(ed ? "Editar pastoral" : "Nova pastoral", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const payload = { nome: n, desc: m.querySelector("#f-d").value.trim(), u: m.querySelector("#f-u").value,
        coord: m.querySelector("#f-c").value, membros: +m.querySelector("#f-m").value || 1, reuniao: m.querySelector("#f-r").value.trim() };
      if (ed) { Object.assign(p, payload); logAudit("Editou pastoral", n); } else { DB.pastorais.push({ id: Store.id("p"), ...payload }); logAudit("Criou pastoral", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
