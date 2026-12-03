# Portails — Nuit de l'Info

Site web immersif en 3D. Le visiteur arrive devant un portail en pierre dans la brume, avance en faisant défiler la page et traverse le portail pour entrer dans le premier chapitre.

Chaque chapitre raconte un événement technologique à travers un objet 3D qui tourne au scroll et dévoile son histoire. Un mini-jeu clôt chaque chapitre ; le réussir ouvre le portail suivant, à chaque fois plus moderne. Le cinquième mini-jeu termine l'expérience.

## Défis

| Chapitre | Défi | Mini-jeu |
|---|---|---|
| 1 | CGI | Casino / UX |
| 2 | Capgemini | Casse-briques |
| 3 | AMAN | Cyber Escape (2-3 énigmes) |
| 4 | KPS | Les éléments HTML deviennent des plateformes, avec Pingu |
| 5 | Cyberg | Serveur MCP branché sur le site |

L'ordre est provisoire et les événements restent à choisir (voir `src/chapters/chapters.js`).

## Stack

Vite, three.js, GSAP (ScrollTrigger).

## Lancer

```bash
npm install
npm run dev
```

## Structure

- `src/main.js` : scène, brume, particules, avancée de la caméra au scroll
- `src/portal.js` : portail en pierre
- `src/chapters/` : données des 5 chapitres
- `src/games/` : mini-jeux (à venir)
