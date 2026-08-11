<<<<<<< HEAD
(function () {
  "use strict";

  // ----------------------------------------------------------------
  // 1) DONNÉES : la liste des congés (en mémoire, pas de base de données)
  // ----------------------------------------------------------------
  const SOLDE_INITIAL = 25; // nombre de jours de congé par an

  let conges = [
    { id: genererId(), debut: "2026-10-19", fin: "2026-10-20", jours: 2, statut: "refuse" },
    { id: genererId(), debut: "2026-10-05", fin: "2026-10-10", jours: 3, statut: "attente" },
    { id: genererId(), debut: "2026-11-14", fin: "2026-11-14", jours: 1, statut: "valide" },
    { id: genererId(), debut: "2027-01-03", fin: "2027-01-07", jours: 5, statut: "valide" },
    { id: genererId(), debut: "2026-06-20", fin: "2026-06-21", jours: 2, statut: "refuse" },
  ];

  // Crée un identifiant unique simple pour chaque congé
  function genererId() {
    return "c-" + Math.random().toString(36).slice(2, 9);
  }

  // ----------------------------------------------------------------
  // 2) RACCOURCIS VERS LES ÉLÉMENTS HTML
  // ----------------------------------------------------------------
  const tableBody = document.getElementById("conges-table-body");
  const mobileList = document.getElementById("conges-list-mobile");
  const emptyState = document.getElementById("empty-state");
  const joursRestantsEl = document.getElementById("jours-restants");
  const btnAjouter = document.getElementById("btn-ajouter");
  const toast = document.getElementById("toast");

  const modalOverlay = document.getElementById("modal-overlay");
  const modalClose = document.getElementById("modal-close");
  const calendarGrid = document.getElementById("calendar-grid");
  const btnMoreMonths = document.getElementById("btn-more-months");
  const selectionBadge = document.getElementById("selection-badge");
  const joursSelectionnesEl = document.getElementById("jours-selectionnes");
  const joursDisponiblesEl = document.getElementById("jours-disponibles");
  const selectionError = document.getElementById("selection-error");
  const btnConfirmer = document.getElementById("btn-confirmer");

  // ----------------------------------------------------------------
  // 3) OUTILS DE DATE (tout est stocké au format texte "AAAA-MM-JJ")
  // ----------------------------------------------------------------
  const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];
  const MOIS_LABEL = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

  const pad2 = (n) => String(n).padStart(2, "0");
  const versISO = (annee, mois, jour) => `${annee}-${pad2(mois + 1)}-${pad2(jour)}`;
  const dateVersISO = (date) => versISO(date.getFullYear(), date.getMonth(), date.getDate());
  const isoVersDate = (iso) => { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); };
  const ajouterJours = (iso, n) => { const d = isoVersDate(iso); d.setDate(d.getDate() + n); return dateVersISO(d); };
  const formatFR = (iso) => { const [a, m, j] = iso.split("-"); return `${j}/${m}/${a}`; };
  const estWeekend = (iso) => { const j = isoVersDate(iso).getDay(); return j === 0 || j === 6; };

  function aujourdhui() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  // ----------------------------------------------------------------
  // 4) JOURS FÉRIÉS FRANÇAIS (les 11 fériés légaux)
  // ----------------------------------------------------------------
  // Calcule la date de Pâques pour une année donnée (méthode classique).
  function datePaques(annee) {
    const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mois = Math.floor((h + l - 7 * m + 114) / 31);
    const jour = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(annee, mois - 1, jour);
  }

  // Construit la liste des jours fériés d'une année (fixes + mobiles)
  function feriesDeLannee(annee) {
    const paques = datePaques(annee);
    const plus = (n) => { const d = new Date(paques); d.setDate(d.getDate() + n); return d; };
    return [
      new Date(annee, 0, 1),   // Jour de l'An
      plus(1),                 // Lundi de Pâques
      new Date(annee, 4, 1),   // Fête du Travail
      new Date(annee, 4, 8),   // Victoire 1945
      plus(39),                // Ascension
      plus(50),                // Lundi de Pentecôte
      new Date(annee, 6, 14),  // Fête Nationale
      new Date(annee, 7, 15),  // Assomption
      new Date(annee, 10, 1),  // Toussaint
      new Date(annee, 10, 11), // Armistice
      new Date(annee, 11, 25), // Noël
    ];
  }

  // ----------------------------------------------------------------
  // 5) SOLDE DE JOURS RESTANTS
  // ----------------------------------------------------------------
  function joursRestants() {
    const pris = conges
      .filter((c) => c.statut === "valide" || c.statut === "attente" || c.statut === "brouillon")
      .reduce((total, c) => total + c.jours, 0);
    return Math.max(SOLDE_INITIAL - pris, 0);
  }

  function afficherToast(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    void toast.offsetWidth; // relance l'animation CSS
    toast.classList.add("toast-visible");
    clearTimeout(afficherToast._t);
    afficherToast._t = setTimeout(() => {
      toast.classList.remove("toast-visible");
      toast.classList.add("hidden");
    }, 2600);
  }

  function styleStatut(statut) {
    if (statut === "valide") return { texte: "Validé", classe: "badge-valide" };
    if (statut === "refuse") return { texte: "Refusé", classe: "badge-refuse" };
    if (statut === "brouillon") return { texte: "Brouillon", classe: "badge-brouillon" };
    return { texte: "En attente..", classe: "badge-attente" };
  }

  // ----------------------------------------------------------------
  // 6) AFFICHAGE DU TABLEAU DES CONGÉS
  // ----------------------------------------------------------------
  function afficherTableau() {
    tableBody.innerHTML = "";
    mobileList.innerHTML = "";
    emptyState.classList.toggle("hidden", conges.length !== 0);

    // On affiche les congés les plus récents en premier
    const liste = [...conges].sort((a, b) => (a.debut < b.debut ? 1 : -1));

    liste.forEach((conge) => {
      const { texte, classe } = styleStatut(conge.statut);
      const periode = `${formatFR(conge.debut)} au ${formatFR(conge.fin)}`;

      const boutonSoumettre = conge.statut === "brouillon"
        ? `<button class="btn-soumettre" data-action="soumettre" data-id="${conge.id}">Soumettre</button>`
        : "";
      const boutonSupprimer = conge.statut === "refuse" ? "" : `
        <button class="btn-delete" data-action="delete" data-id="${conge.id}" aria-label="Supprimer" title="Supprimer">
          <span class="material-icons text-[18px]">close</span>
        </button>`;
      const actions = `<div class="flex items-center justify-end gap-2">${boutonSoumettre}${boutonSupprimer}</div>`;

      // Ligne du tableau (version bureau)
      const tr = document.createElement("tr");
      tr.className = "row-conge";
      tr.dataset.id = conge.id;
      tr.innerHTML = `
        <td class="px-4 py-3.5 font-medium text-ink whitespace-nowrap">${periode}</td>
        <td class="px-4 py-3.5 text-muted">${conge.jours}</td>
        <td class="px-4 py-3.5"><span class="badge-statut ${classe}">${texte}</span></td>
        <td class="px-4 py-3.5 text-right">${actions}</td>`;
      tableBody.appendChild(tr);

      // Carte équivalente (version mobile)
      const card = document.createElement("div");
      card.className = "card-conge bg-[#FBFCFE] border border-line rounded-xl p-4";
      card.dataset.id = conge.id;
      card.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium text-ink text-sm">${periode}</p>
            <p class="text-xs text-muted mt-1">${conge.jours} jour(s)</p>
          </div>
          ${actions}
        </div>
        <span class="badge-statut ${classe} mt-3">${texte}</span>`;
      mobileList.appendChild(card);
    });

    joursRestantsEl.textContent = joursRestants();
  } 

  // Fait vraiment disparaître la ligne (animation de fondu puis suppression des données)
  function executerSuppression(id) {
    const elements = document.querySelectorAll(`[data-id="${id}"]`);
    if (elements.length === 0) return;
    elements.forEach((el) => el.classList.add("fade-out"));
    setTimeout(() => {
      conges = conges.filter((c) => c.id !== id);
      afficherTableau();
      afficherToast("Demande de congé supprimée.");
    }, 300);
  }

  // Décide si une confirmation est nécessaire avant de supprimer, selon le statut du congé
  function supprimerConge(id) {
    const conge = conges.find((c) => c.id === id);
    if (!conge) return;

    // Un brouillon n'a pas encore été envoyé : pas besoin de confirmation
    if (conge.statut === "brouillon") {
      executerSuppression(id);
      return;
    }

    // Congé déjà validé : confirmation renforcée (avec la petite croix supplémentaire)
    if (conge.statut === "valide") {
      demanderConfirmation(
        "Congé déjà validé",
        "Ce congé a déjà été validé. Voulez-vous vraiment le supprimer ?",
        true,
        () => executerSuppression(id)
      );
      return;
    }
    if (conge.statut === "refuse"){
      return;
    }
    // En attente ou refusé : confirmation simple
    demanderConfirmation(
      "Supprimer la demande ?",
      "Cette action est définitive.",
      false,
      () => executerSuppression(id)
    );
  }

  // Fait passer un brouillon en "En attente" (soumission au chef de projet)
  function soumettreConge(id) {
    const conge = conges.find((c) => c.id === id);
    if (!conge) return;
    conge.statut = "attente";
    afficherTableau();
    afficherToast("Demande soumise, en attente de validation.");
  }

  // Un seul écouteur par zone (délégation) : on regarde quelle action a été cliquée
  function clicSurAction(event) {
    const boutonSupprimer = event.target.closest('[data-action="delete"]');
    if (boutonSupprimer) { supprimerConge(boutonSupprimer.dataset.id); return; }

    const boutonSoumettre = event.target.closest('[data-action="soumettre"]');
    if (boutonSoumettre) soumettreConge(boutonSoumettre.dataset.id);
  }
  tableBody.addEventListener("click", clicSurAction);
  mobileList.addEventListener("click", clicSurAction);

  // ---- Petite modale "Oui / Non" réutilisée pour toutes les suppressions ----
  const confirmOverlay = document.getElementById("confirm-overlay");
  const confirmTitre = document.getElementById("confirm-titre");
  const confirmMessage = document.getElementById("confirm-message");
  const confirmBadge = document.getElementById("confirm-badge");
  const confirmOui = document.getElementById("confirm-oui");
  const confirmNon = document.getElementById("confirm-non");
  let actionAConfirmer = null;

  function demanderConfirmation(titre, message, avecCroixSupplementaire, action) {
    confirmTitre.textContent = titre;
    confirmMessage.textContent = message;
    confirmBadge.classList.toggle("hidden", !avecCroixSupplementaire);
    actionAConfirmer = action;
    confirmOverlay.classList.remove("hidden");
    confirmOverlay.classList.add("flex-visible");
  }

  function fermerConfirmation() {
    confirmOverlay.classList.remove("flex-visible");
    confirmOverlay.classList.add("hidden");
    actionAConfirmer = null;
  }

  confirmOui.addEventListener("click", () => {
    if (actionAConfirmer) actionAConfirmer();
    fermerConfirmation();
  });
  confirmNon.addEventListener("click", fermerConfirmation);
  confirmOverlay.addEventListener("click", (event) => {
    if (event.target === confirmOverlay) fermerConfirmation();
  });

  // ==================================================================
  // 7) MODALE CALENDRIER (sélection des jours de congé à demander)
  // ==================================================================

  // Construit une liste de "nombre" mois consécutifs à partir d'une date de départ
  function moisSuivants(depart, nombre) {
    const liste = [];
    for (let i = 0; i < nombre; i++) {
      const d = new Date(depart.getFullYear(), depart.getMonth() + i, 1);
      liste.push({ annee: d.getFullYear(), mois: d.getMonth() });
    }
    return liste;
  }

  // Les 12 mois affichables, en 2 paquets de 6, à partir du mois en cours
  // (le 2e paquet s'affiche via un bouton). Se met à jour tout seul chaque mois.
  const moisEnCours = new Date();
  const MOIS_PHASE_1 = moisSuivants(new Date(moisEnCours.getFullYear(), moisEnCours.getMonth(), 1), 6);
  const MOIS_PHASE_2 = moisSuivants(new Date(moisEnCours.getFullYear(), moisEnCours.getMonth() + 6, 1), 6);

  // Liste des jours fériés (au format "AAAA-MM-JJ") pour toutes les années utilisées
  const FERIES = new Set();
  [...new Set([...MOIS_PHASE_1, ...MOIS_PHASE_2].map((m) => m.annee))].forEach((annee) => {
    feriesDeLannee(annee).forEach((date) => FERIES.add(dateVersISO(date)));
  });

  // Un jour "non travaillé" = week-end OU jour férié. Une période de congé
  // peut "sauter" par-dessus ces jours sans être coupée en deux.
  const estNonTravaille = (iso) => estWeekend(iso) || FERIES.has(iso);

  let selection = new Set();     // dates sélectionnées (format ISO) dans la modale
  let toutesLesCases = [];       // liste ordonnée { iso, el, indisponible } de chaque case affichée

  // Construit un mois (titre + grille de jours) et l'ajoute à "toutesLesCases"
  function construireMois(annee, mois, today) {
    const carte = document.createElement("div");
    carte.className = "month-card";
    carte.innerHTML = `<div class="month-title">${MOIS_LABEL[mois]} ${annee}</div>`;

    const ligneJours = document.createElement("div");
    ligneJours.className = "weekday-row";
    JOURS_SEMAINE.forEach((j) => {
      ligneJours.innerHTML += `<div class="weekday-cell">${j}</div>`;
    });
    carte.appendChild(ligneJours);

    const grille = document.createElement("div");
    grille.className = "days-grid";

    const premierJour = new Date(annee, mois, 1);
    const nbJoursMois = new Date(annee, mois + 1, 0).getDate();
    const decalage = (premierJour.getDay() + 6) % 7; // pour démarrer la grille un lundi

    for (let i = 0; i < decalage; i++) {
      grille.innerHTML += `<div class="day-cell empty"></div>`;
    }

    for (let jour = 1; jour <= nbJoursMois; jour++) {
      const iso = versISO(annee, mois, jour);
      const dateObj = new Date(annee, mois, jour);
      const weekend = estWeekend(iso);
      const ferie = FERIES.has(iso);
      const passe = dateObj < today;
      const indisponible = passe || weekend || ferie;

      const case_ = document.createElement("div");
      case_.className = "day-cell"
        + (passe ? " disabled" : "")
        + (weekend ? " weekend" : "")
        + (ferie ? " ferie" : "")
        + (dateObj.getTime() === today.getTime() ? " today" : "");
      case_.textContent = jour;
      case_.dataset.date = iso;
      case_.dataset.index = toutesLesCases.length;
      case_.tabIndex = indisponible ? -1 : 0;
      if (ferie) case_.title = "Jour férié";
      // "fixe" = bloqué pour une raison qui ne change jamais (passé/week-end/férié) :
      // rafraichirStatutsCalendrier() ne doit jamais toucher à ces cases-là.
      if (indisponible) { case_.dataset.bloque = "1"; case_.dataset.fixe = "1"; }

      grille.appendChild(case_);
      toutesLesCases.push({ iso, el: case_ });
    }

    carte.appendChild(grille);
    return carte;
  }

  // Ajoute une liste de mois à la grille affichée
  function afficherMois(liste) {
    const today = aujourdhui();
    liste.forEach(({ annee, mois }) => calendarGrid.appendChild(construireMois(annee, mois, today)));
  }

  // Renvoie le statut du congé existant qui couvre ce jour (ou null si aucun).
  // Un jour de week-end/férié à l'intérieur d'une période n'est jamais concerné
  // (il est déjà bloqué pour une autre raison, voir dataset.fixe).
  function congeDuJour(iso) {
    const conge = conges.find((c) => iso >= c.debut && iso <= c.fin);
    return conge ? conge.statut : null;
  }

  // Recolore/bloque les cases du calendrier selon les congés existants.
  // Appelée à chaque ouverture de la modale (les congés peuvent avoir changé).
  function rafraichirStatutsCalendrier() {
    toutesLesCases.forEach((c) => {
      if (c.el.dataset.fixe) return; // passé/week-end/férié : jamais concerné

      c.el.classList.remove("conge-brouillon", "conge-attente", "conge-valide", "conge-refuse");
      delete c.el.dataset.bloque;
      c.el.tabIndex = 0;
      c.el.title = "";

      const statut = congeDuJour(c.iso);
      if (statut) {
        c.el.classList.add("conge-" + statut);
        c.el.dataset.bloque = "1";
        c.el.tabIndex = -1;
        c.el.title = "Congé : " + styleStatut(statut).texte;
      }
    });
  }

  // Construction initiale : les 6 premiers mois + le bouton "voir plus"
  function initCalendrier() {
    calendarGrid.innerHTML = "";
    toutesLesCases = [];
    afficherMois(MOIS_PHASE_1);
    attacherEvenementsCalendrier();
    rafraichirStatutsCalendrier();

    btnMoreMonths.addEventListener("click", () => {
      afficherMois(MOIS_PHASE_2);
      rafraichirStatutsCalendrier();
      btnMoreMonths.classList.add("hidden");
    });
  }

  // ---- Sélection à la souris/tactile : clic simple OU glisser-déposer ----
  // (Pointer Events = un seul système d'événements qui marche pour souris,
  //  doigt et stylet, ce qui évite les bugs de double-clic sur écran tactile.)
  let enTrainDeGlisser = false;
  let indexDepart = null;
  let modeAjout = true;          // true = on ajoute les jours, false = on les retire
  let selectionAvantGlisser = null;
  let aBouge = false;            // permet de distinguer un "clic" d'un "glisser"
  let jourDepart = null;
  let jourDepartEtaitSelectionne = false;

  function caseSelectionnable(el) {
    return el && el.classList.contains("day-cell")
      && !el.classList.contains("empty")
      && !el.dataset.bloque;
  }

  // Retrouve tous les jours qui forment la "période" contenant `iso`
  // (les week-ends et fériés au milieu ne coupent pas la période).
  function periodeAutourDe(iso) {
    let debut = iso, fin = iso;
    let precedent = ajouterJours(debut, -1);
    while (estNonTravaille(precedent)) precedent = ajouterJours(precedent, -1);
    while (selection.has(precedent)) {
      debut = precedent;
      precedent = ajouterJours(precedent, -1);
      while (estNonTravaille(precedent)) precedent = ajouterJours(precedent, -1);
    }
    let suivant = ajouterJours(fin, 1);
    while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);
    while (selection.has(suivant)) {
      fin = suivant;
      suivant = ajouterJours(suivant, 1);
      while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);
    }

    const jours = [];
    let cur = debut;
    while (cur <= fin) {
      if (selection.has(cur)) jours.push(cur);
      cur = ajouterJours(cur, 1);
    }
    return jours;
  }

  function debutGlisser(index) {
    enTrainDeGlisser = true;
    aBouge = false;
    indexDepart = index;
    jourDepart = toutesLesCases[index].iso;
    jourDepartEtaitSelectionne = selection.has(jourDepart);
    modeAjout = !jourDepartEtaitSelectionne;
    selectionAvantGlisser = new Set(selection);
  }

  // Applique la sélection sur toute la plage entre le point de départ et la case survolée
  function etendreGlisser(indexActuel) {
    aBouge = true;
    const debut = Math.min(indexDepart, indexActuel);
    const fin = Math.max(indexDepart, indexActuel);

    selection = new Set(selectionAvantGlisser);
    for (let i = debut; i <= fin; i++) {
      const c = toutesLesCases[i];
      if (c.el.dataset.bloque) continue;
      if (modeAjout) selection.add(c.iso); else selection.delete(c.iso);
    }
    rafraichirAffichageCalendrier();
  }

  // Si on n'a pas bougé la souris, c'est un simple clic :
  // - jour déjà sélectionné -> on enlève toute la période
  // - jour non sélectionné -> on ajoute juste ce jour
  function terminerClicSimple() {
    if (jourDepartEtaitSelectionne) {
      periodeAutourDe(jourDepart).forEach((iso) => selection.delete(iso));
    } else {
      selection.add(jourDepart);
    }
    rafraichirAffichageCalendrier();
  }

  function finGlisser() {
    if (!enTrainDeGlisser) return;
    if (!aBouge) terminerClicSimple();
    enTrainDeGlisser = false;
  }

  function rafraichirAffichageCalendrier() {
    toutesLesCases.forEach((c) => c.el.classList.toggle("selected", selection.has(c.iso)));

    const disponible = parseInt(joursDisponiblesEl.textContent, 10) || 0;
    const nbSelection = selection.size;
    joursSelectionnesEl.textContent = nbSelection;

    const depassement = nbSelection > disponible;
    selectionBadge.classList.toggle("bg-wait-50", !depassement);
    selectionBadge.classList.toggle("text-wait-500", !depassement);
    selectionBadge.classList.toggle("bg-bad-50", depassement);
    selectionBadge.classList.toggle("text-bad-500", depassement);
    selectionError.classList.toggle("hidden", !depassement);
    if (depassement) selectionError.textContent = "Solde de jours insuffisant.";

    btnConfirmer.disabled = nbSelection === 0 || depassement;
  }

  function attacherEvenementsCalendrier() {
    calendarGrid.addEventListener("pointerdown", (event) => {
      const case_ = event.target.closest(".day-cell");
      if (!caseSelectionnable(case_)) return;
      event.preventDefault();
      debutGlisser(parseInt(case_.dataset.index, 10));
    });

    // On cherche la case survolée par coordonnées : fiable même si la souris
    // bouge vite ou ressort brièvement de la grille pendant le glisser.
    document.addEventListener("pointermove", (event) => {
      if (!enTrainDeGlisser) return;
      const cible = document.elementFromPoint(event.clientX, event.clientY);
      const case_ = cible ? cible.closest(".day-cell") : null;
      if (!caseSelectionnable(case_)) return;
      const index = parseInt(case_.dataset.index, 10);
      if (index !== indexDepart) etendreGlisser(index);
    });

    document.addEventListener("pointerup", finGlisser);
    document.addEventListener("pointercancel", finGlisser);

    // Accessibilité clavier : Entrée/Espace = équivalent d'un clic simple
    calendarGrid.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const case_ = event.target.closest(".day-cell");
      if (!caseSelectionnable(case_)) return;
      event.preventDefault();
      debutGlisser(parseInt(case_.dataset.index, 10));
      finGlisser();
    });
  }

  // ---- Regroupe les dates sélectionnées en périodes (pour le tableau final) ----
  // Un jour non travaillé au milieu ne crée pas 2 périodes séparées.
  function regrouperEnPeriodes() {
    const dates = Array.from(selection).sort();
    const periodes = [];
    let debut = null, fin = null, compte = 0;

    dates.forEach((iso) => {
      if (debut === null) {
        debut = fin = iso;
        compte = 1;
        return;
      }
      let suivant = ajouterJours(fin, 1);
      while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);

      if (suivant === iso) {
        fin = iso;
        compte++;
      } else {
        periodes.push({ debut, fin, jours: compte });
        debut = fin = iso;
        compte = 1;
      }
    });

    if (debut !== null) periodes.push({ debut, fin, jours: compte });
    return periodes;
  }

  // ---- Ouverture / fermeture de la modale ----
  function ouvrirModale() {
    selection = new Set();
    joursDisponiblesEl.textContent = joursRestants();
    rafraichirStatutsCalendrier();
    rafraichirAffichageCalendrier();
    modalOverlay.classList.remove("hidden");
    modalOverlay.classList.add("flex-visible");
  }

  function fermerModale() {
    modalOverlay.classList.remove("flex-visible");
    modalOverlay.classList.add("hidden");
  }

  btnAjouter.addEventListener("click", ouvrirModale);
  modalClose.addEventListener("click", fermerModale);

  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay && !enTrainDeGlisser) fermerModale();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!confirmOverlay.classList.contains("hidden")) { fermerConfirmation(); return; }
    if (!modalOverlay.classList.contains("hidden")) fermerModale();
  });

  btnConfirmer.addEventListener("click", () => {
    if (selection.size === 0 || selection.size > joursRestants()) return;

    const periodes = regrouperEnPeriodes();
    periodes.forEach((p) => {
      conges.unshift({ id: genererId(), debut: p.debut, fin: p.fin, jours: p.jours, statut: "brouillon" });
    });

    afficherTableau();
    fermerModale();
    afficherToast(periodes.length > 1
      ? `${periodes.length} brouillons créés. Pensez à les soumettre.`
      : "Brouillon créé. Cliquez sur \"Soumettre\" pour l'envoyer.");
  });


  // ----------------------------------------------------------------
  // 8) DÉMARRAGE DE L'APPLICATION
  // ----------------------------------------------------------------
  afficherTableau();
  initCalendrier();

  window.addEventListener("beforeprint", () => {
    const maintenant = new Date();
    const date = maintenant.toLocaleDateString("fr-FR");
    const heure = maintenant.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    const texteDate = `"Imprimé le ${date} à ${heure}"`;

    // On injecte le texte directement dans une variable CSS
    document.documentElement.style.setProperty("--print-datetime", texteDate);
  });
})();

(function () {
  "use strict";

  // ----------------------------------------------------------------
  // 1) DONNÉES : la liste des congés (en mémoire, pas de base de données)
  // ----------------------------------------------------------------
  const SOLDE_INITIAL = 25; // nombre de jours de congé par an

  let conges = [
    { id: genererId(), debut: "2026-10-19", fin: "2026-10-20", jours: 2, statut: "refuse" },
    { id: genererId(), debut: "2026-10-05", fin: "2026-10-10", jours: 3, statut: "attente" },
    { id: genererId(), debut: "2026-11-14", fin: "2026-11-14", jours: 1, statut: "valide" },
    { id: genererId(), debut: "2027-01-03", fin: "2027-01-07", jours: 5, statut: "valide" },
    { id: genererId(), debut: "2026-06-20", fin: "2026-06-21", jours: 2, statut: "refuse" },
  ];

  // Crée un identifiant unique simple pour chaque congé
  function genererId() {
    return "c-" + Math.random().toString(36).slice(2, 9);
  }

  // ----------------------------------------------------------------
  // 2) RACCOURCIS VERS LES ÉLÉMENTS HTML
  // ----------------------------------------------------------------
  const tableBody = document.getElementById("conges-table-body");
  const mobileList = document.getElementById("conges-list-mobile");
  const emptyState = document.getElementById("empty-state");
  const joursRestantsEl = document.getElementById("jours-restants");
  const btnAjouter = document.getElementById("btn-ajouter");
  const toast = document.getElementById("toast");

  const modalOverlay = document.getElementById("modal-overlay");
  const modalClose = document.getElementById("modal-close");
  const calendarGrid = document.getElementById("calendar-grid");
  const btnMoreMonths = document.getElementById("btn-more-months");
  const selectionBadge = document.getElementById("selection-badge");
  const joursSelectionnesEl = document.getElementById("jours-selectionnes");
  const joursDisponiblesEl = document.getElementById("jours-disponibles");
  const selectionError = document.getElementById("selection-error");
  const btnConfirmer = document.getElementById("btn-confirmer");

  // ----------------------------------------------------------------
  // 3) OUTILS DE DATE (tout est stocké au format texte "AAAA-MM-JJ")
  // ----------------------------------------------------------------
  const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];
  const MOIS_LABEL = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

  const pad2 = (n) => String(n).padStart(2, "0");
  const versISO = (annee, mois, jour) => `${annee}-${pad2(mois + 1)}-${pad2(jour)}`;
  const dateVersISO = (date) => versISO(date.getFullYear(), date.getMonth(), date.getDate());
  const isoVersDate = (iso) => { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); };
  const ajouterJours = (iso, n) => { const d = isoVersDate(iso); d.setDate(d.getDate() + n); return dateVersISO(d); };
  const formatFR = (iso) => { const [a, m, j] = iso.split("-"); return `${j}/${m}/${a}`; };
  const estWeekend = (iso) => { const j = isoVersDate(iso).getDay(); return j === 0 || j === 6; };

  function aujourdhui() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  // ----------------------------------------------------------------
  // 4) JOURS FÉRIÉS FRANÇAIS (les 11 fériés légaux)
  // ----------------------------------------------------------------
  // Calcule la date de Pâques pour une année donnée (méthode classique).
  function datePaques(annee) {
    const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mois = Math.floor((h + l - 7 * m + 114) / 31);
    const jour = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(annee, mois - 1, jour);
  }

  // Construit la liste des jours fériés d'une année (fixes + mobiles)
  function feriesDeLannee(annee) {
    const paques = datePaques(annee);
    const plus = (n) => { const d = new Date(paques); d.setDate(d.getDate() + n); return d; };
    return [
      new Date(annee, 0, 1),   // Jour de l'An
      plus(1),                 // Lundi de Pâques
      new Date(annee, 4, 1),   // Fête du Travail
      new Date(annee, 4, 8),   // Victoire 1945
      plus(39),                // Ascension
      plus(50),                // Lundi de Pentecôte
      new Date(annee, 6, 14),  // Fête Nationale
      new Date(annee, 7, 15),  // Assomption
      new Date(annee, 10, 1),  // Toussaint
      new Date(annee, 10, 11), // Armistice
      new Date(annee, 11, 25), // Noël
    ];
  }

  // ----------------------------------------------------------------
  // 5) SOLDE DE JOURS RESTANTS
  // ----------------------------------------------------------------
  function joursRestants() {
    const pris = conges
      .filter((c) => c.statut === "valide" || c.statut === "attente" || c.statut === "brouillon")
      .reduce((total, c) => total + c.jours, 0);
    return Math.max(SOLDE_INITIAL - pris, 0);
  }

  function afficherToast(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    void toast.offsetWidth; // relance l'animation CSS
    toast.classList.add("toast-visible");
    clearTimeout(afficherToast._t);
    afficherToast._t = setTimeout(() => {
      toast.classList.remove("toast-visible");
      toast.classList.add("hidden");
    }, 2600);
  }

  function styleStatut(statut) {
    if (statut === "valide") return { texte: "Validé", classe: "badge-valide" };
    if (statut === "refuse") return { texte: "Refusé", classe: "badge-refuse" };
    if (statut === "brouillon") return { texte: "Brouillon", classe: "badge-brouillon" };
    return { texte: "En attente..", classe: "badge-attente" };
  }

  // ----------------------------------------------------------------
  // 6) AFFICHAGE DU TABLEAU DES CONGÉS
  // ----------------------------------------------------------------
  function afficherTableau() {
    tableBody.innerHTML = "";
    mobileList.innerHTML = "";
    emptyState.classList.toggle("hidden", conges.length !== 0);

    // On affiche les congés les plus récents en premier
    const liste = [...conges].sort((a, b) => (a.debut < b.debut ? 1 : -1));

    liste.forEach((conge) => {
      const { texte, classe } = styleStatut(conge.statut);
      const periode = `${formatFR(conge.debut)} au ${formatFR(conge.fin)}`;

      const boutonSoumettre = conge.statut === "brouillon"
        ? `<button class="btn-soumettre" data-action="soumettre" data-id="${conge.id}">Soumettre</button>`
        : "";
      const boutonSupprimer = conge.statut === "refuse" ? "" : `
        <button class="btn-delete" data-action="delete" data-id="${conge.id}" aria-label="Supprimer" title="Supprimer">
          <span class="material-icons text-[18px]">close</span>
        </button>`;
      const actions = `<div class="flex items-center justify-end gap-2">${boutonSoumettre}${boutonSupprimer}</div>`;

      // Ligne du tableau (version bureau)
      const tr = document.createElement("tr");
      tr.className = "row-conge";
      tr.dataset.id = conge.id;
      tr.innerHTML = `
        <td class="px-4 py-3.5 font-medium text-ink whitespace-nowrap">${periode}</td>
        <td class="px-4 py-3.5 text-muted">${conge.jours}</td>
        <td class="px-4 py-3.5"><span class="badge-statut ${classe}">${texte}</span></td>
        <td class="px-4 py-3.5 text-right">${actions}</td>`;
      tableBody.appendChild(tr);

      // Carte équivalente (version mobile)
      const card = document.createElement("div");
      card.className = "card-conge bg-[#FBFCFE] border border-line rounded-xl p-4";
      card.dataset.id = conge.id;
      card.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium text-ink text-sm">${periode}</p>
            <p class="text-xs text-muted mt-1">${conge.jours} jour(s)</p>
          </div>
          ${actions}
        </div>
        <span class="badge-statut ${classe} mt-3">${texte}</span>`;
      mobileList.appendChild(card);
    });

    joursRestantsEl.textContent = joursRestants();
  }

  // Fait vraiment disparaître la ligne (animation de fondu puis suppression des données)
  function executerSuppression(id) {
    const elements = document.querySelectorAll(`[data-id="${id}"]`);
    if (elements.length === 0) return;
    elements.forEach((el) => el.classList.add("fade-out"));
    setTimeout(() => {
      conges = conges.filter((c) => c.id !== id);
      afficherTableau();
      afficherToast("Demande de congé supprimée.");
    }, 300);
  }

  // Décide si une confirmation est nécessaire avant de supprimer, selon le statut du congé
  function supprimerConge(id) {
    const conge = conges.find((c) => c.id === id);
    if (!conge) return;

    // Un brouillon n'a pas encore été envoyé : pas besoin de confirmation
    if (conge.statut === "brouillon") {
      executerSuppression(id);
      return;
    }

    // Congé déjà validé : confirmation renforcée (avec la petite croix supplémentaire)
    if (conge.statut === "valide") {
      demanderConfirmation(
        "Congé déjà validé",
        "Ce congé a déjà été validé. Voulez-vous vraiment le supprimer ?",
        true,
        () => executerSuppression(id)
      );
      return;
    }
    if (conge.statut === "refuse"){
      return;
    }
    // En attente ou refusé : confirmation simple
    demanderConfirmation(
      "Supprimer la demande ?",
      "Cette action est définitive.",
      false,
      () => executerSuppression(id)
    );
  }

  // Fait passer un brouillon en "En attente" (soumission au chef de projet)
  function soumettreConge(id) {
    const conge = conges.find((c) => c.id === id);
    if (!conge) return;
    conge.statut = "attente";
    afficherTableau();
    afficherToast("Demande soumise, en attente de validation.");
  }

  // Un seul écouteur par zone (délégation) : on regarde quelle action a été cliquée
  function clicSurAction(event) {
    const boutonSupprimer = event.target.closest('[data-action="delete"]');
    if (boutonSupprimer) { supprimerConge(boutonSupprimer.dataset.id); return; }

    const boutonSoumettre = event.target.closest('[data-action="soumettre"]');
    if (boutonSoumettre) soumettreConge(boutonSoumettre.dataset.id);
  }
  tableBody.addEventListener("click", clicSurAction);
  mobileList.addEventListener("click", clicSurAction);

  // ---- Petite modale "Oui / Non" réutilisée pour toutes les suppressions ----
  const confirmOverlay = document.getElementById("confirm-overlay");
  const confirmTitre = document.getElementById("confirm-titre");
  const confirmMessage = document.getElementById("confirm-message");
  const confirmBadge = document.getElementById("confirm-badge");
  const confirmOui = document.getElementById("confirm-oui");
  const confirmNon = document.getElementById("confirm-non");
  let actionAConfirmer = null;

  function demanderConfirmation(titre, message, avecCroixSupplementaire, action) {
    confirmTitre.textContent = titre;
    confirmMessage.textContent = message;
    confirmBadge.classList.toggle("hidden", !avecCroixSupplementaire);
    actionAConfirmer = action;
    confirmOverlay.classList.remove("hidden");
    confirmOverlay.classList.add("flex-visible");
  }

  function fermerConfirmation() {
    confirmOverlay.classList.remove("flex-visible");
    confirmOverlay.classList.add("hidden");
    actionAConfirmer = null;
  }

  confirmOui.addEventListener("click", () => {
    if (actionAConfirmer) actionAConfirmer();
    fermerConfirmation();
  });
  confirmNon.addEventListener("click", fermerConfirmation);
  confirmOverlay.addEventListener("click", (event) => {
    if (event.target === confirmOverlay) fermerConfirmation();
  });

  // ==================================================================
  // 7) MODALE CALENDRIER (sélection des jours de congé à demander)
  // ==================================================================

  // Construit une liste de "nombre" mois consécutifs à partir d'une date de départ
  function moisSuivants(depart, nombre) {
    const liste = [];
    for (let i = 0; i < nombre; i++) {
      const d = new Date(depart.getFullYear(), depart.getMonth() + i, 1);
      liste.push({ annee: d.getFullYear(), mois: d.getMonth() });
    }
    return liste;
  }

  // Les 12 mois affichables, en 2 paquets de 6, à partir du mois en cours
  // (le 2e paquet s'affiche via un bouton). Se met à jour tout seul chaque mois.
  const moisEnCours = new Date();
  const MOIS_PHASE_1 = moisSuivants(new Date(moisEnCours.getFullYear(), moisEnCours.getMonth(), 1), 6);
  const MOIS_PHASE_2 = moisSuivants(new Date(moisEnCours.getFullYear(), moisEnCours.getMonth() + 6, 1), 6);

  // Liste des jours fériés (au format "AAAA-MM-JJ") pour toutes les années utilisées
  const FERIES = new Set();
  [...new Set([...MOIS_PHASE_1, ...MOIS_PHASE_2].map((m) => m.annee))].forEach((annee) => {
    feriesDeLannee(annee).forEach((date) => FERIES.add(dateVersISO(date)));
  });

  // Un jour "non travaillé" = week-end OU jour férié. Une période de congé
  // peut "sauter" par-dessus ces jours sans être coupée en deux.
  const estNonTravaille = (iso) => estWeekend(iso) || FERIES.has(iso);

  let selection = new Set();     // dates sélectionnées (format ISO) dans la modale
  let toutesLesCases = [];       // liste ordonnée { iso, el, indisponible } de chaque case affichée

  // Construit un mois (titre + grille de jours) et l'ajoute à "toutesLesCases"
  function construireMois(annee, mois, today) {
    const carte = document.createElement("div");
    carte.className = "month-card";
    carte.innerHTML = `<div class="month-title">${MOIS_LABEL[mois]} ${annee}</div>`;

    const ligneJours = document.createElement("div");
    ligneJours.className = "weekday-row";
    JOURS_SEMAINE.forEach((j) => {
      ligneJours.innerHTML += `<div class="weekday-cell">${j}</div>`;
    });
    carte.appendChild(ligneJours);

    const grille = document.createElement("div");
    grille.className = "days-grid";

    const premierJour = new Date(annee, mois, 1);
    const nbJoursMois = new Date(annee, mois + 1, 0).getDate();
    const decalage = (premierJour.getDay() + 6) % 7; // pour démarrer la grille un lundi

    for (let i = 0; i < decalage; i++) {
      grille.innerHTML += `<div class="day-cell empty"></div>`;
    }

    for (let jour = 1; jour <= nbJoursMois; jour++) {
      const iso = versISO(annee, mois, jour);
      const dateObj = new Date(annee, mois, jour);
      const weekend = estWeekend(iso);
      const ferie = FERIES.has(iso);
      const passe = dateObj < today;
      const indisponible = passe || weekend || ferie;

      const case_ = document.createElement("div");
      case_.className = "day-cell"
        + (passe ? " disabled" : "")
        + (weekend ? " weekend" : "")
        + (ferie ? " ferie" : "")
        + (dateObj.getTime() === today.getTime() ? " today" : "");
      case_.textContent = jour;
      case_.dataset.date = iso;
      case_.dataset.index = toutesLesCases.length;
      case_.tabIndex = indisponible ? -1 : 0;
      if (ferie) case_.title = "Jour férié";
      // "fixe" = bloqué pour une raison qui ne change jamais (passé/week-end/férié) :
      // rafraichirStatutsCalendrier() ne doit jamais toucher à ces cases-là.
      if (indisponible) { case_.dataset.bloque = "1"; case_.dataset.fixe = "1"; }

      grille.appendChild(case_);
      toutesLesCases.push({ iso, el: case_ });
    }

    carte.appendChild(grille);
    return carte;
  }

  // Ajoute une liste de mois à la grille affichée
  function afficherMois(liste) {
    const today = aujourdhui();
    liste.forEach(({ annee, mois }) => calendarGrid.appendChild(construireMois(annee, mois, today)));
  }

  // Renvoie le statut du congé existant qui couvre ce jour (ou null si aucun).
  // Un jour de week-end/férié à l'intérieur d'une période n'est jamais concerné
  // (il est déjà bloqué pour une autre raison, voir dataset.fixe).
  function congeDuJour(iso) {
    const conge = conges.find((c) => iso >= c.debut && iso <= c.fin);
    return conge ? conge.statut : null;
  }

  // Recolore/bloque les cases du calendrier selon les congés existants.
  // Appelée à chaque ouverture de la modale (les congés peuvent avoir changé).
  function rafraichirStatutsCalendrier() {
    toutesLesCases.forEach((c) => {
      if (c.el.dataset.fixe) return; // passé/week-end/férié : jamais concerné

      c.el.classList.remove("conge-brouillon", "conge-attente", "conge-valide", "conge-refuse");
      delete c.el.dataset.bloque;
      c.el.tabIndex = 0;
      c.el.title = "";

      const statut = congeDuJour(c.iso);
      if (statut) {
        c.el.classList.add("conge-" + statut);
        c.el.dataset.bloque = "1";
        c.el.tabIndex = -1;
        c.el.title = "Congé : " + styleStatut(statut).texte;
      }
    });
  }

  // Construction initiale : les 6 premiers mois + le bouton "voir plus"
  function initCalendrier() {
    calendarGrid.innerHTML = "";
    toutesLesCases = [];
    afficherMois(MOIS_PHASE_1);
    attacherEvenementsCalendrier();
    rafraichirStatutsCalendrier();

    btnMoreMonths.addEventListener("click", () => {
      afficherMois(MOIS_PHASE_2);
      rafraichirStatutsCalendrier();
      btnMoreMonths.classList.add("hidden");
    });
  }

  // ---- Sélection à la souris/tactile : clic simple OU glisser-déposer ----
  // (Pointer Events = un seul système d'événements qui marche pour souris,
  //  doigt et stylet, ce qui évite les bugs de double-clic sur écran tactile.)
  let enTrainDeGlisser = false;
  let indexDepart = null;
  let modeAjout = true;          // true = on ajoute les jours, false = on les retire
  let selectionAvantGlisser = null;
  let aBouge = false;            // permet de distinguer un "clic" d'un "glisser"
  let jourDepart = null;
  let jourDepartEtaitSelectionne = false;

  function caseSelectionnable(el) {
    return el && el.classList.contains("day-cell")
      && !el.classList.contains("empty")
      && !el.dataset.bloque;
  }

  // Retrouve tous les jours qui forment la "période" contenant `iso`
  // (les week-ends et fériés au milieu ne coupent pas la période).
  function periodeAutourDe(iso) {
    let debut = iso, fin = iso;
    let precedent = ajouterJours(debut, -1);
    while (estNonTravaille(precedent)) precedent = ajouterJours(precedent, -1);
    while (selection.has(precedent)) {
      debut = precedent;
      precedent = ajouterJours(precedent, -1);
      while (estNonTravaille(precedent)) precedent = ajouterJours(precedent, -1);
    }
    let suivant = ajouterJours(fin, 1);
    while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);
    while (selection.has(suivant)) {
      fin = suivant;
      suivant = ajouterJours(suivant, 1);
      while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);
    }

    const jours = [];
    let cur = debut;
    while (cur <= fin) {
      if (selection.has(cur)) jours.push(cur);
      cur = ajouterJours(cur, 1);
    }
    return jours;
  }

  function debutGlisser(index) {
    enTrainDeGlisser = true;
    aBouge = false;
    indexDepart = index;
    jourDepart = toutesLesCases[index].iso;
    jourDepartEtaitSelectionne = selection.has(jourDepart);
    modeAjout = !jourDepartEtaitSelectionne;
    selectionAvantGlisser = new Set(selection);
  }

  // Applique la sélection sur toute la plage entre le point de départ et la case survolée
  function etendreGlisser(indexActuel) {
    aBouge = true;
    const debut = Math.min(indexDepart, indexActuel);
    const fin = Math.max(indexDepart, indexActuel);

    selection = new Set(selectionAvantGlisser);
    for (let i = debut; i <= fin; i++) {
      const c = toutesLesCases[i];
      if (c.el.dataset.bloque) continue;
      if (modeAjout) selection.add(c.iso); else selection.delete(c.iso);
    }
    rafraichirAffichageCalendrier();
  }

  // Si on n'a pas bougé la souris, c'est un simple clic :
  // - jour déjà sélectionné -> on enlève toute la période
  // - jour non sélectionné -> on ajoute juste ce jour
  function terminerClicSimple() {
    if (jourDepartEtaitSelectionne) {
      periodeAutourDe(jourDepart).forEach((iso) => selection.delete(iso));
    } else {
      selection.add(jourDepart);
    }
    rafraichirAffichageCalendrier();
  }

  function finGlisser() {
    if (!enTrainDeGlisser) return;
    if (!aBouge) terminerClicSimple();
    enTrainDeGlisser = false;
  }

  function rafraichirAffichageCalendrier() {
    toutesLesCases.forEach((c) => c.el.classList.toggle("selected", selection.has(c.iso)));

    const disponible = parseInt(joursDisponiblesEl.textContent, 10) || 0;
    const nbSelection = selection.size;
    joursSelectionnesEl.textContent = nbSelection;

    const depassement = nbSelection > disponible;
    selectionBadge.classList.toggle("bg-wait-50", !depassement);
    selectionBadge.classList.toggle("text-wait-500", !depassement);
    selectionBadge.classList.toggle("bg-bad-50", depassement);
    selectionBadge.classList.toggle("text-bad-500", depassement);
    selectionError.classList.toggle("hidden", !depassement);
    if (depassement) selectionError.textContent = "Solde de jours insuffisant.";

    btnConfirmer.disabled = nbSelection === 0 || depassement;
  }

  function attacherEvenementsCalendrier() {
    calendarGrid.addEventListener("pointerdown", (event) => {
      const case_ = event.target.closest(".day-cell");
      if (!caseSelectionnable(case_)) return;
      event.preventDefault();
      debutGlisser(parseInt(case_.dataset.index, 10));
    });

    // On cherche la case survolée par coordonnées : fiable même si la souris
    // bouge vite ou ressort brièvement de la grille pendant le glisser.
    document.addEventListener("pointermove", (event) => {
      if (!enTrainDeGlisser) return;
      const cible = document.elementFromPoint(event.clientX, event.clientY);
      const case_ = cible ? cible.closest(".day-cell") : null;
      if (!caseSelectionnable(case_)) return;
      const index = parseInt(case_.dataset.index, 10);
      if (index !== indexDepart) etendreGlisser(index);
    });

    document.addEventListener("pointerup", finGlisser);
    document.addEventListener("pointercancel", finGlisser);

    // Accessibilité clavier : Entrée/Espace = équivalent d'un clic simple
    calendarGrid.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const case_ = event.target.closest(".day-cell");
      if (!caseSelectionnable(case_)) return;
      event.preventDefault();
      debutGlisser(parseInt(case_.dataset.index, 10));
      finGlisser();
    });
  }

  // ---- Regroupe les dates sélectionnées en périodes (pour le tableau final) ----
  // Un jour non travaillé au milieu ne crée pas 2 périodes séparées.
  function regrouperEnPeriodes() {
    const dates = Array.from(selection).sort();
    const periodes = [];
    let debut = null, fin = null, compte = 0;

    dates.forEach((iso) => {
      if (debut === null) {
        debut = fin = iso;
        compte = 1;
        return;
      }
      let suivant = ajouterJours(fin, 1);
      while (estNonTravaille(suivant)) suivant = ajouterJours(suivant, 1);

      if (suivant === iso) {
        fin = iso;
        compte++;
      } else {
        periodes.push({ debut, fin, jours: compte });
        debut = fin = iso;
        compte = 1;
      }
    });

    if (debut !== null) periodes.push({ debut, fin, jours: compte });
    return periodes;
  }

  // ---- Ouverture / fermeture de la modale ----
  function ouvrirModale() {
    selection = new Set();
    joursDisponiblesEl.textContent = joursRestants();
    rafraichirStatutsCalendrier();
    rafraichirAffichageCalendrier();
    modalOverlay.classList.remove("hidden");
    modalOverlay.classList.add("flex-visible");
  }

  function fermerModale() {
    modalOverlay.classList.remove("flex-visible");
    modalOverlay.classList.add("hidden");
  }

  btnAjouter.addEventListener("click", ouvrirModale);
  modalClose.addEventListener("click", fermerModale);

  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay && !enTrainDeGlisser) fermerModale();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!confirmOverlay.classList.contains("hidden")) { fermerConfirmation(); return; }
    if (!modalOverlay.classList.contains("hidden")) fermerModale();
  });

  btnConfirmer.addEventListener("click", () => {
    if (selection.size === 0 || selection.size > joursRestants()) return;

    const periodes = regrouperEnPeriodes();
    periodes.forEach((p) => {
      conges.unshift({ id: genererId(), debut: p.debut, fin: p.fin, jours: p.jours, statut: "brouillon" });
    });

    afficherTableau();
    fermerModale();
    afficherToast(periodes.length > 1
      ? `${periodes.length} brouillons créés. Pensez à les soumettre.`
      : "Brouillon créé. Cliquez sur \"Soumettre\" pour l'envoyer.");
  });

  // ----------------------------------------------------------------
  // 8) DÉMARRAGE DE L'APPLICATION
  // ----------------------------------------------------------------
  afficherTableau();
  initCalendrier();
})();
>>>>>>> 2dc001af9fb901feee453ac93cce6e303bf0e1bd
