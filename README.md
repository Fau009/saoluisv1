# Projeto São Luís — Plataforma Integrada de Gestão Paroquial

Versão de **demonstração** da plataforma de gestão da **Paróquia São Luís de Montfort** e suas 4 comunidades.
Aplicação estática (HTML/CSS/JS puro, sem build) — roda direto no **GitHub Pages**.

> ⚠️ **Demonstração:** todos os dados são fictícios e ficam **apenas no navegador** (localStorage).
> Nenhuma informação é enviada a servidores. Use o botão **"Restaurar dados demo"** (em Auditoria) para zerar.

## Como ver / usar

- Abra o site publicado (GitHub Pages) **ou** abra o `index.html` localmente.
- Na tela de login, escolha uma **conta de demonstração** (cada uma tem um perfil diferente).
- Dentro do sistema, use os seletores do topo para **trocar de unidade** (Matriz + comunidades ou visão consolidada) e **trocar de perfil** — assim dá pra demonstrar o que cada papel vê e pode fazer.

## O que já está no demo

- **Login** por conta demo + botão **"Entrar com Google"** já montado (ativável — ver abaixo).
- **Perfis e permissões** configuráveis por módulo e operação (matriz editável em *Usuários & Permissões*).
- **Painel inicial** adaptado à unidade e ao perfil (visão consolidada paroquial e visão por comunidade).
- **Quadro de avisos** (publicação, segmentação por unidade, prioridade, validade, confirmação de leitura).
- **Ambientes & Reservas** (cadastro, disponibilidade, solicitação, checagem de conflito, aprovação/cancelamento).
- **Calendário** (visão mês, tipos de celebração/evento, filtro por unidade).
- **Pastorais & Grupos**, **Catequese**, **Projetos & Eventos** (inclusive compartilhados entre unidades).
- **Solicitações** (fila e aprovação), **Documentos** (repositório), **Auditoria** (registro de operações).

## Estrutura

```
index.html
assets/
  css/app.css          # design system
  js/
    config.js          # configuração (Google Client ID, etc.)
    icons.js           # ícones SVG
    data.js            # dados fictícios + store (localStorage)
    core.js            # sessão, login, shell, permissões, rotas
    app.js             # bootstrap
    views/             # um arquivo por módulo
```

## Ativar o login real com Google (Gmail)

Enquanto for demonstração, o botão "Entrar com Google" apenas avisa que falta configurar.
Para ativar de verdade:

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um **OAuth 2.0 Client ID** (tipo *Web*).
2. Em **Authorized JavaScript origins**, adicione a URL do GitHub Pages (ex.: `https://SEU-USUARIO.github.io`).
3. Em `assets/js/config.js`, cole o Client ID em `googleClientId`.
   - Opcional: restrinja o acesso a e-mails/domínios em `dominiosPermitidos`.

## Roadmap — fase com backend (Supabase + Vercel)

- **Supabase**: Postgres (dados saem do localStorage), **Auth** com provedor Google (mesmo Client ID),
  **RLS** espelhando a matriz de permissões por perfil/unidade/operação, **Storage** para documentos e imagens.
- **Vercel**: hospedagem do front e, se preciso, funções serverless.
- Os módulos já estão separados por arquivo e a camada de dados concentrada em `data.js`/`Store`,
  facilitando a troca do localStorage por chamadas ao Supabase.

---
Paz e bem. 🕊️
