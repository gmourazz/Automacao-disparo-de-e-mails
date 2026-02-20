/**
 * PASSO 1 — Rode este script UMA VEZ para gerar seu Refresh Token
 * 
 * Antes de rodar:
 *   1. Crie um projeto no Google Cloud Console (console.cloud.google.com)
 *   2. Ative a Gmail API
 *   3. Crie credenciais OAuth2 → Tipo: "Aplicativo da Web"
 *   4. Adicione http://localhost:3001/oauth2callback nos URIs de redirecionamento
 *   5. Copie o Client ID e Client Secret para o .env
 * 
 * Depois rode:
 *   node get-token.js
 * 
 * Acesse a URL que aparecer no terminal, autorize, e copie o refresh_token gerado.
 */

require("dotenv").config();
const { google } = require("googleapis");
const http = require("http");
const url = require("url");

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "http://localhost:3001/oauth2callback"
);

const SCOPES = ["https://www.googleapis.com/auth/gmail.send"];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: SCOPES,
  prompt: "consent",
});

console.log("\n✅ Abra esta URL no seu navegador para autorizar:\n");
console.log(authUrl);
console.log("\n⏳ Aguardando autorização...\n");

const server = http.createServer(async (req, res) => {
  const { pathname, query } = url.parse(req.url, true);
  if (pathname === "/oauth2callback") {
    const code = query.code;
    try {
      const { tokens } = await oauth2Client.getToken(code);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`
        <h2>✅ Autorizado com sucesso!</h2>
        <p>Copie o <strong>refresh_token</strong> abaixo e coloque no seu <code>.env</code>:</p>
        <pre style="background:#f0f0f0;padding:16px;border-radius:8px;word-break:break-all">${tokens.refresh_token}</pre>
        <p>Adicione no .env:<br><code>GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}</code></p>
      `);
      console.log("\n🎉 Tokens recebidos!");
      console.log("Adicione no seu .env:");
      console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`);
      server.close();
    } catch (err) {
      res.writeHead(500);
      res.end("Erro ao obter tokens: " + err.message);
      server.close();
    }
  }
});

server.listen(3001, () => {
  console.log("Servidor de callback rodando em http://localhost:3001");
});
