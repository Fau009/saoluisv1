/* Missas & Escalas — escala com busca de usuários, leituras/preces ordenadas e Salmo. */

// Editor de escala reutilizável (usado em Missas e no detalhe do Calendário).
window.abrirEscalaMissa = function (evId, onSaved) {
  const ev = DB.eventos.find(x => x.id === evId); if (!ev) return;
  const funcoes = () => DB.missaFuncoes || [];
  const podeEscalar = can("editar", "missas");
  const igrejaDe = (uid) => (DB.ambientes.find(a => a.u === uid && a.igreja) || {}).nome || "Igreja";
  const draft = {}; funcoes().forEach(f => draft[f.id] = [...((ev.escala && ev.escala[f.id]) || [])]);
  const comu = (ev.us || [])[0];

  const blocos = funcoes().map(f => `
    <div class="esc-bloco" data-fb="${f.id}">
      <div class="spread" style="align-items:baseline"><h4 style="font-size:13px;margin:0;color:var(--ink-2)">${f.nome}</h4>
        ${f.mult ? `<span class="tiny muted-3">até 20 ${f.ordenada ? "· arraste para ordenar" : ""}</span>` : `<span class="tiny muted-3">um nome</span>`}</div>
      <div class="esc-chips" data-f="${f.id}"></div>
      ${podeEscalar ? `<div style="position:relative"><input class="esc-inp" data-f="${f.id}" placeholder="Buscar pessoa…" autocomplete="off" />
        <div class="esc-res" data-fr="${f.id}"></div></div>` : ""}
    </div>`).join("");

  openModal("Escala — " + ev.titulo, `
    <p class="small muted" style="margin-top:0">${fmtDataLonga(ev.data)} · ${ev.ini} · ${igrejaDe(comu)} (${unidade(comu).curto})</p>
    ${blocos}`,
    podeEscalar ? `<button class="btn ghost" data-x>Fechar</button><button class="btn" data-s>Salvar escala</button>` : `<button class="btn ghost" data-x>Fechar</button>`, true);
  const m = document.getElementById("modal");

  const labelDe = (f, i, n) => (f.ordenada && n > 1) ? `${i + 1}ª ${f.sing || f.nome}` : "";
  function renderChips(fid) {
    const f = funcoes().find(x => x.id === fid); const arr = draft[fid];
    const box = m.querySelector(`.esc-chips[data-f="${fid}"]`);
    box.innerHTML = arr.map((uid, i) => {
      const lab = labelDe(f, i, arr.length);
      return `<span class="esc-chip" ${f.ordenada ? 'draggable="true"' : ""} data-uid="${uid}" data-i="${i}">
        ${lab ? `<span class="esc-lab">${lab}</span>` : ""}${nome(uid)}
        ${podeEscalar ? `<button data-rm="${uid}" title="Remover">${ic("x")}</button>` : ""}</span>`;
    }).join("") || `<span class="tiny muted-3">Ninguém definido.</span>`;
    if (!podeEscalar) return;
    box.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { draft[fid] = draft[fid].filter(x => x !== b.dataset.rm); renderChips(fid); });
    if (f.ordenada) {
      let di = null;
      box.querySelectorAll(".esc-chip").forEach(ch => {
        ch.addEventListener("dragstart", () => { di = +ch.dataset.i; ch.classList.add("drag"); });
        ch.addEventListener("dragend", () => ch.classList.remove("drag"));
        ch.addEventListener("dragover", e => e.preventDefault());
        ch.addEventListener("drop", e => { e.preventDefault(); const ti = +ch.dataset.i; if (di == null || di === ti) return; const a = draft[fid]; const [mv] = a.splice(di, 1); a.splice(ti, 0, mv); renderChips(fid); });
      });
    }
  }
  function wireSearch(fid) {
    const f = funcoes().find(x => x.id === fid);
    const inp = m.querySelector(`.esc-inp[data-f="${fid}"]`); const res = m.querySelector(`.esc-res[data-fr="${fid}"]`);
    if (!inp) return;
    const close = () => { res.style.display = "none"; res.innerHTML = ""; };
    inp.oninput = () => {
      const t = inp.value.trim().toLowerCase(); if (!t) return close();
      const matches = DB.usuarios.filter(u => u.ativo && u.nome.toLowerCase().includes(t) && !draft[fid].includes(u.id)).slice(0, 8);
      res.innerHTML = matches.length ? matches.map(u => `<div class="esc-op" data-add="${u.id}">${nome(u.id)} <span class="tiny muted-3">${(u.comunidades || []).map(c => unidade(c).curto).join(", ")}</span></div>`).join("") : `<div class="esc-op muted-3">Nenhum usuário</div>`;
      res.style.display = "block";
      res.querySelectorAll("[data-add]").forEach(o => o.onclick = () => {
        if (!f.mult) draft[fid] = [o.dataset.add];
        else { if (draft[fid].length >= 20) return toast("Máximo de 20 pessoas.", "err"); draft[fid].push(o.dataset.add); }
        inp.value = ""; close(); renderChips(fid);
      });
    };
    inp.onblur = () => setTimeout(close, 180);
  }
  funcoes().forEach(f => { renderChips(f.id); wireSearch(f.id); });
  m.querySelector("[data-x]").onclick = closeModal;
  const s = m.querySelector("[data-s]");
  if (s) s.onclick = () => {
    const esc = {}; funcoes().forEach(f => { if (draft[f.id].length) esc[f.id] = draft[f.id]; });
    ev.escala = esc; Store.save(); logAudit("Definiu escala de missa", ev.titulo + " — " + fmtData(ev.data));
    toast("Escala salva.", "ok"); closeModal(); if (onSaved) onSaved();
  };
};

