/* Usuários & Permissões — contas, perfis e matriz de permissões configurável. */
(window.Views = window.Views || {}).usuarios = function (el) {
  window.setTitle("Usuários & Permissões", "Administração de acesso");
  let aba = "usuarios";
  let perfilSel = "colaborador";
  const OPS = [["ver", "Ver"], ["criar", "Criar"], ["editar", "Editar"], ["excluir", "Excluir"], ["aprovar", "Aprovar"], ["publicar", "Publicar"], ["admin", "Admin"]];

  function render() {
    el.innerHTML = `
      <div class="page-head spread">
        <div><h2>Usuários & Permissões</h2><p>Contas, perfis e regras de acesso.</p></div>
        ${aba === "usuarios" && can("criar", "usuarios") ? `<button class="btn" id="novo">${ic("plus")} Novo usuário</button>` : ""}
      </div>
      <div class="tabs">
        <button class="${aba === "usuarios" ? "on" : ""}" data-a="usuarios">Usuários</button>
        <button class="${aba === "permissoes" ? "on" : ""}" data-a="permissoes">Permissões</button>
      </div>
      <div id="aba-body"></div>`;
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { aba = b.dataset.a; render(); });
    const n = el.querySelector("#novo"); if (n) n.onclick = () => form();
    aba === "usuarios" ? renderUsuarios() : renderPermissoes();
  }

  function renderUsuarios() {
    const body = document.getElementById("aba-body");
    const linhas = DB.usuarios.map(u => {
      const vinc = u.vinculos.map(v => `<span class="badge" style="background:${unidade(v.u).cor}1a;color:${unidade(v.u).cor}">${unidade(v.u).curto}</span>`).join(" ");
      const acoes = [];
      if (can("editar", "usuarios")) {
        acoes.push(`<button class="btn small ghost" data-tg="${u.id}">${u.ativo ? "Desativar" : "Ativar"}</button>`);
        acoes.push(`<button class="icon-btn" data-ed="${u.id}" title="Editar">${ic("edit")}</button>`);
      }
      return `<tr style="${u.ativo ? "" : "opacity:.55"}">
        <td><div class="row" style="gap:10px">${ava(u.id, "sm")}<div><div style="font-weight:600">${u.nome}</div><div class="tiny muted-3">${u.email}</div></div></div></td>
        <td><span class="badge azul">${META.PERFIS[u.perfil].label}</span></td>
        <td><div class="row wrap" style="gap:4px">${vinc}</div></td>
        <td>${u.ativo ? '<span class="badge ok"><span class="dot"></span>Ativo</span>' : '<span class="badge">Inativo</span>'}</td>
        <td class="r"><div class="row" style="justify-content:flex-end;gap:6px">${acoes.join("")}</div></td>
      </tr>`;
    }).join("");
    body.innerHTML = `<div class="card"><div class="card-b flush"><table class="tbl">
      <thead><tr><th>Usuário</th><th>Perfil</th><th>Unidades</th><th>Status</th><th></th></tr></thead>
      <tbody>${linhas}</tbody></table></div></div>`;
    body.querySelectorAll("[data-tg]").forEach(b => b.onclick = () => { const u = getUser(b.dataset.tg); u.ativo = !u.ativo; Store.save(); logAudit((u.ativo ? "Ativou" : "Desativou") + " usuário", u.nome); render(); });
    body.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => form(getUser(b.dataset.ed)));
  }

  function renderPermissoes() {
    const body = document.getElementById("aba-body");
    const editavel = can("editar", "usuarios");
    const eff = (mod) => ((DB.permsOverride[perfilSel] || {})[mod]) || META.PERMS[perfilSel][mod] || [];
    const custom = !!DB.permsOverride[perfilSel];

    const linhas = META.MODULOS.map(m => {
      const ops = eff(m.id);
      return `<tr><td>${ic(m.icon, "")} ${m.label}</td>${OPS.map(([op]) =>
        `<td><input type="checkbox" data-mod="${m.id}" data-op="${op}" ${ops.includes(op) ? "checked" : ""} ${editavel ? "" : "disabled"}></td>`).join("")}</tr>`;
    }).join("");

    body.innerHTML = `
      <div class="card" style="margin-bottom:14px"><div class="card-b">
        <div class="spread wrap" style="gap:12px">
          <label class="row" style="gap:10px"><span class="small" style="font-weight:600">Perfil</span>
            <select id="perf" style="width:auto;min-width:220px">${Object.keys(META.PERFIS).map(r => `<option value="${r}" ${perfilSel === r ? "selected" : ""}>${META.PERFIS[r].label}</option>`).join("")}</select>
          </label>
          <div class="row" style="gap:8px">
            ${custom ? '<span class="badge gold">Personalizado</span>' : '<span class="badge">Padrão</span>'}
            ${editavel && custom ? `<button class="btn ghost small" id="restaurar">Restaurar padrão</button>` : ""}
          </div>
        </div>
        <p class="small muted" style="margin:10px 0 0">${META.PERFIS[perfilSel].desc} As permissões podem ser ajustadas por módulo e operação.${editavel ? "" : " <strong>Seu perfil não pode editar — somente visualizar.</strong>"}</p>
      </div></div>
      <div class="card"><div class="card-b" style="overflow-x:auto">
        <table class="perm"><thead><tr><th>Módulo</th>${OPS.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead>
        <tbody>${linhas}</tbody></table>
      </div></div>`;

    body.querySelector("#perf").onchange = (e) => { perfilSel = e.target.value; renderPermissoes(); };
    const rb = body.querySelector("#restaurar"); if (rb) rb.onclick = () => { delete DB.permsOverride[perfilSel]; Store.save(); logAudit("Restaurou permissões", META.PERFIS[perfilSel].label); toast("Permissões restauradas.", "ok"); if (App.role === perfilSel) rerender(); else renderPermissoes(); };
    if (editavel) body.querySelectorAll("input[type=checkbox]").forEach(c => c.onchange = () => {
      const base = { ...DB.permsOverride };
      const cur = {}; META.MODULOS.forEach(m => cur[m.id] = [...eff(m.id)]);
      const arr = cur[c.dataset.mod];
      if (c.checked) { if (!arr.includes(c.dataset.op)) arr.push(c.dataset.op); }
      else { cur[c.dataset.mod] = arr.filter(o => o !== c.dataset.op); }
      DB.permsOverride[perfilSel] = cur; Store.save(); logAudit("Alterou permissões", META.PERFIS[perfilSel].label);
      if (App.role === perfilSel) rerender(); else renderPermissoes();
    });
  }

  function form(u) {
    const ed = !!u;
    const body = `
      <label class="field"><span>Nome completo</span><input id="f-n" value="${ed ? u.nome : ""}" /></label>
      <label class="field"><span>E-mail</span><input type="email" id="f-e" value="${ed ? u.email : ""}" placeholder="nome@saoluis.org" /></label>
      <div class="grid-2">
        <label class="field"><span>Perfil</span><select id="f-p">${Object.keys(META.PERFIS).map(r => `<option value="${r}" ${ed && u.perfil === r ? "selected" : ""}>${META.PERFIS[r].label}</option>`).join("")}</select></label>
        <label class="field"><span>Unidade principal</span><select id="f-u">${DB.unidades.map(x => `<option value="${x.id}" ${ed && u.vinculos[0] && u.vinculos[0].u === x.id ? "selected" : ""}>${x.nome}</option>`).join("")}</select></label>
      </div>
      <p class="tiny muted-3">${ed ? "" : "Na versão com backend, o convite é enviado por e-mail e o usuário define a senha (ou entra via Google)."}</p>`;
    openModal(ed ? "Editar usuário" : "Novo usuário", body, `<button class="btn ghost" data-x>Cancelar</button><button class="btn" data-s>${ed ? "Salvar" : "Convidar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("[data-s]").onclick = () => {
      const n = m.querySelector("#f-n").value.trim(), e = m.querySelector("#f-e").value.trim();
      if (!n || !e) return toast("Informe nome e e-mail.", "err");
      const perfil = m.querySelector("#f-p").value, un = m.querySelector("#f-u").value;
      if (ed) { u.nome = n; u.email = e; u.perfil = perfil; u.vinculos = [{ u: un, p: perfil }]; logAudit("Editou usuário", n); }
      else { DB.usuarios.push({ id: Store.id("u"), nome: n, email: e, perfil, ativo: true, vinculos: [{ u: un, p: perfil }] }); logAudit("Criou usuário", n); }
      Store.save(); toast("Salvo.", "ok"); closeModal(); render();
    };
  }

  render();
};
