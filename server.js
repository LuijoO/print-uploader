import express from "express";
import multer from "multer";
import nodemailer from "nodemailer";
import fs from "fs";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    const ok =
      file.mimetype === "application/pdf" ||
      file.mimetype.startsWith("image/");
    cb(ok ? null : new Error("Solo PDF o imágenes"), ok);
  }
});

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const { originalname, path, mimetype } = req.file;

    const TO_EMAIL = process.env.TO_EMAIL;
    const SMTP_USER = process.env.SMTP_USER; // gmail
    const SMTP_PASS = process.env.SMTP_PASS; // app password
    const FROM_EMAIL = process.env.FROM_EMAIL || SMTP_USER;

    if (!TO_EMAIL || !SMTP_USER || !SMTP_PASS) {
      throw new Error("Faltan variables de entorno (TO_EMAIL, SMTP_USER, SMTP_PASS).");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });

    await transporter.sendMail({
      from: FROM_EMAIL,
      to: TO_EMAIL,
      subject: `Archivo para imprimir: ${originalname}`,
      text: `Adjunto el archivo "${originalname}" para impresión.`,
      attachments: [{ filename: originalname, path, contentType: mimetype }]
    });

    fs.unlink(path, () => {});
    res.status(200).send("✅ Enviado al correo de impresión.");
  } catch (err) {
    console.error(err);
    res.status(400).send(`❌ Error: ${err.message}`);
  }
});

app.listen(PORT, () => console.log(`Server listo en puerto ${PORT}`));