(window.Views = window.Views || {}).missas = function (el) {
  window.setTitle("Missas & Escalas", "Escala litúrgica das celebrações");
  const HOJE = new Date().toISOString().slice(0, 10);
  const funcoes = () => DB.missaFuncoes || [];
  const podeEscalar = can("editar", "missas");
  const podeConfig = can("admin", "missas");
  const igrejaDe = (uid) => (DB.ambientes.find(a => a.u === uid && a.igreja) || {}).nome || "Igreja";

  function render() {
    const lista = DB.eventos.filter(e => e.tipo === "missa" && inUnit(e) && e.data >= HOJE)
      .sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
    const cards = lista.map(ev => {
      const esc = ev.escala || {};
      const cel = (esc.f_cel && esc.f_cel[0]) ? uname(esc.f_cel[0]) : "—";
      const preenchidas = funcoes().filter(f => (esc[f.id] || []).length).length;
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
          <div class="small"><span class="muted-3">Celebrante:</span> <strong>${cel}</strong> · <span class="muted-3">escala</span> <strong>${preenchidas}/${funcoes().length}</strong></div>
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
    el.querySelectorAll("[data-esc]").forEach(b => b.onclick = () => window.abrirEscalaMissa(b.dataset.esc, render));
    const c = el.querySelector("#cfg"); if (c) c.onclick = () => config();
    const n = el.querySelector("#nova"); if (n) n.onclick = () => novaMissa();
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
      const ig = DB.ambientes.find(a => a.u === c && a.igreja);
      DB.eventos.push({ id: Store.id("ev"), us: [c], tipo: "missa", titulo, data: d, ini: hh, fim: "", local: ig ? ig.nome : "Igreja", ambiente: ig ? ig.id : null, desc: "", escala: {} });
      Store.save(); logAudit("Criou missa", titulo + " — " + fmtData(d)); toast("Missa criada.", "ok"); closeModal(); render();
    };
  }

  function config() {
    const rows = () => funcoes().map(f => `<div class="mb-row" data-f="${f.id}">
      <span class="grow"><strong>${f.nome}</strong> <span class="tiny muted-3">· ${f.mult ? "vários" : "um"}${f.ordenada ? " · ordenada" : ""} · define: ${f.define || "—"}</span></span>
      <button class="icon-btn" data-rm="${f.id}" title="Remover">${ic("trash")}</button></div>`).join("");
    const defineOpts = ["Coordenador de Liturgia", "Coordenador de comunidade", "Administrador", "Pároco"];
    openModal("Configurar funções da missa", `
      <p class="small muted" style="margin-top:0">Crie as funções da escala e quem é responsável por defini-las.</p>
      <div id="fx">${rows()}</div>
      <div class="card" style="margin-top:14px"><div class="card-b">
        <h4 style="font-size:13px;margin:0 0 10px;color:var(--ink-2)">Nova função</h4>
        <label class="field"><span>Nome</span><input id="nf-n" placeholder="Ex.: Ministro da Eucaristia" /></label>
        <div class="grid-3">
          <label class="field"><span>Quantidade</span><select id="nf-m"><option value="0">Um nome</option><option value="1">Vários</option></select></label>
          <label class="field"><span>Ordenada (1ª/2ª)</span><select id="nf-o"><option value="0">Não</option><option value="1">Sim</option></select></label>
          <label class="field"><span>Quem define</span><select id="nf-d">${defineOpts.map(o => `<option>${o}</option>`).join("")}</select></label>
        </div>
        <button class="btn small" id="nf-add">${ic("plus")} Adicionar função</button>
      </div></div>`, `<button class="btn ghost" data-x>Fechar</button>`, true);
    const m = document.getElementById("modal");
    const refresh = () => { m.querySelector("#fx").innerHTML = rows(); bindRm(); };
    const bindRm = () => m.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { DB.missaFuncoes = funcoes().filter(f => f.id !== b.dataset.rm); Store.save(); refresh(); render(); });
    bindRm();
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("#nf-add").onclick = () => {
      const n = m.querySelector("#nf-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const ordenada = m.querySelector("#nf-o").value === "1";
      DB.missaFuncoes.push({ id: Store.id("f"), nome: n, mult: m.querySelector("#nf-m").value === "1" || ordenada, ordenada, sing: n.replace(/s$/, ""), define: m.querySelector("#nf-d").value });
      Store.save(); logAudit("Criou função de missa", n); m.querySelector("#nf-n").value = ""; refresh(); render(); toast("Função adicionada.", "ok");
    };
  }

  render();
};
