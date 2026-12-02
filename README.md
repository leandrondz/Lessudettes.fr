# Les Sudettes

Site des Sudettes : événements lifestyle, bien-être et solidaires à Marseille.

## Installer

À faire une seule fois sur l'ordinateur :

| Outil | Lien |
|---|---|
| Node.js (version LTS, 22 ou plus récente) | https://nodejs.org |
| Docker Desktop | https://www.docker.com/products/docker-desktop |
| Git | https://git-scm.com |

Puis récupérer le projet et créer le fichier de configuration :

```bash
git clone https://github.com/<organisation>/les-sudettes.git
cd les-sudettes
git checkout dev
```

```powershell
Copy-Item backend/.env.example backend/.env     # Windows
```

```bash
cp backend/.env.example backend/.env           # Mac / Linux
```

## Lancer

**Windows :** double-cliquer sur `lancer.bat`.

Le script démarre Docker, installe ce qu'il faut, prépare la base de données et ouvre le site. Le premier lancement prend quelques minutes.

**Mac / Linux :** depuis le dossier du projet :

```bash
npm install
npm run db:up
npm run db:migrate
npm run db:seed      # la première fois seulement
npm run dev
```

Une fois lancé :

| | Adresse |
|---|---|
| Site | http://localhost:5173 |
| Administration | http://localhost:5173/admin (`admin@sudettes.local` / `sudettes-admin`) |
| Emails de test | http://localhost:8025 |

Pour arrêter : `Ctrl + C` dans la fenêtre du terminal.
