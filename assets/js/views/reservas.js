/* Ambientes & Reservas — config, disponibilidade, recorrência, grupo responsável, conflito e cancelamento. */
(window.Views = window.Views || {}).reservas = function (el) {
  window.setTitle("Ambientes & Reservas", "Gestão de espaços");
  const HOJE = new Date().toISOString().slice(0, 10);
  const pad = n => String(n).padStart(2, "0");
  let aba = "reservas";

  const ambientesEscopo = () => DB.ambientes.filter(a => App.unidadeId === "all" || a.u === App.unidadeId);
  const reservasEscopo = () => DB.reservas.filter(r => inUnit(r));
  const ocupadas = (amId, data) => window.ocupacoesDia(amId, data);
  const conflito = (amId, data, ini, fim, ignoreId) => window.conflitoAmbiente(amId, data, ini, fim, ignoreId);
  const coordPast = (pid) => { const p = DB.pastorais.find(x => x.id === pid); return p && (p.coordGeral === App.userId || Object.values(p.coords || {}).includes(App.userId)); };
  const podeCancelar = (r) => can("editar", "reservas") || r.por === App.userId || window.paroLevel() || App.role === "coord_comunidade" || (r.pastoral && coordPast(r.pastoral));

  function freeGaps(horario, oc) {
    const h = horario || { ini: "07:00", fim: "22:00" };
    let cursor = h.ini; const gaps = [];
    oc.forEach(o => { if (o.ini > cursor) gaps.push({ ini: cursor, fim: o.ini }); if (o.fim > cursor) cursor = o.fim; });
    if (cursor < h.fim) gaps.push({ ini: cursor, fim: h.fim });
    return gaps;
  }

  function render() {
    const pend = reservasEscopo().filter(r => r.status === "pendente");
    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Ambientes & Reservas</h2><p>${App.unidadeId === "all" ? "Todas as unidades" : unidade(App.unidadeId).nome}.</p></div>
        ${aba === "reservas" && can("criar", "reservas") ? `<button class="btn" id="nova">${ic("plus")} Solicitar reserva</button>` : ""}
        ${aba === "ambientes" && can("criar", "reservas") ? `<button class="btn" id="novo-am">${ic("plus")} Novo ambiente</button>` : ""}
      </div>
      <div class="tabs">
        <button class="${aba === "reservas" ? "on" : ""}" data-a="reservas">Reservas ${pend.length ? `<span class="badge warn" style="margin-left:4px">${pend.length}</span>` : ""}</button>
        <button class="${aba === "ambientes" ? "on" : ""}" data-a="ambientes">Ambientes</button>
      </div>
      <div id="aba-body"></div>`;
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { aba = b.dataset.a; render(); });
    const n1 = el.querySelector("#nova"); if (n1) n1.onclick = () => formReserva();
    const n2 = el.querySelector("#novo-am"); if (n2) n2.onclick = () => formAmbiente();
    aba === "reservas" ? renderReservas() : renderAmbientes();
  }

  function renderReservas() {
    const body = document.getElementById("aba-body");
    const podeAprovar = can("aprovar", "reservas");
    const lista = reservasEscopo().sort((a, b) => (b.data + b.ini).localeCompare(a.data + a.ini));
    const linhas = lista.map(r => {
      const am = DB.ambientes.find(x => x.id === r.am) || {};
      const grp = r.pastoral ? (DB.pastorais.find(p => p.id === r.pastoral) || {}).nome : "";
      const acoes = [];
      if (podeAprovar && r.status === "pendente") acoes.push(`<button class="btn small gold" data-ap="${r.id}">Aprovar</button><button class="btn small ghost" data-rc="${r.id}">Recusar</button>`);
      if ((r.status === "aprovada" || r.status === "pendente") && podeCancelar(r)) acoes.push(`<button class="btn small ghost" data-cc="${r.id}">Cancelar</button>`);
      return `<tr>
        <td><div style="font-weight:600">${am.nome || "—"}</div><div class="tiny muted-3">${unidade(r.u).curto}</div></td>
        <td><div>${fmtData(r.data)}${r.recId ? ` <span class="badge" title="Recorrente">${ic("refresh","")}</span>` : ""}</div><div class="tiny muted-3">${r.ini}–${r.fim}</div></td>
        <td>${r.finalidade}<div class="tiny muted-3">${r.part} pessoas · ${uname(r.por)}${grp ? " · <strong>" + grp + "</strong>" : ""}</div></td>
        <td>${statusBadge(r.status)}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:6px">${acoes.join("") || `<button class="icon-btn" data-dispo="${r.am}" title="Disponibilidade">${ic("calendar")}</button>`}</div></td>
      </tr>`;
    }).join("");
    body.innerHTML = lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
      <thead><tr><th>Ambiente</th><th>Data</th><th>Finalidade</th><th>Status</th><th></th></tr></thead>
      <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("building") + "<p>Nenhuma reserva nesta unidade.</p></div>";
    body.querySelectorAll("[data-ap]").forEach(b => b.onclick = () => decidir(b.dataset.ap, "aprovada"));
    body.querySelectorAll("[data-rc]").forEach(b => b.onclick = () => decidir(b.dataset.rc, "recusada"));
    body.querySelectorAll("[data-cc]").forEach(b => b.onclick = () => cancelar(DB.reservas.find(x => x.id === b.dataset.cc)));
    body.querySelectorAll("[data-dispo]").forEach(b => b.onclick = () => dispo(b.dataset.dispo));
  }

  function decidir(id, status) {
    const r = DB.reservas.find(x => x.id === id); r.status = status;
    const s = DB.solicitacoes.find(x => x.ref === id); if (s) s.status = status === "aprovada" ? "aprovada" : "recusada";
    Store.save(); logAudit(status === "aprovada" ? "Aprovou reserva" : "Recusou reserva", r.finalidade);
    toast(status === "aprovada" ? "Reserva aprovada." : "Reserva recusada.", "ok"); render();
  }

  function cancelar(r) {
    const irmas = r.recId ? DB.reservas.filter(x => x.recId === r.recId && x.data >= r.data && x.status !== "cancelada" && x.status !== "recusada") : [];
    const fazer = (todas) => {
      const alvo = todas ? irmas : [r];
      alvo.forEach(x => { x.status = "cancelada"; const s = DB.solicitacoes.find(y => y.ref === x.id); if (s) s.status = "recusada"; });
      Store.save(); logAudit("Cancelou reserva" + (todas ? " (recorrência)" : ""), r.finalidade);
      toast(todas ? `${alvo.length} reservas canceladas.` : "Reserva cancelada.", "ok"); closeModal(); render();
    };
    if (r.recId && irmas.length > 1) {
      openModal("Cancelar reserva recorrente", `<p class="muted" style="margin-top:0">Esta reserva faz parte de uma recorrência (${irmas.length} datas a partir de ${fmtData(r.data)}). O que deseja cancelar?</p>`,
        `<button class="btn ghost" data-um>Somente este dia</button><button class="btn danger" data-todas>Esta e as seguintes</button>`);
      const m = document.getElementById("modal");
      m.querySelector("[data-um]").onclick = () => fazer(false);
      m.querySelector("[data-todas]").onclick = () => fazer(true);
    } else {
      confirmar("Cancelar reserva", "Confirmar o cancelamento desta reserva?", () => fazer(false), "Cancelar reserva");
    }
  }

  function renderAmbientes() {
    const body = document.getElementById("aba-body");
    const cards = ambientesEscopo().map(a => {
      const cover = a.img ? `style="background-image:url('${a.img}')"` : "";
      const h = a.horario || { ini: "07:00", fim: "22:00" };
      return `<div class="card com-card"><div class="amb-cover" ${cover}>${a.img ? "" : `<div class="amb-ph">${ic(a.igreja ? "chalice" : "building")}</div>`}</div>
      <div class="card-b">
        <div class="spread"><h3 style="font-size:15px">${a.nome}${a.igreja ? ' <span class="badge gold">Igreja</span>' : ""}</h3>${statusBadge(a.status)}</div>
        <div class="small muted" style="margin:8px 0 4px">${ic("pin", "")} ${a.local} · capacidade ${a.cap}</div>
        <div class="tiny muted-3" style="margin-bottom:10px">${ic("clock","")} Uso ${h.ini}–${h.fim}</div>
        <div class="row wrap" style="gap:6px">${(a.recursos || []).map(r => `<span class="badge">${r}</span>`).join("")}</div>
        <div class="row" style="gap:8px;margin-top:12px">
          <button class="btn ghost small" data-dispo="${a.id}">${ic("calendar")} Disponibilidade</button>
          ${can("criar", "reservas") ? `<button class="btn ghost small" data-reservar="${a.id}">Reservar</button>` : ""}
          ${can("editar", "reservas") ? `<button class="icon-btn" data-ed="${a.id}" title="Editar">${ic("edit")}</button>` : ""}
        </div>
      </div></div>`;
    }).join("");
    body.innerHTML = ambientesEscopo().length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("building") + "<p>Nenhum ambiente nesta unidade.</p></div>";
    body.querySelectorAll("[data-dispo]").forEach(b => b.onclick = () => dispo(b.dataset.dispo));
    body.querySelectorAll("[data-reservar]").forEach(b => b.onclick = () => formReserva(b.dataset.reservar));
    body.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => formAmbiente(DB.ambientes.find(x => x.id === b.dataset.ed)));
  }

  function dispo(amId, ano, mes) {
    const am = DB.ambientes.find(x => x.id === amId);
    const now = new Date();
    if (ano == null) { ano = now.getFullYear(); mes = now.getMonth(); }
    const h = am.horario || { ini: "07:00", fim: "22:00" };
    const prim = new Date(ano, mes, 1).getDay(), dias = new Date(ano, mes + 1, 0).getDate();
    const MESL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    let cells = "";
    for (let i = 0; i < prim; i++) cells += `<div class="cal-cell off"></div>`;
    for (let d = 1; d <= dias; d++) {
      const iso = `${ano}-${pad(mes + 1)}-${pad(d)}`;
      const oc = ocupadas(amId, iso); const gaps = freeGaps(h, oc); const passado = iso < HOJE;
      let chip;
      if (passado) chip = `<div class="tiny muted-3">—</div>`;
      else if (!oc.length) chip = `<div class="cal-ev" style="background:var(--ok-bg);color:var(--ok)">Livre</div>`;
      else if (!gaps.length) chip = `<div class="cal-ev" style="background:var(--danger-bg);color:var(--danger)">Cheio</div>`;
      else chip = `<div class="cal-ev" style="background:var(--warn-bg);color:var(--warn)">${oc.length} ocupação(ões)</div><div class="tiny" style="color:var(--ok)">livre</div>`;
      cells += `<div class="cal-cell ${iso === HOJE ? "today" : ""}" ${passado ? "" : `data-dia="${iso}" style="cursor:pointer"`}><div class="dnum">${d}</div>${chip}</div>`;
    }
    openModal("Disponibilidade — " + am.nome, `
      <p class="small muted" style="margin-top:0">${ic("pin","")} ${am.local} · capacidade ${am.cap} · uso ${h.ini}–${h.fim}</p>
      <div class="spread" style="margin-bottom:10px">
        <div class="row"><button class="icon-btn" data-prev>${ic("back")}</button>
          <strong style="min-width:150px;text-align:center">${MESL[mes]} ${ano}</strong>
          <button class="icon-btn" data-next style="transform:scaleX(-1)">${ic("back")}</button></div>
        <div class="row wrap" style="gap:6px"><span class="badge ok">Livre</span><span class="badge warn">Parcial</span><span class="badge danger">Cheio</span></div>
      </div>
      <div class="cal"><div class="cal-head">${["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(x => `<div>${x}</div>`).join("")}</div>
      <div class="cal-grid">${cells}</div></div>
      <p class="tiny muted-3" style="margin-bottom:0">Clique num dia para ver horários livres e reservar.</p>`, "", true);
    const m = document.getElementById("modal");
    m.querySelector("[data-prev]").onclick = () => { let nm = mes - 1, na = ano; if (nm < 0) { nm = 11; na--; } dispo(amId, na, nm); };
    m.querySelector("[data-next]").onclick = () => { let nm = mes + 1, na = ano; if (nm > 11) { nm = 0; na++; } dispo(amId, na, nm); };
    m.querySelectorAll("[data-dia]").forEach(c => c.onclick = () => diaDetalhe(amId, c.dataset.dia, ano, mes));
  }

  function diaDetalhe(amId, data, ano, mes) {
    const am = DB.ambientes.find(x => x.id === amId);
    const h = am.horario || { ini: "07:00", fim: "22:00" };
    const oc = ocupadas(amId, data); const gaps = freeGaps(h, oc);
    const ocHTML = oc.length ? oc.map(o => `<div class="slot"><span class="time">${o.ini}–${o.fim}</span>
      <div class="grow"><div style="font-weight:600">${o.label}</div><div class="tiny muted-3">${o.kind === "evento" ? "Evento" : "Reserva"}</div></div>
      ${o.status === "pendente" ? statusBadge("pendente") : ""}</div>`).join("") : "<div class='tiny muted-3'>Nada ocupado neste dia.</div>";
    const gapsHTML = gaps.length ? gaps.map(g => `<div class="slot" style="border-color:var(--ok)">
      <span class="time" style="color:var(--ok)">${g.ini}–${g.fim}</span><div class="grow"><div class="small" style="color:var(--ok);font-weight:600">Horário livre</div></div>
      ${can("criar","reservas") ? `<button class="btn small gold" data-g="${g.ini}|${g.fim}">Reservar</button>` : ""}</div>`).join("")
      : "<div class='tiny muted-3'>Sem horários livres.</div>";
    openModal("Disponibilidade — " + fmtDataLonga(data), `
      <h4 style="font-size:13px;margin:0 0 6px;color:var(--ink-2)">Ocupações do dia</h4>${ocHTML}
      <h4 style="font-size:13px;margin:16px 0 6px;color:var(--ink-2)">Horários livres (uso ${h.ini}–${h.fim})</h4>${gapsHTML}`,
      `<button class="btn ghost" data-back>Voltar ao mês</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-back]").onclick = () => dispo(amId, ano, mes);
    m.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const [i, f] = b.dataset.g.split("|"); closeModal(); formReserva(amId, { data, ini: i, fim: f }); });
  }

  function formReserva(amId, pre) {
    const ams = ambientesEscopo().filter(a => a.status === "ativo");
    if (!ams.length) return toast("Não há ambientes ativos nesta unidade.", "err");
    pre = pre || {};
    const pats = DB.pastorais.filter(p => App.unidadeId === "all" || (p.comunidades || []).includes(App.unidadeId));
    const body = `
      <label class="field"><span>Ambiente</span><select id="f-am">${ams.map(a => `<option value="${a.id}" ${a.id === amId ? "selected" : ""}>${a.nome} — ${unidade(a.u).curto}</option>`).join("")}</select></label>
      <div class="grid-3">
        <label class="field"><span>Data</span><input type="date" id="f-data" value="${pre.data || HOJE}" /></label>
        <label class="field"><span>Início</span><input type="time" id="f-ini" value="${pre.ini || "19:00"}" /></label>
        <label class="field"><span>Término</span><input type="time" id="f-fim" value="${pre.fim || "21:00"}" /></label>
      </div>
      <label class="field"><span>Finalidade</span><input id="f-fin" placeholder="Ex.: Reunião da pastoral" /></label>
      <div class="grid-2">
        <label class="field"><span>Participantes (estimativa)</span><input type="number" id="f-part" value="20" min="1" /></label>
        <label class="field"><span>Grupo/pastoral responsável</span><select id="f-grp"><option value="">Nenhum</option>${pats.map(p => `<option value="${p.id}">${p.nome}</option>`).join("")}</select></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Repetir</span><select id="f-rec">
          <option value="nao">Não repetir</option><option value="semanal">Semanalmente</option>
          <option value="quinzenal">Quinzenalmente</option><option value="mensal">Mensalmente</option></select></label>
        <label class="field" id="ate-wrap" style="display:none"><span>Repetir até</span><input type="date" id="f-ate" /></label>
      </div>
      <label class="field"><span>Observações</span><textarea id="f-obs" placeholder="Opcional"></textarea></label>
      <div id="f-warn"></div>`;
    openModal("Solicitar reserva", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Enviar solicitação</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("#f-rec").onchange = (e) => { m.querySelector("#ate-wrap").style.display = e.target.value === "nao" ? "none" : ""; };
    m.querySelector("[data-s]").onclick = () => {
      const am = m.querySelector("#f-am").value, data = m.querySelector("#f-data").value, ini = m.querySelector("#f-ini").value, fim = m.querySelector("#f-fim").value;
      const fin = m.querySelector("#f-fin").value.trim();
      if (!data || !ini || !fim || !fin) return toast("Preencha ambiente, data, horário e finalidade.", "err");
      if (fim <= ini) return toast("O término deve ser após o início.", "err");
      const rec = m.querySelector("#f-rec").value, ate = m.querySelector("#f-ate").value;
      let datas = [data];
      if (rec !== "nao") {
        if (!ate || ate < data) return toast("Informe a data final da recorrência.", "err");
        datas = []; let cur = new Date(data + "T12:00"); const fimDt = new Date(ate + "T12:00"); let guard = 0;
        while (cur <= fimDt && guard++ < 120) {
          datas.push(`${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`);
          if (rec === "semanal") cur.setDate(cur.getDate() + 7); else if (rec === "quinzenal") cur.setDate(cur.getDate() + 14); else cur.setMonth(cur.getMonth() + 1);
        }
      }
      const amObj = DB.ambientes.find(x => x.id === am);
      const recId = rec !== "nao" ? Store.id("rec") : null;
      const pastoral = m.querySelector("#f-grp").value || null;
      const autoAprova = can("aprovar", "reservas");
      let criadas = 0, conflitos = 0;
      datas.forEach(dt => {
        if (conflito(am, dt, ini, fim)) { conflitos++; return; }
        const r = { id: Store.id("r"), am, u: amObj.u, data: dt, ini, fim, finalidade: fin, resp: getUser(App.userId).nome,
          part: +m.querySelector("#f-part").value || 1, status: autoAprova ? "aprovada" : "pendente", por: App.userId, obs: m.querySelector("#f-obs").value.trim(), recId, pastoral };
        DB.reservas.unshift(r); criadas++;
        if (r.status === "pendente") DB.solicitacoes.unshift({ id: Store.id("s"), tipo: "reserva", titulo: "Reserva — " + amObj.nome, u: amObj.u, solicitante: App.userId, data: HOJE, status: "pendente", ref: r.id });
      });
      if (!criadas) { m.querySelector("#f-warn").innerHTML = `<div class="aviso urgente"><div class="tt">Conflito de horário</div><div class="small">As datas escolhidas já estão ocupadas neste ambiente (inclui reservas pendentes e eventos).</div></div>`; return; }
      Store.save(); logAudit("Solicitou reserva" + (recId ? " (recorrente)" : ""), fin);
      let msg = criadas === 1 ? (autoAprova ? "Reserva criada e aprovada." : "Solicitação enviada.") : `${criadas} reservas criadas${autoAprova ? " e aprovadas" : ""}.`;
      if (conflitos) msg += ` ${conflitos} data(s) ignorada(s) por conflito.`;
      toast(msg, "ok"); closeModal(); render();
    };
  }

  function formAmbiente(am) {
    const ed = !!am;
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const h = (ed && am.horario) || { ini: "07:00", fim: "22:00" };
    const body = `
      ${window.imgField(ed ? am.img : "", "Imagem do ambiente")}
      <label class="field"><span>Nome do ambiente</span><input id="f-n" value="${ed ? am.nome.replace(/"/g, "&quot;") : ""}" placeholder="Ex.: Salão Paroquial" /></label>
      <div class="grid-2">
        <label class="field"><span>Unidade</span><select id="f-u">${us.map(u => `<option value="${u.id}" ${ed && am.u === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>
        <label class="field"><span>Capacidade máxima</span><input type="number" id="f-c" value="${ed ? am.cap : 50}" min="1" /></label>
      </div>
      <label class="field"><span>Localização</span><input id="f-l" value="${ed ? (am.local || "").replace(/"/g, "&quot;") : ""}" placeholder="Ex.: Matriz — térreo" /></label>
      <label class="field"><span>Acessórios do ambiente (separados por vírgula)</span><input id="f-r" value="${ed ? (am.recursos || []).join(", ") : ""}" placeholder="Som, Projetor, Cozinha" /></label>
      <div class="grid-2">
        <label class="field"><span>Disponibilidade — início</span><input type="time" id="f-hi" value="${h.ini}" /></label>
        <label class="field"><span>Disponibilidade — fim</span><input type="time" id="f-hf" value="${h.fim}" /></label>
      </div>
      ${ed ? `<label class="field"><span>Situação</span><select id="f-st"><option value="ativo" ${am.status === "ativo" ? "selected" : ""}>Ativo</option><option value="manutencao" ${am.status === "manutencao" ? "selected" : ""}>Em manutenção</option></select></label>` : ""}`;
    openModal(ed ? "Editar ambiente" : "Novo ambiente", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Cadastrar"}</button>`, true);
    const m = document.getElementById("modal");
    window.bindImgFields(m);
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const hi = m.querySelector("#f-hi").value || "07:00", hf = m.querySelector("#f-hf").value || "22:00";
      if (hf <= hi) return toast("O fim do uso deve ser após o início.", "err");
      const payload = { u: m.querySelector("#f-u").value, nome: n, cap: +m.querySelector("#f-c").value || 1,
        local: m.querySelector("#f-l").value.trim(), recursos: m.querySelector("#f-r").value.split(",").map(s => s.trim()).filter(Boolean),
        horario: { ini: hi, fim: hf }, img: m.querySelector("[data-img]").dataset.img || "" };
      if (ed) { payload.status = m.querySelector("#f-st").value; Object.assign(am, payload); logAudit("Editou ambiente", n); }
      else { DB.ambientes.push({ id: Store.id("am"), status: "ativo", ...payload }); logAudit("Cadastrou ambiente", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
