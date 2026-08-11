# Portail de gestion des congés — Guide complet

Ce document explique **tout, depuis zéro** : installer VS Code, lancer le site, et comprendre chaque partie du code.

---

## PARTIE 1 — Installer VS Code (si tu n'as rien)

### 1.1 Télécharger et installer VS Code

1. Va sur **https://code.visualstudio.com/**
2. Clique sur le gros bouton **Download** (il détecte ton système : Windows / Mac / Linux)
3. Lance le fichier téléchargé et installe-le comme n'importe quel logiciel (Suivant → Suivant → Installer)
   - Sur Windows, coche bien les cases *"Ajouter au menu contextuel"* et *"Ajouter à PATH"* si elles sont proposées
4. Ouvre VS Code une fois installé

### 1.2 Installer l'extension "Live Server"

C'est cette extension qui va permettre d'ouvrir le site dans un navigateur avec un vrai serveur local (nécessaire pour que tout fonctionne correctement).

1. Dans VS Code, clique sur l'icône **Extensions** dans la barre verticale à gauche (4 petits carrés, ou raccourci `Ctrl+Shift+X` / `Cmd+Shift+X` sur Mac)
2. Dans la barre de recherche, tape : `Live Server`
3. Cherche l'extension de **Ritwick Dey** (icône avec un éclair, généralement la première proposée, des millions d'installations)
4. Clique sur **Install**

### 1.3 Récupérer les 3 fichiers du projet

1. Crée un nouveau dossier sur ton ordinateur, par exemple `portail-conges` (Bureau, Documents, peu importe)
2. Place les 3 fichiers dedans :
   - `index.html`
   - `style.css`
   - `script.js`

⚠️ **Important** : les 3 fichiers doivent être **dans le même dossier**, côte à côte (pas dans des sous-dossiers différents), sinon les liens entre eux seront cassés.

### 1.4 Ouvrir le dossier dans VS Code

