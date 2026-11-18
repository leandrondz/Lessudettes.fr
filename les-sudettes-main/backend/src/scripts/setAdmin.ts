// Applique ADMIN_EMAIL / ADMIN_PASSWORD de backend/.env au compte admin.
//   npm run admin:set        (depuis la racine du projet)
//
// - si un compte existe avec cet email : son mot de passe est mis à jour
// - sinon, si un compte existe déjà (l'ancien admin) : son email ET son mot de passe sont mis à jour
// - sinon : le compte est créé
import "dotenv/config";
import { prisma } from "../lib/prisma.js";
import { hashPassword } from "../lib/auth.js";

export async function syncAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans backend/.env");
  const password_hash = hashPassword(password);

  const sameEmail = await prisma.user.findUnique({ where: { email } });
  if (sameEmail) {
    await prisma.user.update({ where: { id_user: sameEmail.id_user }, data: { password_hash } });
    console.log(`Admin mis à jour (mot de passe) : ${email}`);
    return;
  }
  const first = await prisma.user.findFirst({ orderBy: { id_user: "asc" } });
  if (first) {
    await prisma.user.update({ where: { id_user: first.id_user }, data: { email, password_hash } });
    console.log(`Admin mis à jour (email + mot de passe) : ${first.email} -> ${email}`);
    return;
  }
  await prisma.user.create({ data: { email, password_hash, name: "Admin" } });
  console.log(`Admin créé : ${email}`);
}

// Lancé directement (npm run admin:set) : exécute puis ferme la connexion
if (process.argv[1] && /setAdmin\.(ts|js)$/.test(process.argv[1])) {
  syncAdmin()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
