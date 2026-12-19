# Compteur de Tarot

Une web app pour compter les points au Tarot, à 3, 4 ou 5 joueurs, selon le barème officiel de la Fédération Française de Tarot (FFT). Elle s'installe sur un téléphone Android comme une vraie application et fonctionne sans réseau.

**Ouvrir l'app : https://maupfau.github.io/compteur-tarot/**

## Ce qu'elle fait

- **Parties à 3, 4 ou 5 joueurs**, avec l'appel au Roi à 5 (et le cas du preneur qui joue seul).
- **Saisie d'une donne** : preneur, contrat (Prise, Garde, Garde sans, Garde contre), partenaire, nombre de bouts et points de l'attaque ou de la défense, plus les primes : petit au bout, poignées et chelem.
- **Résultat affiché avant de valider** : « Garde gagnée de 11 », le détail du calcul et les points de chaque joueur.
- **Barème FFT complet** : (25 + écart) × coefficient, petit au bout, poignées, chelem, demi-point au camp gagnant, répartition à 3, 4 et 5 joueurs. La somme des scores d'une donne vaut toujours zéro.
- **Corriger une erreur** : touche une donne pour la modifier ou la supprimer, et les totaux se recalculent.
- **Fin de partie** : classement final. Une partie terminée reste dans l'historique et peut être rouverte.
- **Courbe** de l'évolution des scores au fil de la partie.
- **Statistiques par joueur** sur toutes les parties : parties jouées et gagnées, prises réussies par contrat, records, petits au bout, poignées, chelems.
- **Règles** : un résumé clair des règles et le lien vers le règlement officiel de la FFT.
- **Sauvegarde** : exporte toutes tes données dans un fichier, et réimporte-les sur un autre téléphone sans rien effacer.
- **Thème clair ou sombre**, selon le réglage du téléphone.

Tes scores restent sur ton téléphone : rien n'est envoyé sur internet, et il n'y a ni compte ni publicité.

## Installer l'app sur Android

1. Ouvre **https://maupfau.github.io/compteur-tarot/** dans **Chrome**.
2. Touche le menu **⋮** en haut à droite.
3. Choisis **« Installer l'application »** (ou **« Ajouter à l'écran d'accueil »**), puis confirme.
4. L'icône **Tarot** apparaît sur l'écran d'accueil. L'app s'ouvre en plein écran, sans la barre du navigateur.

Ouvre-la une première fois avec du réseau : elle se garde alors en mémoire et marche ensuite en mode avion. Quand une nouvelle version est publiée, l'app se met à jour toute seule la prochaine fois que tu l'ouvres avec du réseau.

Sur un ordinateur, Chrome et Edge proposent aussi d'installer l'app avec l'icône d'installation dans la barre d'adresse.

## Ne pas perdre ses scores

Les parties sont enregistrées dans le navigateur du téléphone. Si tu effaces les données de Chrome, désinstalles l'app ou changes de téléphone, elles disparaissent.

Pense à faire une sauvegarde de temps en temps : onglet **Sauvegarde** → **Exporter mes données**. Garde le fichier en lieu sûr (Drive, mail…). Pour le récupérer : **Sauvegarde** → **Choisir un fichier de sauvegarde**. L'import ajoute les joueurs et les parties manquants sans rien effacer.

## Pour les développeurs

L'app est faite en HTML, CSS et JavaScript simples, sans framework, sans dépendance et sans étape de construction. Les fichiers à la racine sont servis tels quels par GitHub Pages.

```
index.html, css/, js/        l'application
js/scoring.js                le barème FFT (fonctions pures)
js/store.js, js/stats.js     les données, l'import/export et les statistiques
js/views/                    les écrans
sw.js, manifest.webmanifest  l'installation et le mode hors ligne
tests/                       les tests (lanceur intégré de Node)
scripts/                     vérifications, serveur local, génération des icônes
```

Il faut Node.js 22 ou plus.

```
npm test                     # tests du calcul, des données et des statistiques
node scripts/check.mjs       # cohérence des fichiers et de la liste du cache hors ligne
node scripts/serve.mjs 8080  # serveur local : http://localhost:8080
node scripts/make-icons.mjs  # régénère les icônes
```

Tout nouveau fichier dans `css/`, `js/` ou `icons/` doit être ajouté à la liste `ASSETS` de `sw.js`, sinon `scripts/check.mjs` échoue.

## Règles du jeu

Le calcul suit le [règlement officiel de la Fédération Française de Tarot](https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf). Le résumé affiché dans l'app est écrit pour elle et ne reproduit pas ce document.
