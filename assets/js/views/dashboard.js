/* Painel inicial — adaptado à unidade selecionada e ao perfil. */
(window.Views = window.Views || {}).dashboard = function (el) {
  const HOJE = new Date().toISOString().slice(0, 10);
  const consolidado = App.unidadeId === "all";
  const uNome = consolidado ? "Visão consolidada da paróquia" : unidade(App.unidadeId).nome;
  window.setTitle("Painel inicial", uNome);

  const eventos = DB.eventos.filter(e => inUnit(e) && e.data >= HOJE).sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
  const reservas = DB.reservas.filter(r => inUnit(r) && r.data >= HOJE).sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
  const solic = DB.solicitacoes.filter(s => inUnit(s) && s.status === "pendente");
  const avisos = DB.avisos.filter(a => (App.unidadeId === "all" || a.alvo.includes(App.unidadeId)) && a.expira >= HOJE)
    .sort((a, b) => b.publicado.localeCompare(a.publicado));
  const projetos = DB.projetos.filter(p => inUnit(p) && p.status !== "concluido");

  const stat = (icon, n, l, bg, fg) =>
    `<div class="stat"><div class="ic-wrap" style="background:${bg};color:${fg}">${ic(icon)}</div>
     <div class="n">${n}</div><div class="l">${l}</div></div>`;

  const stats = `<div class="stats">
    ${consolidado ? stat("church", 4, "Comunidades ativas", "#eef1fb", "#27336b") : stat("calendar", eventos.length, "Próximos eventos", "#eef1fb", "#27336b")}
    ${stat("megaphone", avisos.length, "Avisos vigentes", "#faf4e2", "#9a6b12")}
    ${stat("building", reservas.length, "Reservas agendadas", "#e7f3ec", "#2f7d53")}
    ${stat("inbox", solic.length, "Solicitações pendentes", "#f6e3e6", "#a02a3a")}
  </div>`;

  // próximos eventos
  const evHTML = eventos.slice(0, 6).map(e => {
    const t = META.TIPO_EVENTO[e.tipo] || { label: e.tipo, cor: "#888" };
    return `<div class="item">
      <div class="ii" style="background:${t.cor}1a;color:${t.cor}">${ic("calendar")}</div>
      <div class="grow"><div class="t">${e.titulo}</div>
        <div class="s">${fmtDataLonga(e.data)} · ${e.ini}${e.local ? " · " + e.local : ""}</div></div>
      <span class="badge" style="background:${t.cor}1a;color:${t.cor}">${t.label}</span>
    </div>`;
  }).join("") || "<div class='empty'>Sem eventos futuros nesta unidade.</div>";

  // avisos
  const avHTML = avisos.slice(0, 4).map(a =>
    `<div class="aviso ${a.prioridade}"><div class="tt">${a.titulo}</div>
     <div class="muted small" style="margin-top:3px">${a.descricao.slice(0, 110)}${a.descricao.length > 110 ? "…" : ""}</div>
     <div class="mt">${ic("user", "")} ${nome(a.autor)} · ${fmtData(a.publicado)}</div></div>`).join("")
    || "<div class='empty'>Nenhum aviso vigente.</div>";

  // reservas próximas
  const resHTML = reservas.slice(0, 5).map(r => {
    const am = DB.ambientes.find(x => x.id === r.am) || {};
    return `<div class="item"><div class="ii">${ic("building")}</div>
      <div class="grow"><div class="t">${am.nome || "—"}</div>
      <div class="s">${fmtDataCurta(r.data)} · ${r.ini}–${r.fim} · ${r.finalidade}</div></div>
      ${statusBadge(r.status)}</div>`;
  }).join("") || "<div class='empty'>Nenhuma reserva agendada.</div>";

  // consolidado por comunidade
  let consolidadoCard = "";
  if (consolidado) {
    const linhas = DB.unidades.map(u => {
      const ev = DB.eventos.filter(e => (e.us || [e.u]).includes(u.id) && e.data >= HOJE).length;
      const rs = DB.reservas.filter(r => r.u === u.id && r.data >= HOJE).length;
      const ps = DB.pastorais.filter(p => (p.comunidades || []).includes(u.id)).length;
      const sp = DB.solicitacoes.filter(s => s.u === u.id && s.status === "pendente").length;
      return `<tr>
        <td><span class="row" style="gap:8px"><span class="u-dot" style="width:10px;height:10px;border-radius:50%;background:${u.cor}"></span>${u.nome}</span></td>
        <td class="r">${ev}</td><td class="r">${rs}</td><td class="r">${ps}</td>
        <td class="r">${sp ? `<span class="badge warn">${sp}</span>` : "0"}</td></tr>`;
    }).join("");
    consolidadoCard = `<div class="card">
      <div class="card-h"><h3>Visão geral por unidade</h3><span class="badge azul">Consolidado</span></div>
      <div class="card-b flush"><table class="tbl">
        <thead><tr><th>Unidade</th><th class="r">Eventos</th><th class="r">Reservas</th><th class="r">Pastorais</th><th class="r">Pend.</th></tr></thead>
        <tbody>${linhas}</tbody></table></div></div>`;
  }

  // personalizado por perfil
  let pessoalCard = "";
  if (App.role === "catequista") {
    const turmas = DB.catequese.filter(t => t.catequista === App.userId);
    pessoalCard = secaoLista("Minhas turmas de catequese", turmas.map(t =>
      `<div class="item"><div class="ii" style="background:#e7f3ec;color:#2f7d53">${ic("book")}</div>
       <div class="grow"><div class="t">${t.nome}</div><div class="s">${t.dia}, ${t.hora} · ${t.alunos} catequizandos</div></div></div>`).join("")
      || "<div class='empty'>Você ainda não tem turmas.</div>");
  } else if (App.role === "coord_pastoral") {
    const ps = DB.pastorais.filter(p => p.coordGeral === App.userId || Object.values(p.coords || {}).includes(App.userId) || (p.membros || []).includes(App.userId));
    pessoalCard = secaoLista("Minhas pastorais", ps.map(p =>
      `<div class="item"><div class="ii" style="background:var(--azul-050);color:var(--azul)">${ic("users")}</div>
       <div class="grow"><div class="t">${p.nome}</div><div class="s">${(p.membros || []).length} membros · ${p.reuniao}</div></div></div>`).join("")
      || "<div class='empty'>Nenhuma pastoral sob sua coordenação.</div>");
  } else {
    pessoalCard = secaoLista("Projetos em andamento", projetos.slice(0, 5).map(p =>
      `<div class="item"><div class="ii" style="background:#faf4e2;color:#9a6b12">${ic("gift")}</div>
       <div class="grow"><div class="t">${p.nome}</div><div class="s">${(p.us || []).length > 1 ? "Compartilhado · " : ""}resp. ${nome(p.resp)}</div></div>
       ${statusBadge(p.status)}</div>`).join("") || "<div class='empty'>Sem projetos ativos.</div>");
  }

  function secaoLista(titulo, corpo, acao) {
    return `<div class="card"><div class="card-h"><h3>${titulo}</h3>${acao || ""}</div><div class="card-b">${corpo}</div></div>`;
  }

  const u = getUser(App.userId);
  const ignora = ["pe.","pe","padre","pr.","pr","fr.","fr","dom","diác.","diac.","irmã","irma","irmão","irmao","são","sao"];
  const primeiroNome = (u.nome.split(/\s+/).find(w => !ignora.includes(w.toLowerCase())) || u.nome.split(" ")[0]);
  el.innerHTML = `
    <div class="page-head">
      <h2>Paz e bem, ${primeiroNome}!</h2>
      <p>${consolidado ? "Você está vendo a visão consolidada de toda a paróquia." : "Você está em " + unidade(App.unidadeId).nome + "."} Perfil: <strong>${META.PERFIS[App.role].label}</strong>.</p>
    </div>
    ${stats}
    <div style="height:16px"></div>
    <div class="cols">
      <div class="stack">
        ${secaoLista("Próximos eventos e celebrações", evHTML, `<a class="btn ghost small" onclick="navigate('calendario')">Ver calendário</a>`)}
        ${consolidadoCard}
      </div>
      <div class="stack">
        ${secaoLista("Mural de avisos", avHTML, `<a class="btn ghost small" onclick="navigate('avisos')">Ver todos</a>`)}
        ${secaoLista("Próximas reservas", resHTML, `<a class="btn ghost small" onclick="navigate('reservas')">Ver reservas</a>`)}
        ${pessoalCard}
      </div>
    </div>`;
};
