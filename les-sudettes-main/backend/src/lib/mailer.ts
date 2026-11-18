import nodemailer from "nodemailer";

// Connexion au serveur d'envoi (SMTP), configurée dans backend/.env
// En local, Mailpit capte tout : http://localhost:8025
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "localhost",
  port: Number(process.env.SMTP_PORT ?? 1025),
  secure: process.env.SMTP_SECURE === "true",
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

// Envoie un email. Ne fait jamais planter la requête : si l'envoi échoue, on le note dans la console
// et on renvoie false (la réservation / le message reste bien enregistré).
export async function sendMail(mail: Mail) {
  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM ?? "Les Sudettes <no-reply@localhost>",
      ...mail,
    });
    return true;
  } catch (err) {
    console.error(`Email non envoyé à ${mail.to} (${mail.subject}) :`, (err as Error).message);
    return false;
  }
}
