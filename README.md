# 🛫 Chasse aux Risques Aéroportuaire

**Repérez les dangers avant qu'un accident ne survienne.**

Jeu de sensibilisation SST pour l'animation QSE : quart d'heure sécurité, accueil sécurité, intégration des nouveaux salariés et intérimaires, journées de sensibilisation.

Mission 1 — **« Rotation sous pression »** : 15 anomalies à détecter dans une scène de rotation avion interactive (zoom, déplacement, clics), avec score, chronomètre 5 min, indices, questions éclair, débriefing pédagogique et **mode animateur QSE** (pause, chrono on/off, révélation d'indices/anomalies, solution complète).

## 🚀 Lancer en local

```bash
npm install
npm run dev
```

Ouvrir http://localhost:5173

## 📦 Build de production

```bash
npm run build
```

Le site statique est généré dans `dist/`.

## 🌐 Déploiement

### Option A — Vercel (recommandé)

1. Pousser le dépôt sur GitHub (voir ci-dessous).
2. Sur https://vercel.com → **Add New → Project** → **Import** le dépôt GitHub.
3. Vercel détecte automatiquement Vite. Ne rien changer → **Deploy**.

> ⚠️ Utiliser l'import via le dashboard Vercel (le déploiement direct par API renvoie une erreur 403 sur le compte équipe).

### Option B — GitHub Pages (automatique)

Le workflow `.github/workflows/deploy.yml` est inclus : chaque push sur `main` construit et publie le site.

1. Sur GitHub : **Settings → Pages → Source : GitHub Actions**.
2. Pousser sur `main`. Le site sera disponible sur `https://<utilisateur>.github.io/<repo>/`.

## 📤 Premier push sur GitHub

```bash
git init
git add .
git commit -m "Chasse aux Risques Aéroportuaire — v1 (mission Rotation sous pression)"
git branch -M main
git remote add origin https://github.com/ziyadcadet-collab/chasse-aux-risques.git
git push -u origin main
```

(Créer d'abord le dépôt vide `chasse-aux-risques` sur GitHub, sans README.)

## 🕹 Utilisation en animation

- **Vidéoprojecteur / TV** : lancer le mode animateur, cocher « Partie sans chronomètre » pour débattre après chaque risque trouvé.
- **Tablette** : zoom par pincement, déplacement au doigt, clic pour signaler.
- Barème : +50 pts par risque, +20 pts par question éclair, −10 pts par mauvais clic, −15 pts par indice, +100 pts si les 15 risques sont trouvés, −30 pts par risque **critique** oublié.

## 🛠 Stack

React 18 · Vite 5 · Tailwind CSS 3 — scène 100 % SVG, aucune dépendance d'images externes.
