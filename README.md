# 🐣 La Chick Story

Les grands tableaux de l'histoire de France, rejoués par des poussins.

## Le jeu (`index.html`)

Un tableau poussintifié s'affiche : il faut retrouver l'événement historique. Barème sur 5 points :

- **5 points** : bon nom écrit du premier coup, en ne voyant que les poussins.
- **4 points** : bon nom écrit au 2e essai, toujours avec les poussins. Après la première erreur, un **indice gratuit** s'affiche (siècle et petite phrase), sans coût en points.
- **2 points** : bon nom écrit au 2e essai, après avoir « dépoussiné » le tableau (après une première erreur, un interrupteur permet de révéler les vrais personnages).
- **1 point** : bonne réponse parmi 4 propositions (QCM, possible à tout moment).
- **0 point** : deux essais écrits ratés puis « Je passe », ou mauvaise proposition au QCM.

Les fautes de frappe sont tolérées. Après chaque manche, on découvre la réponse, le tableau original et l'anecdote.
À la fin : le score sur le maximum possible (5 points × nombre de tableaux) et un récapitulatif.
Deux formats : partie rapide (10 tableaux tirés au hasard) ou partie complète.
Le barème se règle en haut de `js/jeu.js` (constantes `PTS` et `MAX_TRIES`).

## La galerie (`galerie.html`)

Toutes les œuvres en version originale ou poussin, avec un interrupteur ou un curseur avant/après.

## Structure

- `index.html`, `js/jeu.js`, `css/jeu.css` : le jeu
- `galerie.html`, `js/app.js` : la galerie
- `css/style.css` : styles communs (HTML/CSS/JS, sans dépendance ni étape de build)
- `data/evenements.json` : la base de données des événements
- `data/evenements.js` : la même base en JavaScript, pour que le site marche aussi en ouvrant `index.html` directement depuis l'ordinateur. Si tu modifies le JSON, mets aussi ce fichier à jour (même contenu, précédé de `window.EVENEMENTS = `).
- `images/reel/<id>.jpg` : les œuvres originales (domaine public, Wikimedia Commons)
- `images/poussin/<id>.jpg` : les versions poussin (générées avec Nano Banana 2.1 sur Magnific)

## Ajouter un événement

1. Ajouter l'original dans `images/reel/` et la version poussin dans `images/poussin/`, sous le même nom (`mon-evenement.jpg`).
2. Ajouter une entrée dans `data/evenements.json` en copiant une entrée existante. Champs : `id`, `titre`, `annee` (pour le tri, négatif avant J.-C.), `dateAffichee`, `epoque` (`antiquite`, `moyen-age`, `temps-modernes`, `revolution-empire`, `xix-xx`), `lieu`, `resume`, `oeuvre`, `casting`, `anecdote`, `indice`, `images`, `reponses`.
   `indice` est l'indice gratuit affiché après la première erreur : il ne doit pas contenir les mots-clés de la réponse.
   `reponses` liste les réponses acceptées dans le jeu : chaque groupe de mots-clés (sans accents, en minuscules) suffit s'ils sont tous présents. Exemple : `[["sacre","napoleon"],["couronnement","napoleon"]]`.
3. Si la version poussin n'existe pas encore, mettre `"poussin": null` : la galerie affiche « encore en train d'éclore » et le jeu ignore ce tableau (il reste proposé comme mauvaise réponse dans les QCM).

## Voir le site en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Mettre à jour sans problème de cache

Les fichiers CSS, JS et de données sont appelés avec un numéro de version (`?v=...`) dans `index.html` et `galerie.html`.
Après une modification, change ce numéro dans les deux pages pour que les navigateurs rechargent les nouveaux fichiers.
