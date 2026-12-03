/* Catequese — turmas, etapas, catequistas e encontros. */
(window.Views = window.Views || {}).catequese = function (el) {
  window.setTitle("Catequese", "Turmas e formação");

  function render() {
    const lista = DB.catequese.filter(t => App.unidadeId === "all" || t.u === App.unidadeId);
    const totAlunos = lista.reduce((s, t) => s + t.alunos, 0);
    const linhas = lista.map(t => {
      const acoes = [];
      if (can("editar", "catequese")) acoes.push(`<button class="icon-btn" data-ed="${t.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "catequese")) acoes.push(`<button class="icon-btn" data-del="${t.id}" title="Excluir">${ic("trash")}</button>`);
      return `<tr>
        <td><div style="font-weight:600">${t.nome}</div><div class="tiny muted-3">${unidade(t.u).curto}</div></td>
        <td><span class="badge azul">${t.etapa}</span></td>
        <td><span class="row" style="gap:8px">${ava(t.catequista, "sm")} ${nome(t.catequista)}</span></td>
        <td>${t.dia}, ${t.hora}</td>
        <td class="r"><strong>${t.alunos}</strong></td>
        <td class="r">${t.encontros}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:4px">${acoes.join("")}</div></td>
      </tr>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Catequese</h2><p>${lista.length} turma(s) · ${totAlunos} catequizandos em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "catequese") ? `<button class="btn" id="nova">${ic("plus")} Nova turma</button>` : ""}
      </div>
      ${lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
        <thead><tr><th>Turma</th><th>Etapa</th><th>Catequista</th><th>Encontro</th><th class="r">Alunos</th><th class="r">Encontros</th><th></th></tr></thead>
        <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("book") + "<p>Nenhuma turma nesta unidade.</p></div>"}`;

    const n = el.querySelector("#nova"); if (n) n.onclick = () => form();
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(DB.catequese.find(x => x.id === b.dataset.ed)));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir turma", "Remover esta turma?", () => {
      DB.catequese = DB.catequese.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu turma"); toast("Removida.", "ok"); render();
    }, "Excluir"));
  }

  function form(t) {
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
      <div class="grid-3">
        <label class="field"><span>Dia</span><select id="f-d">${dias.map(d => `<option ${ed && t.dia === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <label class="field"><span>Horário</span><input type="time" id="f-h" value="${ed ? t.hora : "14:00"}" /></label>
        <label class="field"><span>Nº de alunos</span><input type="number" id="f-a" value="${ed ? t.alunos : 15}" min="0" /></label>
      </div>`;
    openModal(ed ? "Editar turma" : "Nova turma", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const payload = { nome: n, etapa: m.querySelector("#f-et").value, u: m.querySelector("#f-u").value, catequista: m.querySelector("#f-c").value,
        dia: m.querySelector("#f-d").value, hora: m.querySelector("#f-h").value, alunos: +m.querySelector("#f-a").value || 0 };
      if (ed) { Object.assign(t, payload); logAudit("Editou turma", n); } else { DB.catequese.push({ id: Store.id("t"), encontros: 0, ...payload }); logAudit("Criou turma", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
