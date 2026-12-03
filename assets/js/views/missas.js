/* Missas & Escalas — escala litúrgica por missa (Celebrante, Música, Leituras, Preces, Comentarista, Coroinhas). */
(window.Views = window.Views || {}).missas = function (el) {
  window.setTitle("Missas & Escalas", "Escala litúrgica das celebrações");
  const HOJE = new Date().toISOString().slice(0, 10);
  const pad = n => String(n).padStart(2, "0");
  const funcoes = () => DB.missaFuncoes || [];
  const funcao = (id) => funcoes().find(f => f.id === id) || { nome: id };
  const podeEscalar = can("editar", "missas");
  const podeConfig = can("admin", "missas");

  const igrejaDe = (uid) => (DB.ambientes.find(a => a.u === uid && a.igreja) || {}).nome || "Igreja";

  function render() {
    const lista = DB.eventos.filter(e => e.tipo === "missa" && inUnit(e) && e.data >= HOJE)
      .sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
    const cards = lista.map(ev => {
      const esc = ev.escala || {};
      const cel = (esc.f_cel && esc.f_cel[0]) ? nome(esc.f_cel[0]) : "—";
      const preenchidas = funcoes().filter(f => (esc[f.id] || []).length).length;
      const total = funcoes().length;
      const comu = (ev.us || [])[0];
      return `<div class="card"><div class="card-b">
        <div class="spread" style="align-items:flex-start">
          <div class="row" style="gap:10px">
            <div class="ii" style="background:var(--azul-050);color:var(--azul);width:40px;height:40px;border-radius:10px;display:grid;place-items:center">${ic("chalice")}</div>
            <div><h3 style="font-size:15px">${ev.titulo}</h3>
              <div class="small muted">${fmtDataLonga(ev.data)} · ${ev.ini} · ${igrejaDe(comu)}</div></div>
          </div>
          <span class="badge" style="background:${unidade(comu).cor}1a;color:${unidade(comu).cor}">${unidade(comu).curto}</span>
        </div>
        <div class="spread" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">
          <div class="small"><span class="muted-3">Celebrante:</span> <strong>${cel}</strong> · <span class="muted-3">escala</span> <strong>${preenchidas}/${total}</strong></div>
          <button class="btn ghost small" data-esc="${ev.id}">${podeEscalar ? ic("edit") + " Definir escala" : ic("eye") + " Ver escala"}</button>
        </div>
      </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Missas & Escalas</h2><p>Próximas celebrações em ${App.unidadeId === "all" ? "toda a paróquia" : unidade(App.unidadeId).nome}.</p></div>
        <div class="row" style="gap:8px">
          ${podeConfig ? `<button class="btn ghost" id="cfg">${ic("sliders")} Configurar funções</button>` : ""}
          ${can("criar", "missas") ? `<button class="btn" id="nova">${ic("plus")} Nova missa</button>` : ""}
        </div>
      </div>
      ${lista.length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("chalice") + "<p>Nenhuma missa futura nesta unidade.</p></div>"}`;

    el.querySelectorAll("[data-esc]").forEach(b => b.onclick = () => escala(b.dataset.esc));
    const c = el.querySelector("#cfg"); if (c) c.onclick = () => config();
    const n = el.querySelector("#nova"); if (n) n.onclick = () => novaMissa();
  }

  function escala(evId) {
    const ev = DB.eventos.find(x => x.id === evId);
    ev.escala = ev.escala || {};
    const comu = (ev.us || [])[0];
    const users = DB.usuarios.filter(u => u.ativo);
    const rows = funcoes().map(f => {
      const cur = ev.escala[f.id] || [];
      if (f.mult) {
        return `<label class="field"><span>${f.nome} <span class="tiny muted-3">· define: ${f.define || "Coord. de Liturgia"}</span></span>
          <select multiple class="esc" data-f="${f.id}" size="4" ${podeEscalar ? "" : "disabled"}>
          ${users.map(u => `<option value="${u.id}" ${cur.includes(u.id) ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>`;
      }
      return `<label class="field"><span>${f.nome} <span class="tiny muted-3">· define: ${f.define || "Coord. de Liturgia"}</span></span>
        <select class="esc" data-f="${f.id}" ${podeEscalar ? "" : "disabled"}><option value="">—</option>
        ${users.map(u => `<option value="${u.id}" ${cur[0] === u.id ? "selected" : ""}>${u.nome}</option>`).join("")}</select></label>`;
    }).join("");
    openModal("Escala — " + ev.titulo, `
      <p class="small muted" style="margin-top:0">${fmtDataLonga(ev.data)} · ${ev.ini} · ${igrejaDe(comu)} (${unidade(comu).curto})</p>
      <p class="tiny muted-3">Nas funções com vários nomes, segure Ctrl/⌘ para selecionar mais de uma pessoa.</p>
      ${rows}`,
      podeEscalar ? `<button class="btn ghost" data-x>Fechar</button><button class="btn" data-s>Salvar escala</button>` : `<button class="btn ghost" data-x>Fechar</button>`, true);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    const s = m.querySelector("[data-s]");
    if (s) s.onclick = () => {
      const esc = {};
      m.querySelectorAll(".esc").forEach(sel => {
        const vals = sel.multiple ? [...sel.selectedOptions].map(o => o.value) : (sel.value ? [sel.value] : []);
        if (vals.length) esc[sel.dataset.f] = vals;
      });
      ev.escala = esc; Store.save(); logAudit("Definiu escala de missa", ev.titulo + " — " + fmtData(ev.data));
      toast("Escala salva.", "ok"); closeModal(); render();
    };
  }

  function novaMissa() {
    const comus = (App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId));
    const body = `
      <label class="field"><span>Comunidade</span><select id="f-c">${comus.map(u => `<option value="${u.id}">${u.nome}</option>`).join("")}</select></label>
      <div class="grid-2">
        <label class="field"><span>Data</span><input type="date" id="f-d" value="${HOJE}" /></label>
        <label class="field"><span>Horário</span><input type="time" id="f-h" value="19:00" /></label>
      </div>
      <label class="field"><span>Descrição (opcional)</span><input id="f-t" placeholder="Ex.: Missa dominical" /></label>`;
    openModal("Nova missa", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Criar</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const c = m.querySelector("#f-c").value, d = m.querySelector("#f-d").value, hh = m.querySelector("#f-h").value;
      if (!d || !hh) return toast("Informe data e horário.", "err");
      const titulo = (m.querySelector("#f-t").value.trim()) || ("Missa — " + unidade(c).curto);
      DB.eventos.push({ id: Store.id("ev"), us: [c], tipo: "missa", titulo, data: d, ini: hh, fim: "", local: igrejaDe(c), desc: "", escala: {} });
      Store.save(); logAudit("Criou missa", titulo + " — " + fmtData(d)); toast("Missa criada.", "ok"); closeModal(); render();
    };
  }

  function config() {
    const rows = () => funcoes().map(f => `<div class="mb-row" data-f="${f.id}">
      <span class="grow"><strong>${f.nome}</strong> <span class="tiny muted-3">· ${f.mult ? "vários nomes" : "um nome"} · define: ${f.define || "—"}</span></span>
      <button class="icon-btn" data-rm="${f.id}" title="Remover">${ic("trash")}</button></div>`).join("");
    const defineOpts = ["Coordenador de Liturgia", "Coordenador de comunidade", "Administrador", "Pároco"];
    openModal("Configurar funções da missa", `
      <p class="small muted" style="margin-top:0">Crie as funções da escala e quem é responsável por definir as pessoas em cada missa.</p>
      <div id="fx">${rows()}</div>
      <div class="card" style="margin-top:14px"><div class="card-b">
        <h4 style="font-size:13px;margin:0 0 10px;color:var(--ink-2)">Nova função</h4>
        <label class="field"><span>Nome da função</span><input id="nf-n" placeholder="Ex.: Ministro da Eucaristia" /></label>
        <div class="grid-2">
          <label class="field"><span>Quantidade</span><select id="nf-m"><option value="0">Um nome</option><option value="1">Vários nomes</option></select></label>
          <label class="field"><span>Quem define</span><select id="nf-d">${defineOpts.map(o => `<option>${o}</option>`).join("")}</select></label>
        </div>
        <button class="btn small" id="nf-add">${ic("plus")} Adicionar função</button>
      </div></div>`, `<button class="btn ghost" data-x>Fechar</button>`, true);
    const m = document.getElementById("modal");
    const refresh = () => { m.querySelector("#fx").innerHTML = rows(); bindRm(); };
    const bindRm = () => m.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => {
      DB.missaFuncoes = funcoes().filter(f => f.id !== b.dataset.rm); Store.save(); refresh(); render();
    });
    bindRm();
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("#nf-add").onclick = () => {
      const n = m.querySelector("#nf-n").value.trim(); if (!n) return toast("Informe o nome da função.", "err");
      DB.missaFuncoes.push({ id: Store.id("f"), nome: n, mult: m.querySelector("#nf-m").value === "1", define: m.querySelector("#nf-d").value });
      Store.save(); logAudit("Criou função de missa", n); m.querySelector("#nf-n").value = ""; refresh(); render(); toast("Função adicionada.", "ok");
    };
  }

  render();
};
