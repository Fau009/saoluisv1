/* Meu perfil + editor de usuário reutilizável (self e admin). */
(function () {
  const ESTADOS = ["", "Solteiro(a)", "Casado(a)", "União estável", "Viúvo(a)", "Divorciado(a)", "Religioso(a)", "Sacerdote"];

  // Editor usado pelo próprio usuário (admin=false) e pelo admin em Usuários (admin=true).
  window.formUsuario = function (user, admin, cb) {
    const ed = !!user;
    const u = user || { nome: "", email: "", telefone: "", img: "", comunidades: [], atividades: [], perfil: "colaborador", ativo: true, sacr: {}, vinculos: [] };
    const sacr = u.sacr || {};
    const comSet = new Set(u.comunidades || []);
    const atv = JSON.parse(JSON.stringify(u.atividades || []));
    const estList = ESTADOS.includes(sacr.estadoCivil || "") ? ESTADOS : [sacr.estadoCivil, ...ESTADOS];

    const atvRow = (a, i) => `<div class="row atv-row" style="gap:8px;margin-bottom:6px" data-i="${i}">
      <select class="atv-p grow"><option value="">Pastoral/grupo…</option>${DB.pastorais.map(p => `<option value="${p.id}" ${a.pastoral === p.id ? "selected" : ""}>${p.nome}</option>`).join("")}</select>
      <input class="atv-r" placeholder="Função (ex.: Leituras)" value="${(a.papel || "").replace(/"/g, "&quot;")}" style="max-width:180px" />
      <button type="button" class="icon-btn atv-x">${ic("x")}</button></div>`;

    const body = `
      ${window.imgField(u.img, "Foto do usuário")}
      <label class="field"><span>Nome completo</span><input id="f-n" value="${(u.nome || "").replace(/"/g, "&quot;")}" /></label>
      <div class="grid-2">
        <label class="field"><span>E-mail</span><input type="email" id="f-e" value="${u.email || ""}" ${admin ? "" : ""} /></label>
        <label class="field"><span>Telefone de contato (opcional)</span><input id="f-t" value="${u.telefone || ""}" placeholder="(11) 90000-0000" /></label>
      </div>
      ${admin ? `<div class="grid-2">
        <label class="field"><span>Perfil de acesso</span><select id="f-perf">${Object.keys(META.PERFIS).map(r => `<option value="${r}" ${u.perfil === r ? "selected" : ""}>${META.PERFIS[r].label}</option>`).join("")}</select></label>
        <label class="field"><span>Situação</span><select id="f-at"><option value="1" ${u.ativo ? "selected" : ""}>Ativo</option><option value="0" ${!u.ativo ? "selected" : ""}>Inativo</option></select></label>
      </div>` : ""}
      <label class="field"><span>Comunidades que participa</span></label>
      <div class="checks" style="margin-bottom:14px">${DB.unidades.map(x => `<label><input type="checkbox" class="com-ck" value="${x.id}" ${comSet.has(x.id) ? "checked" : ""}> ${x.nome}</label>`).join("")}</div>
      <label class="field"><span>Atividades que participa (função nas pastorais)</span></label>
      <div id="atv-list">${atv.map(atvRow).join("")}</div>
      <button type="button" class="btn ghost small" id="atv-add" style="margin-bottom:14px">${ic("plus")} Adicionar atividade</button>
      <h4 style="font-size:13px;margin:6px 0 8px;color:var(--ink-2)">Situação sacramental</h4>
      <div class="checks" style="margin-bottom:12px">
        <label><input type="checkbox" id="s-b" ${sacr.batizado ? "checked" : ""}> Batizado(a)</label>
        <label><input type="checkbox" id="s-e" ${sacr.eucaristia ? "checked" : ""}> Primeira Eucaristia</label>
        <label><input type="checkbox" id="s-c" ${sacr.crisma ? "checked" : ""}> Crisma</label>
        <label><input type="checkbox" id="s-d" ${sacr.dizimista ? "checked" : ""}> Dizimista</label>
      </div>
      <label class="field"><span>Estado civil</span><select id="s-ec">${estList.map(e => `<option ${sacr.estadoCivil === e ? "selected" : ""}>${e || "—"}</option>`).join("")}</select></label>`;

    openModal(ed ? (admin ? "Editar usuário" : "Editar meu perfil") : "Novo usuário", body,
      `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Salvar</button>`, true);
    const m = document.getElementById("modal");
    window.bindImgFields(m);
    let i = atv.length;
    m.querySelector("#atv-add").onclick = () => { const d = document.createElement("div"); d.innerHTML = atvRow({}, i++); const node = d.firstElementChild; m.querySelector("#atv-list").appendChild(node); node.querySelector(".atv-x").onclick = () => node.remove(); };
    m.querySelectorAll(".atv-x").forEach(b => b.onclick = () => b.closest(".atv-row").remove());
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(); if (!n) return toast("Informe o nome.", "err");
      const img = m.querySelector("[data-img]").dataset.img || "";
      const comunidades = [...m.querySelectorAll(".com-ck:checked")].map(c => c.value);
      const atividades = [...m.querySelectorAll(".atv-row")].map(r => ({ pastoral: r.querySelector(".atv-p").value, papel: r.querySelector(".atv-r").value.trim() })).filter(a => a.papel || a.pastoral);
      const sacrNovo = { batizado: m.querySelector("#s-b").checked, eucaristia: m.querySelector("#s-e").checked, crisma: m.querySelector("#s-c").checked, dizimista: m.querySelector("#s-d").checked, estadoCivil: m.querySelector("#s-ec").value };
      const base = { nome: n, email: m.querySelector("#f-e").value.trim(), telefone: m.querySelector("#f-t").value.trim(), img, comunidades, atividades, sacr: sacrNovo };
      if (admin) { base.perfil = m.querySelector("#f-perf").value; base.ativo = m.querySelector("#f-at").value === "1"; }
      if (ed) { Object.assign(u, base); if (admin && (!u.vinculos || !u.vinculos.length) && comunidades[0]) u.vinculos = [{ u: comunidades[0], p: u.perfil }]; logAudit(admin ? "Editou usuário" : "Atualizou o próprio perfil", n); }
      else { DB.usuarios.push({ id: Store.id("u"), ativo: true, vinculos: comunidades[0] ? [{ u: comunidades[0], p: base.perfil }] : [], ...base }); logAudit("Criou usuário", n); }
      Store.save(); toast("Perfil salvo.", "ok"); closeModal(); if (cb) cb();
    };
  };

  (window.Views = window.Views || {}).perfil = function (el) {
    window.setTitle("Meu perfil", "Seus dados na paróquia");
    const u = getUser(App.userId);

    function render() {
      const sacr = u.sacr || {};
      const sacBadge = (ok, label) => `<span class="badge ${ok ? "ok" : ""}">${ok ? ic("check", "") : ""}${label}</span>`;
      const atvHTML = (u.atividades || []).length ? (u.atividades || []).map(a => {
        const p = DB.pastorais.find(x => x.id === a.pastoral);
        return `<div class="item"><div class="ii" style="background:var(--ouro-050);color:var(--ouro)">${ic("users")}</div>
          <div class="grow"><div class="t">${a.papel || "Membro"}</div><div class="s">${p ? p.nome : "Atividade geral"}</div></div></div>`;
      }).join("") : "<div class='empty'>Nenhuma atividade cadastrada.</div>";
      const comHTML = (u.comunidades || []).length ? (u.comunidades || []).map(c => `<span class="badge" style="background:${unidade(c).cor}1a;color:${unidade(c).cor}">${unidade(c).curto}</span>`).join(" ") : "<span class='tiny muted-3'>Nenhuma comunidade</span>";
      const afilhados = (DB.batismos || []).filter(b => (b.padrinhos || []).includes(u.id));
      const afiHTML = afilhados.length ? afilhados.map(b => `<div class="item"><div class="ii" style="background:#e5eefa;color:#2a5b9a">${ic("drop")}</div>
        <div class="grow"><div class="t">${b.crianca}</div><div class="s">${unidade(b.u).curto} · ${b.dataBatismo ? "batizado em " + fmtData(b.dataBatismo) : (b.status === "confirmado" ? "batismo confirmado" : "em preparação")}</div></div></div>`).join("") : "";

      el.innerHTML = `
        <div class="card" style="margin-bottom:16px"><div class="card-b">
          <div class="spread wrap" style="gap:14px">
            <div class="perfil-hero">${ava(u.id)}
              <div><h2 style="font-size:20px">${u.nome}</h2>
                <div class="muted">${META.PERFIS[u.perfil].label}</div>
                <div class="small muted-3">${u.email}${u.telefone ? " · " + u.telefone : ""}</div></div>
            </div>
            <button class="btn" id="edit">${ic("edit")} Editar meu perfil</button>
          </div>
        </div></div>
        <div class="cols">
          <div class="stack">
            <div class="card"><div class="card-h"><h3>Comunidades que participo</h3></div><div class="card-b"><div class="row wrap" style="gap:6px">${comHTML}</div></div></div>
            <div class="card"><div class="card-h"><h3>Minhas atividades</h3></div><div class="card-b">${atvHTML}</div></div>
          </div>
          <div class="stack">
            <div class="card"><div class="card-h"><h3>Situação sacramental</h3></div><div class="card-b">
              <div class="row wrap" style="gap:8px">
                ${sacBadge(sacr.batizado, "Batizado")} ${sacBadge(sacr.eucaristia, "1ª Eucaristia")} ${sacBadge(sacr.crisma, "Crisma")} ${sacBadge(sacr.dizimista, "Dizimista")}
              </div>
              <div class="small muted" style="margin-top:12px">Estado civil: <strong>${sacr.estadoCivil || "—"}</strong></div>
            </div></div>
            ${afilhados.length ? `<div class="card"><div class="card-h"><h3>Afilhados</h3><span class="badge azul">${afilhados.length}</span></div><div class="card-b">${afiHTML}</div></div>` : ""}
          </div>
        </div>`;
      el.querySelector("#edit").onclick = () => window.formUsuario(u, false, () => { rerender(); });
    }
    render();
  };
})();
