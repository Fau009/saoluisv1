/* Comunidades — paróquia + comunidades, com imagem e descrição. */
(window.Views = window.Views || {}).comunidades = function (el) {
  window.setTitle("Comunidades", "Paróquia e comunidades");

  function render() {
    const editavel = can("editar", "comunidades");
    const cards = DB.unidades.map(un => {
      const ambs = DB.ambientes.filter(a => a.u === un.id).length;
      const past = DB.pastorais.filter(p => (p.comunidades || []).includes(un.id)).length;
      const membros = DB.usuarios.filter(u => (u.comunidades || []).includes(un.id)).length;
      const cover = un.img
        ? `style="background-image:url('${un.img}')"`
        : `style="background:linear-gradient(135deg, ${un.cor}, ${un.cor}bb)"`;
      return `<div class="card com-card">
        <div class="com-cover" ${cover}>
          ${un.img ? "" : `<div class="com-ph">${ic(un.tipo === "paroquia" ? "church" : "church")}</div>`}
          <div class="com-badge"><span class="cdot" style="background:${un.cor}"></span><strong>${un.curto}</strong></div>
        </div>
        <div class="card-b">
          <h3 style="font-size:15px">${un.nome}</h3>
          <div class="small muted" style="margin:4px 0 2px">${ic("star","")} ${un.padroeiro || "—"}</div>
          <div class="tiny muted-3">${ic("pin","")} ${un.endereco || "—"}</div>
          <p class="muted small" style="margin:10px 0">${un.desc || ""}</p>
          <div class="row" style="gap:16px;border-top:1px solid var(--line);padding-top:10px">
            <span class="small"><strong>${ambs}</strong> <span class="muted-3">ambientes</span></span>
            <span class="small"><strong>${past}</strong> <span class="muted-3">pastorais</span></span>
            <span class="small"><strong>${membros}</strong> <span class="muted-3">membros</span></span>
          </div>
          <div class="row" style="gap:8px;margin-top:12px">
            <button class="btn ghost small" data-go="${un.id}">${ic("eye")} Entrar nesta unidade</button>
            ${editavel ? `<button class="btn ghost small" data-ed="${un.id}">${ic("edit")} Editar</button>` : ""}
          </div>
        </div></div>`;
    }).join("");

    el.innerHTML = `
      <div class="page-head"><h2>Comunidades</h2><p>Estrutura da Paróquia São Luís de Montfort e suas comunidades.</p></div>
      <div class="grid-cards">${cards}</div>`;

    el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
      const id = b.dataset.go;
      if (!window.unitsFor(App.role).includes(id)) { toast("Você não tem acesso a esta unidade com o perfil atual.", "err"); return; }
      App.unidadeId = id; window.navigate("dashboard");
    });
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(unidade(b.dataset.ed)));
  }

  function form(un) {
    const body = `
      ${window.imgField(un.img, "Imagem da unidade")}
      <label class="field"><span>Nome</span><input id="f-n" value="${un.nome.replace(/"/g, "&quot;")}" /></label>
      <div class="grid-2">
        <label class="field"><span>Padroeiro(a)</span><input id="f-p" value="${(un.padroeiro || "").replace(/"/g, "&quot;")}" /></label>
        <label class="field"><span>Endereço</span><input id="f-end" value="${(un.endereco || "").replace(/"/g, "&quot;")}" /></label>
      </div>
      <label class="field"><span>Descrição</span><textarea id="f-d">${un.desc || ""}</textarea></label>`;
    openModal("Editar " + un.curto, body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>Salvar</button>`);
    const m = document.getElementById("modal");
    window.bindImgFields(m);
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      un.img = m.querySelector("[data-img]").dataset.img || "";
      un.nome = m.querySelector("#f-n").value.trim() || un.nome;
      un.padroeiro = m.querySelector("#f-p").value.trim();
      un.endereco = m.querySelector("#f-end").value.trim();
      un.desc = m.querySelector("#f-d").value.trim();
      Store.save(); logAudit("Editou unidade", un.curto); toast("Unidade atualizada.", "ok"); closeModal(); render();
    };
  }

  render();
};
