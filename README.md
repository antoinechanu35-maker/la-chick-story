# 🐣 La Chick Story

Les grands tableaux de l'histoire de France, rejoués par des poussins.
Chaque œuvre peut être vue en version originale ou « poussintifiée », avec un interrupteur ou un curseur avant/après.

## Structure

- `index.html`, `css/style.css`, `js/app.js` : le site (HTML/CSS/JS, sans dépendance ni étape de build)
- `data/evenements.json` : la base de données des événements
- `images/reel/<id>.jpg` : les œuvres originales (domaine public, Wikimedia Commons)
- `images/poussin/<id>.jpg` : les versions poussin (générées avec Nano Banana 2.1 sur Magnific)

## Ajouter un événement

1. Ajouter l'original dans `images/reel/` et la version poussin dans `images/poussin/`, sous le même nom (`mon-evenement.jpg`).
2. Ajouter une entrée dans `data/evenements.json` en copiant une entrée existante. Champs : `id`, `titre`, `annee` (pour le tri, négatif avant J.-C.), `dateAffichee`, `epoque` (`antiquite`, `moyen-age`, `temps-modernes`, `revolution-empire`, `xix-xx`), `lieu`, `resume`, `oeuvre`, `casting`, `anecdote`, `images`.
3. Si la version poussin n'existe pas encore, mettre `"poussin": null` : le site affiche « encore en train d'éclore ».

## Voir le site en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.
