/* Calendário paroquial — visão mês, tipos de evento, filtro por unidade. */
(window.Views = window.Views || {}).calendario = function (el) {
  window.setTitle("Calendário", "Celebrações e atividades");
  const MESL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  const hoje = new Date();
  let ano = hoje.getFullYear(), mes = hoje.getMonth();
  let tipoFiltro = "";
  const pad = n => String(n).padStart(2, "0");

  function eventosDoMes() {
    const pre = `${ano}-${pad(mes + 1)}-`;
    return DB.eventos.filter(e => inUnit(e) && e.data.startsWith(pre) && (!tipoFiltro || e.tipo === tipoFiltro));
  }

  function render() {
    const prim = new Date(ano, mes, 1).getDay();
    const dias = new Date(ano, mes + 1, 0).getDate();
    const hojeIso = new Date().toISOString().slice(0, 10);
    const evs = eventosDoMes();
    const porDia = {};
    evs.forEach(e => (porDia[+e.data.slice(8, 10)] = porDia[+e.data.slice(8, 10)] || []).push(e));

    let cells = "";
    for (let i = 0; i < prim; i++) cells += `<div class="cal-cell off"></div>`;
    for (let d = 1; d <= dias; d++) {
      const iso = `${ano}-${pad(mes + 1)}-${pad(d)}`;
      const list = (porDia[d] || []).sort((a, b) => a.ini.localeCompare(b.ini));
      const evHTML = list.slice(0, 3).map(e => {
        const t = META.TIPO_EVENTO[e.tipo] || { cor: "#888", label: e.tipo };
        return `<div class="cal-ev" style="background:${t.cor}1a;color:${t.cor}" data-ev="${e.id}">${e.ini} ${e.titulo}</div>`;
      }).join("");
      const mais = list.length > 3 ? `<div class="tiny muted-3" style="margin-top:2px;cursor:pointer" data-dia="${d}">+${list.length - 3} mais</div>` : "";
      cells += `<div class="cal-cell ${iso === hojeIso ? "today" : ""}"><div class="dnum">${d}</div>${evHTML}${mais}</div>`;
    }

    const legenda = Object.keys(META.TIPO_EVENTO).filter(t => evs.some(e => e.tipo === t)).map(t => {
      const o = META.TIPO_EVENTO[t];
      return `<span class="pill ${tipoFiltro === t ? "on" : ""}" data-tipo="${t}"><span class="u-dot" style="width:9px;height:9px;border-radius:50%;background:${o.cor}"></span>${o.label}</span>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Calendário</h2><p>${App.unidadeId === "all" ? "Todas as unidades" : unidade(App.unidadeId).nome}.</p></div>
        ${can("criar", "calendario") ? `<button class="btn" id="novo-ev">${ic("plus")} Novo evento</button>` : ""}
      </div>
      <div class="card" style="margin-bottom:14px"><div class="card-b">
        <div class="spread">
          <div class="row">
            <button class="icon-btn" id="prev">${ic("back")}</button>
            <strong style="font-size:16px;min-width:160px;text-align:center">${MESL[mes]} ${ano}</strong>
            <button class="icon-btn" id="next" style="transform:scaleX(-1)">${ic("back")}</button>
            <button class="btn ghost small" id="hoje">Hoje</button>
          </div>
          <div class="row wrap" style="gap:6px">
            ${tipoFiltro ? `<span class="pill on" data-tipo="">Limpar filtro ${ic("x","")}</span>` : ""}
            ${legenda}
          </div>
        </div>
      </div></div>
      <div class="cal">
        <div class="cal-head">${["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(d => `<div>${d}</div>`).join("")}</div>
        <div class="cal-grid">${cells}</div>
      </div>`;

    el.querySelector("#prev").onclick = () => { mes--; if (mes < 0) { mes = 11; ano--; } render(); };
    el.querySelector("#next").onclick = () => { mes++; if (mes > 11) { mes = 0; ano++; } render(); };
    el.querySelector("#hoje").onclick = () => { ano = hoje.getFullYear(); mes = hoje.getMonth(); render(); };
    const nv = el.querySelector("#novo-ev"); if (nv) nv.onclick = () => form();
    el.querySelectorAll("[data-tipo]").forEach(b => b.onclick = () => { tipoFiltro = b.dataset.tipo; render(); });
    el.querySelectorAll("[data-ev]").forEach(b => b.onclick = () => detalhe(b.dataset.ev));
    el.querySelectorAll("[data-dia]").forEach(b => b.onclick = () => diaLista(+b.dataset.dia, porDia[+b.dataset.dia] || []));
  }

  const podeParticipacao = () => can("editar", "calendario") || ["admin_plataforma", "admin_paroquial", "paroco", "coord_comunidade", "coord_pastoral"].includes(App.role);
  const podeCancelar = (e) => can("excluir", "calendario") || e.por === App.userId || window.paroLevel() || App.role === "coord_comunidade" ||
    (e.participacoes || []).some(pid => { const p = DB.pastorais.find(x => x.id === pid); return p && (p.coordGeral === App.userId || Object.values(p.coords || {}).includes(App.userId)); });

  function detalhe(id) {
    const e = DB.eventos.find(x => x.id === id); const t = META.TIPO_EVENTO[e.tipo] || { label: e.tipo, cor: "#888" };
    const us = (e.us || [e.u]).map(u => `<span class="badge" style="background:${unidade(u).cor}1a;color:${unidade(u).cor}">${unidade(u).curto}</span>`).join(" ");
    // escala (missa)
    let escalaHTML = "";
    if (e.tipo === "missa" && e.escala && Object.keys(e.escala).length) {
      const itens = window.escalaItens(e);
      escalaHTML = `<h4 style="font-size:13px;margin:14px 0 6px;color:var(--ink-2)">Escala litúrgica</h4>` +
        (DB.missaFuncoes || []).filter(f => (e.escala[f.id] || []).length).map(f => {
          const its = itens.filter(x => x.fid === f.id);
          if (f.ordenada && its.length > 1)
            return its.map(x => `<div class="mb-row"><span class="grow"><strong>${x.label}</strong></span><span class="small">${uname(x.uid)}</span></div>`).join("");
          return `<div class="mb-row"><span class="grow"><strong>${f.nome}</strong></span><span class="small">${its.map(x => uname(x.uid)).join(", ")}</span></div>`;
        }).join("");
    }
    // participações (pastorais associadas)
    let partHTML = "";
    if ((e.participacoes || []).length) {
      partHTML = `<h4 style="font-size:13px;margin:14px 0 6px;color:var(--ink-2)">Participação de grupos</h4>
        <div class="row wrap" style="gap:6px">${e.participacoes.map(pid => { const p = DB.pastorais.find(x => x.id === pid); return `<span class="badge gold">${ic("users","")} ${p ? p.nome : pid}</span>`; }).join("")}</div>`;
    }
    const podeEscala = e.tipo === "missa" && can("editar", "missas");
    const foot = `${podeEscala ? `<button class="btn ghost" data-esc>${ic("chalice")} Editar escala</button>` : ""}${podeParticipacao() ? `<button class="btn ghost" data-part>${ic("users")} Registrar participação</button>` : ""}${podeCancelar(e) ? `<button class="btn danger" data-del>Cancelar/Excluir</button>` : ""}`;
    openModal(e.titulo, `
      <div class="row wrap" style="gap:8px;margin-bottom:12px"><span class="badge" style="background:${t.cor}1a;color:${t.cor}">${t.label}</span>${us}</div>
      <div class="stack" style="gap:10px">
        <div class="row">${ic("calendar")} <span>${fmtDataLonga(e.data)}</span></div>
        <div class="row">${ic("clock")} <span>${e.ini}${e.fim ? "–" + e.fim : ""}</span></div>
        ${e.local ? `<div class="row">${ic("pin")} <span>${e.local}</span></div>` : ""}
        ${e.desc ? `<p class="muted">${e.desc}</p>` : ""}
      </div>${escalaHTML}${partHTML}`, foot);
    const m = document.getElementById("modal");
    const dl = m.querySelector("[data-del]");
    if (dl) dl.onclick = () => confirmar("Cancelar evento", "Deseja cancelar/excluir “" + e.titulo + "”? Isto libera o horário do ambiente, se houver.", () => {
      DB.eventos = DB.eventos.filter(x => x.id !== id); Store.save(); logAudit("Cancelou evento", e.titulo); toast("Evento cancelado.", "ok"); closeModal(); render();
    }, "Cancelar evento");
    const pb = m.querySelector("[data-part]");
    if (pb) pb.onclick = () => participacao(e);
    const eb = m.querySelector("[data-esc]");
    if (eb) eb.onclick = () => window.abrirEscalaMissa(e.id, () => { detalhe(e.id); render(); });
  }

  function participacao(e) {
    const alvoUs = e.us || [e.u];
    let ps = DB.pastorais.filter(p => (p.comunidades || []).some(c => alvoUs.includes(c)));
    if (!ps.length) ps = DB.pastorais;
    const sel = new Set(e.participacoes || []);
    openModal("Registrar participação — " + e.titulo, `
      <p class="small muted" style="margin-top:0">Associe grupos/pastorais a esta atividade. Todos os membros verão o compromisso no painel pessoal deles.</p>
      <div class="checks">${ps.map(p => `<label><input type="checkbox" class="pck" value="${p.id}" ${sel.has(p.id) ? "checked" : ""}> ${p.nome} <span class="tiny muted-3">(${(p.membros || []).length} membros)</span></label>`).join("")}</div>`,
      `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Salvar</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = () => detalhe(e.id);
    m.querySelector("[data-s]").onclick = () => {
      e.participacoes = [...m.querySelectorAll(".pck:checked")].map(c => c.value);
      Store.save(); logAudit("Registrou participação", e.titulo); toast("Participação registrada.", "ok"); detalhe(e.id); render();
    };
  }

  function diaLista(d, list) {
    const corpo = list.sort((a, b) => a.ini.localeCompare(b.ini)).map(e => {
      const t = META.TIPO_EVENTO[e.tipo] || { cor: "#888", label: e.tipo };
      return `<div class="slot"><span class="time">${e.ini}</span><div class="grow"><div style="font-weight:600">${e.titulo}</div><div class="tiny muted-3">${t.label}${e.local ? " · " + e.local : ""}</div></div></div>`;
    }).join("");
    openModal(`${d} de ${MESL[mes]}`, corpo);
  }

  function form() {
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const ambs = DB.ambientes.filter(a => (App.unidadeId === "all" || a.u === App.unidadeId) && a.status === "ativo");
    const pats = DB.pastorais.filter(p => App.unidadeId === "all" || (p.comunidades || []).includes(App.unidadeId));
    const body = `
      <label class="field"><span>Título</span><input id="f-t" placeholder="Ex.: Reunião do grupo de jovens" /></label>
      <div class="grid-2">
        <label class="field"><span>Tipo</span><select id="f-tipo">${Object.keys(META.TIPO_EVENTO).map(k => `<option value="${k}">${META.TIPO_EVENTO[k].label}</option>`).join("")}</select></label>
        <label class="field"><span>Data</span><input type="date" id="f-d" value="${ano}-${pad(mes + 1)}-${pad(Math.min(hoje.getDate(), new Date(ano, mes + 1, 0).getDate()))}" /></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Início</span><input type="time" id="f-i" value="19:00" /></label>
        <label class="field"><span>Término</span><input type="time" id="f-f" value="21:00" /></label>
      </div>
      <label class="field"><span>Local</span><select id="f-amb"><option value="">— Digitar manualmente —</option>${ambs.map(a => `<option value="${a.id}">${a.nome} (${unidade(a.u).curto})</option>`).join("")}</select></label>
      <label class="field" id="loc-man"><span>Local (texto)</span><input id="f-l" placeholder="Ex.: Pátio da matriz" /></label>
      <label class="field"><span>Grupo/pastoral responsável (opcional)</span><select id="f-grp"><option value="">Nenhum</option>${pats.map(p => `<option value="${p.id}">${p.nome}</option>`).join("")}</select></label>
      <p class="tiny muted-3">Se escolher um ambiente, o horário é verificado contra a agenda dele (reservas pendentes também bloqueiam). O grupo responsável vê o compromisso no painel dos membros.</p>
      <label class="field"><span>Unidades</span></label>
      <div class="checks">${us.map(u => `<label><input type="checkbox" value="${u.id}" ${(App.unidadeId === u.id) ? "checked" : ""}> ${u.nome}</label>`).join("")}</div>
      <div id="f-warn"></div>`;
    openModal("Novo evento", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Adicionar</button>`, true);
    const m = document.getElementById("modal");
    const ambSel = m.querySelector("#f-amb"), locMan = m.querySelector("#loc-man");
    const toggleLoc = () => { locMan.style.display = ambSel.value ? "none" : ""; };
    ambSel.onchange = toggleLoc; toggleLoc();
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const t = m.querySelector("#f-t").value.trim();
      const us2 = [...m.querySelectorAll(".checks input:checked")].map(i => i.value);
      if (!t) return toast("Informe o título.", "err");
      if (!us2.length) return toast("Selecione ao menos uma unidade.", "err");
      const data = m.querySelector("#f-d").value, ini = m.querySelector("#f-i").value, fim = m.querySelector("#f-f").value;
      const ambId = ambSel.value;
      let local = ambId ? (DB.ambientes.find(a => a.id === ambId) || {}).nome : m.querySelector("#f-l").value.trim();
      if (ambId && fim && fim <= ini) return toast("O término deve ser após o início.", "err");
      if (ambId && fim) {
        const c = window.conflitoAmbiente(ambId, data, ini, fim);
        if (c) { m.querySelector("#f-warn").innerHTML = `<div class="aviso urgente"><div class="tt">Conflito de horário</div><div class="small">O ambiente já tem “${c.label}” (${c.ini}–${c.fim})${c.status === "pendente" ? " — reserva pendente" : ""} nesta data.</div></div>`; return; }
      }
      const grp = m.querySelector("#f-grp").value;
      DB.eventos.push({ id: Store.id("ev"), us: us2, tipo: m.querySelector("#f-tipo").value, titulo: t,
        data, ini, fim, local, ambiente: ambId || null, desc: "", por: App.userId, participacoes: grp ? [grp] : [] });
      Store.save(); logAudit("Criou evento", t); toast("Evento adicionado.", "ok"); closeModal(); render();
    };
  }

  render();
};
