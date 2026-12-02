-- Sessions admin révocables (déconnexion, changement de mot de passe)
ALTER TABLE "users" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;