1. Dans VS Code : menu **Fichier → Ouvrir un dossier...** (`File → Open Folder...`)
2. Sélectionne ton dossier `portail-conges`
3. Tu dois voir les 3 fichiers apparaître dans le panneau de gauche (l'explorateur)

### 1.5 Lancer le site

1. Dans l'explorateur de fichiers à gauche, **clique droit sur `index.html`**
2. Choisis **"Open with Live Server"** dans le menu
3. Ton navigateur par défaut s'ouvre automatiquement sur une adresse du type `http://127.0.0.1:5500/index.html`
4. Le site est en ligne ! Toute modification que tu fais dans le code et que tu enregistres (`Ctrl+S`) se répercute **automatiquement** dans le navigateur, sans avoir à recharger la page à la main.

Pour arrêter le serveur : clique sur **"Port : 5500"** en bas à droite de VS Code, ou referme simplement l'onglet du navigateur.

### 1.6 Alternative sans extension (si tu préfères)

Si tu ne veux pas installer d'extension, tu peux aussi lancer un serveur local via un terminal :

**Avec Python** (déjà installé sur Mac/Linux, à installer sur Windows via python.org) :
```bash
cd chemin/vers/portail-conges
python3 -m http.server 8000
```
Puis ouvre `http://localhost:8000` dans ton navigateur.

**Avec Node.js** (si tu l'as déjà) :
```bash
cd chemin/vers/portail-conges
npx serve .
```

---

## PARTIE 2 — Structure du projet

```
portail-conges/
├── index.html   → la structure de la page (le squelette)
├── style.css    → les styles visuels personnalisés
└── script.js    → toute la logique / interactivité
```

Le site utilise aussi 2 ressources chargées automatiquement depuis Internet (CDN), déclarées dans `index.html` :
- **Tailwind CSS** (`cdn.tailwindcss.com`) : génère les classes utilitaires (`flex`, `text-sm`, `bg-white`, etc.)
- **Google Material Icons** + police **Lexend/Inter** (Google Fonts)

➡️ Il faut donc une **connexion Internet** pour que le style s'affiche correctement, même si le site tourne en local.

---

## PARTIE 3 — Détail de `index.html`

C'est le squelette de la page, divisé en grandes zones identifiées par leur `id` :

| Zone (`id`) | Rôle |
|---|---|
| `conges-table-body` | Corps du tableau des congés (version bureau) |
| `conges-list-mobile` | Liste équivalente en cartes (version mobile) |
| `empty-state` | Message affiché si la liste est vide |
| `jours-restants` | Compteur violet "N jours restants" |
| `btn-ajouter` | Bouton bleu qui ouvre la modale calendrier |
| `modal-overlay` | Le fond semi-transparent + conteneur de la modale |
| `calendar-grid` | La grille où les 12 mois sont injectés par le JS |
| `btn-more-months` | Bouton "Voir les 6 mois suivants" |
| `selection-badge` / `jours-selectionnes` / `jours-disponibles` | Compteur "X/Y J.congés" dans la modale |
| `btn-confirmer` | Valide la sélection et l'ajoute au tableau |
| `toast` | Petit message de confirmation en bas de l'écran |

Toutes les classes visibles (`bg-white`, `rounded-2xl`, `flex`, `px-4`...) viennent de **Tailwind CSS**, configuré directement dans le `<script>` en haut du fichier (couleurs personnalisées `brand`, `violet`, `good`, `bad`, `wait`, polices `display`/`body`).

---

## PARTIE 4 — Détail de `style.css`

Ce fichier ne fait **que** ce que Tailwind ne peut pas faire facilement : animations, dégradés d'état, styles des cases du calendrier.

| Bloc CSS | Rôle |
|---|---|
| `.row-conge` / `.card-conge` | Ligne du tableau / carte mobile, avec transition douce |
| `.fade-out` | Classe ajoutée temporairement pour l'animation de suppression |
| `.badge-statut` + `.badge-attente/.badge-valide/.badge-refuse` | Pastilles colorées de statut |
| `.btn-delete` | Bouton croix rouge de suppression |
| `.month-card`, `.month-title`, `.weekday-row`, `.days-grid` | Mise en page d'un mois dans le calendrier |
| `.day-cell` | Une case-jour : styles de base |
| `.day-cell.disabled` | Jour passé (grisé, non cliquable) |
| `.day-cell.weekend` | Samedi/dimanche (grisé, non cliquable) |
| `.day-cell.ferie` | Jour férié français (teinte orange, non cliquable, infobulle) |
| `.day-cell.selected` | Jour actuellement sélectionné (fond bleu) |
| `#modal-overlay` / `#modal-panel` | Ouverture/fermeture animée de la modale |
| `#toast` | Animation d'apparition du message de confirmation |

---

## PARTIE 5 — Détail de `script.js`

Le fichier est découpé en **8 sections numérotées** (repérables directement avec `Ctrl+F` dans VS Code).

### 1) Données des congés
```js
const SOLDE_INITIAL = 25;   // nombre de jours de congé par an
let conges = [ ... ];        // tableau des congés existants (modifiable ici pour changer les données de départ)
```
Chaque congé est un objet : `{ id, debut, fin, jours, statut }` où `statut` vaut `"attente"`, `"valide"` ou `"refuse"`.

### 2) Raccourcis vers les éléments HTML
Toutes les variables `const xxx = document.getElementById(...)` en début de fichier : ce sont des raccourcis pour ne pas réécrire `document.getElementById` partout.

### 3) Outils de date
Fonctions courtes réutilisées partout : conversion année/mois/jour ↔ texte `"AAAA-MM-JJ"`, format français `JJ/MM/AAAA`, addition de jours, détection week-end.

### 4) Jours fériés français
- `datePaques(annee)` : calcule la date de Pâques avec une formule mathématique connue (dite "de Meeus"), car Pâques change chaque année.
- `feriesDeLannee(annee)` : construit la liste des 11 jours fériés légaux (fixes + calculés depuis Pâques : Lundi de Pâques, Ascension, Lundi de Pentecôte).

### 5) Solde de jours restants
- `joursRestants()` : recalcule `25 - (jours validés + jours en attente)` à chaque affichage.
- `afficherToast(message)` : fait apparaître le petit message en bas de l'écran.
- `styleStatut(statut)` : renvoie le texte + la classe CSS à afficher selon le statut.

### 6) Affichage du tableau
- `afficherTableau()` : vide puis reconstruit entièrement le tableau + les cartes mobiles à partir du tableau `conges`. Appelée à chaque changement de données.
- `supprimerConge(id)` : ajoute la classe `fade-out` (animation), puis retire réellement la ligne après 300ms.
- `clicSurSuppression(event)` : un seul écouteur pour tous les boutons croix (par "délégation d'événements", plus léger qu'un écouteur par ligne).

### 7) Modale calendrier — la partie la plus complexe

- `MOIS_PHASE_1` / `MOIS_PHASE_2` : les 6 premiers mois affichés, et les 6 suivants (révélés au clic sur le bouton).
- `FERIES` : ensemble de toutes les dates fériées pré-calculées pour les années utilisées.
- `construireMois(annee, mois, today)` : génère le HTML d'un mois (titre + grille de jours), en marquant chaque case comme passée / week-end / fériée / aujourd'hui.
- `initCalendrier()` : construit les 6 premiers mois au chargement de la page, et branche le clic du bouton "voir les 6 mois suivants".

**Sélection (glisser-déposer) :**
- `debutGlisser(index)` : appelée dès qu'on appuie sur une case (mémorise le point de départ, sans encore rien changer).
- `etendreGlisser(index)` : appelée quand la souris/le doigt bouge pendant qu'on maintient le clic → sélectionne toute la plage entre le départ et la case actuelle.
- `terminerClicSimple()` : appelée seulement si la souris **n'a pas bougé** (donc un vrai clic simple) → sélectionne un seul jour, ou retire toute la période si le jour cliqué en faisait déjà partie.
- `periodeAutourDe(iso)` : retrouve tous les jours qui forment la période contenant une date donnée (en "sautant" par-dessus les week-ends/fériés, qui ne coupent pas une période).
- `rafraichirAffichageCalendrier()` : remet à jour visuellement toutes les cases + le compteur "X/Y jours" à chaque changement.
- `attacherEvenementsCalendrier()` : branche tous les écouteurs (souris/tactile/clavier) via l'API **Pointer Events**, qui unifie souris, doigt et stylet en un seul système (évite les bugs de double-déclenchement sur écran tactile).

**Confirmation :**
- `regrouperEnPeriodes()` : transforme la liste de jours cochés en plusieurs blocs "du ... au ..." (une période reste groupée même si elle traverse un week-end ou un jour férié).

### 8) Démarrage
Les 2 dernières lignes (`afficherTableau(); initCalendrier();`) sont exécutées automatiquement à l'ouverture de la page.

---

## PARTIE 6 — Personnaliser facilement

| Je veux... | Où modifier |
|---|---|
| Changer le nombre de jours de congé par an | `SOLDE_INITIAL` (section 1 de `script.js`) |
| Changer les congés affichés au départ | le tableau `conges` (section 1) |
| Changer le nom / poste de l'employé | directement dans `index.html`, dans la zone `<aside>` (sidebar) |
| Changer les couleurs du site | bloc `tailwind.config` en haut de `index.html` (couleurs `brand`, `violet`, etc.) |
| Changer les mois affichés dans le calendrier | `MOIS_PHASE_1` / `MOIS_PHASE_2` (section 7 de `script.js`) |
| Ajouter/retirer un jour férié | tableau retourné par `feriesDeLannee()` (section 4) |

---

## PARTIE 7 — Dépannage rapide

| Problème | Solution |
|---|---|
| Le style ne s'affiche pas du tout (page toute blanche/moche) | Vérifie ta connexion Internet (Tailwind/Google Fonts sont chargés en ligne) |
| "Open with Live Server" n'apparaît pas au clic droit | L'extension n'est pas installée, ou il faut d'abord ouvrir le **dossier** (pas juste le fichier) dans VS Code |
| Rien ne se passe au clic sur les jours du calendrier | Ouvre la console du navigateur (`F12` → onglet *Console*) pour voir si une erreur s'affiche en rouge |
| Les 3 fichiers ne communiquent pas | Vérifie qu'ils sont bien tous les 3 **dans le même dossier**, avec exactement ces noms (`index.html`, `style.css`, `script.js`) |
