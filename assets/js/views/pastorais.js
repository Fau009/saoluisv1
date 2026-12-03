/* Pastorais & Grupos — comunidades atendidas, coordenador geral e por comunidade, membros. */
(window.Views = window.Views || {}).pastorais = function (el) {
  window.setTitle("Pastorais & Grupos", "Organização pastoral");

  const canManage = (p) => can("editar", "pastorais") || p.coordGeral === App.userId || Object.values(p.coords || {}).includes(App.userId);

  function render() {
    const lista = DB.pastorais.filter(p => App.unidadeId === "all" || (p.comunidades || []).includes(App.unidadeId));
    const cards = lista.map(p => {
      const acoes = [];
      if (can("editar", "pastorais")) acoes.push(`<button class="icon-btn" data-ed="${p.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "pastorais")) acoes.push(`<button class="icon-btn" data-del="${p.id}" title="Excluir">${ic("trash")}</button>`);
      const coordLinha = p.coordGeral
        ? `<div class="row" style="gap:10px;border-top:1px solid var(--line);padding-top:10px">${ava(p.coordGeral, "sm")}
             <div class="grow"><div class="small" style="font-weight:600">${nome(p.coordGeral)}</div><div class="tiny muted-3">Coordenador(a) geral</div></div></div>`
        : `<div class="tiny muted-3" style="border-top:1px solid var(--line);padding-top:10px">Coordenação por comunidade</div>`;
      return `<div class="card"><div class="card-b">
        <div class="spread" style="align-items:flex-start">
          <div class="row" style="gap:10px">
            <div class="ii" style="background:var(--azul-050);color:var(--azul);width:40px;height:40px;border-radius:10px;display:grid;place-items:center">${ic("users")}</div>
            <div><h3 style="font-size:15px">${p.nome}</h3>
            <div class="row wrap" style="gap:4px;margin-top:3px">${(p.comunidades || []).map(u => `<span class="badge" style="background:${unidade(u).cor}1a;color:${unidade(u).cor}">${unidade(u).curto}</span>`).join("")}</div></div>
          </div>
          <div class="row" style="gap:4px">${acoes.join("")}</div>
        </div>
        <p class="muted small" style="margin:10px 0">${p.desc}</p>
        ${coordLinha}
        <div class="spread" style="margin-top:10px">
          <span class="small muted">${ic("users","")} ${(p.membros || []).length} membros · ${ic("clock","")} ${p.reuniao}</span>
          <button class="btn ghost small" data-det="${p.id}">Detalhes</button>
        </div>
      </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Pastorais & Grupos</h2><p>${lista.length} grupo(s) em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "pastorais") ? `<button class="btn" id="nova">${ic("plus")} Nova pastoral</button>` : ""}
      </div>
      ${lista.length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("users") + "<p>Nenhuma pastoral nesta unidade.</p></div>"}`;

    const n = el.querySelector("#nova"); if (n) n.onclick = () => form();
    el.querySelectorAll("[data-det]").forEach(b => b.onclick = () => detalhe(b.dataset.det));
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(DB.pastorais.find(x => x.id === b.dataset.ed)));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir pastoral", "Remover este grupo?", () => {
      DB.pastorais = DB.pastorais.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu pastoral"); toast("Removido.", "ok"); render();
    }, "Excluir"));
  }

  function detalhe(id) {
    const p = DB.pastorais.find(x => x.id === id);
    const gestor = canManage(p);
    const coordsHTML = (p.comunidades || []).map(u => {
      const c = (p.coords || {})[u];
      return `<div class="mb-row"><span class="u-dot" style="width:10px;height:10px;border-radius:50%;background:${unidade(u).cor}"></span>
        <span class="grow"><strong>${unidade(u).curto}</strong></span>
        ${c ? `<span class="row" style="gap:8px">${ava(c, "sm")} ${nome(c)}</span>` : '<span class="tiny muted-3">sem coordenador</span>'}</div>`;
    }).join("");
    const membrosHTML = (p.membros || []).length ? (p.membros || []).map(m =>
      `<div class="mb-row">${ava(m, "sm")}<span class="grow">${nome(m)}</span>
        ${gestor ? `<button class="icon-btn" data-rm="${m}" title="Remover">${ic("x")}</button>` : ""}</div>`).join("")
      : "<div class='tiny muted-3'>Nenhum membro cadastrado.</div>";
    const naoMembros = DB.usuarios.filter(u => u.ativo && !(p.membros || []).includes(u.id));
    const addHTML = gestor ? `<div class="row" style="gap:8px;margin-top:10px">
      <select id="add-mb" class="grow"><option value="">Adicionar membro…</option>${naoMembros.map(u => `<option value="${u.id}">${u.nome}</option>`).join("")}</select>
      <button class="btn small" id="add-mb-btn">${ic("plus")} Incluir</button></div>` : "";

    openModal(p.nome, `
      <p class="muted" style="margin-top:0">${p.desc}</p>
      <div class="row wrap" style="gap:6px;margin-bottom:14px">${(p.comunidades || []).map(u => `<span class="badge" style="background:${unidade(u).cor}1a;color:${unidade(u).cor}">${unidade(u).curto}</span>`).join("")}</div>
      ${p.coordGeral ? `<div class="mb-row"><span class="grow"><strong>Coordenador(a) geral</strong></span><span class="row" style="gap:8px">${ava(p.coordGeral, "sm")} ${nome(p.coordGeral)}</span></div>` : ""}
      <h4 style="font-size:13px;margin:14px 0 4px;color:var(--ink-2)">Coordenação por comunidade</h4>
      ${coordsHTML}
      <h4 style="font-size:13px;margin:16px 0 4px;color:var(--ink-2)">Membros (${(p.membros || []).length})</h4>
      <div id="mb-list">${membrosHTML}</div>
      ${addHTML}`, "", true);

    const m = document.getElementById("modal");
    const refreshMembros = () => { detalhe(id); };
    m.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { p.membros = p.membros.filter(x => x !== b.dataset.rm); Store.save(); logAudit("Removeu membro de pastoral", p.nome); refreshMembros(); render(); });
    const addBtn = m.querySelector("#add-mb-btn");
    if (addBtn) addBtn.onclick = () => { const v = m.querySelector("#add-mb").value; if (!v) return; if (!p.membros.includes(v)) p.membros.push(v); Store.save(); logAudit("Incluiu membro em pastoral", p.nome); toast("Membro incluído.", "ok"); refreshMembros(); render(); };
  }

  function form(p) {
    const ed = !!p;
    const users = DB.usuarios.filter(u => u.ativo);
    const selCom = new Set(ed ? p.comunidades : (App.unidadeId === "all" ? ["par"] : [App.unidadeId]));
    const comRows = DB.unidades.map(u => {
      const coordSel = ed && p.coords ? p.coords[u.id] : "";
      return `<div class="row" style="gap:10px;margin-bottom:6px">
        <label style="display:flex;align-items:center;gap:8px;min-width:200px;cursor:pointer"><input type="checkbox" class="com-ck" value="${u.id}" ${selCom.has(u.id) ? "checked" : ""} style="width:auto"> ${u.nome}</label>
        <select class="coord-sel grow" data-u="${u.id}"><option value="">Coordenador da comunidade…</option>${users.map(x => `<option value="${x.id}" ${coordSel === x.id ? "selected" : ""}>${x.nome}</option>`).join("")}</select>
      </div>`;
    }).join("");
    const body = `
      <label class="field"><span>Nome da pastoral/grupo</span><input id="f-n" value="${ed ? p.nome : ""}" placeholder="Ex.: Pastoral da Juventude" /></label>
      <label class="field"><span>Descrição</span><textarea id="f-d">${ed ? p.desc : ""}</textarea></label>
      <div class="grid-2">
        <label class="field"><span>Coordenador(a) geral (paroquial)</span><select id="f-cg"><option value="">Nenhum (coordenação por comunidade)</option>${users.map(x => `<option value="${x.id}" ${ed && p.coordGeral === x.id ? "selected" : ""}>${x.nome}</option>`).join("")}</select></label>
        <label class="field"><span>Reuniões</span><input id="f-r" value="${ed ? p.reuniao : ""}" placeholder="Ex.: Sextas, 19h30" /></label>
      </div>
      <label class="field"><span>Comunidades atendidas e coordenação</span></label>
      ${comRows}`;
    openModal(ed ? "Editar pastoral" : "Nova pastoral", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`, true);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const comunidades = [...m.querySelectorAll(".com-ck:checked")].map(i => i.value);
      if (!comunidades.length) return toast("Selecione ao menos uma comunidade.", "err");
      const coords = {};
      m.querySelectorAll(".coord-sel").forEach(s => { if (comunidades.includes(s.dataset.u) && s.value) coords[s.dataset.u] = s.value; });
      const payload = { nome: n, desc: m.querySelector("#f-d").value.trim(), reuniao: m.querySelector("#f-r").value.trim(),
        coordGeral: m.querySelector("#f-cg").value, comunidades, coords };
      if (ed) { Object.assign(p, payload); logAudit("Editou pastoral", n); }
      else { DB.pastorais.push({ id: Store.id("p"), membros: [], ...payload }); logAudit("Criou pastoral", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
