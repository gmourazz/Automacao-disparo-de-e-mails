require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Cria transporter com App Password
function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD,
    },
  });
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true, user: process.env.GMAIL_USER });
});

// Envio de email individual
app.post("/api/send-email", async (req, res) => {
  const { to, subject, body, name } = req.body;

  if (!to || !subject || !body) {
    return res.status(400).json({ error: "Campos obrigatórios: to, subject, body" });
  }

  try {
    const transporter = createTransporter();

    const bodyPersonalizado = body.replace(/\{\{nome\}\}/gi, name || "");

    await transporter.sendMail({
      from: `"Email Sender" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      text: bodyPersonalizado,
      html: bodyPersonalizado.replace(/\n/g, "<br>"),
    });

    console.log(`✅ Enviado para: ${to}`);
    res.json({ ok: true, to });
  } catch (err) {
    console.error(`❌ Erro ao enviar para ${to}:`, err.message);
    res.status(500).json({ error: err.message, to });
  }
});

// Envio em lote (até 50 por vez)
app.post("/api/send-batch", async (req, res) => {
  const { emails, subject, body } = req.body;

  if (!emails || !Array.isArray(emails) || emails.length === 0) {
    return res.status(400).json({ error: "Campo 'emails' deve ser um array não vazio" });
  }
  if (emails.length > 50) {
    return res.status(400).json({ error: "Máximo de 50 emails por lote" });
  }

  const results = { success: [], failed: [] };

  try {
    const transporter = createTransporter();

    for (const item of emails) {
      const { to, name } = item;
      const bodyPersonalizado = body.replace(/\{\{nome\}\}/gi, name || "");
      try {
        await transporter.sendMail({
          from: `"Email Sender" <${process.env.GMAIL_USER}>`,
          to,
          subject,
          text: bodyPersonalizado,
          html: bodyPersonalizado.replace(/\n/g, "<br>"),
        });
        results.success.push(to);
        console.log(`✅ ${to}`);
        await new Promise((r) => setTimeout(r, 300));
      } catch (err) {
        results.failed.push({ to, error: err.message });
        console.error(`❌ ${to}: ${err.message}`);
      }
    }

    res.json({
      ok: true,
      sent: results.success.length,
      failed: results.failed.length,
      results,
    });
  } catch (err) {
    res.status(500).json({ error: "Erro ao criar transporter: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 Backend rodando em http://localhost:${PORT}`);
  console.log(`📧 Enviando como: ${process.env.GMAIL_USER}`);
  console.log(`\nEndpoints disponíveis:`);
  console.log(`  GET  /api/health`);
  console.log(`  POST /api/send-email   (individual)`);
  console.log(`  POST /api/send-batch   (lote de até 50)\n`);
});