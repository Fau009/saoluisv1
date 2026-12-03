/* Batismo — inscrição (pais/padrinhos), documentos, curso, pagamento, dia e painel do coordenador. */
(window.Views = window.Views || {}).batismo = function (el) {
  window.setTitle("Batismo", "Inscrições e preparação");
  const HOJE = new Date().toISOString().slice(0, 10);
  const pad = n => String(n).padStart(2, "0");
  const canGerir = can("editar", "batismo") || can("aprovar", "batismo");
  const meu = (b) => (b.pais || []).includes(App.userId) || (b.padrinhos || []).includes(App.userId);
  const igrejaDe = (u) => (DB.ambientes.find(a => a.u === u && a.igreja) || {}).nome || "Igreja";
  const pendDoc = (b) => !b.docs || !b.docs.residencia || !b.docs.batistero;
  const padrinhoSemBat = (b) => (b.padrinhos || []).some(id => { const u = getUser(id); return !(u && u.sacr && u.sacr.batizado); });
  const idade = (nasc) => { if (!nasc) return ""; return Math.floor((Date.now() - new Date(nasc)) / 31557600000) + " anos"; };

  function firstSaturdays(n) {
    const out = []; const d = new Date(); d.setDate(1);
    while (out.length < n) {
      const day = new Date(d.getFullYear(), d.getMonth(), 1);
      while (day.getDay() !== 6) day.setDate(day.getDate() + 1);
      const iso = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
      if (iso >= HOJE) out.push(iso);
      d.setMonth(d.getMonth() + 1);
    }
    return out;
  }

  function escopo() {
    let l = DB.batismos || [];
    if (canGerir) l = l.filter(b => App.unidadeId === "all" || b.u === App.unidadeId);
    else l = l.filter(meu);
    return l.sort((a, b) => (a.dataBatismo || "9999") .localeCompare(b.dataBatismo || "9999"));
  }

  // integra com o calendário: cria/atualiza o evento do dia do batismo
  function syncEventoDia(b) {
    DB.eventos = DB.eventos.filter(e => !(e.batismoId === b.id)); // remove anterior
    if (b.dataBatismo) DB.eventos.push({ id: Store.id("ev"), us: [b.u], tipo: "batizado", titulo: "Batismo — " + b.crianca, data: b.dataBatismo, ini: "", fim: "", local: igrejaDe(b.u), desc: "", batismoId: b.id });
  }
  function syncEventoCurso(data) {
    if (!data) return;
    if (!DB.eventos.some(e => e.cursoBatismo && e.data === data))
      DB.eventos.push({ id: Store.id("ev"), us: ["par"], tipo: "formacao", titulo: "Curso de Batismo", data, ini: "09:00", fim: "", local: "Matriz", desc: "Preparação para o Batismo.", cursoBatismo: true });
  }

  function render() {
    const lista = escopo();
    let painel = "";
    if (canGerir) {
      const prox = lista.filter(b => b.dataBatismo && b.dataBatismo >= HOJE);
      const cursos = [...new Set(lista.filter(b => b.curso && b.curso >= HOJE).map(b => b.curso))];
      const docs = lista.filter(pendDoc);
      const pags = lista.filter(b => !b.pagamento);
      const stat = (icon, n, l, bg, fg) => `<div class="stat"><div class="ic-wrap" style="background:${bg};color:${fg}">${ic(icon)}</div><div class="n">${n}</div><div class="l">${l}</div></div>`;
      painel = `<div class="stats" style="margin-bottom:16px">
        ${stat("drop", prox.length, "Próximos batismos", "#e5eefa", "#2a5b9a")}
        ${stat("calendar", cursos.length, "Próximos cursos", "#f1ebf9", "#6b3fa0")}
        ${stat("file", docs.length, "Docs. pendentes", "#fbf0d8", "#9a6b12")}
        ${stat("alert", pags.length, "Pagamentos pendentes", "#f6e3e6", "#a02a3a")}
      </div>`;
    }

    const cards = lista.map(b => {
      const prontos = [b.docs && b.docs.residencia && b.docs.batistero, b.pagamento, !!b.curso, !!b.dataBatismo].filter(Boolean).length;
      const okGeral = prontos === 4;
      const chips = [
        `<span class="badge ${b.docs && b.docs.residencia ? "ok" : "warn"}">${ic(b.docs && b.docs.residencia ? "check" : "alert", "")} Residência</span>`,
        `<span class="badge ${b.docs && b.docs.batistero ? "ok" : "warn"}">${ic(b.docs && b.docs.batistero ? "check" : "alert", "")} Batistério</span>`,
        `<span class="badge ${b.pagamento ? "ok" : "warn"}">${ic(b.pagamento ? "check" : "alert", "")} Pagamento</span>`
      ].join(" ");
      return `<div class="card"><div class="card-b">
        <div class="spread" style="align-items:flex-start">
          <div class="row" style="gap:10px">
            <div class="ii" style="background:#e5eefa;color:#2a5b9a;width:40px;height:40px;border-radius:10px;display:grid;place-items:center">${ic("drop")}</div>
            <div><h3 style="font-size:15px">${b.crianca}</h3><div class="tiny muted-3">${unidade(b.u).curto}${idade(b.nasc) ? " · " + idade(b.nasc) : ""}</div></div>
          </div>
          <span class="badge ${okGeral ? "ok" : "gold"}">${okGeral ? "Pronto" : "Em preparação"}</span>
        </div>
        <div class="row wrap" style="gap:6px;margin:12px 0">${chips}</div>
        ${padrinhoSemBat(b) ? `<div class="aviso urgente" style="margin:0 0 10px"><div class="small">${ic("alert","")} Há padrinho(s) sem Batismo registrado.</div></div>` : ""}
        <div class="small muted"><strong>Pais:</strong> ${(b.pais || []).map(uname).join(", ") || "—"}</div>
        <div class="small muted"><strong>Padrinhos:</strong> ${(b.padrinhos || []).map(uname).join(", ") || "—"}</div>
        <div class="spread" style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px">
          <div class="tiny muted-3">Curso: ${b.curso ? fmtData(b.curso) : "a agendar"} · Batismo: ${b.dataBatismo ? fmtData(b.dataBatismo) : "a definir"}</div>
          <button class="btn ghost small" data-g="${b.id}">${canGerir ? ic("edit") + " Gerir" : ic("eye") + " Ver"}</button>
        </div>
      </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Batismo</h2><p>${canGerir ? "Preparação e acompanhamento dos batismos." : "Seus processos de batismo."}</p></div>
        ${can("criar", "batismo") ? `<button class="btn" id="novo">${ic("plus")} Nova inscrição</button>` : ""}
      </div>
      ${painel}
      ${lista.length ? `<div class="grid-cards">${cards}</div>` : "<div class='empty'>" + ic("drop") + "<p>Nenhuma inscrição de batismo.</p></div>"}`;

    const n = el.querySelector("#novo"); if (n) n.onclick = () => formInscricao();
    el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => gerir(b.dataset.g));
  }

  function gerir(id) {
    const b = DB.batismos.find(x => x.id === id);
    const podeDoc = canGerir || meu(b);
    const cursos = firstSaturdays(4);
    if (b.curso && !cursos.includes(b.curso)) cursos.unshift(b.curso);
    const padrinhosHTML = (b.padrinhos || []).map(idp => {
      const u = getUser(idp); const okB = u && u.sacr && u.sacr.batizado;
      return `<div class="mb-row">${ava(idp, "sm")}<span class="grow">${nome(idp)}</span>${okB ? '<span class="badge ok">Batizado</span>' : '<span class="badge danger">Sem batismo</span>'}</div>`;
    }).join("") || "<div class='tiny muted-3'>—</div>";

    openModal("Batismo — " + b.crianca, `
      <div class="row wrap" style="gap:8px;margin-bottom:10px">
        <span class="badge" style="background:${unidade(b.u).cor}1a;color:${unidade(b.u).cor}">${unidade(b.u).curto}</span>
        ${idade(b.nasc) ? `<span class="badge">${idade(b.nasc)}</span>` : ""}${b.telefone ? `<span class="badge">${ic("clock","")} ${b.telefone}</span>` : ""}
      </div>
      <h4 style="font-size:13px;margin:6px 0;color:var(--ink-2)">Pais</h4>
      ${(b.pais || []).map(p => `<div class="mb-row">${ava(p, "sm")}<span class="grow">${nome(p)}</span></div>`).join("") || "<div class='tiny muted-3'>—</div>"}
      <h4 style="font-size:13px;margin:12px 0 6px;color:var(--ink-2)">Padrinhos</h4>
      ${padrinhosHTML}
      ${padrinhoSemBat(b) ? `<div class="aviso urgente" style="margin:10px 0"><div class="small">${ic("alert","")} Padrinho precisa ter o Batismo feito. Regularize antes da cerimônia.</div></div>` : ""}

      <h4 style="font-size:13px;margin:14px 0 6px;color:var(--ink-2)">Documentos</h4>
      <div class="checks">
        <label><input type="checkbox" id="d-res" ${b.docs && b.docs.residencia ? "checked" : ""} ${podeDoc ? "" : "disabled"}> Comprovante de residência</label>
        <label><input type="checkbox" id="d-bat" ${b.docs && b.docs.batistero ? "checked" : ""} ${podeDoc ? "" : "disabled"}> Cópia do batistério</label>
      </div>
      <div class="grid-2" style="margin-top:14px">
        <label class="field"><span>Curso (1º sábado)</span><select id="f-curso" ${podeDoc ? "" : "disabled"}>
          <option value="">Não agendado</option>${cursos.map(c => `<option value="${c}" ${b.curso === c ? "selected" : ""}>${fmtData(c)}</option>`).join("")}</select></label>
        <label class="field"><span>Dia do Batismo</span><input type="date" id="f-dia" value="${b.dataBatismo || ""}" ${canGerir ? "" : "disabled"} /></label>
      </div>
      <label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-pag" style="width:auto" ${b.pagamento ? "checked" : ""} ${canGerir ? "" : "disabled"}> Pagamento confirmado</label>
      ${podeDoc ? "" : `<p class="tiny muted-3" style="margin-top:10px">Somente a coordenação altera pagamento e a data do batismo.</p>`}`,
      (podeDoc || canGerir) ? `<button class="btn ghost" data-x>Fechar</button><button class="btn" data-s>Salvar</button>` : `<button class="btn ghost" data-x>Fechar</button>`, true);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    const s = m.querySelector("[data-s]");
    if (s) s.onclick = () => {
      if (podeDoc) {
        b.docs = { residencia: m.querySelector("#d-res").checked, batistero: m.querySelector("#d-bat").checked };
        const novoCurso = m.querySelector("#f-curso").value;
        if (novoCurso !== b.curso) { b.curso = novoCurso || null; syncEventoCurso(b.curso); }
      }
      if (canGerir) {
        b.pagamento = m.querySelector("#f-pag").checked;
        const novaData = m.querySelector("#f-dia").value || null;
        if (novaData !== b.dataBatismo) { b.dataBatismo = novaData; syncEventoDia(b); }
      }
      b.status = (b.docs.residencia && b.docs.batistero && b.pagamento && b.dataBatismo) ? "confirmado" : "pendente";
      Store.save(); logAudit("Atualizou batismo", b.crianca); toast("Batismo atualizado.", "ok"); closeModal(); render();
    };
  }

  function formInscricao() {
    const us = App.unidadeId === "all" ? DB.unidades : DB.unidades.filter(u => u.id === App.unidadeId);
    let pais = [], padr = [];
    openModal("Nova inscrição — Batismo", `
      <h4 style="font-size:13px;margin:0 0 8px;color:var(--ink-2)">Dados da criança</h4>
      <label class="field"><span>Nome da criança</span><input id="f-cn" /></label>
      <div class="grid-3">
        <label class="field"><span>Nascimento</span><input type="date" id="f-cnasc" /></label>
        <label class="field"><span>Telefone de contato</span><input id="f-ctel" placeholder="(11) 90000-0000" /></label>
        <label class="field"><span>Comunidade</span><select id="f-cu">${us.map(u => `<option value="${u.id}">${u.curto}</option>`).join("")}</select></label>
      </div>
      <h4 style="font-size:13px;margin:12px 0 6px;color:var(--ink-2)">Pais</h4>
      <div id="pais-box" class="row wrap" style="gap:6px;margin-bottom:6px"></div>
      ${pickerControls("pais")}
      <h4 style="font-size:13px;margin:14px 0 6px;color:var(--ink-2)">Padrinhos</h4>
      <div id="padr-box" class="row wrap" style="gap:6px;margin-bottom:6px"></div>
      ${pickerControls("padr")}
      <h4 style="font-size:13px;margin:16px 0 6px;color:var(--ink-2)">Documentos entregues</h4>
      <div class="checks"><label><input type="checkbox" id="f-res"> Comprovante de residência</label>
      <label><input type="checkbox" id="f-bat"> Cópia do batistério</label></div>
      <p class="tiny muted-3" style="margin-top:6px">Se faltar algum documento, a inscrição entra como <strong>pendência de documentos</strong> e pode ser completada depois.</p>
    `, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Inscrever</button>`, true);
    const m = document.getElementById("modal");
    const activeUsers = () => DB.usuarios.filter(u => u.ativo);
    const renderChips = () => {
      const box = (id, arr) => m.querySelector(id).innerHTML = arr.length ? arr.map(uid => `<span class="chip-rm">${nome(uid)} <button data-rm="${uid}">${ic("x")}</button></span>`).join("") : "<span class='tiny muted-3'>Ninguém adicionado</span>";
      box("#pais-box", pais); box("#padr-box", padr);
      m.querySelectorAll("#pais-box [data-rm]").forEach(b => b.onclick = () => { pais = pais.filter(x => x !== b.dataset.rm); renderChips(); });
      m.querySelectorAll("#padr-box [data-rm]").forEach(b => b.onclick = () => { padr = padr.filter(x => x !== b.dataset.rm); renderChips(); });
      // popular selects de existentes
      ["pais", "padr"].forEach(k => { const sel = m.querySelector(`#sel-${k}`); if (sel) sel.innerHTML = `<option value="">Relacionar usuário existente…</option>` + activeUsers().map(u => `<option value="${u.id}">${u.nome}</option>`).join(""); });
    };
    const addExist = (k) => { const sel = m.querySelector(`#sel-${k}`); const v = sel.value; if (!v) return; const arr = k === "pais" ? pais : padr; if (!arr.includes(v)) arr.push(v); renderChips(); };
    const addNovo = (k) => {
      const nm = m.querySelector(`#nn-${k}`).value.trim(), em = m.querySelector(`#ne-${k}`).value.trim();
      if (!nm) return toast("Informe o nome do novo usuário.", "err");
      const u = { id: Store.id("u"), nome: nm, email: em || (nm.toLowerCase().replace(/\s+/g, ".") + "@saoluis.org"), perfil: "colaborador", ativo: true, img: "", telefone: "", comunidades: [m.querySelector("#f-cu").value], atividades: [], sacr: { batizado: false, eucaristia: false, crisma: false, dizimista: false, estadoCivil: "" }, vinculos: [{ u: m.querySelector("#f-cu").value, p: "colaborador" }] };
      DB.usuarios.push(u); Store.save();
      (k === "pais" ? pais : padr).push(u.id);
      m.querySelector(`#nn-${k}`).value = ""; m.querySelector(`#ne-${k}`).value = "";
      toast("Usuário criado e vinculado.", "ok"); renderChips();
    };
    m.querySelectorAll("[data-addx]").forEach(b => b.onclick = () => addExist(b.dataset.addx));
    m.querySelectorAll("[data-addn]").forEach(b => b.onclick = () => addNovo(b.dataset.addn));
    renderChips();
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const cn = m.querySelector("#f-cn").value.trim(); if (!cn) return toast("Informe o nome da criança.", "err");
      if (!pais.length) return toast("Relacione ao menos um dos pais.", "err");
      const b = { id: Store.id("b"), crianca: cn, nasc: m.querySelector("#f-cnasc").value, telefone: m.querySelector("#f-ctel").value.trim(),
        u: m.querySelector("#f-cu").value, pais: [...pais], padrinhos: [...padr],
        docs: { residencia: m.querySelector("#f-res").checked, batistero: m.querySelector("#f-bat").checked },
        curso: null, pagamento: false, dataBatismo: null, status: "pendente" };
      DB.batismos.unshift(b); Store.save(); logAudit("Inscreveu batismo", cn);
      toast(pendDoc(b) ? "Inscrição criada (pendência de documentos)." : "Inscrição criada.", "ok"); closeModal(); render();
    };
  }

  function pickerControls(k) {
    return `<div class="row" style="gap:8px;margin-bottom:6px"><select id="sel-${k}" class="grow"></select><button type="button" class="btn ghost small" data-addx="${k}">${ic("plus")} Relacionar</button></div>
      <div class="row" style="gap:8px"><input id="nn-${k}" placeholder="Novo: nome" class="grow" /><input id="ne-${k}" placeholder="e-mail (opcional)" class="grow" /><button type="button" class="btn ghost small" data-addn="${k}">Criar</button></div>`;
  }

  render();
};
