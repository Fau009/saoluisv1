/* ============================================================
   Dados fictícios (seed) + store em localStorage.
   Tudo roda no navegador — nenhuma informação sai do dispositivo.
   ============================================================ */
(function () {
  const KEY = "saoluis_db_v7";
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const hoje = new Date();
  const Y = hoje.getFullYear(), Mo = hoje.getMonth();

  function domingos() {
    const out = []; const d = new Date(Y, Mo, 1);
    while (d.getMonth() === Mo) { if (d.getDay() === 0) out.push(iso(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  // data fixa dentro do mês corrente (dia do mês), limitada ao fim do mês
  const diaMes = (d) => { const fim = new Date(Y, Mo + 1, 0).getDate(); return iso(new Date(Y, Mo, Math.min(d, fim))); };

  // ---------------- Perfis ----------------
  const PERFIS = {
    admin_plataforma: { label: "Administrador da plataforma", desc: "Configuração técnica e total do sistema." },
    paroco:           { label: "Pároco", desc: "Supervisão paroquial e visão geral." },
    admin_paroquial:  { label: "Administrador paroquial", desc: "Organização operacional da paróquia." },
    coord_comunidade: { label: "Coordenador de comunidade", desc: "Gestão da unidade vinculada." },
    coord_pastoral:   { label: "Coordenador de pastoral", desc: "Gestão de uma pastoral ou grupo." },
    catequista:       { label: "Catequista", desc: "Turmas e atividades de catequese." },
    colaborador:      { label: "Colaborador", desc: "Acesso aos módulos das suas atividades." },
    consulta:         { label: "Consulta", desc: "Somente visualização." }
  };

  // ---------------- Módulos ----------------
  const MODULOS = [
    { id: "dashboard",    label: "Painel inicial",        icon: "dashboard",  sec: "Visão geral" },
    { id: "comunidades",  label: "Comunidades",           icon: "church",     sec: "Visão geral" },
    { id: "avisos",       label: "Quadro de avisos",      icon: "megaphone",  sec: "Comunicação" },
    { id: "reservas",     label: "Ambientes & Reservas",  icon: "building",   sec: "Operação" },
    { id: "calendario",   label: "Calendário",            icon: "calendar",   sec: "Operação" },
    { id: "missas",       label: "Missas & Escalas",      icon: "chalice",    sec: "Operação" },
    { id: "pastorais",    label: "Pastorais & Grupos",    icon: "users",      sec: "Operação" },
    { id: "catequese",    label: "Catequese",             icon: "book",       sec: "Operação" },
    { id: "batismo",      label: "Batismo",               icon: "drop",       sec: "Operação" },
    { id: "projetos",     label: "Projetos & Eventos",    icon: "gift",       sec: "Operação" },
    { id: "solicitacoes", label: "Solicitações",          icon: "inbox",      sec: "Administração" },
    { id: "documentos",   label: "Documentos",            icon: "folder",     sec: "Administração" },
    { id: "usuarios",     label: "Usuários & Permissões", icon: "shield",     sec: "Administração" },
    { id: "auditoria",    label: "Auditoria",             icon: "history",    sec: "Administração" }
  ];

  // ---------------- Permissões padrão por perfil ----------------
  const A = ["ver","criar","editar","excluir","aprovar","publicar","admin"];
  const V = ["ver"];
  const mk = (o) => { const r = {}; MODULOS.forEach(m => r[m.id] = o[m.id] || []); return r; };
  const PERMS = {
    admin_plataforma: mk(Object.fromEntries(MODULOS.map(m => [m.id, A]))),
    paroco: mk({ dashboard:V, comunidades:V, avisos:A, reservas:["ver","aprovar"], calendario:["ver","criar","editar"],
      missas:["ver","editar"], pastorais:V, catequese:V, batismo:["ver","editar","aprovar"], projetos:["ver","criar","editar"], solicitacoes:["ver","aprovar"],
      documentos:["ver","criar"], usuarios:V, auditoria:V }),
    admin_paroquial: mk({ dashboard:V, comunidades:["ver","editar"], avisos:["ver","criar","editar","publicar"], reservas:["ver","criar","editar","aprovar"],
      calendario:["ver","criar","editar","excluir"], missas:["ver","criar","editar"], pastorais:["ver","criar","editar"], catequese:["ver","criar","editar"],
      batismo:["ver","criar","editar","aprovar"], projetos:["ver","criar","editar"], solicitacoes:["ver","aprovar"], documentos:["ver","criar","editar"],
      usuarios:["ver","criar","editar"], auditoria:V }),
    coord_comunidade: mk({ dashboard:V, comunidades:["ver","editar"], avisos:["ver","criar","editar","publicar"], reservas:["ver","criar","editar","aprovar"],
      calendario:["ver","criar","editar"], missas:["ver","criar","editar"], pastorais:["ver","criar","editar"], catequese:["ver","criar","editar"],
      batismo:["ver","criar","editar","aprovar"], projetos:["ver","criar","editar"], solicitacoes:["ver","aprovar"], documentos:["ver","criar"], usuarios:V }),
    coord_pastoral: mk({ dashboard:V, comunidades:V, avisos:["ver","criar"], reservas:["ver","criar"], calendario:["ver","criar"],
      missas:["ver","editar"], pastorais:["ver","criar","editar"], catequese:V, batismo:["ver","criar","editar"], projetos:["ver","criar"], solicitacoes:V, documentos:V }),
    catequista: mk({ dashboard:V, comunidades:V, avisos:V, reservas:["ver","criar"], calendario:V, missas:V, catequese:["ver","criar","editar"],
      batismo:V, solicitacoes:V, documentos:V }),
    colaborador: mk({ dashboard:V, comunidades:V, avisos:V, reservas:["ver","criar"], calendario:V, missas:V, pastorais:V, batismo:["ver","criar"], projetos:V,
      solicitacoes:V, documentos:V }),
    consulta: mk({ dashboard:V, comunidades:V, avisos:V, reservas:V, calendario:V, missas:V, pastorais:V, catequese:V, batismo:V, projetos:V, documentos:V })
  };

  // ---------------- Unidades ----------------
  const UNIDADES = [
    { id: "par", nome: "Paróquia São Luís de Montfort", curto: "Matriz Paroquial", tipo: "paroquia", cor: "#d9552b", img: "",
      desc: "Sede paroquial — administração central e celebrações da matriz.", endereco: "Rua Principal, 100 — Centro", padroeiro: "São Luís Maria Grignion de Montfort" },
    { id: "c1", nome: "Comunidade Santo Antônio", curto: "Santo Antônio", tipo: "comunidade", cor: "#2f7d53", img: "",
      desc: "Comunidade dedicada a Santo Antônio de Pádua.", endereco: "Rua Santo Antônio, 25", padroeiro: "Santo Antônio" },
    { id: "c2", nome: "Comunidade São Francisco", curto: "São Francisco", tipo: "comunidade", cor: "#9a6b12", img: "",
      desc: "Comunidade de São Francisco de Assis.", endereco: "Av. São Francisco, 480", padroeiro: "São Francisco de Assis" },
    { id: "c3", nome: "Comunidade Santa Clara", curto: "Santa Clara", tipo: "comunidade", cor: "#8a2d3b", img: "",
      desc: "Comunidade de Santa Clara de Assis.", endereco: "Rua Santa Clara, 77", padroeiro: "Santa Clara" },
    { id: "c4", nome: "Comunidade Nossa Senhora das Graças", curto: "N. Sra. das Graças", tipo: "comunidade", cor: "#2a5b9a", img: "",
      desc: "Comunidade de Nossa Senhora das Graças.", endereco: "Rua das Graças, 12", padroeiro: "N. Sra. das Graças" }
  ];

  // ---------------- Usuários (contas demo) ----------------
  // sacr: situação sacramental (batizado, 1ª eucaristia, crisma, dizimista, estado civil)
  const sc = (b, e, c, d, ec) => ({ batizado: b, eucaristia: e, crisma: c, dizimista: d, estadoCivil: ec || "" });
  const USUARIOS = [
    { id:"u1", nome:"Pe. João Batista", email:"paroco@saoluis.org", perfil:"paroco", ativo:true, img:"", telefone:"(11) 90000-0001",
      comunidades:["c1","c2","c3","c4"], atividades:[{pastoral:"p1",papel:"Celebrante"}], sacr:sc(true,true,true,true,"Sacerdote"),
      vinculos:[{u:"par",p:"paroco"}] },
    { id:"u2", nome:"Carlos Mendes", email:"admin@saoluis.org", perfil:"admin_plataforma", ativo:true, img:"", telefone:"(11) 90000-0002",
      comunidades:["par"], atividades:[], sacr:sc(true,true,true,true,"Casado"),
      vinculos:[{u:"par",p:"admin_plataforma"}] },
    { id:"u3", nome:"Maria Aparecida", email:"secretaria@saoluis.org", perfil:"admin_paroquial", ativo:true, img:"", telefone:"(11) 90000-0003",
      comunidades:["par"], atividades:[{pastoral:"p2",papel:"Coordenadora"},{pastoral:"p8",papel:"Coordenadora"}], sacr:sc(true,true,true,true,"Casada"),
      vinculos:[{u:"par",p:"admin_paroquial"}] },
    { id:"u4", nome:"Ana Clara Souza", email:"ana.coord@saoluis.org", perfil:"coord_comunidade", ativo:true, img:"", telefone:"(11) 90000-0004",
      comunidades:["c1"], atividades:[{pastoral:"p4",papel:"Coordenadora"}], sacr:sc(true,true,true,true,"Casada"),
      vinculos:[{u:"c1",p:"coord_comunidade"}] },
    { id:"u5", nome:"Roberto Lima", email:"roberto.coord@saoluis.org", perfil:"coord_comunidade", ativo:true, img:"", telefone:"(11) 90000-0005",
      comunidades:["c2"], atividades:[{pastoral:"p5",papel:"Coordenador"}], sacr:sc(true,true,false,true,"Casado"),
      vinculos:[{u:"c2",p:"coord_comunidade"}] },
    { id:"u6", nome:"Juliana Rocha", email:"juliana@saoluis.org", perfil:"coord_pastoral", ativo:true, img:"", telefone:"(11) 90000-0006",
      comunidades:["c1","c3"], atividades:[{pastoral:"p3",papel:"Coordenadora"},{pastoral:"p1",papel:"Leituras"}], sacr:sc(true,true,true,false,"Solteira"),
      vinculos:[{u:"c1",p:"coord_pastoral"},{u:"c3",p:"colaborador"}] },
    { id:"u7", nome:"Fernanda Dias", email:"fernanda.cat@saoluis.org", perfil:"catequista", ativo:true, img:"", telefone:"(11) 90000-0007",
      comunidades:["c1"], atividades:[{pastoral:"",papel:"Catequista"}], sacr:sc(true,true,true,true,"Casada"),
      vinculos:[{u:"c1",p:"catequista"}] },
    { id:"u8", nome:"Paulo Henrique", email:"paulo@saoluis.org", perfil:"colaborador", ativo:true, img:"", telefone:"(11) 90000-0008",
      comunidades:["par","c4"], atividades:[{pastoral:"p1",papel:"Música"},{pastoral:"p7",papel:"Coordenador"}], sacr:sc(true,true,false,true,"Casado"),
      vinculos:[{u:"par",p:"colaborador"},{u:"c4",p:"colaborador"}] },
    { id:"u9", nome:"Irmã Cecília", email:"irma.cecilia@saoluis.org", perfil:"consulta", ativo:true, img:"", telefone:"(11) 90000-0009",
      comunidades:["par"], atividades:[], sacr:sc(true,true,true,true,"Religiosa"),
      vinculos:[{u:"par",p:"consulta"}] },
    { id:"u10", nome:"Marcos Vieira", email:"marcos@saoluis.org", perfil:"coord_comunidade", ativo:true, img:"", telefone:"(11) 90000-0010",
      comunidades:["c3"], atividades:[{pastoral:"p6",papel:"Coordenador"}], sacr:sc(true,true,true,true,"Casado"),
      vinculos:[{u:"c3",p:"coord_comunidade"}] },
    { id:"u11", nome:"Beatriz Santos", email:"beatriz@saoluis.org", perfil:"catequista", ativo:false, img:"", telefone:"(11) 90000-0011",
      comunidades:["c2"], atividades:[], sacr:sc(true,true,false,false,"Solteira"),
      vinculos:[{u:"c2",p:"catequista"}] }
  ];

  // ---------------- Avisos ----------------
  const AVISOS = [
    { id:"a1", titulo:"Novena de Natal 2026", descricao:"A Novena de Natal acontecerá de 16 a 24 de dezembro, às 19h30, na Matriz e nas quatro comunidades. Participem!",
      prioridade:"importante", alvo:["par","c1","c2","c3","c4"], autor:"u3", publicado:addDays(-2), expira:diaMes(24), confirmar:true, lido:["u1","u4","u7"] },
    { id:"a2", titulo:"Reunião do Conselho Pastoral", descricao:"Convocação para todos os coordenadores de pastoral e comunidade. Pauta: planejamento 2027.",
      prioridade:"urgente", alvo:["par"], autor:"u1", publicado:addDays(-1), expira:addDays(5), confirmar:true, lido:["u4"] },
    { id:"a3", titulo:"Inscrições para a Catequese", descricao:"Abertas as inscrições para Eucaristia e Crisma. Procurar a secretaria de cada comunidade.",
      prioridade:"informativo", alvo:["c1","c2","c3","c4"], autor:"u3", publicado:addDays(-5), expira:addDays(20), confirmar:false, lido:[] },
    { id:"a4", titulo:"Mutirão de limpeza — Santo Antônio", descricao:"Sábado às 8h, mutirão de limpeza do salão. Contamos com os voluntários!",
      prioridade:"informativo", alvo:["c1"], autor:"u4", publicado:addDays(-3), expira:addDays(4), confirmar:false, lido:["u6","u7"] },
    { id:"a5", titulo:"Coleta da Campanha do Agasalho", descricao:"Entrega de agasalhos nas caixas de cada comunidade até o fim do mês.",
      prioridade:"informativo", alvo:["par","c1","c2","c3","c4"], autor:"u8", publicado:addDays(-7), expira:diaMes(28), confirmar:false, lido:[] },
    { id:"a6", titulo:"Missa de São Francisco", descricao:"Missa solene em honra a São Francisco de Assis, seguida de partilha.",
      prioridade:"importante", alvo:["c2"], autor:"u5", publicado:addDays(-1), expira:addDays(8), confirmar:true, lido:["u5"] }
  ];

  // ---------------- Ambientes ----------------
  const AMBIENTES = [
    { id:"am1", u:"par", nome:"Salão Paroquial", cap:200, local:"Matriz — térreo", recursos:["Som","Projetor","Cozinha"], status:"ativo" },
    { id:"am2", u:"par", nome:"Auditório São Luís", cap:120, local:"Matriz — 1º andar", recursos:["Som","Projetor","Ar-condicionado"], status:"ativo" },
    { id:"am3", u:"par", nome:"Sala de Reuniões", cap:20, local:"Secretaria", recursos:["TV","Wi-Fi"], status:"ativo" },
    { id:"am4", u:"par", nome:"Secretaria Paroquial", cap:8, local:"Matriz — entrada", recursos:["Atendimento"], status:"ativo" },
    { id:"am5", u:"c1", nome:"Salão Santo Antônio", cap:100, local:"Comunidade Santo Antônio", recursos:["Som","Cozinha"], status:"ativo" },
    { id:"am6", u:"c1", nome:"Sala de Catequese 1", cap:30, local:"Comunidade Santo Antônio", recursos:["Quadro","Cadeiras"], status:"ativo" },
    { id:"am7", u:"c2", nome:"Salão São Francisco", cap:90, local:"Comunidade São Francisco", recursos:["Som"], status:"ativo" },
    { id:"am8", u:"c2", nome:"Espaço Externo", cap:150, local:"Pátio — São Francisco", recursos:["Área aberta"], status:"manutencao" },
    { id:"am9", u:"c3", nome:"Salão Santa Clara", cap:80, local:"Comunidade Santa Clara", recursos:["Som","Cozinha"], status:"ativo" },
    { id:"am10", u:"c4", nome:"Salão N. Sra. das Graças", cap:110, local:"Comunidade N. Sra. das Graças", recursos:["Som","Projetor"], status:"ativo" },
    { id:"ig_par", u:"par", nome:"Igreja Matriz", cap:400, local:"Matriz", recursos:["Altar","Som","Órgão"], status:"ativo", igreja:true, horario:{ini:"06:00",fim:"21:00"} },
    { id:"ig_c1", u:"c1", nome:"Igreja Santo Antônio", cap:180, local:"Comunidade Santo Antônio", recursos:["Altar","Som"], status:"ativo", igreja:true, horario:{ini:"06:00",fim:"21:00"} },
    { id:"ig_c2", u:"c2", nome:"Igreja São Francisco", cap:160, local:"Comunidade São Francisco", recursos:["Altar","Som"], status:"ativo", igreja:true, horario:{ini:"06:00",fim:"21:00"} },
    { id:"ig_c3", u:"c3", nome:"Igreja Santa Clara", cap:140, local:"Comunidade Santa Clara", recursos:["Altar","Som"], status:"ativo", igreja:true, horario:{ini:"06:00",fim:"21:00"} },
    { id:"ig_c4", u:"c4", nome:"Igreja N. Sra. das Graças", cap:170, local:"Comunidade N. Sra. das Graças", recursos:["Altar","Som"], status:"ativo", igreja:true, horario:{ini:"06:00",fim:"21:00"} }
  ];

  // ---------------- Reservas ----------------
  const RESERVAS = [
    { id:"r1", am:"am1", u:"par", data:addDays(3), ini:"19:00", fim:"22:00", fim2:"", finalidade:"Formação de Catequistas", resp:"u3", part:80, status:"aprovada", por:"u3", obs:"" },
    { id:"r2", am:"am5", u:"c1", data:addDays(2), ini:"15:00", fim:"17:00", finalidade:"Reunião da Pastoral do Dízimo", resp:"u6", part:25, status:"pendente", por:"u6", obs:"Precisa de projetor" },
    { id:"r3", am:"am2", u:"par", data:addDays(6), ini:"20:00", fim:"22:00", finalidade:"Ensaio do coral", resp:"u8", part:30, status:"aprovada", por:"u8", obs:"" },
    { id:"r4", am:"am7", u:"c2", data:addDays(1), ini:"09:00", fim:"12:00", finalidade:"Bazar beneficente", resp:"u5", part:120, status:"pendente", por:"u5", obs:"" },
    { id:"r5", am:"am9", u:"c3", data:addDays(4), ini:"19:30", fim:"21:00", finalidade:"Encontro de Jovens", resp:"u10", part:40, status:"aprovada", por:"u10", obs:"" },
    { id:"r6", am:"am6", u:"c1", data:addDays(2), ini:"14:00", fim:"16:00", finalidade:"Catequese — Eucaristia", resp:"u7", part:22, status:"aprovada", por:"u7", obs:"" },
    { id:"r7", am:"am1", u:"par", data:addDays(8), ini:"08:00", fim:"13:00", finalidade:"Café da manhã das famílias", resp:"u3", part:150, status:"pendente", por:"u3", obs:"Usar a cozinha" },
    { id:"r8", am:"am10", u:"c4", data:addDays(5), ini:"18:00", fim:"20:00", finalidade:"Reunião de pais da catequese", resp:"u8", part:35, status:"recusada", por:"u8", obs:"Conflito de horário" }
  ];

  // ---------------- Eventos (calendário) ----------------
  const tiposMissa = [
    { u:"par", h:"08:00", t:"Missa dominical — Matriz" },
    { u:"par", h:"19:00", t:"Missa dominical — Matriz" },
    { u:"c1", h:"09:30", t:"Missa — Santo Antônio" },
    { u:"c2", h:"18:00", t:"Missa — São Francisco" },
    { u:"c3", h:"10:00", t:"Missa — Santa Clara" },
    { u:"c4", h:"19:00", t:"Missa — N. Sra. das Graças" }
  ];
  const EVENTOS = [];
  domingos().forEach((d, i) => tiposMissa.forEach((m, j) => {
    EVENTOS.push({ id:`ev_m${i}_${j}`, us:[m.u], tipo:"missa", titulo:m.t, data:d, ini:m.h, fim:"", local:"", desc:"Celebração eucarística." });
  }));
  [
    { us:["par","c1","c2","c3","c4"], tipo:"festa", titulo:"Festa do Padroeiro", data:diaMes(15), ini:"10:00", local:"Matriz" },
    { us:["par"], tipo:"reuniao", titulo:"Conselho Pastoral Paroquial", data:addDays(5), ini:"20:00", local:"Sala de Reuniões" },
    { us:["c1"], tipo:"catequese", titulo:"Catequese — Eucaristia", data:addDays(2), ini:"14:00", local:"Sala de Catequese 1", turma:"t1" },
    { us:["par"], tipo:"batizado", titulo:"Batizados do mês", data:diaMes(21), ini:"16:00", local:"Matriz" },
    { us:["c3"], tipo:"evento", titulo:"Encontro de Jovens", data:addDays(4), ini:"19:30", local:"Salão Santa Clara" },
    { us:["c2"], tipo:"evento", titulo:"Bazar beneficente", data:addDays(1), ini:"09:00", local:"Salão São Francisco" },
    { us:["par"], tipo:"formacao", titulo:"Formação de Catequistas", data:addDays(3), ini:"19:00", local:"Salão Paroquial" },
    { us:["par","c4"], tipo:"casamento", titulo:"Casamento comunitário", data:diaMes(27), ini:"15:00", local:"Matriz" },
    { us:["par","c1","c2","c3","c4"], tipo:"retiro", titulo:"Retiro de Advento", data:diaMes(19), ini:"08:00", local:"Auditório São Luís" }
  ].forEach((e, i) => EVENTOS.push({ id:`ev_x${i}`, fim:"", desc:"", ...e }));

  const TIPO_EVENTO = {
    missa:{ label:"Missa", cor:"#d9552b" }, celebracao:{ label:"Celebração", cor:"#6b4aa0" },
    batizado:{ label:"Batizado", cor:"#2a5b9a" }, casamento:{ label:"Casamento", cor:"#8a2d3b" },
    catequese:{ label:"Catequese", cor:"#2f7d53" }, reuniao:{ label:"Reunião", cor:"#9a6b12" },
    evento:{ label:"Evento", cor:"#c2a14c" }, festa:{ label:"Festa", cor:"#d67326" },
    retiro:{ label:"Retiro", cor:"#4a7c8a" }, formacao:{ label:"Formação", cor:"#5a6b2f" },
    limpeza:{ label:"Limpeza/Manutenção", cor:"#6b7280" }
  };

  // ---------------- Pastorais ----------------
  // comunidades: em quais unidades a pastoral atua · coordGeral: coordenador paroquial (ou "")
  // coords: { unidadeId: userId } coordenador por comunidade · membros: [userId]
  const PASTORAIS = [
    { id:"p1", nome:"Pastoral da Liturgia", comunidades:["c1","c2","c3","c4"], coordGeral:"u8", coords:{}, membros:["u8","u6","u1"], reuniao:"1ª terça, 20h", desc:"Preparação das celebrações e escalas das missas." },
    { id:"p2", nome:"Pastoral do Dízimo", comunidades:["par"], coordGeral:"u3", coords:{}, membros:["u3","u9"], reuniao:"Último sábado, 15h", desc:"Formação e coleta do dízimo." },
    { id:"p3", nome:"Pastoral da Juventude", comunidades:["c1","c3"], coordGeral:"", coords:{c1:"u6",c3:"u10"}, membros:["u6","u7","u10"], reuniao:"Sextas, 19h30", desc:"Evangelização dos jovens." },
    { id:"p4", nome:"Pastoral da Caridade", comunidades:["c1"], coordGeral:"", coords:{c1:"u4"}, membros:["u4","u6"], reuniao:"Quintas, 14h", desc:"Ação social e assistência." },
    { id:"p5", nome:"Ministério de Música", comunidades:["c2"], coordGeral:"", coords:{c2:"u5"}, membros:["u5","u8"], reuniao:"Quartas, 20h", desc:"Coral e instrumentistas." },
    { id:"p6", nome:"Pastoral da Acolhida", comunidades:["c3"], coordGeral:"", coords:{c3:"u10"}, membros:["u10"], reuniao:"Domingos, 9h", desc:"Recepção nas missas." },
    { id:"p7", nome:"Terço dos Homens", comunidades:["c4"], coordGeral:"", coords:{c4:"u8"}, membros:["u8"], reuniao:"Segundas, 19h30", desc:"Oração e partilha." },
    { id:"p8", nome:"Pastoral do Batismo", comunidades:["par","c1","c2","c3","c4"], coordGeral:"u3", coords:{}, membros:["u3"], reuniao:"Quinzenal, sáb 16h", desc:"Preparação dos pais e padrinhos para o Batismo." }
  ];

  // ---------------- Catequese ----------------
  const CATEQUESE = [
    { id:"t1", u:"c1", nome:"Eucaristia — 1º ano", etapa:"Eucaristia", catequista:"u7", dia:"Sábado", hora:"14:00", alunos:22, encontros:18 },
    { id:"t2", u:"c1", nome:"Crisma — Turma A", etapa:"Crisma", catequista:"u6", dia:"Sexta", hora:"19:30", alunos:19, encontros:16 },
    { id:"t3", u:"c2", nome:"Eucaristia — 2º ano", etapa:"Eucaristia", catequista:"u11", dia:"Sábado", hora:"15:00", alunos:17, encontros:20 },
    { id:"t4", u:"c3", nome:"Catequese de Adultos", etapa:"Adultos", catequista:"u10", dia:"Domingo", hora:"09:00", alunos:12, encontros:14 },
    { id:"t5", u:"c4", nome:"Crisma — Turma B", etapa:"Crisma", catequista:"u8", dia:"Quinta", hora:"19:00", alunos:24, encontros:16 },
    { id:"t6", u:"par", nome:"Catequese Familiar", etapa:"Iniciação", catequista:"u3", dia:"Domingo", hora:"10:30", alunos:30, encontros:12 }
  ];

  // ---------------- Projetos & Eventos ----------------
  const PROJETOS = [
    { id:"pr1", us:["par","c1","c2","c3","c4"], nome:"Festa Junina Paroquial", tipo:"evento", status:"planejamento", resp:"u3", ini:addDays(10), fim:addDays(12), desc:"Quermesse com todas as comunidades." },
    { id:"pr2", us:["par"], nome:"Reforma do telhado da Matriz", tipo:"projeto", status:"andamento", resp:"u1", ini:addDays(-30), fim:addDays(45), desc:"Obra estrutural, com orçamento aprovado." },
    { id:"pr3", us:["par","c1","c2","c3","c4"], nome:"Campanha do Agasalho", tipo:"projeto", status:"andamento", resp:"u8", ini:addDays(-10), fim:addDays(18), desc:"Arrecadação e distribuição de agasalhos." },
    { id:"pr4", us:["c4"], nome:"Quermesse N. Sra. das Graças", tipo:"evento", status:"concluido", resp:"u8", ini:addDays(-40), fim:addDays(-38), desc:"Evento comunitário anual." },
    { id:"pr5", us:["par","c1"], nome:"Formação de Lideranças 2027", tipo:"projeto", status:"planejamento", resp:"u6", ini:addDays(20), fim:addDays(90), desc:"Ciclo de formações para coordenadores." },
    { id:"pr6", us:["c2"], nome:"Restauro da imagem de São Francisco", tipo:"projeto", status:"andamento", resp:"u5", ini:addDays(-15), fim:addDays(30), desc:"Restauração artística." }
  ];

  // ---------------- Solicitações ----------------
  const SOLICITACOES = [
    { id:"s1", tipo:"reserva", titulo:"Reserva — Salão Santo Antônio", u:"c1", solicitante:"u6", data:addDays(-1), status:"pendente", ref:"r2" },
    { id:"s2", tipo:"reserva", titulo:"Reserva — Salão São Francisco", u:"c2", solicitante:"u5", data:addDays(-1), status:"pendente", ref:"r4" },
    { id:"s3", tipo:"reserva", titulo:"Reserva — Salão Paroquial", u:"par", solicitante:"u3", data:addDays(0), status:"pendente", ref:"r7" },
    { id:"s4", tipo:"usuario", titulo:"Novo colaborador — Pastoral da Caridade", u:"c1", solicitante:"u4", data:addDays(-2), status:"pendente", ref:"" },
    { id:"s5", tipo:"documento", titulo:"Publicar ata da reunião do Conselho", u:"par", solicitante:"u3", data:addDays(-3), status:"aprovada", ref:"" },
    { id:"s6", tipo:"aviso", titulo:"Aprovar aviso: Missa de São Francisco", u:"c2", solicitante:"u5", data:addDays(-1), status:"aprovada", ref:"a6" }
  ];

  // ---------------- Documentos ----------------
  const DOCUMENTOS = [
    { id:"d1", u:"par", nome:"Estatuto da Paróquia.pdf", cat:"Institucional", tipo:"PDF", tam:"1,2 MB", em:addDays(-120), autor:"u2" },
    { id:"d2", u:"par", nome:"Ata — Conselho Pastoral (nov).docx", cat:"Atas", tipo:"DOCX", tam:"180 KB", em:addDays(-9), autor:"u3" },
    { id:"d3", u:"par", nome:"Planilha de Dízimo 2026.xlsx", cat:"Financeiro", tipo:"XLSX", tam:"320 KB", em:addDays(-4), autor:"u3" },
    { id:"d4", u:"c1", nome:"Lista de catequizandos — Eucaristia.xlsx", cat:"Catequese", tipo:"XLSX", tam:"95 KB", em:addDays(-14), autor:"u7" },
    { id:"d5", u:"par", nome:"Modelo de ofício paroquial.docx", cat:"Modelos", tipo:"DOCX", tam:"60 KB", em:addDays(-60), autor:"u3" },
    { id:"d6", u:"c2", nome:"Escala de leitores — dezembro.pdf", cat:"Liturgia", tipo:"PDF", tam:"140 KB", em:addDays(-6), autor:"u5" },
    { id:"d7", u:"par", nome:"Regulamento de uso dos ambientes.pdf", cat:"Institucional", tipo:"PDF", tam:"210 KB", em:addDays(-90), autor:"u2" },
    { id:"d8", u:"c3", nome:"Projeto Encontro de Jovens.pdf", cat:"Projetos", tipo:"PDF", tam:"450 KB", em:addDays(-20), autor:"u10" }
  ];

  // ---------------- Auditoria ----------------
  const AUDITORIA = [
    { id:"au1", usuario:"u3", acao:"Publicou aviso", alvo:"Novena de Natal 2026", u:"par", data:addDays(-2)+" 09:14" },
    { id:"au2", usuario:"u4", acao:"Aprovou reserva", alvo:"Catequese — Eucaristia", u:"c1", data:addDays(-2)+" 10:02" },
    { id:"au3", usuario:"u2", acao:"Criou usuário", alvo:"Beatriz Santos", u:"c2", data:addDays(-3)+" 14:40" },
    { id:"au4", usuario:"u1", acao:"Alterou permissões", alvo:"Perfil Colaborador", u:"par", data:addDays(-3)+" 16:12" },
    { id:"au5", usuario:"u5", acao:"Cancelou reserva", alvo:"Reunião de pais", u:"c4", data:addDays(-1)+" 08:33" },
    { id:"au6", usuario:"u3", acao:"Editou evento", alvo:"Festa do Padroeiro", u:"par", data:addDays(-1)+" 11:27" },
    { id:"au7", usuario:"u6", acao:"Criou solicitação", alvo:"Reserva — Salão Santo Antônio", u:"c1", data:addDays(-1)+" 15:50" },
    { id:"au8", usuario:"u8", acao:"Enviou documento", alvo:"Planilha de Dízimo 2026", u:"par", data:addDays(-4)+" 17:05" }
  ];

  // ---------------- Missas: funções da escala ----------------
  // define: quem define as pessoas desta função (perfil responsável)
  // mult: aceita vários nomes · ordenada: rotula 1ª/2ª (usa 'sing' no singular)
  const MISSA_FUNCOES = [
    { id:"f_cel", nome:"Celebrante", define:"coord_liturgia", mult:false },
    { id:"f_com", nome:"Comentarista", define:"coord_liturgia", mult:false },
    { id:"f_salmo", nome:"Salmo", define:"coord_liturgia", mult:false },
    { id:"f_leit", nome:"Leituras", define:"coord_liturgia", mult:true, ordenada:true, sing:"Leitura" },
    { id:"f_prec", nome:"Preces", define:"coord_liturgia", mult:true, ordenada:true, sing:"Prece" },
    { id:"f_mus", nome:"Música", define:"coord_liturgia", mult:true },
    { id:"f_coro", nome:"Coroinhas", define:"coord_liturgia", mult:true }
  ];

  // ---------------- Catequizandos ----------------
  // responsavel: usuário (pai/mãe) que acompanha; turma: id de CATEQUESE
  const CATEQUIZANDOS = [
    { id:"cz1", nome:"Pedro Henrique Dias", u:"c1", turma:"t1", responsavel:"u8", nasc:"2015-03-10" },
    { id:"cz2", nome:"Laura Martins", u:"c1", turma:"t1", responsavel:"u9", nasc:"2015-07-22" },
    { id:"cz3", nome:"Gabriel Souza", u:"c2", turma:"t3", responsavel:"u5", nasc:"2014-11-02" },
    { id:"cz4", nome:"Isabela Rocha", u:"c1", turma:"t2", responsavel:"u6", nasc:"2011-05-18" },
    { id:"cz5", nome:"Lucas Vieira", u:"c3", turma:"t4", responsavel:"u10", nasc:"2008-09-30" }
  ];

  // ---------------- Batismos ----------------
  const BATISMOS = [
    { id:"b1", crianca:"Sofia Lima", nasc:"2026-02-14", u:"c2", pais:["u5"], padrinhos:["u8"],
      docs:{residencia:true, batistero:false}, curso:diaMes(6), pagamento:false, dataBatismo:diaMes(21), status:"pendente" },
    { id:"b2", crianca:"Miguel Souza", nasc:"2026-01-20", u:"c1", pais:["u4"], padrinhos:["u6"],
      docs:{residencia:true, batistero:true}, curso:diaMes(6), pagamento:true, dataBatismo:diaMes(21), status:"confirmado" },
    { id:"b3", crianca:"Helena Martins", nasc:"2025-12-01", u:"par", pais:["u8"], padrinhos:["u9"],
      docs:{residencia:false, batistero:false}, curso:null, pagamento:false, dataBatismo:null, status:"pendente" }
  ];

  function seed() {
    const ambientes = AMBIENTES.map(a => ({ img:"", horario:{ini:"07:00",fim:"22:00"}, ...a }));
    const eventos = EVENTOS.map(e => e.tipo === "missa" ? { escala: {}, ...e } : { ...e });
    // demo: escala preenchida nas próximas missas e uma participação de pastoral
    const missasFut = eventos.filter(e => e.tipo === "missa").sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
    if (missasFut[0]) missasFut[0].escala = { f_cel: ["u1"], f_mus: ["u8"], f_leit: ["u6"], f_coro: ["u7"] };
    if (missasFut[1]) missasFut[1].escala = { f_cel: ["u1"], f_leit: ["u9"], f_prec: ["u6"] };
    const reuniaoEv = eventos.find(e => e.tipo === "reuniao");
    if (reuniaoEv) reuniaoEv.participacoes = ["p1"];
    return {
      unidades: UNIDADES, usuarios: USUARIOS, avisos: AVISOS, ambientes,
      reservas: RESERVAS, eventos, pastorais: PASTORAIS, catequese: CATEQUESE, catequizandos: CATEQUIZANDOS,
      projetos: PROJETOS, solicitacoes: SOLICITACOES, documentos: DOCUMENTOS, auditoria: AUDITORIA,
      missaFuncoes: MISSA_FUNCOES, batismos: BATISMOS,
      permsOverride: {}
    };
  }

  // ---------------- Store ----------------
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
  if (!data || !data.unidades) { data = seed(); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

  window.DB = data;
  window.META = { PERFIS, MODULOS, PERMS, TIPO_EVENTO };
  window.Store = {
    save() { try { localStorage.setItem(KEY, JSON.stringify(window.DB)); } catch (e) {} },
    reset() { window.DB = seed(); this.save(); return window.DB; },
    id(prefix) { return prefix + "_" + Math.random().toString(36).slice(2, 8); }
  };
})();
