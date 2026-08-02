

(function () {
  "use strict";

  // ----------------------------------------------------------------
  // 1) DONNÉES : la liste des congés (en mémoire, pas de base de données)
  // ----------------------------------------------------------------
  const SOLDE_INITIAL = 25; // nombre de jours de congé par an

  let conges = [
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
      .filter((c) => c.statut === "valide" || c.statut === "attente")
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
      const boutonSupprimer = `
        <button class="btn-delete" data-action="delete" data-id="${conge.id}" aria-label="Supprimer" title="Supprimer">
          <span class="material-icons text-[18px]">close</span>
        </button>`;

      // Ligne du tableau (version bureau)
      const tr = document.createElement("tr");
      tr.className = "row-conge";
      tr.dataset.id = conge.id;
      tr.innerHTML = `
        <td class="px-4 py-3.5 font-medium text-ink whitespace-nowrap">${periode}</td>
        <td class="px-4 py-3.5 text-muted">${conge.jours}</td>
        <td class="px-4 py-3.5"><span class="badge-statut ${classe}">${texte}</span></td>
        <td class="px-4 py-3.5 text-right">${boutonSupprimer}</td>`;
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
          ${boutonSupprimer}
        </div>
        <span class="badge-statut ${classe} mt-3">${texte}</span>`;
      mobileList.appendChild(card);
    });

    joursRestantsEl.textContent = joursRestants();
  }

  // Supprime une ligne avec une petite animation de fondu
  function supprimerConge(id) {
    const elements = document.querySelectorAll(`[data-id="${id}"]`);
    if (elements.length === 0) return;
    elements.forEach((el) => el.classList.add("fade-out"));
    setTimeout(() => {
      conges = conges.filter((c) => c.id !== id);
      afficherTableau();
      afficherToast("Demande de congé supprimée.");
    }, 300);
  }

  // Un seul écouteur par zone (délégation) : on regarde si le clic vient d'une croix
  function clicSurSuppression(event) {
    const bouton = event.target.closest('[data-action="delete"]');
    if (bouton) supprimerConge(bouton.dataset.id);
  }
  tableBody.addEventListener("click", clicSurSuppression);
  mobileList.addEventListener("click", clicSurSuppression);

  // ==================================================================
  // 7) MODALE CALENDRIER (sélection des jours de congé à demander)
  // ==================================================================

  // Les 12 mois affichables, en 2 paquets de 6 (le 2e s'affiche via un bouton)
  const MOIS_PHASE_1 = [6, 7, 8, 9, 10, 11].map((m) => ({ annee: 2026, mois: m }));   // juil. -> déc. 2026
  const MOIS_PHASE_2 = [0, 1, 2, 3, 4, 5].map((m) => ({ annee: 2027, mois: m }));     // janv. -> juin 2027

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

      grille.appendChild(case_);
      toutesLesCases.push({ iso, el: case_, indisponible });
    }

    carte.appendChild(grille);
    return carte;
  }

  // Ajoute une liste de mois à la grille affichée
  function afficherMois(liste) {
    const today = aujourdhui();
    liste.forEach(({ annee, mois }) => calendarGrid.appendChild(construireMois(annee, mois, today)));
  }

  // Construction initiale : les 6 premiers mois + le bouton "voir plus"
  function initCalendrier() {
    calendarGrid.innerHTML = "";
    toutesLesCases = [];
    afficherMois(MOIS_PHASE_1);
    attacherEvenementsCalendrier();

    btnMoreMonths.addEventListener("click", () => {
      afficherMois(MOIS_PHASE_2);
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
      && !el.classList.contains("disabled")
      && !el.classList.contains("weekend")
      && !el.classList.contains("ferie");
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
      if (c.indisponible) continue;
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
    if (event.key === "Escape" && !modalOverlay.classList.contains("hidden")) fermerModale();
  });

  btnConfirmer.addEventListener("click", () => {
    if (selection.size === 0 || selection.size > joursRestants()) return;

    const periodes = regrouperEnPeriodes();
    periodes.forEach((p) => {
      conges.unshift({ id: genererId(), debut: p.debut, fin: p.fin, jours: p.jours, statut: "attente" });
    });

    afficherTableau();
    fermerModale();
    afficherToast(periodes.length > 1
      ? `${periodes.length} périodes de congé envoyées.`
      : "Demande de congé envoyée.");
  });

  // ----------------------------------------------------------------
  // 8) DÉMARRAGE DE L'APPLICATION
  // ----------------------------------------------------------------
  afficherTableau();
  initCalendrier();
})();
