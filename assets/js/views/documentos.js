/* Documentos — repositório por unidade e categoria. */
(window.Views = window.Views || {}).documentos = function (el) {
  window.setTitle("Documentos", "Repositório de arquivos");
  let busca = "", cat = "";

  const cats = () => [...new Set(DB.documentos.map(d => d.cat))].sort();
  const corTipo = { PDF: "#a02a3a", DOCX: "#2a5b9a", XLSX: "#2f7d53", PPTX: "#d67326" };

  function render() {
    let lista = DB.documentos.filter(d => App.unidadeId === "all" || d.u === App.unidadeId);
    if (cat) lista = lista.filter(d => d.cat === cat);
    if (busca) lista = lista.filter(d => d.nome.toLowerCase().includes(busca.toLowerCase()));
    lista.sort((a, b) => b.em.localeCompare(a.em));

    const linhas = lista.map(d => {
      const acoes = [`<button class="icon-btn" data-dl="${d.id}" title="Baixar">${ic("eye")}</button>`];
      if (can("excluir", "documentos")) acoes.push(`<button class="icon-btn" data-del="${d.id}" title="Excluir">${ic("trash")}</button>`);
      return `<tr>
        <td><div class="row" style="gap:10px"><div class="ii" style="width:34px;height:34px;border-radius:8px;background:${(corTipo[d.tipo] || "#888")}1a;color:${corTipo[d.tipo] || "#888"};display:grid;place-items:center">${ic("file")}</div>
          <div><div style="font-weight:600">${d.nome}</div><div class="tiny muted-3">${unidade(d.u).curto} · ${d.tam}</div></div></div></td>
        <td><span class="badge">${d.cat}</span></td>
        <td class="tiny muted-3">${d.tipo}</td>
        <td>${fmtData(d.em)}</td>
        <td class="tiny muted-3">${nome(d.autor)}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:4px">${acoes.join("")}</div></td>
      </tr>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Documentos</h2><p>${lista.length} arquivo(s) em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "documentos") ? `<button class="btn" id="novo">${ic("plus")} Enviar documento</button>` : ""}
      </div>
      <div class="card" style="margin-bottom:14px"><div class="card-b">
        <div class="row wrap" style="gap:10px">
          <div class="grow" style="position:relative;min-width:200px">
            <input id="f-busca" placeholder="Buscar documento…" value="${busca}" style="padding-left:34px" />
            <span style="position:absolute;left:10px;top:9px;color:var(--ink-3)">${ic("search")}</span>
          </div>
          <select id="f-cat" style="max-width:220px"><option value="">Todas as categorias</option>${cats().map(c => `<option ${cat === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        </div>
      </div></div>
      ${lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
        <thead><tr><th>Arquivo</th><th>Categoria</th><th>Tipo</th><th>Atualizado</th><th>Autor</th><th></th></tr></thead>
        <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("folder") + "<p>Nenhum documento encontrado.</p></div>"}`;

    const fb = el.querySelector("#f-busca"); fb.oninput = () => { busca = fb.value; const p = fb.selectionStart; render(); const nb = el.querySelector("#f-busca"); nb.focus(); nb.setSelectionRange(p, p); };
    el.querySelector("#f-cat").onchange = (e) => { cat = e.target.value; render(); };
    const n = el.querySelector("#novo"); if (n) n.onclick = () => form();
    el.querySelectorAll("[data-dl]").forEach(b => b.onclick = () => toast("Prévia/Download disponível na versão com backend (Supabase Storage).", ""));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => confirmar("Excluir documento", "Remover este arquivo do repositório?", () => {
      DB.documentos = DB.documentos.filter(x => x.id !== b.dataset.del); Store.save(); logAudit("Excluiu documento"); toast("Removido.", "ok"); render();
    }, "Excluir"));
  }

  function form() {
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const body = `
      <label class="field"><span>Nome do arquivo</span><input id="f-n" placeholder="Ex.: Ata da reunião.pdf" /></label>
      <div class="grid-3">
        <label class="field"><span>Tipo</span><select id="f-t"><option>PDF</option><option>DOCX</option><option>XLSX</option><option>PPTX</option></select></label>
        <label class="field"><span>Categoria</span><input id="f-c" list="cats" placeholder="Ex.: Atas" /><datalist id="cats">${cats().map(c => `<option>${c}</option>`).join("")}</datalist></label>
        <label class="field"><span>Unidade</span><select id="f-u">${us.map(u => `<option value="${u.id}">${u.nome}</option>`).join("")}</select></label>
      </div>
      <div class="aviso informativo"><div class="small">${ic("alert", "")} Nesta demonstração os arquivos são apenas registrados (sem upload). O envio real entra na fase com Supabase Storage.</div></div>`;
    openModal("Enviar documento", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Registrar</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      DB.documentos.unshift({ id: Store.id("d"), u: m.querySelector("#f-u").value, nome: n, cat: m.querySelector("#f-c").value.trim() || "Geral",
        tipo: m.querySelector("#f-t").value, tam: (Math.floor(Math.random() * 900) + 80) + " KB", em: new Date().toISOString().slice(0, 10), autor: App.userId });
      Store.save(); logAudit("Enviou documento", n); toast("Documento registrado.", "ok"); closeModal(); render();
    };
  }

  render();
};
