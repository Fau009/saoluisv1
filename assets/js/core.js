/* ============================================================
   Núcleo: sessão, login, shell, permissões, rotas e helpers de UI.
   ============================================================ */
(function () {
  const CFG = window.APP_CONFIG;
  const SKEY = "saoluis_session";
  const PARO_LEVEL = ["paroco", "admin_paroquial", "admin_plataforma"];

  // ---------- estado da aplicação ----------
  const App = window.App = { userId: null, role: null, unidadeId: null, view: "dashboard" };

  // ---------- helpers de dados ----------
  const getUser = window.getUser = (id) => DB.usuarios.find(u => u.id === id);
  const nome = window.nome = (id) => (getUser(id) || {}).nome || "—";
  const unidade = window.unidade = (id) => DB.unidades.find(u => u.id === id) || { nome: "—", cor: "#888", curto: "—" };
  const unidadeNome = window.unidadeNome = (id) => id === "all" ? "Todas as unidades" : unidade(id).curto;
  window.PARO_LEVEL = PARO_LEVEL;
  window.paroLevel = (r) => PARO_LEVEL.includes(r || App.role);

  const iniciais = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("");
  window.ava = (id, cls) => {
    const u = getUser(id); const n = u ? u.nome : (id || "?");
    const du = u ? ` data-user="${id}" style="cursor:pointer"` : "";
    if (u && u.img) return `<span class="ava ${cls || ""}"${du ? ` data-user="${id}"` : ""} style="background-image:url('${u.img}');background-size:cover;background-position:center;${u ? "cursor:pointer" : ""}"></span>`;
    const col = u ? ("#" + ((parseInt(id.replace(/\D/g, "") || "1") * 2654435) & 0x7f7f7f).toString(16).padStart(6, "0")) : "#d9552b";
    return `<span class="ava ${cls || ""}"${u ? ` data-user="${id}"` : ""} style="background:${col}${u ? ";cursor:pointer" : ""}">${iniciais(n)}</span>`;
  };

  // ---------- datas ----------
  const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const MESL = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const DIAS = ["dom","seg","ter","qua","qui","sex","sáb"];
  window.fmtData = (s) => { if (!s) return "—"; const [y,m,d] = s.slice(0,10).split("-"); return `${d}/${m}/${y}`; };
  window.fmtDataLonga = (s) => { if (!s) return "—"; const dt = new Date(s.slice(0,10)+"T12:00"); return `${DIAS[dt.getDay()]}, ${dt.getDate()} de ${MESL[dt.getMonth()]}`; };
  window.fmtDataCurta = (s) => { if (!s) return "—"; const [,m,d] = s.slice(0,10).split("-"); return `${d}/${m}`; };

  // ---------- permissões ----------
  window.can = (op, modulo) => {
    const base = (META.PERMS[App.role] || {})[modulo] || [];
    const ov = (DB.permsOverride[App.role] || {})[modulo];
    const ops = ov || base;
    return ops.includes(op);
  };
  window.podeVer = (modulo) => modulo === "perfil" ? true : window.can("ver", modulo);

  // ---------- escopo de unidade ----------
  window.inUnit = (rec) => {
    const ids = rec.us ? rec.us : [rec.u];
    if (App.unidadeId === "all") return true;
    return ids.includes(App.unidadeId);
  };
  window.unitsFor = (role) => PARO_LEVEL.includes(role) ? ["all","par","c1","c2","c3","c4"] : ["par","c1","c2","c3","c4"];

  // ---------- UI: toast ----------
  window.toast = (msg, type) => {
    const wrap = document.getElementById("toasts");
    const t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.innerHTML = ic(type === "err" ? "alert" : type === "ok" ? "checkc" : "bell") + "<span>" + msg + "</span>";
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = ".3s"; setTimeout(() => t.remove(), 300); }, 3200);
  };

  // ---------- UI: modal ----------
  const bg = document.getElementById("modal-bg");
  window.openModal = (title, bodyHTML, footHTML, wide) => {
    const m = document.getElementById("modal");
    m.className = "modal" + (wide ? " wide" : "");
    m.innerHTML =
      `<div class="modal-h"><h3>${title}</h3><button class="icon-btn" data-close>${ic("x")}</button></div>` +
      `<div class="modal-b">${bodyHTML}</div>` +
      (footHTML ? `<div class="modal-f">${footHTML}</div>` : "");
    bg.classList.add("on");
    m.querySelector("[data-close]").onclick = window.closeModal;
    return m;
  };
  window.closeModal = () => { bg.classList.remove("on"); document.getElementById("modal").innerHTML = ""; };
  bg.addEventListener("click", (e) => { if (e.target === bg) window.closeModal(); });
  window.confirmar = (titulo, texto, onOk, okLabel) => {
    window.openModal(titulo, `<p class="muted">${texto}</p>`,
      `<button class="btn ghost" data-no>Cancelar</button><button class="btn danger" data-yes>${okLabel || "Confirmar"}</button>`);
    const m = document.getElementById("modal");
    m.querySelector("[data-no]").onclick = window.closeModal;
    m.querySelector("[data-yes]").onclick = () => { window.closeModal(); onOk(); };
  };

  // ---------- auditoria ----------
  window.logAudit = (acao, alvo) => {
    DB.auditoria.unshift({ id: Store.id("au"), usuario: App.userId, acao, alvo: alvo || "",
      u: App.unidadeId === "all" ? "par" : App.unidadeId, data: new Date().toISOString().slice(0,10) + " " + new Date().toTimeString().slice(0,5) });
    Store.save();
  };

  // ---------- badges de status ----------
  window.statusBadge = (s) => {
    const map = { aprovada:["ok","Aprovada"], pendente:["warn","Pendente"], recusada:["danger","Recusada"], cancelada:["","Cancelada"],
      andamento:["info","Em andamento"], planejamento:["gold","Planejamento"], concluido:["ok","Concluído"],
      ativo:["ok","Ativo"], manutencao:["warn","Em manutenção"], aprovada_s:["ok","Aprovada"] };
    const [c, l] = map[s] || ["", s];
    return `<span class="badge ${c}"><span class="dot"></span>${l}</span>`;
  };

  // ---------- ocupação de ambientes (reservas + eventos com ambiente) ----------
  window.ocupacoesDia = (amId, data) => {
    const rs = DB.reservas.filter(r => r.am === amId && r.data === data && (r.status === "aprovada" || r.status === "pendente"))
      .map(r => ({ id: r.id, ini: r.ini, fim: r.fim, label: r.finalidade, status: r.status, kind: "reserva" }));
    const es = DB.eventos.filter(e => e.ambiente === amId && e.data === data && e.fim)
      .map(e => ({ id: e.id, ini: e.ini, fim: e.fim, label: e.titulo, status: "evento", kind: "evento" }));
    return [...rs, ...es].sort((a, b) => a.ini.localeCompare(b.ini));
  };
  window.conflitoAmbiente = (amId, data, ini, fim, ignoreId) =>
    window.ocupacoesDia(amId, data).find(o => o.id !== ignoreId && ini < o.fim && o.ini < fim);

  // ---------- escala litúrgica: rótulos ----------
  window.escalaItens = (ev) => {
    const out = [];
    (DB.missaFuncoes || []).forEach(f => {
      const arr = (ev.escala && ev.escala[f.id]) || [];
      arr.forEach((uid, i) => {
        let label = f.nome;
        if (f.ordenada && arr.length > 1) label = `${i + 1}ª ${f.sing || f.nome}`;
        out.push({ fid: f.id, label, uid, func: f });
      });
    });
    return out;
  };
  window.minhasFuncoesMissa = (ev, uid) => window.escalaItens(ev).filter(x => x.uid === uid).map(x => x.label);

  // =====================================================
  //  LOGIN
  // =====================================================
  function renderLogin() {
    const root = document.getElementById("root");
    document.body.style.background = "var(--paper)";
    const demo = DB.usuarios.filter(u => u.ativo).map(u =>
      `<button class="demo-user" data-u="${u.id}">
        ${window.ava(u.id)}
        <span class="grow"><span class="nm">${u.nome}</span><br><span class="rl">${META.PERFIS[u.perfil].label}</span></span>
        ${ic("chev","")}
      </button>`).join("");

    root.innerHTML = `
    <div class="login-wrap">
      <div class="login-hero">
        <div class="brand-mark">
          <div class="cross">${ic("cross")}</div>
          <div><div style="font-family:var(--serif);font-size:18px;font-weight:600">Projeto São Luís</div>
          <div style="font-size:12px;color:rgba(255,255,255,.65)">Gestão Paroquial Integrada</div></div>
        </div>
        <div>
          <h1>Paróquia São Luís<br>de Montfort</h1>
          <p class="lede">Um ambiente único para organizar comunidades, ambientes, celebrações, pastorais e comunicação — com controle de acesso por perfil.</p>
          <div class="feat">
            <div>${ic("church")} Matriz e 4 comunidades em uma só plataforma</div>
            <div>${ic("calendar")} Calendário, reservas e celebrações integrados</div>
            <div>${ic("shield")} Permissões por perfil, unidade e operação</div>
          </div>
        </div>
        <div class="foot">Versão de demonstração · dados fictícios · ${CFG.versao}</div>
        <div class="halo"></div>
      </div>
      <div class="login-panel">
        <div class="login-box">
          <h2>Bem-vindo</h2>
          <p class="sub">Acesse a plataforma de gestão da paróquia.</p>
          <button class="g-btn" id="google-btn">
            <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.6 2.4 30.1 0 24 0 14.6 0 6.4 5.4 2.5 13.3l7.9 6.1C12.3 13.3 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 3-2.2 5.5-4.8 7.2l7.4 5.7C43.9 37.9 46.5 31.8 46.5 24.5z"/><path fill="#FBBC05" d="M10.4 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.5 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.1 0 11.3-2 15-5.5l-7.4-5.7c-2 1.4-4.6 2.2-7.6 2.2-6.3 0-11.7-3.8-13.6-9.4l-7.9 6.1C6.4 42.6 14.6 48 24 48z"/></svg>
            Entrar com Google
          </button>
          <div class="divider">ou entre com uma conta de demonstração</div>
          <div class="demo-users">${demo}</div>
          <p class="tiny muted-3" style="margin-top:16px">Escolha um perfil para explorar a plataforma. Você pode trocar de perfil e de unidade a qualquer momento dentro do sistema.</p>
        </div>
      </div>
    </div>`;

    root.querySelectorAll(".demo-user").forEach(b => b.onclick = () => entrar(b.dataset.u));
    document.getElementById("google-btn").onclick = iniciarGoogle;
  }

  function iniciarGoogle() {
    if (!CFG.googleClientId) {
      window.toast("Login com Google: configure o OAuth Client ID em assets/js/config.js para ativar. Por ora, use uma conta de demonstração.", "");
      return;
    }
    try {
      google.accounts.id.initialize({
        client_id: CFG.googleClientId,
        callback: (resp) => {
          const p = JSON.parse(atob(resp.credential.split(".")[1]));
          if (CFG.dominiosPermitidos.length && !CFG.dominiosPermitidos.some(d => (p.email || "").endsWith("@" + d))) {
            window.toast("Esta conta não tem acesso à plataforma.", "err"); return;
          }
          let u = DB.usuarios.find(x => x.email.toLowerCase() === (p.email || "").toLowerCase());
          if (!u) { u = DB.usuarios.find(x => x.perfil === "consulta") || DB.usuarios[0]; }
          entrar(u.id);
        }
      });
      google.accounts.id.prompt();
    } catch (e) { window.toast("Não foi possível iniciar o Google agora.", "err"); }
  }

  function entrar(userId) {
    const u = getUser(userId);
    App.userId = u.id; App.role = u.perfil;
    App.unidadeId = PARO_LEVEL.includes(u.perfil) ? "all"
      : ((u.comunidades && u.comunidades[0]) || (u.vinculos[0] ? u.vinculos[0].u : "par"));
    App.view = "dashboard";
    persist();
    bootApp();
  }
  function persist() { try { localStorage.setItem(SKEY, JSON.stringify({ u: App.userId, r: App.role, un: App.unidadeId })); } catch (e) {} }
  window.sair = () => { try { localStorage.removeItem(SKEY); } catch (e) {} App.userId = null; location.hash = ""; renderLogin(); };

  // =====================================================
  //  SHELL
  // =====================================================
  function bootApp() {
    document.body.style.background = "var(--bg)";
    renderShell();
    const h = (location.hash || "").replace("#/", "");
    App.view = (h && window.Views[h] && window.podeVer(h)) ? h : "dashboard";
    renderView();
  }

  function navCounts() {
    const solic = DB.solicitacoes.filter(s => s.status === "pendente" && window.inUnit(s)).length;
    return { solicitacoes: solic };
  }

  function renderShell() {
    const root = document.getElementById("root");
    const u = getUser(App.userId);
    const counts = navCounts();
    const secs = [];
    const bySec = {};
    META.MODULOS.forEach(m => { if (window.podeVer(m.id)) { (bySec[m.sec] = bySec[m.sec] || []).push(m); } });
    Object.keys(bySec).forEach(sec => {
      secs.push(`<div class="sb-sec">${sec}</div>` + bySec[sec].map(m =>
        `<button class="sb-link ${App.view === m.id ? "on" : ""}" data-nav="${m.id}">
          ${ic(m.icon)}<span>${m.label}</span>${counts[m.id] ? `<span class="cnt">${counts[m.id]}</span>` : ""}
        </button>`).join(""));
    });

    root.innerHTML = `
    <div class="sb-backdrop" id="sb-backdrop"></div>
    <div class="app">
      <aside class="sidebar" id="sidebar">
        <div class="sb-brand">
          <div class="cross">${ic("cross")}</div>
          <div><b>Projeto São Luís</b><br><span>Gestão Paroquial</span></div>
        </div>
        <nav class="sb-nav">${secs.join("")}</nav>
        <div class="sb-foot">
          <div class="row" style="gap:10px">
            <button id="btn-perfil" title="Meu perfil" style="display:flex;align-items:center;gap:10px;background:none;border:none;cursor:pointer;flex:1;min-width:0;padding:0;text-align:left">
              ${window.ava(u.id, "sm")}
              <span class="grow" style="min-width:0">
                <span class="small" style="display:block;color:#fff;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${u.nome}</span>
                <span class="tiny" style="color:rgba(255,255,255,.6)">Ver meu perfil</span>
              </span>
            </button>
            <button class="icon-btn" id="btn-sair" title="Sair" style="background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);color:#fff">${ic("logout")}</button>
          </div>
        </div>
      </aside>
      <div class="main">
        <div class="topbar">
          <button class="icon-btn burger" id="burger">${ic("menu")}</button>
          <div class="grow">
            <div class="pg-title" id="pg-title">Painel inicial</div>
            <div class="pg-sub" id="pg-sub"></div>
          </div>
          <button class="switch" id="sw-unit">
            <span class="u-dot" id="sw-unit-dot"></span>
            <span class="lbl-hide" id="sw-unit-lbl"></span>${ic("chev")}
          </button>
          <button class="switch" id="sw-role" title="Perfil ativo (demonstração)">
            ${ic("user")}<span class="lbl-hide" id="sw-role-lbl"></span>${ic("chev")}
          </button>
        </div>
        <div class="content" id="view"></div>
      </div>
    </div>`;

    root.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => window.navigate(b.dataset.nav));
    document.getElementById("btn-sair").onclick = window.sair;
    document.getElementById("btn-perfil").onclick = () => window.navigate("perfil");
    const sb = document.getElementById("sidebar"), bd = document.getElementById("sb-backdrop");
    document.getElementById("burger").onclick = () => { sb.classList.add("open"); bd.classList.add("on"); };
    bd.onclick = () => { sb.classList.remove("open"); bd.classList.remove("on"); };

    syncSwitchers();
    document.getElementById("sw-unit").onclick = menuUnidade;
    document.getElementById("sw-role").onclick = menuPerfil;
  }

  function syncSwitchers() {
    const dot = document.getElementById("sw-unit-dot");
    dot.style.background = App.unidadeId === "all" ? "linear-gradient(90deg,#d9552b,#2f7d53,#9a6b12,#8a2d3b)" : unidade(App.unidadeId).cor;
    document.getElementById("sw-unit-lbl").textContent = unidadeNome(App.unidadeId);
    document.getElementById("sw-role-lbl").textContent = META.PERFIS[App.role].label;
  }

  // menu popover genérico ancorado ao botão
  function popover(anchor, itemsHTML) {
    document.querySelectorAll(".pop").forEach(p => p.remove());
    const r = anchor.getBoundingClientRect();
    const p = document.createElement("div");
    p.className = "pop card";
    p.style.cssText = `position:fixed;top:${r.bottom + 6}px;right:${window.innerWidth - r.right}px;z-index:120;min-width:230px;box-shadow:var(--sh-2);overflow:hidden;padding:6px`;
    p.innerHTML = itemsHTML;
    document.body.appendChild(p);
    const close = (e) => { if (!p.contains(e.target) && e.target !== anchor) { p.remove(); document.removeEventListener("click", close); } };
    setTimeout(() => document.addEventListener("click", close), 10);
    return p;
  }

  function menuUnidade() {
    const list = window.unitsFor(App.role).map(id => {
      const on = id === App.unidadeId;
      const dot = id === "all" ? "background:linear-gradient(90deg,#d9552b,#2f7d53,#9a6b12,#8a2d3b)" : "background:" + unidade(id).cor;
      return `<button class="sb-link" data-u="${id}" style="color:var(--ink);${on ? "background:var(--azul-050)" : ""}">
        <span class="u-dot" style="${dot};width:11px;height:11px;border-radius:50%"></span>
        <span style="color:var(--ink)">${id === "all" ? "Todas as unidades" : unidade(id).nome}</span>
        ${on ? ic("check","") : ""}</button>`;
    }).join("");
    const p = popover(document.getElementById("sw-unit"),
      `<div class="sb-sec" style="color:var(--ink-3)">Ver unidade</div>${list}`);
    p.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { App.unidadeId = b.dataset.u; persist(); p.remove(); renderShell(); renderView(); });
  }

  function menuPerfil() {
    const list = Object.keys(META.PERFIS).map(r => {
      const on = r === App.role;
      return `<button class="sb-link" data-r="${r}" style="color:var(--ink);${on ? "background:var(--azul-050)" : ""}">
        <span style="color:var(--ink)">${META.PERFIS[r].label}</span>${on ? ic("check","") : ""}</button>`;
    }).join("");
    const p = popover(document.getElementById("sw-role"),
      `<div class="sb-sec" style="color:var(--ink-3)">Perfil ativo · demonstração</div>${list}
       <div class="tiny muted-3" style="padding:8px 10px">Troca o conjunto de permissões para você testar cada papel.</div>`);
    p.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      App.role = b.dataset.r;
      if (!window.unitsFor(App.role).includes(App.unidadeId)) App.unidadeId = window.unitsFor(App.role)[0];
      persist(); p.remove();
      if (!window.podeVer(App.view)) App.view = "dashboard";
      renderShell(); renderView();
    });
  }

  window.navigate = (mod) => {
    if (!window.podeVer(mod)) { window.toast("Seu perfil não tem acesso a este módulo.", "err"); return; }
    App.view = mod; location.hash = "#/" + mod;
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sb-backdrop").classList.remove("on");
    renderShell(); renderView();
  };
  window.setTitle = (t, sub) => {
    const a = document.getElementById("pg-title"), b = document.getElementById("pg-sub");
    if (a) a.textContent = t; if (b) b.textContent = sub || "";
  };
  window.rerender = () => { renderShell(); renderView(); };

  function renderView() {
    const el = document.getElementById("view");
    const fn = window.Views[App.view];
    if (fn) fn(el); else el.innerHTML = "<div class='empty'>Módulo em construção.</div>";
  }

  window.addEventListener("hashchange", () => {
    if (!App.userId) return;
    const h = (location.hash || "").replace("#/", "");
    if (h && window.Views[h] && window.podeVer(h) && h !== App.view) { App.view = h; renderShell(); renderView(); }
  });

  // =====================================================
  //  BOOT
  // =====================================================
  window.__boot = function () {
    let s = null; try { s = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {}
    if (s && s.u && getUser(s.u)) {
      App.userId = s.u; App.role = s.r || getUser(s.u).perfil; App.unidadeId = s.un || "all";
      if (!window.unitsFor(App.role).includes(App.unidadeId)) App.unidadeId = window.unitsFor(App.role)[0];
      bootApp();
    } else {
      renderLogin();
    }
  };
})();
