/* ============================================================
   Configuração da plataforma
   ------------------------------------------------------------
   Esta é a versão de DEMONSTRAÇÃO (GitHub Pages, sem servidor).
   Os dados ficam no navegador (localStorage).

   Para ativar o login real com Google (Gmail) mais tarde:
   1. Crie um "OAuth 2.0 Client ID" (tipo: Web) no Google Cloud Console.
   2. Em "Authorized JavaScript origins", adicione a URL do GitHub Pages
      (ex.: https://SEU-USUARIO.github.io) e, depois, o domínio final.
   3. Cole o Client ID abaixo. O botão "Entrar com Google" passa a
      funcionar automaticamente; sem ele, o login segue em modo demo.

   Na fase com backend (Supabase + Vercel): o mesmo Client ID é usado
   pelo Supabase Auth (provedor Google), e os dados saem do localStorage
   para o Postgres.
   ============================================================ */
window.APP_CONFIG = {
  nome: "Projeto São Luís",
  paroquia: "Paróquia São Luís de Montfort",
  versao: "1.0 — demonstração",
  googleClientId: "", // ← cole aqui o OAuth Client ID para ativar o Gmail real
  // Restringe o login real a estes e-mails/domínios (vazio = qualquer conta Google).
  dominiosPermitidos: [] // ex.: ["paroquiasaoluis.org"]
};
