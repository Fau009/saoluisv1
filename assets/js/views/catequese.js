/* Catequese — turmas, catequizandos (com responsável) e eventos da turma. */
(window.Views = window.Views || {}).catequese = function (el) {
  window.setTitle("Catequese", "Turmas e formação");
  let aba = "turmas";
  const turmasEscopo = () => DB.catequese.filter(t => App.unidadeId === "all" || t.u === App.unidadeId);
  const czEscopo = () => DB.catequizandos.filter(c => App.unidadeId === "all" || c.u === App.unidadeId);
  const czDaTurma = (tid) => DB.catequizandos.filter(c => c.turma === tid).length;
  const podeGerir = can("criar", "catequese") || can("editar", "catequese");
  const idade = (nasc) => { if (!nasc) return "—"; const d = new Date(nasc); return (Math.floor((Date.now() - d) / 31557600000)) + " anos"; };

  function render() {
    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Catequese</h2><p>${App.unidadeId === "all" ? "Toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        <div class="row" style="gap:8px">
          ${aba === "turmas" && can("criar", "catequese") ? `<button class="btn" id="nova-t">${ic("plus")} Nova turma</button>` : ""}
          ${aba === "catequizandos" && podeGerir ? `<button class="btn" id="novo-cz">${ic("plus")} Novo catequizando</button>` : ""}
        </div>
      </div>
      <div class="tabs">
        <button class="${aba === "turmas" ? "on" : ""}" data-a="turmas">Turmas</button>
        <button class="${aba === "catequizandos" ? "on" : ""}" data-a="catequizandos">Catequizandos</button>
      </div>
      <div id="aba-body"></div>`;
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { aba = b.dataset.a; render(); });
    const nt = el.querySelector("#nova-t"); if (nt) nt.onclick = () => formTurma();
    const ncz = el.querySelector("#novo-cz"); if (ncz) ncz.onclick = () => formCz();
    aba === "turmas" ? renderTurmas() : renderCz();
  }

  function renderTurmas() {
    const body = document.getElementById("aba-body");
    const lista = turmasEscopo();
    const linhas = lista.map(t => {
      const acoes = [];
      if (podeGerir) acoes.push(`<button class="btn small ghost" data-ev="${t.id}">${ic("calendar")} Evento</button>`);
      if (can("editar", "catequese")) acoes.push(`<button class="icon-btn" data-ed="${t.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "catequese")) acoes.push(`<button class="icon-btn" data-del="${t.id}" title="Excluir">${ic("trash")}</button>`);
      return `<tr>
        <td><div style="font-weight:600">${t.nome}</div><div class="tiny muted-3">${unidade(t.u).curto}</div></td>
        <td><span class="badge azul">${t.etapa}</span></td>
        <td><span class="row" style="gap:8px">${ava(t.catequista, "sm")} ${nome(t.catequista)}</span></td>
        <td>${t.dia}, ${t.hora}</td>
        <td class="r"><strong>${czDaTurma(t.id)}</strong></td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:4px">${acoes.join("")}</div></td>
      </tr>`;
    }).join("");
    body.innerHTML = lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
      <thead><tr><th>Turma</th><th>Etapa</th><th>Catequista</th><th>Encontro</th><th class="r">Catequizandos</th><th></th></tr></thead>
      <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("book") + "<p>Nenhuma turma nesta unidade.</p></div>";
    body.querySelectorAll("[data-ev]").forEach(b => b.onclick = () => formEvento(DB.catequese.find(x => x.id === b.dataset.ev)));
    body.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => formTurma(DB.catequese.find(x => x.id === b.dataset.ed)));
    body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir turma", "Remover esta turma?", () => {
      DB.catequese = DB.catequese.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu turma"); toast("Removida.", "ok"); render();
    }, "Excluir"));
  }

  function renderCz() {
    const body = document.getElementById("aba-body");
    const lista = czEscopo();
    const linhas = lista.map(c => {
      const t = DB.catequese.find(x => x.id === c.turma);
      const acoes = [];
      if (can("editar", "catequese")) acoes.push(`<button class="icon-btn" data-ed="${c.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "catequese")) acoes.push(`<button class="icon-btn" data-del="${c.id}" title="Excluir">${ic("trash")}</button>`);
      return `<tr>
        <td><div style="font-weight:600">${c.nome}</div><div class="tiny muted-3">${unidade(c.u).curto} · ${idade(c.nasc)}</div></td>
        <td>${t ? t.nome : "—"}</td>
        <td>${t ? nome(t.catequista) : "—"}</td>
        <td><span class="row" style="gap:8px">${ava(c.responsavel, "sm")} ${nome(c.responsavel)}</span></td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:4px">${acoes.join("")}</div></td>
      </tr>`;
    }).join("");
    body.innerHTML = lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
      <thead><tr><th>Catequizando</th><th>Turma</th><th>Catequista</th><th>Responsável</th><th></th></tr></thead>
      <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("users") + "<p>Nenhum catequizando nesta unidade.</p></div>";
    body.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => formCz(DB.catequizandos.find(x => x.id === b.dataset.ed)));
    body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir catequizando", "Remover este registro?", () => {
      DB.catequizandos = DB.catequizandos.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu catequizando"); toast("Removido.", "ok"); render();
    }, "Excluir"));
  }

  function formTurma(t) {
    const ed = !!t;
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const cat = DB.usuarios.filter(u => u.ativo);
    const etapas = ["Iniciação", "Eucaristia", "Crisma", "Adultos"];
    const dias = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
    const body = `
      <label class="field"><span>Nome da turma</span><input id="f-n" value="${ed ? t.nome : ""}" placeholder="Ex.: Eucaristia — 1º ano" /></label>
      <div class="grid-2">
        <label class="field"><span>Etapa</span><select id="f-et">${etapas.map(e => `<option ${ed && t.etapa === e ? "selected" : ""}>${e}</option>`).join("")}</select></label>
        <label class="field"><span>Unidade</span><select id="f-u">${us.map(u => `<option value="${u.id}" ${ed && t.u === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      </div>
      <label class="field"><span>Catequista</span><select id="f-c">${cat.map(u => `<option value="${u.id}" ${ed && t.catequista === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      <div class="grid-2">
        <label class="field"><span>Dia</span><select id="f-d">${dias.map(d => `<option ${ed && t.dia === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <label class="field"><span>Horário</span><input type="time" id="f-h" value="${ed ? t.hora : "14:00"}" /></label>
      </div>`;
    openModal(ed ? "Editar turma" : "Nova turma", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const payload = { nome: n, etapa: m.querySelector("#f-et").value, u: m.querySelector("#f-u").value, catequista: m.querySelector("#f-c").value, dia: m.querySelector("#f-d").value, hora: m.querySelector("#f-h").value };
      if (ed) { Object.assign(t, payload); logAudit("Editou turma", n); } else { DB.catequese.push({ id: Store.id("t"), alunos: 0, encontros: 0, ...payload }); logAudit("Criou turma", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  function formCz(c) {
    const ed = !!c;
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const turmas = DB.catequese;
    const users = DB.usuarios.filter(u => u.ativo);
    const body = `
      <label class="field"><span>Nome do catequizando</span><input id="f-n" value="${ed ? c.nome.replace(/"/g, "&quot;") : ""}" /></label>
      <div class="grid-2">
        <label class="field"><span>Nascimento</span><input type="date" id="f-nasc" value="${ed ? (c.nasc || "") : ""}" /></label>
        <label class="field"><span>Comunidade</span><select id="f-u">${us.map(u => `<option value="${u.id}" ${ed && c.u === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      </div>
      <label class="field"><span>Turma</span><select id="f-t">${turmas.map(t => `<option value="${t.id}" ${ed && c.turma === t.id ? "selected" : ""}>${t.nome} — ${unidade(t.u).curto}</option>`).join("")}</select></label>
      <label class="field"><span>Responsável (pai/mãe)</span><select id="f-r">${users.map(u => `<option value="${u.id}" ${ed && c.responsavel === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
      <p class="tiny muted-3">O responsável vê os encontros da turma no painel inicial dele.</p>`;
    openModal(ed ? "Editar catequizando" : "Novo catequizando", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const tid = m.querySelector("#f-t").value; const t = DB.catequese.find(x => x.id === tid);
      const payload = { nome: n, nasc: m.querySelector("#f-nasc").value, u: m.querySelector("#f-u").value, turma: tid, responsavel: m.querySelector("#f-r").value };
      if (ed) { Object.assign(c, payload); logAudit("Editou catequizando", n); } else { DB.catequizandos.push({ id: Store.id("cz"), ...payload }); logAudit("Cadastrou catequizando", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  function formEvento(t) {
    const HOJE = new Date().toISOString().slice(0, 10);
    const body = `
      <p class="small muted" style="margin-top:0">Evento da turma <strong>${t.nome}</strong> (${unidade(t.u).curto}). Os responsáveis pelos catequizandos verão no painel deles.</p>
      <label class="field"><span>Título</span><input id="f-t" value="Encontro — ${t.nome}" /></label>
      <div class="grid-2">
        <label class="field"><span>Data</span><input type="date" id="f-d" value="${HOJE}" /></label>
        <label class="field"><span>Horário</span><input type="time" id="f-h" value="${t.hora || "14:00"}" /></label>
      </div>
      <label class="field"><span>Local</span><input id="f-l" placeholder="Opcional" /></label>`;
    openModal("Criar evento da turma", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Criar evento</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const tt = m.querySelector("#f-t").value.trim(), d = m.querySelector("#f-d").value;
      if (!tt || !d) return toast("Informe título e data.", "err");
      DB.eventos.push({ id: Store.id("ev"), us: [t.u], tipo: "catequese", titulo: tt, data: d, ini: m.querySelector("#f-h").value, fim: "", local: m.querySelector("#f-l").value.trim(), desc: "", turma: t.id });
      Store.save(); logAudit("Criou evento de catequese", tt); toast("Evento criado — visível aos responsáveis.", "ok"); closeModal(); render();
    };
  }

  render();
};
