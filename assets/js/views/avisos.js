/* Quadro de avisos — publicação, segmentação, prioridade, validade e confirmação de leitura. */
(window.Views = window.Views || {}).avisos = function (el) {
  window.setTitle("Quadro de avisos", "Comunicação interna");
  const HOJE = new Date().toISOString().slice(0, 10);
  let filtro = "todos";

  function alvoTags(a) {
    if (a.alvo.length === DB.unidades.length) return `<span class="badge azul">Toda a paróquia</span>`;
    return a.alvo.map(id => `<span class="badge" style="background:${unidade(id).cor}1a;color:${unidade(id).cor}">${unidade(id).curto}</span>`).join(" ");
  }
  const PRI = { urgente: ["danger", "Urgente"], importante: ["gold", "Importante"], informativo: ["", "Informativo"] };

  function render() {
    let lista = DB.avisos.filter(a => App.unidadeId === "all" || a.alvo.includes(App.unidadeId));
    if (filtro === "vigentes") lista = lista.filter(a => a.expira >= HOJE);
    if (filtro === "expirados") lista = lista.filter(a => a.expira < HOJE);
    if (["urgente", "importante", "informativo"].includes(filtro)) lista = lista.filter(a => a.prioridade === filtro);
    lista.sort((a, b) => b.publicado.localeCompare(a.publicado));

    const cards = lista.map(a => {
      const vig = a.expira >= HOJE;
      const liGive = a.lido.includes(App.userId);
      const confirmBtn = a.confirmar
        ? (liGive ? `<span class="badge ok">${ic("check", "")} Você confirmou</span>`
          : `<button class="btn small gold" data-ler="${a.id}">Confirmar leitura</button>`)
        : "";
      const leituraInfo = a.confirmar ? `<span class="tiny muted-3">${a.lido.length} confirmaç${a.lido.length === 1 ? "ão" : "ões"}</span>` : "";
      const acoes = [];
      if (can("editar", "avisos")) acoes.push(`<button class="icon-btn" data-ed="${a.id}" title="Editar">${ic("edit")}</button>`);
      if (can("excluir", "avisos")) acoes.push(`<button class="icon-btn" data-del="${a.id}" title="Excluir">${ic("trash")}</button>`);
      return `<div class="card" style="margin-bottom:14px">
        <div class="card-b">
          <div class="spread" style="align-items:flex-start">
            <div class="grow">
              <div class="row wrap" style="gap:8px;margin-bottom:6px">
                <span class="badge ${PRI[a.prioridade][0]}"><span class="dot"></span>${PRI[a.prioridade][1]}</span>
                ${alvoTags(a)}
                ${!vig ? `<span class="badge">Expirado</span>` : ""}
              </div>
              <h3 style="font-size:16px">${a.titulo}</h3>
              <p class="muted" style="margin:6px 0 0">${a.descricao}</p>
            </div>
            <div class="row" style="gap:6px">${acoes.join("")}</div>
          </div>
          <div class="spread" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">
            <div class="row small muted-3" style="gap:14px">
              <span>${ic("user", "")} ${uname(a.autor)}</span>
              <span>${ic("calendar", "")} Publicado ${fmtData(a.publicado)}</span>
              <span>${ic("clock", "")} Expira ${fmtData(a.expira)}</span>
              ${leituraInfo}
            </div>
            <div class="row" style="gap:8px">${confirmBtn}</div>
          </div>
        </div></div>`;
    }).join("") || "<div class='empty'>" + ic("megaphone") + "<p>Nenhum aviso neste filtro.</p></div>";

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Quadro de avisos</h2><p>Comunicados da ${App.unidadeId === "all" ? "paróquia e comunidades" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "avisos") ? `<button class="btn" id="novo">${ic("plus")} Novo aviso</button>` : ""}
      </div>
      <div class="seg" style="margin-bottom:16px">
        ${["todos", "vigentes", "urgente", "importante", "informativo", "expirados"].map(f =>
          `<button class="${filtro === f ? "on" : ""}" data-f="${f}">${({ todos: "Todos", vigentes: "Vigentes", urgente: "Urgentes", importante: "Importantes", informativo: "Informativos", expirados: "Expirados" })[f]}</button>`).join("")}
      </div>
      ${cards}`;

    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filtro = b.dataset.f; render(); });
    const nv = el.querySelector("#novo"); if (nv) nv.onclick = () => form();
    el.querySelectorAll("[data-ler]").forEach(b => b.onclick = () => {
      const a = DB.avisos.find(x => x.id === b.dataset.ler); if (!a.lido.includes(App.userId)) a.lido.push(App.userId);
      Store.save(); toast("Leitura confirmada.", "ok"); render();
    });
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(DB.avisos.find(x => x.id === b.dataset.ed)));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir aviso",
      "Deseja remover este aviso? Esta ação não pode ser desfeita.", () => {
        DB.avisos = DB.avisos.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu aviso"); toast("Aviso removido.", "ok"); render();
      }, "Excluir"));
  }

  function form(av) {
    const ed = !!av;
    const alvoSet = new Set(ed ? av.alvo : (App.unidadeId === "all" ? ["par"] : [App.unidadeId]));
    const body = `
      <label class="field"><span>Título</span><input id="f-t" value="${ed ? av.titulo.replace(/"/g, "&quot;") : ""}" placeholder="Ex.: Novena de Natal" /></label>
      <label class="field"><span>Descrição</span><textarea id="f-d" placeholder="Conteúdo do comunicado…">${ed ? av.descricao : ""}</textarea></label>
      <div class="grid-2">
        <label class="field"><span>Prioridade</span><select id="f-p">
          <option value="informativo">Informativo</option><option value="importante">Importante</option><option value="urgente">Urgente</option>
        </select></label>
        <label class="field"><span>Expira em</span><input type="date" id="f-e" value="${ed ? av.expira : ""}" /></label>
      </div>
      <label class="field"><span>Direcionar para</span></label>
      <div class="checks" style="margin-bottom:12px">
        ${DB.unidades.map(u => `<label><input type="checkbox" value="${u.id}" ${alvoSet.has(u.id) ? "checked" : ""}> ${u.nome}</label>`).join("")}
      </div>
      <label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-c" style="width:auto" ${ed && av.confirmar ? "checked" : ""}> Exigir confirmação de leitura</label>`;
    openModal(ed ? "Editar aviso" : "Novo aviso", body,
      `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Publicar"}</button>`);
    const m = document.getElementById("modal");
    if (ed) m.querySelector("#f-p").value = av.prioridade;
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const t = m.querySelector("#f-t").value.trim();
      const alvo = [...m.querySelectorAll(".checks input:checked")].map(i => i.value);
      if (!t) return toast("Informe o título.", "err");
      if (!alvo.length) return toast("Selecione ao menos uma unidade.", "err");
      const payload = {
        titulo: t, descricao: m.querySelector("#f-d").value.trim(), prioridade: m.querySelector("#f-p").value,
        alvo, confirmar: m.querySelector("#f-c").checked, expira: m.querySelector("#f-e").value || new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10)
      };
      if (ed) { Object.assign(av, payload); logAudit("Editou aviso", t); toast("Aviso atualizado.", "ok"); }
      else {
        DB.avisos.unshift({ id: Store.id("a"), autor: App.userId, publicado: new Date().toISOString().slice(0, 10), lido: [], ...payload });
        logAudit("Publicou aviso", t); toast("Aviso publicado.", "ok");
      }
      Store.save(); closeModal(); render();
    };
  }

  render();
};
