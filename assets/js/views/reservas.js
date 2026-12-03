/* Ambientes & Reservas — cadastro, disponibilidade, solicitação, conflito e aprovação. */
(window.Views = window.Views || {}).reservas = function (el) {
  window.setTitle("Ambientes & Reservas", "Gestão de espaços");
  const HOJE = new Date().toISOString().slice(0, 10);
  let aba = "reservas";

  const ambientesEscopo = () => DB.ambientes.filter(a => App.unidadeId === "all" || a.u === App.unidadeId);
  const reservasEscopo = () => DB.reservas.filter(r => inUnit(r));
  const overlap = (i1, f1, i2, f2) => i1 < f2 && i2 < f1;

  function conflito(amId, data, ini, fim, ignoreId) {
    return DB.reservas.find(r => r.am === amId && r.data === data && r.id !== ignoreId &&
      (r.status === "aprovada" || r.status === "pendente") && overlap(ini, fim, r.ini, r.fim));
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
      const acoes = [];
      if (podeAprovar && r.status === "pendente")
        acoes.push(`<button class="btn small gold" data-ap="${r.id}">Aprovar</button><button class="btn small ghost" data-rc="${r.id}">Recusar</button>`);
      if (r.status === "aprovada" && (can("editar", "reservas") || r.por === App.userId))
        acoes.push(`<button class="btn small ghost" data-cc="${r.id}">Cancelar</button>`);
      return `<tr>
        <td><div style="font-weight:600">${am.nome || "—"}</div><div class="tiny muted-3">${unidade(r.u).curto}</div></td>
        <td><div>${fmtData(r.data)}</div><div class="tiny muted-3">${r.ini}–${r.fim}</div></td>
        <td>${r.finalidade}<div class="tiny muted-3">${r.part} pessoas · solic. ${nome(r.por)}</div></td>
        <td>${statusBadge(r.status)}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:6px">${acoes.join("") || `<button class="icon-btn" data-dispo="${r.am}" title="Disponibilidade">${ic("calendar")}</button>`}</div></td>
      </tr>`;
    }).join("");
    body.innerHTML = lista.length ? `<div class="card"><div class="card-b flush"><table class="tbl">
      <thead><tr><th>Ambiente</th><th>Data</th><th>Finalidade</th><th>Status</th><th></th></tr></thead>
      <tbody>${linhas}</tbody></table></div></div>` : "<div class='empty'>" + ic("building") + "<p>Nenhuma reserva nesta unidade.</p></div>";

    body.querySelectorAll("[data-ap]").forEach(b => b.onclick = () => decidir(b.dataset.ap, "aprovada"));
    body.querySelectorAll("[data-rc]").forEach(b => b.onclick = () => decidir(b.dataset.rc, "recusada"));
    body.querySelectorAll("[data-cc]").forEach(b => b.onclick = () => confirmar("Cancelar reserva", "Confirmar o cancelamento desta reserva?", () => {
      const r = DB.reservas.find(x => x.id === b.dataset.cc); r.status = "cancelada"; Store.save(); logAudit("Cancelou reserva", r.finalidade); toast("Reserva cancelada.", "ok"); render();
    }));
    body.querySelectorAll("[data-dispo]").forEach(b => b.onclick = () => dispo(b.dataset.dispo));
  }

  function decidir(id, status) {
    const r = DB.reservas.find(x => x.id === id); r.status = status;
    const s = DB.solicitacoes.find(x => x.ref === id); if (s) s.status = status === "aprovada" ? "aprovada" : "recusada";
    Store.save(); logAudit(status === "aprovada" ? "Aprovou reserva" : "Recusou reserva", r.finalidade);
    toast(status === "aprovada" ? "Reserva aprovada." : "Reserva recusada.", "ok"); render();
  }

  function renderAmbientes() {
    const body = document.getElementById("aba-body");
    const cards = ambientesEscopo().map(a => `
      <div class="card"><div class="card-b">
        <div class="spread"><h3 style="font-size:15px">${a.nome}</h3>${statusBadge(a.status)}</div>
        <div class="small muted" style="margin:8px 0 10px">${ic("pin", "")} ${a.local} · capacidade ${a.cap}</div>
        <div class="row wrap" style="gap:6px">${a.recursos.map(r => `<span class="badge">${r}</span>`).join("")}</div>
        <div class="row" style="gap:8px;margin-top:12px">
          <button class="btn ghost small" data-dispo="${a.id}">${ic("calendar")} Disponibilidade</button>
          ${can("criar", "reservas") ? `<button class="btn ghost small" data-reservar="${a.id}">Reservar</button>` : ""}
        </div>
      </div></div>`).join("");
    body.innerHTML = ambientesEscopo().length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("building") + "<p>Nenhum ambiente cadastrado nesta unidade.</p></div>";
    body.querySelectorAll("[data-dispo]").forEach(b => b.onclick = () => dispo(b.dataset.dispo));
    body.querySelectorAll("[data-reservar]").forEach(b => b.onclick = () => formReserva(b.dataset.reservar));
  }

  function dispo(amId) {
    const am = DB.ambientes.find(x => x.id === amId);
    const rs = DB.reservas.filter(r => r.am === amId && r.data >= HOJE && r.status !== "recusada" && r.status !== "cancelada")
      .sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
    const corpo = rs.length ? rs.map(r => `<div class="slot">
      <span class="time">${r.ini}–${r.fim}</span>
      <div class="grow"><div style="font-weight:600">${r.finalidade}</div><div class="tiny muted-3">${fmtDataLonga(r.data)} · ${nome(r.por)}</div></div>
      ${statusBadge(r.status)}</div>`).join("") : "<div class='empty'>Sem reservas futuras — ambiente livre.</div>";
    openModal("Disponibilidade — " + am.nome, `<p class="small muted" style="margin-top:0">${ic("pin", "")} ${am.local} · capacidade ${am.cap}</p>${corpo}`,
      can("criar", "reservas") ? `<button class="btn" data-nr>Solicitar reserva</button>` : "");
    const m = document.getElementById("modal"); const nr = m.querySelector("[data-nr]");
    if (nr) nr.onclick = () => { closeModal(); formReserva(amId); };
  }

  function formReserva(amId) {
    const ams = ambientesEscopo().filter(a => a.status === "ativo");
    if (!ams.length) return toast("Não há ambientes ativos nesta unidade.", "err");
    const body = `
      <label class="field"><span>Ambiente</span><select id="f-am">${ams.map(a => `<option value="${a.id}" ${a.id === amId ? "selected" : ""}>${a.nome} — ${unidade(a.u).curto}</option>`).join("")}</select></label>
      <div class="grid-3">
        <label class="field"><span>Data</span><input type="date" id="f-data" value="${HOJE}" /></label>
        <label class="field"><span>Início</span><input type="time" id="f-ini" value="19:00" /></label>
        <label class="field"><span>Término</span><input type="time" id="f-fim" value="21:00" /></label>
      </div>
      <label class="field"><span>Finalidade</span><input id="f-fin" placeholder="Ex.: Reunião da pastoral" /></label>
      <div class="grid-2">
        <label class="field"><span>Participantes (estimativa)</span><input type="number" id="f-part" value="20" min="1" /></label>
        <label class="field"><span>Responsável</span><input id="f-resp" value="${getUser(App.userId).nome}" /></label>
      </div>
      <label class="field"><span>Observações</span><textarea id="f-obs" placeholder="Opcional"></textarea></label>
      <div id="f-warn"></div>`;
    openModal("Solicitar reserva", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Enviar solicitação</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const am = m.querySelector("#f-am").value, data = m.querySelector("#f-data").value, ini = m.querySelector("#f-ini").value, fim = m.querySelector("#f-fim").value;
      const fin = m.querySelector("#f-fin").value.trim();
      if (!data || !ini || !fim || !fin) return toast("Preencha ambiente, data, horário e finalidade.", "err");
      if (fim <= ini) return toast("O término deve ser após o início.", "err");
      const c = conflito(am, data, ini, fim);
      if (c) { m.querySelector("#f-warn").innerHTML = `<div class="aviso urgente"><div class="tt">Conflito de horário</div><div class="small">Já existe “${c.finalidade}” (${c.ini}–${c.fim}) neste ambiente e data.</div></div>`; return; }
      const amObj = DB.ambientes.find(x => x.id === am);
      const r = { id: Store.id("r"), am, u: amObj.u, data, ini, fim, finalidade: fin, resp: m.querySelector("#f-resp").value,
        part: +m.querySelector("#f-part").value || 1, status: can("aprovar", "reservas") ? "aprovada" : "pendente", por: App.userId, obs: m.querySelector("#f-obs").value.trim() };
      DB.reservas.unshift(r);
      if (r.status === "pendente") DB.solicitacoes.unshift({ id: Store.id("s"), tipo: "reserva", titulo: "Reserva — " + amObj.nome, u: amObj.u, solicitante: App.userId, data: HOJE, status: "pendente", ref: r.id });
      Store.save(); logAudit("Solicitou reserva", fin);
      toast(r.status === "aprovada" ? "Reserva criada e aprovada." : "Solicitação enviada para aprovação.", "ok");
      closeModal(); render();
    };
  }

  function formAmbiente() {
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    const body = `
      <label class="field"><span>Nome do ambiente</span><input id="f-n" placeholder="Ex.: Salão Paroquial" /></label>
      <div class="grid-2">
        <label class="field"><span>Unidade</span><select id="f-u">${us.map(u => `<option value="${u.id}">${u.nome}</option>`).join("")}</select></label>
        <label class="field"><span>Capacidade</span><input type="number" id="f-c" value="50" min="1" /></label>
      </div>
      <label class="field"><span>Localização</span><input id="f-l" placeholder="Ex.: Matriz — térreo" /></label>
      <label class="field"><span>Recursos (separados por vírgula)</span><input id="f-r" placeholder="Som, Projetor, Cozinha" /></label>`;
    openModal("Novo ambiente", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Cadastrar</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      DB.ambientes.push({ id: Store.id("am"), u: m.querySelector("#f-u").value, nome: n, cap: +m.querySelector("#f-c").value || 1,
        local: m.querySelector("#f-l").value.trim(), recursos: m.querySelector("#f-r").value.split(",").map(s => s.trim()).filter(Boolean), status: "ativo" });
      Store.save(); logAudit("Cadastrou ambiente", n); toast("Ambiente cadastrado.", "ok"); closeModal(); render();
    };
  }

  render();
};
