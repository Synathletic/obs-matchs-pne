// Observation des matchs : Programme National Élite & Sélection nationale U23 de football (Bénin)
// Les observateurs (coachs de club, DTN, sélectionneurs, CTR, manager) identifient jusqu'à 5 joueurs par match ;
// le staff du programme consulte la base des joueurs identifiés.
// Concepteur : Alexandre GERBER
"use strict";

const cfg = window.OBS_CONFIG;
const racine = document.getElementById("app");
const zoneMessage = document.getElementById("message");
const boutonDeconnexion = document.getElementById("btn-menu-deconnexion");

let sb = null;
// Déconnexion obligatoire à la fermeture de l'application : la session reste en mémoire de l'onglet (sessionStorage), jamais sur le disque.
try { Object.keys(localStorage).filter((k) => k.startsWith("sb-")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* sans importance */ }
try { sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true } }); }
catch (e) { racine.textContent = "Impossible de charger l'application. Vérifie ta connexion internet puis recharge la page."; }

const FONCTIONS = ["Coach de club", "DTN", "DTN adjoint", "Sélectionneur U15", "Sélectionneur U17", "Sélectionneur U20",
  "Sélectionneur U23 (garçons)", "Sélectionneur U23 (filles)", "Manager", "CTR", "Staff du programme élite", "Autre"];
const MOTIFS = [
  ["qualite_technique", "Qualité technique forte"],
  ["qualite_tactique", "Qualité tactique forte"],
  ["qualite_physique", "Qualité physique forte"],
  ["leadership", "Leadership"],
  ["determinant", "Déterminant pour son équipe (duels, dribbles, percussion, buts, passes décisives, arrêts du gardien…)"]
];
const MOTIFS_COURT = { qualite_technique: "Technique", qualite_tactique: "Tactique", qualite_physique: "Physique", leadership: "Leadership", determinant: "Déterminant" };
const POSTES = [["", "Poste inconnu"], ["GB", "Gardien de but"], ["DEF", "Défenseur"], ["MIL", "Milieu"], ["ATT", "Attaquant"]];
const POSTES_OBS = [["gardien", "Gardien"], ["defenseur_central", "Défenseur central"], ["lateral", "Latéral"], ["milieu_axial", "Milieu axial"], ["milieu_excentre", "Milieu excentré"], ["attaquant", "Attaquant"]];
const POSTE_LIB = { gardien: "Gardien", defenseur_central: "Défenseur central", lateral: "Latéral", milieu_axial: "Milieu axial", milieu_excentre: "Milieu excentré", attaquant: "Attaquant", GB: "Gardien", DEF: "Défenseur", MIL: "Milieu", ATT: "Attaquant" };
const POSTE_GROUPE = { gardien: "GB", defenseur_central: "DEF", lateral: "DEF", milieu_axial: "MIL", milieu_excentre: "MIL", attaquant: "ATT", GB: "GB", DEF: "DEF", MIL: "MIL", ATT: "ATT" };
const MAX_JOUEURS = 5;
const CLE_BROUILLON = "obs_brouillon_v1";

/* ---------- Utilitaires ---------- */
/* ---------- Féminisation des textes (championnats féminins) ---------- */
let FEM_ON = false;
const REGLES_FEM = [
  [/qu'un ou deux bons joueurs n'en désigne que un ou deux/g, "qu'une ou deux bonnes joueuses n'en désigne que une ou deux"],
  [/\bJoueurs identifiés/g, "Joueuses identifiées"],
  [/joueur\(s\) identifié\(s\)/g, "joueuse(s) identifiée(s)"],
  [/joueur\(s\) enregistré\(s\)/g, "joueuse(s) enregistrée(s)"],
  [/\b([Jj])oueur étranger/g, "$1oueuse étrangère"],
  [/\bJoueur non trouvé/g, "Joueuse non trouvée"],
  [/\bAucun joueur désigné/g, "Aucune joueuse désignée"],
  [/\baucun joueur désigné/g, "aucune joueuse désignée"],
  [/\bAucun joueur/g, "Aucune joueuse"],
  [/\baucun joueur/g, "aucune joueuse"],
  [/\bLe joueur\b/g, "La joueuse"], [/\ble joueur\b/g, "la joueuse"],
  [/\bdu joueur\b/g, "de la joueuse"], [/\bau joueur\b/g, "à la joueuse"],
  [/\bUn joueur\b/g, "Une joueuse"], [/\bun joueur\b/g, "une joueuse"],
  [/\bCe joueur\b/g, "Cette joueuse"], [/\bce joueur\b/g, "cette joueuse"],
  [/les joueurs les plus influents et performants/g, "les joueuses les plus influentes et performantes"],
  [/\bJoueurs\b/g, "Joueuses"], [/\bjoueurs\b/g, "joueuses"], [/\bJoueur\b/g, "Joueuse"], [/\bjoueur\b/g, "joueuse"],
  [/Joueuses déterminants/g, "Joueuses déterminantes"],
  [/joueuses identifiés/g, "joueuses identifiées"],
  [/est indiqué deux fois/g, "est indiquée deux fois"],
  [/^Gardien$/, "Gardienne"], [/^Défenseur central$/, "Défenseure centrale"], [/^Latéral$/, "Latérale"], [/^Attaquant$/, "Attaquante"],
  [/^Déterminant$/, "Déterminante"], [/Déterminant pour son équipe/g, "Déterminante pour son équipe"]
];
function fem(t) {
  if (!FEM_ON || !CHAMP || CHAMP.visuel !== "amazone" || typeof t !== "string") return t;
  let s = t;
  for (const [r, x] of REGLES_FEM) s = s.replace(r, x);
  return s;
}

function el(tag, attrs = {}, enfants = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = fem(v);
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, (k === "placeholder" || k === "aria-label" || k === "title") ? fem(v) : v);
  }
  for (const e of [].concat(enfants)) n.append(e instanceof Node ? e : document.createTextNode(fem(e)));
  return n;
}
let minuteurMessage = null;
function afficherMessage(texte, type = "info") {
  zoneMessage.textContent = fem(texte);
  zoneMessage.className = "message " + type;
  clearTimeout(minuteurMessage);
  minuteurMessage = setTimeout(() => zoneMessage.classList.add("cache"), 6000);
}
function erreurReseau(err) {
  const m = (err && err.message ? err.message : "").toLowerCase();
  return !navigator.onLine || m.includes("fetch") || m.includes("network") || m.includes("load failed");
}
function messageErreur(err) {
  const m = (err && err.message ? err.message : "").toLowerCase();
  if (erreurReseau(err)) return "Pas de connexion internet. Ta saisie est gardée : réessaie dès que le réseau revient.";
  if (m.includes("invalid login")) return "Identifiant ou mot de passe incorrect.";
  if (m.includes("observations fermées")) return "Les observations sont fermées : elles rouvrent le vendredi de la prochaine journée de championnat et se terminent le lundi à 12h00.";
  if (m.includes("observations_zero")) return "Mise à jour de la base nécessaire pour valider 0 joueur : préviens Alexandre GERBER.";
  if (m.includes("maximum 5")) return "Maximum 5 joueurs par match pour un même observateur.";
  if (m.includes("duplicate") || m.includes("unique")) return "Ce joueur (club et numéro) est déjà identifié par toi pour ce match.";
  if (m.includes("rate limit")) return "Trop de tentatives. Patiente quelques minutes.";
  return "Une erreur est survenue. Réessaie, et préviens Alexandre GERBER si elle persiste.";
}
/* Fenêtre d'observation : du vendredi 00h00 au lundi 12h00 (heure du Bénin, UTC+1, sans heure d'été) */
let MODE_FENETRE = "auto"; // auto (week-end) | ouvert | ferme : réglé par le staff
async function chargerModeFenetre() {
  try {
    const { data } = await sb.from("infos").select("contenu").eq("cle", "fenetre_obs").maybeSingle();
    const c = data && String(data.contenu || "").trim();
    MODE_FENETRE = c === "ouvert" || c === "ferme" ? c : "auto";
  } catch (e) { MODE_FENETRE = "auto"; }
}
function fenetreObs(now = new Date()) {
  if (MODE_FENETRE === "ouvert") return true;
  if (MODE_FENETRE === "ferme") return false;
  const b = new Date(now.getTime() + 3600000);
  const j = b.getUTCDay(), h = b.getUTCHours();
  return j === 5 || j === 6 || j === 0 || (j === 1 && h < 12);
}
function lire(cle, defaut) { try { const v = JSON.parse(localStorage.getItem(cle)); return v === null || v === undefined ? defaut : v; } catch (e) { return defaut; } }
function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* sans importance */ } }
function effacer(cle) { try { localStorage.removeItem(cle); } catch (e) { /* sans importance */ } }
function dateLocale(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function jfr(iso) { return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : ""; }
function barreTitre(titre, retour) {
  return el("div", { class: "barre-titre" }, [el("button", { class: "btn-retour", type: "button", text: "← Retour", onclick: retour }), el("h1", { text: titre })]);
}
const LOGO_OBSSU = "data:image/jpeg;base64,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";
function signature() {
  return el("div", { class: "signature" }, [el("div", { text: "Concepteurs :" }), el("div", { text: "Alexandre GERBER" }), el("div", { text: "Vincent RAUTUREAU" }),
    el("div", { class: "partenaires" }, [el("div", { class: "partenaires-titre", text: "Partenaires" }),
      el("div", { class: "partenaires-logos" }, [["logo-ministere.png", "Ministère des Sports et de l’Engagement civique, République du Bénin", "logo-ministere"], ["", "", "saut"], ["logo-lfpb.png", "Ligue de Football Professionnelle du Bénin", "logo-lfpb"], ["logo-fbf.png", "Fédération Béninoise de Football", ""], [LOGO_OBSSU, "Office Béninois du Sport Scolaire et Universitaire", "logo-obssu"]].map(([f, alt, c]) =>
        f ? el("img", { src: f, alt, title: alt, class: "partenaire-logo " + c }) : (c === "saut" ? el("div", { style: "flex-basis:100%;height:0" }) : el("div", { class: "partenaire", text: alt }))))])]);
}

async function emailDepuisIdentifiant(v) {
  v = String(v || "").trim();
  if (v.includes("@")) return v.toLowerCase();
  if (v.length < 3) return "";
  const { data } = await sb.rpc("email_par_identifiant", { ident: v });
  return data || "";
}

/* ---------- Données de référence ---------- */
let CLUBS = [];
const IMG_AMAZONE = "data:image/png;base64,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";
const IMG_JAGUAR = "data:image/png;base64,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";
const CHAMPIONNATS = [
  { cle: "ligue1", nom: "Ligue 1", competition: "Celtiis Ligue 1", couleur: "#E8112D", visuel: "jaguar" },
  { cle: "ligue2", nom: "Ligue 2", competition: "Ligue 2", couleur: "#003087", visuel: "jaguar" },
  { cle: "ligue3", nom: "Ligue 3", competition: "Ligue 3", couleur: "#008751", visuel: "jaguar" },
  { cle: "d4u17", nom: "D4 U17", competition: "D4 U17", couleur: "#111111", visuel: "jaguar" },
  { cle: "f1", nom: "Ligue 1 féminine", competition: "Ligue 1 féminine", couleur: "#E8112D", visuel: "amazone" },
  { cle: "f2", nom: "Ligue 2 féminine", competition: "Ligue 2 féminine", couleur: "#003087", visuel: "amazone" },
  { cle: "obssu_u15_g", nom: "Championnat scolaire U15 · Garçons", epreuve: "Championnat scolaire U15", genre: "Garçons", competition: "OBSSU scolaire U15 garçons", couleur: "#008751", visuel: "jaguar", groupe: "obssu" },
  { cle: "obssu_u15_f", nom: "Championnat scolaire U15 · Filles", epreuve: "Championnat scolaire U15", genre: "Filles", competition: "OBSSU scolaire U15 filles", couleur: "#E8112D", visuel: "amazone", groupe: "obssu" },
  { cle: "obssu_u16_g", nom: "Ligue nationale scolaire U16 · Garçons", epreuve: "Ligue nationale scolaire U16", genre: "Garçons", competition: "OBSSU nationale U16 garçons", couleur: "#008751", visuel: "jaguar", groupe: "obssu" },
  { cle: "obssu_u16_f", nom: "Ligue nationale scolaire U16 · Filles", epreuve: "Ligue nationale scolaire U16", genre: "Filles", competition: "OBSSU nationale U16 filles", couleur: "#E8112D", visuel: "amazone", groupe: "obssu" },
  { cle: "obssu_univ_g", nom: "Jeux universitaires · Garçons", epreuve: "Jeux universitaires", genre: "Garçons", competition: "OBSSU Jeux universitaires garçons", couleur: "#008751", visuel: "jaguar", groupe: "obssu" },
  { cle: "obssu_univ_f", nom: "Jeux universitaires · Filles", epreuve: "Jeux universitaires", genre: "Filles", competition: "OBSSU Jeux universitaires filles", couleur: "#E8112D", visuel: "amazone", groupe: "obssu" }
];
let CHAMP = null;
const joueursLibres = () => !!(CHAMP && CHAMP.cle === "f2" || CHAMP.cle === "ligue3" || CHAMP.cle === "d4u17" || CHAMP.cle.startsWith("obssu_"));
const equipesLibres = () => !!(CHAMP && CHAMP.cle === "ligue3" || CHAMP.cle === "d4u17" || CHAMP.cle.startsWith("obssu_univ"));
function champsAutorises(profil) {
  if (profil && profil.role === "staff") return CHAMPIONNATS;
  const cles = profil && Array.isArray(profil.championnats) && profil.championnats.length ? profil.championnats : ["ligue1"];
  return CHAMPIONNATS.filter((c) => cles.includes(c.cle));
}
function champDeClub(c) {
  const comp = String(c.competition || "").trim().toLowerCase();
  const f = CHAMPIONNATS.find((x) => x.cle !== "ligue1" && x.competition.toLowerCase() === comp);
  return f ? f.cle : "ligue1";
}
const CLUBS_CH = () => CLUBS.filter((c) => !CHAMP || champDeClub(c) === CHAMP.cle);
async function chargerClubs() {
  const { data, error } = await sb.from("clubs").select("id, nom, competition, actif").order("nom");
  if (error) throw error;
  CLUBS = data || [];
}
function nomClub(id) { const c = CLUBS.find((x) => x.id === id); return c ? c.nom : "Club ?"; }
function optionsClubs(vide, filtre) {
  return [el("option", { value: "", text: vide })].concat(
    CLUBS_CH().filter(filtre || (() => true)).map((c) => el("option", { value: String(c.id), text: c.nom })));
}
function libelleMatch(m) { return nomClub(m.club_domicile_id) + " – " + nomClub(m.club_exterieur_id); }

async function toutLire(construire) {
  const lot = 1000; let tout = [];
  for (let d = 0; ; d += lot) {
    const { data, error } = await construire().range(d, d + lot - 1);
    if (error) throw error;
    tout = tout.concat(data || []);
    if (!data || data.length < lot) break;
  }
  return tout;
}

/* ---------- Pourquoi cette application ---------- */
const SVG_GUEPARD = "<img src=\"logo-foot-in-benin.png\" class=\"guepard-logo logo-pourquoi\" alt=\"Foot IN Bénin\">";
function ecranPourquoi(retour) {
  racine.replaceChildren();
  const p = (t) => el("p", { text: t });
  const h = (t) => el("h2", { text: t });
  const dessin = el("div", { class: "guepard" });
  dessin.innerHTML = SVG_GUEPARD;
  racine.append(Object.assign(barreTitre("Pourquoi cette application ?", retour), { className: "barre-titre centre" }), el("section", { class: "carte pourquoi" }, [
    dessin,
    el("h1", { text: "Bienvenue sur l'application d'observation des matchs de football au BÉNIN" }),
    el("p", { class: "accroche", text: "Ensemble, identifions les talents de demain !" }),
    p("Merci de participer à cette démarche d'observation et de valorisation des joueurs et joueuses du championnat béninois."),
    h("Pourquoi cette application ?"),
    p("Permettre aux entraîneurs, sélectionneurs, membres de la DTN et Conseillers Techniques Régionaux d'identifier et de mettre en lumière les joueurs et joueuses les plus performants(es) lors de chaque rencontre."),
    h("Comment ça fonctionne ?"),
    el("ul", {}, ["Sélectionnez le match auquel vous avez assisté.", "Identifiez de 0 à 5 joueurs/joueuses qui vous ont été particulièrement déterminants.", "Renseignez leur numéro de maillot et leurs critères d'évaluation.", "Validez et transmettez vos observations."].map((t) => el("li", { text: t }))),
    p("Chaque observateur apporte son propre regard et contribue à enrichir une base de données nationale."),
    h("À quoi ça va servir ?"),
    p("Centraliser les observations des matchs afin de constituer un véritable vivier de joueurs/joueuses à potentiel pour les sélections nationales et le Programme National Élite (U23, U20, U17 et U15)."),
    p("Votre regard compte. Votre observation peut révéler un talent de demain."),
    p("Merci pour votre engagement au service du développement du football béninois."),
    el("p", { class: "conclusion", text: "Ensemble, formons aujourd'hui les Guépards et les Amazones de demain !" })
  ]), signature());
}

/* ---------- Voyants lu / non lu ---------- */
const CLES_VOYANTS = { saviez: ["saviez_vous", "saviez_fiches"], citation: ["citation_semaine"], bilan: ["bilan_mensuel"] };
async function stampsRubriques() {
  const toutes = [].concat(...Object.values(CLES_VOYANTS));
  const { data } = await sb.from("infos").select("cle, contenu, maj").in("cle", toutes);
  const res = {};
  for (const [r, cles] of Object.entries(CLES_VOYANTS)) {
    let m = "";
    for (const l of data || []) if (cles.includes(l.cle) && l.contenu && String(l.contenu).trim() && l.maj && String(l.maj) > m) m = String(l.maj);
    res[r] = m;
  }
  try {
    const rp = await sb.from("programmation").select("publie_le, revele_le").order("publie_le", { ascending: false }).limit(60);
    for (const p of rp.data || []) {
      const t1 = String(p.publie_le);
      for (const r of ["citation", "saviez"]) if (t1 > (res[r] || "")) res[r] = t1;
      if (new Date(p.revele_le) <= new Date() && String(p.revele_le) > (res.saviez || "")) res.saviez = String(p.revele_le);
    }
  } catch (e) { /* sans importance */ }
  return res;
}
async function marquerLu(rubrique) {
  try { const s = await stampsRubriques(); if (s[rubrique]) { const v = lire("obs_vus", {}); v[rubrique] = s[rubrique]; ecrire("obs_vus", v); } } catch (e) { /* sans importance */ }
}
async function majVoyants(liste) {
  try {
    const s = await stampsRubriques(); const vus = lire("obs_vus", {});
    for (const x of liste) x.voyant.classList.toggle("cache", !s[x.rubrique] || vus[x.rubrique] === s[x.rubrique]);
  } catch (e) { /* sans importance */ }
}
function boutonRubrique(titre, rubrique, action) {
  const voyant = el("span", { class: "voyant cache", title: "Nouveau contenu" });
  return { rubrique, voyant, bouton: el("button", { class: "btn btn-secondaire btn-rubrique", type: "button", onclick: action }, [titre, voyant]) };
}

/* ---------- Ressources bonus ---------- */
const RESSOURCES_VERSION = "2026-12-14"; // changer cette date fait reapparaitre la pastille rouge "nouveau"
const LIEN_FIFA = "https://learning.fifatrainingcentre.com/login/index.php";
function voyantRessources(voyant) {
  try { const vus = lire("obs_vus", {}); voyant.classList.toggle("cache", vus.ressources === RESSOURCES_VERSION); } catch (e) { /* sans importance */ }
}
function ecranRessources(retour) {
  const vus = lire("obs_vus", {}); vus.ressources = RESSOURCES_VERSION; ecrire("obs_vus", vus);
  racine.replaceChildren(barreTitre("Ressources bonus", retour), el("section", { class: "carte" }, [
    el("h2", { text: "Plateforme de formation en ligne de la FIFA" }),
    el("p", { text: "Un bon coach ne cesse jamais d’apprendre. Ses joueurs et ses joueuses progressent quand il progresse lui-même." }),
    el("p", { text: "Entraîneurs, éducateurs, sélectionneurs : profitez de la plateforme de formation en ligne de la FIFA pour enrichir vos séances, affiner votre regard sur le jeu et faire grandir vos équipes." }),
    el("p", { text: "Connectez-vous ou créez votre compte, puis choisissez les formations qui vous correspondent." }),
    el("a", { class: "btn", href: LIEN_FIFA, target: "_blank", rel: "noopener noreferrer", style: "display:block;text-align:center;text-decoration:none", text: "Accéder à la plateforme de formation FIFA" })
  ]), signature());
}

/* ---------- Qui sommes-nous ? ---------- */
function quiSommesNous() {
  const photo = (f, ini) => { const cadre = el("div", { class: "photo-membre", "data-ini": ini }); const im = el("img", { src: f, alt: "" }); im.onerror = () => im.remove(); cadre.append(im); return cadre; };
  const personne = (nom, lignes, f, ini) => el("div", { class: "equipe-membre" }, [photo(f, ini), el("div", { class: "equipe-texte" }, [el("strong", { text: nom }), ...lignes.map((t) => el("p", { text: t }))])]);
  return el("details", { class: "fiche qui-sommes-nous" }, [
    el("summary", {}, ["Qui sommes-nous ?"]),
    el("div", { class: "fiche-corps" }, [
      personne("⚽ RAUTUREAU Vincent", ["Entraîneur / Formateur professionnel de football","5 années au Bénin (entraîneur de Dadjè FC et Manager général des sélections nationales de catégories d’âges H/F)","🇧🇯 Création, conception et méthodologie de FOOT IN BÉNIN"], "photo-vincent.jpg", "VR"),
      personne("⚽ GERBER Alexandre", ["Préparateur physique athlétique football individuel (joueurs en formation et internationaux, et arbitres de football)","Entraîneur d’athlétisme professionnel et formateur de coachs","3 ans et demi au Bénin (expert sportif du ministère des Sports, entraîneur national sprint-haies d’athlétisme, et collaborations sur différents projets avec Vincent RAUTUREAU)","🇧🇯 Partenaire technique et contributeur à la réalisation et au développement informatique de FOOT IN BÉNIN"], "photo-alexandre.jpg", "AG")
    ])]);
}

/* ---------- Citation de la semaine et bilan mensuel ---------- */
function carteCitation(contenu) {
  const blocs = String(contenu || "").split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const kicker = blocs.find((b) => b.startsWith("## "));
  const autres = blocs.filter((b) => !b.startsWith("## "));
  return el("section", { class: "carte citation" }, [
    el("div", { class: "citation-theme", text: "Des mots pour grandir" }),
    autres[0] ? el("blockquote", { class: "citation-texte", text: autres[0] }) : document.createDocumentFragment(),
    ...autres.slice(1).map((t) => el("p", { class: "citation-auteur", text: t }))]);
}
const ECRAN_CITATION = { cle: "citation_semaine", titre: "Citation de la semaine", rubrique: "citation", rendu: carteCitation, vide: "La citation de la semaine arrive bientôt.",
  edition: "Modifier la citation (ligne « ## » = thème, puis la citation, puis l'auteur, chacun séparé par une ligne vide)" };
const ECRAN_BILAN = { cle: "bilan_mensuel", titre: "Bilan mensuel", rubrique: "bilan", rendu: (t) => el("section", { class: "carte" }, [paragraphes(t)]), vide: "Le bilan du mois arrive bientôt.",
  edition: "Modifier le bilan du mois (titre : ligne commençant par ##)" };
async function ecranInfoSimple(profil, o) {
  const retour = () => (profil ? ecranAccueil(profil) : ecranAuth());
  racine.replaceChildren(barreTitre(o.titre, retour), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const info = await lireInfo(o.cle);
    let prog = null;
    if (o.rubrique === "citation") { const rc = await sb.from("programmation").select("citation, signature").order("publie_le", { ascending: false }).limit(1); if (!rc.error && rc.data && rc.data[0]) prog = rc.data[0]; }
    const plein = prog || (info.contenu && info.contenu.trim());
    const cartes = [prog ? carteCitation(prog.citation + "\n\n" + prog.signature) : plein ? o.rendu(info.contenu.trim()) : el("section", { class: "carte" }, [el("p", { class: "vide", text: o.vide })])];
    if (!prog && plein && info.maj) cartes.push(el("p", { class: "petit", text: "Mis à jour le " + jfr(String(info.maj).slice(0, 10)) + "." }));
    if (profil && profil.role === "staff") cartes.push(editeurInfo(o.cle, { ...info, titre: o.titre }, o.edition, () => ecranInfoSimple(profil, o)));
    racine.replaceChildren(barreTitre(o.titre, retour), ...cartes, signature());
    marquerLu(o.rubrique);
  } catch (err) { racine.replaceChildren(barreTitre(o.titre, retour), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

/* ---------- Connexion ---------- */
function ecranAuth() {
  racine.replaceChildren();
  const form = el("form", { novalidate: "" }, [
    el("label", { for: "ident", text: "Identifiant (nom prénom)" }),
    el("input", { id: "ident", type: "text", autocomplete: "username", autocapitalize: "words", required: "" }),
    el("label", { for: "mdp", text: "Mot de passe" }),
    el("input", { id: "mdp", type: "password", autocomplete: "current-password", required: "" }),
    el("button", { class: "btn", type: "submit", text: "Me connecter" }),
    el("button", { class: "btn btn-secondaire", type: "button", text: "Mot de passe oublié ?", onclick: () => motDePasseOublie(form) })
  ]);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const ident = form.querySelector("#ident").value.trim();
    const mdp = form.querySelector("#mdp").value;
    if (ident.length < 3) return afficherMessage("Entre ton nom et prénom.", "erreur");
    if (mdp.length < 8) return afficherMessage("Le mot de passe contient au moins 8 caractères.", "erreur");
    const bouton = form.querySelector(".btn[type=submit]");
    bouton.disabled = true;
    try {
      const mail = await emailDepuisIdentifiant(ident);
      if (!mail) throw new Error("invalid login");
      const { error } = await sb.auth.signInWithPassword({ email: mail, password: mdp });
      if (error) throw error;
    } catch (err) { afficherMessage(messageErreur(err), "erreur"); bouton.disabled = false; }
  });
  const rubriques = [
    boutonRubrique("Pourquoi cette application ?", null, () => ecranPourquoi(() => ecranAuth())),
    boutonRubrique("Le saviez-vous ?", "saviez", () => ecranSaviez(null)),
    boutonRubrique("Citation de la semaine", "citation", () => ecranInfoSimple(null, ECRAN_CITATION)),
    boutonRubrique("Bilan mensuel", "bilan", () => ecranInfoSimple(null, ECRAN_BILAN)),
    boutonRubrique("Ressources bonus", null, () => ecranRessources(() => ecranAuth()))
  ];
  racine.append(
    el("section", { class: "carte entete-marque" }, [
      el("img", { src: "logo-foot-in-benin.png", alt: "Foot IN Bénin", class: "logo-marque" }),
      el("p", { class: "petit", text: "Outils d’identification des meilleurs joueurs et meilleures joueuses de football des championnats béninois et partage de connaissances." })]),
    quiSommesNous(),
    el("section", { class: "carte rubriques" }, rubriques.map((r) => r.bouton)),
    el("section", { class: "carte bandeau-ident" }, [el("h2", { text: "Observation des matchs · Identification" }), form]),
    signature());
  majVoyants(rubriques.filter((r) => r.rubrique));
  voyantRessources(rubriques[rubriques.length - 1].voyant);
}
async function motDePasseOublie(form) {
  const ident = form.querySelector("#ident").value.trim();
  if (ident.length < 3) return afficherMessage("Entre d'abord ton nom et prénom ci-dessus.", "erreur");
  try {
    const mail = await emailDepuisIdentifiant(ident);
    if (mail) {
      const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
    }
    afficherMessage("Si ce compte existe, un email de réinitialisation vient d'être envoyé.", "succes");
  } catch (err) { afficherMessage(messageErreur(err), "erreur"); }
}

/* ---------- Profil et consentement ---------- */
async function chargerProfil(id) {
  const { data, error } = await sb.from("profiles").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
}
function ecranConsentement(profil) {
  racine.replaceChildren();
  const champNom = el("input", { id: "nomprofil", type: "text", maxlength: "80", value: profil.nom || "", autocomplete: "name" });
  const selFonction = el("select", { id: "fonction" }, [el("option", { value: "", text: "Choisis ta fonction…" })].concat(FONCTIONS.map((f) => el("option", { value: f, text: f }))));
  if (profil.fonction) selFonction.value = profil.fonction;
  const selClub = el("select", { id: "club" }, optionsClubs("Aucun club en particulier"));
  if (profil.club_id) selClub.value = String(profil.club_id);
  const caseOk = el("input", { type: "checkbox", id: "ok" });
  const bouton = el("button", { class: "btn", type: "submit", text: "Continuer", disabled: "" });
  caseOk.addEventListener("change", () => { bouton.disabled = !caseOk.checked; });
  const info = el("div", { class: "texte-long", tabindex: "0" });
  info.innerHTML = [
    "<h3>À quoi sert cet outil</h3>",
    "<p>Après chaque match de championnat, tu peux désigner jusqu'à <strong>5 joueurs</strong> qui t'ont marqué (numéro de maillot et club), en expliquant pourquoi. Ces désignations alimentent une <strong>base de données d'identification</strong> utilisée par le staff du Programme National Élite pour suivre les joueurs et préparer les sélections (Programme National Élite, Sélection nationale U23).</p>",
    "<h3>Ce qui est enregistré</h3>",
    "<p>Ton nom, ta fonction, ton club éventuel, et chacune de tes désignations (match, club, numéro, motifs, justification). Les autres observateurs ne voient <strong>pas</strong> tes désignations ; seul le staff du programme y a accès.</p>",
    "<p>Aucune donnée n'est vendue ni utilisée pour de la publicité. Les données sont hébergées chez un prestataire technique (Supabase) dont les serveurs peuvent se trouver hors du Bénin. Tu peux demander l'accès, la correction ou la suppression de tes données à Alexandre GERBER.</p>",
    "<p class='petit'>Ce texte doit être validé par un professionnel du droit avant le déploiement officiel.</p>"
  ].join("");
  const form = el("form", {}, [
    el("h1", { text: "Avant de commencer" }),
    info,
    el("label", { for: "nomprofil", text: "Nom et prénom" }), champNom,
    el("label", { for: "fonction", text: "Fonction" }), selFonction,
    el("label", { for: "club", text: "Club (si tu es coach ou manager d'un club)" }), selClub,
    el("div", { class: "ligne-case" }, [caseOk, el("label", { for: "ok", text: "J'ai lu et j'accepte que mes désignations soient enregistrées et consultées par le staff du programme." })]),
    bouton
  ]);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const nom = champNom.value.trim();
    if (nom.length < 2) return afficherMessage("Entre ton nom et prénom.", "erreur");
    if (!selFonction.value) return afficherMessage("Choisis ta fonction.", "erreur");
    if (selFonction.value === "Coach de club" && !selClub.value) return afficherMessage("Choisis ton club.", "erreur");
    bouton.disabled = true;
    try {
      const { error } = await sb.from("profiles").update({
        nom, fonction: selFonction.value, club_id: selClub.value ? Number(selClub.value) : null,
        consentement_at: new Date().toISOString(), consentement_version: cfg.VERSION_CONSENTEMENT
      }).eq("id", profil.id);
      if (error) throw error;
      afficherMessage("Merci, ton profil est enregistré.", "succes");
      await demarrer();
    } catch (err) { afficherMessage(messageErreur(err), "erreur"); bouton.disabled = false; }
  });
  racine.append(el("section", { class: "carte" }, [form]), signature());
}

/* ---------- Choix du championnat ---------- */
function ecranChampionnats(profil) {
  racine.replaceChildren();
  const permis = champsAutorises(profil).map((c) => c.cle);
  const tuiles = CHAMPIONNATS.filter((c) => !c.groupe).map((c) => { const autorise = permis.includes(c.cle);
    return el("button", { class: "champ-tuile", type: "button", style: "--c:" + c.couleur + ";position:relative" + (autorise ? "" : ";opacity:.6"), onclick: () => {
      if (!["ligue1", "ligue2", "ligue3", "d4u17", "f1", "f2"].includes(c.cle)) return afficherMessage(c.nom + " : bientôt disponible.", "info");
      if (!autorise) return afficherMessage("Accès non autorisé à ce championnat. Demande l'autorisation au staff.", "erreur");
      CHAMP = c; BASE = null; ecranAccueil(profil); } }, [
      autorise ? "" : el("span", { text: "🔒", style: "position:absolute;top:6px;right:8px;font-size:16px" }),
      el("img", { src: c.visuel === "amazone" ? IMG_AMAZONE : IMG_JAGUAR, alt: "", class: "champ-img" }),
      el("span", { class: "champ-nom", text: c.nom })]); });
  racine.append(el("section", { class: "carte" }, [
    el("h1", { text: "Choisis ton championnat" }),
    el("p", { class: "petit", text: "Bonjour " + (profil.nom || "") + ". Sélectionne le championnat que tu veux observer." }),
    el("div", { class: "champ-grille" }, tuiles),
      el("button", { class: "btn btn-secondaire", type: "button", style: "margin-top:14px;display:flex;align-items:center;justify-content:center;gap:10px", onclick: () => ecranOBSSU(profil) }, [el("img", { src: LOGO_OBSSU, alt: "", style: "height:36px;width:36px;border-radius:50%" }), "Championnats OBSSU"])]), signature());
  window.scrollTo(0, 0);
}

/* ---------- Championnats OBSSU ---------- */
function ecranOBSSU(profil) {
  racine.replaceChildren();
  const permis = champsAutorises(profil).map((c) => c.cle);
  const epreuves = [...new Set(CHAMPIONNATS.filter((c) => c.groupe === "obssu").map((c) => c.epreuve))];
  const blocs = epreuves.map((ep) => el("div", { style: "margin-top:14px" }, [el("h2", { text: ep }), el("div", { class: "champ-grille" },
    CHAMPIONNATS.filter((c) => c.groupe === "obssu" && c.epreuve === ep).map((c) => {
      const autorise = permis.includes(c.cle);
      return el("button", { class: "btn btn-secondaire", type: "button", style: "display:flex;align-items:center;justify-content:center;gap:8px" + (autorise ? "" : ";opacity:.6"), onclick: () => {
        if (!autorise) return afficherMessage("Accès non autorisé à ce championnat. Demande l'autorisation au staff.", "erreur");
        CHAMP = c; BASE = null; ecranAccueil(profil); } }, [el("img", { src: LOGO_OBSSU, alt: "", style: "height:28px;width:28px;border-radius:50%" }), (autorise ? "" : "🔒 ") + c.genre]);
    }))]));
  racine.append(el("section", { class: "carte" }, [
    el("h1", { text: "Championnats OBSSU" }),
    el("p", { class: "petit", text: "Office Béninois du Sport Scolaire et Universitaire. Choisis la compétition, puis Garçons ou Filles." })].concat(blocs, [
    el("button", { class: "btn btn-secondaire", type: "button", style: "margin-top:16px", text: "← Retour aux championnats", onclick: () => ecranChampionnats(profil) })])), signature());
  window.scrollTo(0, 0);
}

/* ---------- Accueil ---------- *//* ---------- Accueil ---------- */
function ecranAccueil(profil) {
  racine.replaceChildren();
  const estStaff = profil.role === "staff";
  const tuile = (titre, sous, action) => el("button", { class: "tuile", type: "button", onclick: action }, [titre, el("small", { text: sous })]);
  racine.append(
    el("section", { class: "carte" }, [
      el("h1", { text: "Bonjour " + (profil.nom || "") }),
      el("button", { class: "btn btn-secondaire", type: "button", text: "Championnat : " + (CHAMP ? CHAMP.nom : "") + " · changer", onclick: () => ecranChampionnats(profil) }),
      el("span", { class: "badge" + (estStaff ? " badge-staff" : ""), text: estStaff ? "Staff du programme" : (profil.fonction || "Observateur") }),
      el("p", { class: "petit", text: estStaff ? " Consulte la base des joueurs identifiés après chaque match." : " Après un match, désigne les joueurs qui t'ont marqué (de 0 à 5 joueurs)." })
    ]),
    el("section", { class: "carte" }, [
      el("h2", { text: "Mes observations" }),
      el("div", { class: "grille" }, [
        tuile("Nouvelle observation", (estStaff || fenetreObs()) ? "jusqu'au lundi 12h00" : "fermée jusqu'à vendredi", async () => { await chargerModeFenetre(); ecranNouvelle(profil); }),
        tuile("Mes désignations", "validées", () => ecranMesObservations(profil))
      ])
    ]),
    el("section", { class: "carte" }, [
      el("h2", { text: CHAMP && CHAMP.cle !== "ligue1" ? "Culture foot" : "Ligue 1 et culture foot" }),
      el("div", { class: "grille" }, [
        (CHAMP && CHAMP.cle !== "ligue1") ? document.createDocumentFragment() : tuile("Ligue 1", "infos de la Ligue nationale de football", () => ecranLigue1(profil)),
        tuile("Bilan mensuel", "mis à jour chaque mois", () => ecranInfoSimple(profil, ECRAN_BILAN))
      ])
    ]),
    estStaff ? el("section", { class: "carte" }, [
      el("h2", { text: "Base d'identification" }),
      el("div", { class: "grille" }, [
        tuile("Joueurs identifiés", "classement et détail", () => ecranBase(profil)),
        tuile("Matchs observés", "par date", () => ecranMatchs(profil)),
        tuile("Observateurs", "comptes et rôles", () => ecranObservateurs(profil)),
        tuile("Ouverture des observations", MODE_FENETRE === "ouvert" ? "forcée : ouvert" : MODE_FENETRE === "ferme" ? "forcée : fermé" : "automatique (week-end)", () => ecranFenetre(profil)),
        tuile("Test programmation", "citation, question et réponse de la semaine", () => ecranTestProg(profil))
      ])
    ]) : null,
    signature()
  );
}

/* ---------- Test programmation hebdomadaire (staff) ---------- */
function dateBenin(iso) { return new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); }
async function ecranTestProg(profil) {
  const retour = () => ecranAccueil(profil);
  racine.replaceChildren(barreTitre("Test programmation", retour), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const rp = await sb.from("programmation").select("semaine, citation, signature, thematique, question, publie_le, revele_le, statut").order("semaine");
    if (rp.error) throw rp.error;
    const rr = await sb.from("programmation_reponses").select("semaine, titre");
    if (rr.error) throw rr.error;
    const rl = await sb.from("lectures_fiches").select("semaine");
    if (rl.error) throw rl.error;
    const dispo = new Map((rr.data || []).map((x) => [x.semaine, x.titre]));
    const ouverts = new Set((rl.data || []).map((x) => x.semaine));
    const cartes = (rp.data || []).map((p) => {
      const zone = el("div", {});
      const pastille = (couleur) => el("span", { style: "display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:8px;vertical-align:middle;background:" + couleur });
      const etat = el("p", {});
      const majEtat = () => {
        const estDispo = dispo.has(p.semaine);
        const estOuvert = ouverts.has(p.semaine);
        const couleur = !estDispo ? "#A4A8AC" : estOuvert ? "#008751" : "#E58A22";
        const texte = !estDispo ? "Réponse disponible " + dateBenin(p.revele_le) + " (heure du Bénin)" : estOuvert ? "Réponse ouverte, consultable à nouveau" : "Réponse disponible, pas encore ouverte";
        etat.replaceChildren(pastille(couleur), texte);
      };
      majEtat();
      const bouton = el("button", { class: "btn", type: "button", text: "Voir la réponse", onclick: async () => {
        bouton.disabled = true;
        const r = await sb.from("programmation_reponses").select("titre, html").eq("semaine", p.semaine).maybeSingle();
        if (r.error || !r.data) { bouton.disabled = false; zone.replaceChildren(el("p", { class: "avertissement", text: "La réponse n'est pas encore disponible." })); return; }
        const cadre = document.createElement("iframe");
        cadre.setAttribute("sandbox", "allow-same-origin");
        cadre.setAttribute("title", "Réponse");
        cadre.style.cssText = "width:100%;border:0;min-height:320px";
        cadre.onload = () => { try { cadre.style.height = cadre.contentDocument.documentElement.scrollHeight + 20 + "px"; } catch (e) { /* hauteur par défaut */ } };
        cadre.srcdoc = r.data.html;
        zone.replaceChildren(cadre);
        bouton.remove();
        if (!ouverts.has(p.semaine)) {
          await sb.from("lectures_fiches").upsert({ semaine: p.semaine }, { onConflict: "user_id,semaine", ignoreDuplicates: true });
          ouverts.add(p.semaine);
          majEtat();
        }
      } });
      return el("section", { class: "carte" }, [
        el("div", { class: "citation-theme", text: "Des mots pour grandir" }),
        el("blockquote", { class: "citation-texte", text: p.citation }),
        el("p", { class: "citation-auteur", text: p.signature }),
        el("h2", { text: "Le saviez-vous ? — " + p.thematique }),
        el("p", { text: p.question }),
        etat,
        dispo.has(p.semaine) ? bouton : document.createDocumentFragment(),
        zone,
        el("p", { class: "petit", text: "Test réservé au staff · statut : " + p.statut + " · publiée " + dateBenin(p.publie_le) })
      ]);
    });
    racine.replaceChildren(barreTitre("Test programmation", retour),
      ...(cartes.length ? cartes : [el("p", { class: "avertissement", text: "Aucune semaine visible pour le moment." })]), signature());
  } catch (err) { racine.replaceChildren(barreTitre("Test programmation", retour), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

/* ---------- Nouvelle observation ---------- */
function ecranNouvelle(profil) {
  racine.replaceChildren();
  if (profil.role !== "staff" && !fenetreObs()) {
    racine.append(barreTitre("Nouvelle observation", () => ecranAccueil(profil)), el("section", { class: "carte" }, [
      el("h2", { text: "🔒 Observations fermées" }),
      el("p", { text: "Les observations se valident du vendredi jusqu'au lundi à midi (12h00), le lendemain du week-end de championnat." }),
      el("p", { class: "petit", text: "L'accès rouvrira à la prochaine journée de championnat (vendredi). Merci de ta patience." })]), signature());
    return;
  }
  const brouillon = lire(CLE_BROUILLON, null);
  const reprise = brouillon && brouillon.uid === profil.id ? brouillon : null;

  const libreEq = equipesLibres();
  const selDom = libreEq ? el("input", { id: "dom", type: "text", maxlength: "60", list: "clubs-sugg", autocomplete: "off", placeholder: CHAMP.cle.startsWith("obssu_univ") ? "Écris le nom de l'université 1" : "Écris le nom de l'équipe 1" }) : el("select", { id: "dom" }, optionsClubs("Choisis l'équipe 1…", (c) => c.actif));
  const selExt = libreEq ? el("input", { id: "ext", type: "text", maxlength: "60", list: "clubs-sugg", autocomplete: "off", placeholder: CHAMP.cle.startsWith("obssu_univ") ? "Écris le nom de l'université 2" : "Écris le nom de l'équipe 2" }) : el("select", { id: "ext" }, optionsClubs("Choisis l'équipe 2…", (c) => c.actif));
  const suggestions = el("datalist", { id: "clubs-sugg" }, libreEq ? CLUBS_CH().map((c) => el("option", { value: c.nom })) : []);
  const nomEq0 = (x) => (libreEq ? String(x).trim() : nomClub(Number(x)));
  const nomEq = (x, f) => (libreEq ? (x === "dom" ? f.dom : f.ext).trim() : nomClub(Number(x)));
  if (reprise) { selDom.value = reprise.dom || ""; selExt.value = reprise.ext || ""; }
  else if (!libreEq && profil.club_id && profil.fonction === "Coach de club") selDom.value = String(profil.club_id);
  const zoneJoueurs = el("div", { id: "joueurs" });
  const boutonAjout = el("button", { class: "btn btn-secondaire", type: "button", text: "+ Ajouter un joueur" });
  const boutonEnvoi = el("button", { class: "btn", type: "submit", text: "Valider mon observation" });

  function equipesDuMatch() {
    if (libreEq) return [["dom", selDom.value.trim()], ["ext", selExt.value.trim()]].filter((x) => x[1]);
    return [selDom.value, selExt.value].filter(Boolean).map((id) => [id, nomClub(Number(id))]);
  }
  function majSelecteursClub() {
    for (const s of zoneJoueurs.querySelectorAll("select.club-joueur")) {
      const actuel = s.value;
      const liste = equipesDuMatch();
      s.replaceChildren(...[el("option", { value: "", text: "Équipe du joueur…" })].concat(liste.map((x) => el("option", { value: x[0], text: x[1] }))));
      s.value = liste.some((x) => x[0] === actuel) ? actuel : "";
    }
  }
  function sauverBrouillon() { ecrire(CLE_BROUILLON, { uid: profil.id, ...lireFormulaire(true) }); }
  function ajouterBloc(init = {}) {
    if (zoneJoueurs.children.length >= MAX_JOUEURS) return afficherMessage("5 joueurs au maximum par match.", "info");
    const bloc = el("div", { class: "bloc-joueur" });
    const titre = el("h3", { text: "Joueur" });
    const retirer = el("button", { class: "btn-suppr", type: "button", text: "Retirer", onclick: () => { bloc.remove(); renumeroter(); sauverBrouillon(); } });
    const selClub = el("select", { class: "club-joueur", "aria-label": "Équipe du joueur" });
    const num = el("input", { class: "num-joueur", type: "number", min: "1", max: "99", inputmode: "numeric", placeholder: joueursLibres() ? "N° (facultatif)" : "N°", "aria-label": "Numéro de maillot", value: init.numero || "" });
    const motifs = el("div", { class: "motifs" }, MOTIFS.map(([k, t]) => {
      const c = el("input", { type: "checkbox", class: "motif", value: k });
      if (init.motifs && init.motifs.includes(k)) c.checked = true;
      return el("label", { class: "ligne-case" }, [c, t]);
    }));
    const just = el("textarea", { class: "just-joueur", maxlength: "500", placeholder: "Pourquoi, et comment ? (ex. : a gagné tous ses duels, deux passes décisives…)" });
    just.value = init.justification || "";
    const etr = el("input", { type: "checkbox", class: "etr-joueur" });
    if (init.etranger) etr.checked = true;
    const poste = el("select", { class: "poste-joueur", "aria-label": "Poste du joueur" }, [el("option", { value: "", text: "Poste du joueur…" })].concat(POSTES_OBS.map(([v, t]) => el("option", { value: v, text: t }))));
    if (init.poste) poste.value = init.poste;
    const apercu = el("div", { class: "petit apercu-joueur" });
    const manuel = joueursLibres();
    const dj = CHAMP && CHAMP.visuel === "amazone" ? "de la joueuse" : "du joueur";
    const nomS = el("input", { class: "nom-saisi", type: "text", maxlength: "80", placeholder: "Nom " + dj, "aria-label": "Nom " + dj, value: init.nom || "" });
    const prenomS = el("input", { class: "prenom-saisi", type: "text", maxlength: "80", placeholder: "Prénom " + dj, "aria-label": "Prénom " + dj, value: init.prenom || "" });
    const naissS = el("input", { class: "naiss-saisie", type: "date", "aria-label": "Date de naissance " + dj, value: init.naiss || "" });
    let jeton = 0;
    async function majApercu() {
      const n = Number(num.value), c = Number(selClub.value);
      apercu.textContent = "";
      if (manuel || !c || !Number.isInteger(n) || n < 1 || n > 99) return;
      const mon = ++jeton;
      const { data } = await sb.rpc("apercu_joueur", { p_club: c, p_numero: n });
      if (mon !== jeton) return;
      const j = data && data[0];
      if (j) { apercu.textContent = "→ " + j.nom + " " + j.prenom + (j.etranger ? " (" + (j.nationalite || "étranger") + ")" : ""); if (j.etranger) etr.checked = true; }
      else apercu.textContent = fem("Joueur non trouvé dans la liste des effectifs : vérifie le numéro et l'équipe.");
    }
    num.addEventListener("input", majApercu); selClub.addEventListener("change", majApercu);
    bloc.append(el("div", { class: "ligne-haut" }, [titre, retirer]),
      el("div", { class: "ligne-2" }, [el("div", {}, [el("label", { text: "Équipe" }), selClub]), el("div", {}, [el("label", { text: "Numéro du maillot" }), num])]),
      apercu,
      ...(manuel ? [el("label", { text: "Nom " + dj }), nomS, el("label", { text: "Prénom " + dj }), prenomS, el("label", { text: "Date de naissance (si tu la connais)" }), naissS] : []),
      el("label", { text: "Poste du joueur" }), poste,
      el("label", { class: "ligne-case" }, [etr, "Joueur étranger"]),
      el("label", { text: "Pourquoi ce joueur ?" }), motifs, just);
    zoneJoueurs.append(bloc);
    majSelecteursClub();
    if (init.club) selClub.value = init.club;
    renumeroter();
    majApercu();
  }
  function renumeroter() {
    [...zoneJoueurs.children].forEach((b, i) => { b.querySelector("h3").textContent = fem("Joueur " + (i + 1)); });
    boutonAjout.classList.toggle("cache", zoneJoueurs.children.length >= MAX_JOUEURS);
  }
  function lireFormulaire(brut) {
    return {
      dom: selDom.value, ext: selExt.value,
      joueurs: [...zoneJoueurs.children].map((b) => ({
        nom: (b.querySelector(".nom-saisi") || {}).value || "", prenom: (b.querySelector(".prenom-saisi") || {}).value || "", naiss: (b.querySelector(".naiss-saisie") || {}).value || "", club: b.querySelector(".club-joueur").value, numero: b.querySelector(".num-joueur").value, poste: b.querySelector(".poste-joueur").value,
        etranger: b.querySelector(".etr-joueur").checked, motifs: [...b.querySelectorAll(".motif:checked")].map((c) => c.value), justification: b.querySelector(".just-joueur").value.trim()
      }))
    };
  }
  selDom.addEventListener("change", majSelecteursClub); selDom.addEventListener("input", majSelecteursClub);
  selExt.addEventListener("change", majSelecteursClub); selExt.addEventListener("input", majSelecteursClub);
  boutonAjout.addEventListener("click", () => { ajouterBloc(); sauverBrouillon(); });

  const form = el("form", { novalidate: "" }, [
    el("label", { for: "dom", text: "Équipe 1 (à domicile)" }), selDom,
    el("label", { for: "ext", text: "Équipe 2 (à l'extérieur)" }), selExt, suggestions,
    el("h2", { text: "Joueurs déterminants (de 0 à 5)" }),
    el("div", { class: "avertissement" }, [
      el("div", {}, [el("strong", { text: "⚠️ CONSEIL IMPORTANT :" })]),
      el("div", {}, [el("strong", { class: "conseil-fort", text: "1 seul enregistrement par match" })]),
      el("p", { class: "petit", text: "Tu ne peux enregistrer ton observation qu'une seule fois. Prends le temps de réfléchir avant de valider." }),
      el("p", { class: "petit", text: "🕛 Tu peux valider tes observations jusqu'au lundi à midi (12h00), le lendemain du week-end de championnat. Ensuite, l'accès est bloqué jusqu'à la prochaine journée." }),
      el("details", {}, [el("summary", { text: "Lire le conseil complet" }),
        el("p", { class: "petit", text: "Nous te conseillons :" }),
        el("ul", { class: "petit" }, [
          el("li", { text: "de ne pas te précipiter ;" }),
          el("li", { text: "de bien réfléchir et d'analyser le match au calme et avec du recul ;" }),
          el("li", { text: "de te remémorer la rencontre observée afin d'en extraire les joueurs les plus influents et performants sur ce match (poste, qualités…)." })]),
        el("p", { class: "petit", text: "Merci d'avance pour ta participation. Le Bénin 🇧🇯 compte sur toi." })])]),
    el("p", { class: "petit", text: "De 0 à 5 joueurs. Ce n'est pas une obligation : si tu n'as vu aucun joueur alors valide (0) joueur ; si tu n'as vu qu'un ou deux bons joueurs n'en désigne que un ou deux. Une fois validées, tes désignations ne peuvent plus être modifiées ni supprimées." }),
    zoneJoueurs, boutonAjout, boutonEnvoi
  ]);
  form.addEventListener("input", sauverBrouillon);
  form.addEventListener("change", sauverBrouillon);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = lireFormulaire();
    if (!f.dom || !f.ext) return afficherMessage("Choisis les deux équipes du match.", "erreur");
    if (f.dom.trim().toLowerCase() === f.ext.trim().toLowerCase()) return afficherMessage("Les deux équipes doivent être différentes.", "erreur");
    const vus = new Set();
    for (let i = 0; i < f.joueurs.length; i++) {
      const j = f.joueurs[i];
      if (!j.club) return afficherMessage("Joueur " + (i + 1) + " : choisis son équipe.", "erreur");
      const n = Number(j.numero);
      const sansNum = joueursLibres() && !String(j.numero).trim();
      if (!sansNum && (!Number.isInteger(n) || n < 1 || n > 99)) return afficherMessage("Joueur " + (i + 1) + " : entre un numéro de maillot entre 1 et 99.", "erreur");
      if (joueursLibres() && (!j.nom.trim() || !j.prenom.trim())) return afficherMessage((CHAMP.visuel === "amazone" ? "Joueuse " : "Joueur ") + (i + 1) + " : écris son nom et son prénom.", "erreur");
      if (!j.poste) return afficherMessage("Joueur " + (i + 1) + " : choisis son poste.", "erreur");
      if (!j.motifs.length) return afficherMessage("Joueur " + (i + 1) + " : coche au moins une raison.", "erreur");
      const cle = j.club + "-" + (n || (j.nom + "|" + j.prenom).trim().toLowerCase());
      if (vus.has(cle)) return afficherMessage("Ce joueur (" + (n ? "n°" + n : (j.nom + " " + j.prenom).trim()) + ") de " + nomEq(j.club, f) + " est indiqué deux fois.", "erreur");
      vus.add(cle);
    }
    await chargerModeFenetre();
    if (profil.role !== "staff" && !fenetreObs()) return afficherMessage(messageErreur(new Error("Observations fermées")), "erreur");
    if (!confirm((f.joueurs.length ? "Valider " + f.joueurs.length + " joueur(s)" : "Valider ce match SANS aucun joueur désigné (0 joueur)") + " pour " + nomEq0(f.dom) + " – " + nomEq0(f.ext) + " ?\n\nAprès validation, tu ne pourras plus modifier ni supprimer ces désignations.")) return;
    boutonEnvoi.disabled = true;
    try {
      let dom, ext;
      if (libreEq) {
        const r1 = await sb.rpc("creer_club_saisi", { p_nom: f.dom, p_competition: CHAMP.competition });
        if (r1.error) throw r1.error;
        const r2 = await sb.rpc("creer_club_saisi", { p_nom: f.ext, p_competition: CHAMP.competition });
        if (r2.error) throw r2.error;
        dom = r1.data; ext = r2.data;
        if (dom === ext) throw Object.assign(new Error("Les deux équipes doivent être différentes."), { clair: true });
        await chargerClubs();
      } else { dom = Number(f.dom); ext = Number(f.ext); }
      const clubDe = (j) => (libreEq ? (j.club === "dom" ? dom : ext) : Number(j.club));
      let { data: trouves, error: e1 } = await sb.from("matchs").select("id").eq("club_domicile_id", dom).eq("club_exterieur_id", ext);
      if (e1) throw e1;
      let match = (trouves || [])[0];
      if (!match) {
        const { data, error } = await sb.from("matchs").insert({ club_domicile_id: dom, club_exterieur_id: ext, cree_par: profil.id }).select("id").single();
        if (error) throw error;
        match = data;
      }
      let zeroExiste = false;
      { const rz = await sb.from("observations_zero").select("id").eq("match_id", match.id).eq("observateur_id", profil.id);
        if (rz.error && !String(rz.error.message || "").toLowerCase().includes("observations_zero")) throw rz.error;
        zeroExiste = !rz.error && (rz.data || []).length > 0; }
      if (zeroExiste) throw Object.assign(new Error("Tu as déjà validé ce match sans joueur désigné."), { clair: true });
      const { data: deja, error: e3 } = await sb.from("identifications").select("id").eq("match_id", match.id).eq("observateur_id", profil.id);
      if (e3) throw e3;
      if (!f.joueurs.length) {
        if ((deja || []).length) throw Object.assign(new Error("Tu as déjà désigné des joueurs pour ce match."), { clair: true });
        const { error: ez } = await sb.from("observations_zero").insert({ match_id: match.id, observateur_id: profil.id });
        if (ez) throw ez;
        effacer(CLE_BROUILLON);
        afficherMessage("Observation enregistrée : aucun joueur désigné. Merci !", "succes");
        return ecranAccueil(profil);
      }
      if ((deja || []).length + f.joueurs.length > MAX_JOUEURS)
        throw new Error("Maximum 5 joueurs par match : tu en as déjà " + (deja || []).length + " pour ce match.");
      const lignes = f.joueurs.map((j) => ({ match_id: match.id, observateur_id: profil.id, club_id: clubDe(j), numero: Number(j.numero), etranger: !!j.etranger, poste: j.poste, motifs: j.motifs, justification: j.justification || null, ...(joueursLibres() ? { nom_saisi: j.nom.trim(), prenom_saisi: j.prenom.trim(), naissance_saisie: j.naiss || null } : {}) }));
      const { error } = await sb.from("identifications").insert(lignes);
      if (error) throw error;
      effacer(CLE_BROUILLON);
      afficherMessage(lignes.length + " joueur(s) enregistré(s). Merci !", "succes");
      ecranAccueil(profil);
    } catch (err) {
      afficherMessage(err.clair || String(err.message || "").startsWith("Maximum 5 joueurs par match : tu en as") ? err.message : messageErreur(err), "erreur");
      boutonEnvoi.disabled = false;
    }
  });

  racine.append(barreTitre("Nouvelle observation", () => ecranAccueil(profil)), el("section", { class: "carte" }, [form]));
  if (reprise && reprise.joueurs && reprise.joueurs.length) {
    afficherMessage("Ton brouillon non envoyé a été restauré.", "info");
    reprise.joueurs.forEach((j) => ajouterBloc(j));
  }
}

/* ---------- Mes désignations ---------- */
async function ecranMesObservations(profil) {
  racine.replaceChildren(barreTitre("Mes désignations", () => ecranAccueil(profil)), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const lignes = await toutLire(() => sb.from("identifications")
      .select("id, numero, nom_saisi, prenom_saisi, poste, motifs, justification, etranger, club_id, match_id, created_at, matchs(date, club_domicile_id, club_exterieur_id)")
      .eq("observateur_id", profil.id).order("created_at", { ascending: false }));
    let zeros = [];
    try { const rz = await sb.from("observations_zero").select("id, match_id, created_at, matchs(date, club_domicile_id, club_exterieur_id)").eq("observateur_id", profil.id).order("created_at", { ascending: false }); zeros = rz.data || []; } catch (e) { zeros = []; }
    const carte = el("section", { class: "carte" });
    if (!lignes.length && !zeros.length) carte.append(el("p", { class: "vide", text: "Aucune désignation pour l'instant." }));
    else carte.append(el("p", { class: "petit", text: "Désignations validées : elles ne peuvent plus être modifiées." }));
    const parMatch = new Map();
    for (const l of lignes) { if (!parMatch.has(l.match_id)) parMatch.set(l.match_id, []); parMatch.get(l.match_id).push(l); }
    const matchs = [...parMatch.values()].sort((a, b) => (b[0].created_at > a[0].created_at ? 1 : -1));
    for (const g of matchs) {
      const m = g[0].matchs;
      const bloc = el("div", { class: "obs-ligne" }, [el("strong", { text: libelleMatch(m) })]);
      for (const l of g) {
        bloc.append(el("div", { class: "ligne-haut" }, [
          el("div", {}, [el("span", { class: "numero", text: l.numero ? String(l.numero) : "–" }), (l.nom_saisi ? l.nom_saisi + " " + (l.prenom_saisi || "") + " · " : "") + nomClub(l.club_id) + (l.poste ? " · " + (POSTE_LIB[l.poste] || l.poste) : "") + (l.etranger ? " · étranger" : ""), el("br"),
            ...l.motifs.map((k) => el("span", { class: "puce", text: MOTIFS_COURT[k] || k })),
            l.justification ? el("div", { class: "petit", text: l.justification }) : ""])
        ]));
      }
      carte.append(bloc);
    }
    for (const z of zeros) if (z.matchs) carte.append(el("div", { class: "obs-ligne" }, [el("strong", { text: libelleMatch(z.matchs) }), el("div", { class: "petit", text: "Aucun joueur désigné (0 joueur)." })]));
    racine.replaceChildren(barreTitre("Mes désignations", () => ecranAccueil(profil)), carte);
  } catch (err) { racine.replaceChildren(barreTitre("Mes désignations", () => ecranAccueil(profil)), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

/* ---------- Staff : base des joueurs identifiés ---------- */
let BASE = null; // cache des lignes de la base pendant la session
async function chargerBase() {
  let [lignes, refs] = await Promise.all([
    toutLire(() => sb.from("identifications")
      .select("id, numero, poste, motifs, justification, club_id, observateur_id, match_id, created_at, etranger, nom_saisi, prenom_saisi, naissance_saisie, matchs(date, club_domicile_id, club_exterieur_id), profiles(nom, fonction)")
      .order("created_at", { ascending: false })),
    toutLire(() => sb.from("joueurs_ref").select("id, club_id, numero, nom, prenom, poste, date_naissance, nationalite, etranger, notes").order("id"))
  ]);
  if (CHAMP) {
    const cle = (id) => { const c = CLUBS.find((x) => x.id === id); return c ? champDeClub(c) : "ligue1"; };
    lignes = lignes.filter((l) => cle(l.matchs ? l.matchs.club_domicile_id : l.club_id) === CHAMP.cle);
    refs = refs.filter((r) => cle(r.club_id) === CHAMP.cle);
  }
  BASE = { lignes, refs };
  return BASE;
}
function posteDe(lignes, ref) {
  const n = {};
  for (const l of lignes) if (l.poste) n[l.poste] = (n[l.poste] || 0) + 1;
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : (ref && ref.poste) || "";
}
function nomJoueur(ref) { return ref ? (ref.nom + " " + (ref.prenom || "")).trim() : ""; }
function normNom(l) { return ((l.nom_saisi || "").trim() + "|" + (l.prenom_saisi || "").trim()).toLowerCase(); }
function refDe(club, numero, nk) {
  const r = numero > 0 ? BASE.refs.find((x) => x.club_id === club && x.numero === numero) : null;
  if (r) return r;
  const meme = (x) => x.club_id === club && x.numero === numero && x.nom_saisi && (numero > 0 || normNom(x) === nk);
  const l = BASE.lignes.find(meme);
  if (!l) return undefined;
  const n = BASE.lignes.find((x) => meme(x) && x.naissance_saisie);
  return { club_id: club, numero, nom: l.nom_saisi, prenom: l.prenom_saisi || "", date_naissance: n ? n.naissance_saisie : null, poste: null, nationalite: null, etranger: false, notes: "" };
}

async function ecranBase(profil) {
  racine.replaceChildren(barreTitre("Joueurs identifiés", () => ecranAccueil(profil)), el("p", { class: "chargement", text: "Chargement…" }));
  try { await chargerBase(); } catch (err) { return racine.replaceChildren(barreTitre("Joueurs identifiés", () => ecranAccueil(profil)), el("p", { class: "avertissement", text: messageErreur(err) })); }

  const selPeriode = el("select", {}, [["tout", "Toute la saison"], ["30", "30 derniers jours"], ["90", "90 derniers jours"]].map(([v, t]) => el("option", { value: v, text: t })));
  const selClub = el("select", {}, optionsClubs("Tous les clubs"));
  const selFonction = el("select", {}, [el("option", { value: "", text: "Toutes les fonctions" })].concat(FONCTIONS.map((f) => el("option", { value: f, text: f }))));
  const champRecherche = el("input", { type: "search", placeholder: "Nom ou numéro…" });
  const selPoste = el("select", {}, [el("option", { value: "", text: "Tous les postes" })].concat(POSTES_OBS.map(([v, t]) => el("option", { value: v, text: t }))));
  const naissDe = el("input", { type: "date", "aria-label": "Né à partir du" });
  const naissA = el("input", { type: "date", "aria-label": "Né jusqu'au" });
  const zoneListe = el("div");
  const resume = el("p", { class: "petit" });

  function afficher() {
    const limite = selPeriode.value === "tout" ? "" : dateLocale(new Date(Date.now() - Number(selPeriode.value) * 86400000));
    const q = champRecherche.value.trim().toLowerCase();
    const groupes = new Map();
    for (const l of BASE.lignes) {
      if (limite && l.created_at.slice(0, 10) < limite) continue;
      if (selClub.value && String(l.club_id) !== selClub.value) continue;
      if (selFonction.value && (!l.profiles || l.profiles.fonction !== selFonction.value)) continue;
      const nk = l.numero === 0 ? normNom(l) : "";
      const cle = l.club_id + "-" + l.numero + (nk ? "-" + nk : "");
      if (!groupes.has(cle)) groupes.set(cle, { club: l.club_id, numero: l.numero, nk, lignes: [] });
      groupes.get(cle).lignes.push(l);
    }
    let liste = [...groupes.values()].map((g) => ({
      ...g, ref: refDe(g.club, g.numero, g.nk), poste: posteDe(g.lignes, refDe(g.club, g.numero, g.nk)), votes: g.lignes.length,
      obs: new Set(g.lignes.map((x) => x.observateur_id)).size, matchs: new Set(g.lignes.map((x) => x.match_id)).size,
      derniere: g.lignes.reduce((m, x) => (x.created_at.slice(0, 10) > m ? x.created_at.slice(0, 10) : m), "")
    }));
    if (q) liste = liste.filter((g) => String(g.numero) === q || (g.ref && nomJoueur(g.ref).toLowerCase().includes(q)) || nomClub(g.club).toLowerCase().includes(q));
    if (selPoste.value) liste = liste.filter((g) => g.poste && (g.poste === selPoste.value || (!POSTE_LIB[g.poste.toLowerCase()] && false) || (["GB", "DEF", "MIL", "ATT"].includes(g.poste) && POSTE_GROUPE[g.poste] === POSTE_GROUPE[selPoste.value])));
    if (naissDe.value || naissA.value) liste = liste.filter((g) => { const d = g.ref && g.ref.date_naissance; return d && (!naissDe.value || d >= naissDe.value) && (!naissA.value || d <= naissA.value); });
    liste.sort((a, b) => b.obs - a.obs || b.votes - a.votes || (b.derniere > a.derniere ? 1 : -1));
    resume.textContent = fem(liste.length + " joueur(s) identifié(s) · " + liste.reduce((s, g) => s + g.votes, 0) + " désignation(s)");
    zoneListe.replaceChildren(...(liste.length ? liste.map((g) => el("button", { class: "ligne-athlete", type: "button", onclick: () => ecranJoueur(profil, g.club, g.numero, g.nk) }, [
      el("div", { class: "ligne-haut" }, [
        el("div", {}, [el("span", { class: "numero", text: g.numero ? String(g.numero) : "–" }), el("strong", { text: g.ref ? nomJoueur(g.ref) : "Joueur hors liste" }),
          el("div", { class: "petit", text: nomClub(g.club) + (g.numero ? " · dossard " + g.numero : " · sans dossard") + (g.poste ? " · " + (POSTE_LIB[g.poste] || g.poste) : "") + (g.ref && g.ref.date_naissance ? " · né le " + jfr(g.ref.date_naissance) : "") + (g.ref && g.ref.etranger ? " · étranger" + (g.ref.nationalite ? " (" + g.ref.nationalite + ")" : "") : (!g.ref && g.lignes.some((x) => x.etranger) ? " · étranger" : "")) })]),
        el("span", { class: "pastille-niv niv-vert", text: g.votes + (g.votes > 1 ? " votes" : " vote") })]),
      el("div", { class: "petit", text: g.obs + " observateur(s) · " + g.matchs + " match(s) · dernier : " + jfr(g.derniere) })
    ])) : [el("p", { class: "vide", text: "Aucun joueur pour ces filtres." })]));
  }
  [selPeriode, selClub, selFonction, selPoste, naissDe, naissA].forEach((s) => s.addEventListener("change", afficher));
  champRecherche.addEventListener("input", afficher);

  const exporter = el("button", { class: "btn btn-secondaire", type: "button", text: "Exporter en CSV (Excel)", onclick: exporterCsv });
  racine.replaceChildren(barreTitre("Joueurs identifiés", () => ecranAccueil(profil)), el("section", { class: "carte" }, [
    el("div", { class: "filtres" }, [
      el("div", {}, [el("label", { text: "Période" }), selPeriode]), el("div", {}, [el("label", { text: "Club" }), selClub]),
      el("div", {}, [el("label", { text: "Fonction de l'observateur" }), selFonction]), el("div", {}, [el("label", { text: "Poste" }), selPoste]),
      el("div", {}, [el("label", { text: "Né à partir du" }), naissDe]), el("div", {}, [el("label", { text: "Né jusqu'au" }), naissA]),
      el("div", {}, [el("label", { text: "Recherche" }), champRecherche])]),
    resume, zoneListe, exporter]));
  afficher();
}

function exporterCsv() {
  const cell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const entete = ["Date d'enregistrement", "Équipe 1 (domicile)", "Équipe 2 (extérieur)", "Club du joueur", "Dossard", "Nom", "Prénom", "Poste", "Date de naissance", "Étranger", "Nationalité", "Raisons", "Justification", "Observateur", "Fonction"];
  const lignes = BASE.lignes.map((l) => {
    const r = refDe(l.club_id, l.numero, l.numero === 0 ? normNom(l) : "");
    return [jfr(l.created_at.slice(0, 10)), nomClub(l.matchs.club_domicile_id), nomClub(l.matchs.club_exterieur_id), nomClub(l.club_id), l.numero || "",
      r ? r.nom : "", r ? r.prenom || "" : "", l.poste ? (POSTE_LIB[l.poste] || l.poste) : (r && r.poste ? POSTE_LIB[r.poste] || r.poste : ""), r && r.date_naissance ? jfr(r.date_naissance) : "", (r && r.etranger) || l.etranger ? "oui" : "non", r && r.nationalite ? r.nationalite : "", l.motifs.map((k) => MOTIFS_COURT[k] || k).join(" + "), l.justification || "",
      l.profiles ? l.profiles.nom : "", l.profiles ? l.profiles.fonction || "" : ""].map(cell).join(";");
  });
  const blob = new Blob(["﻿" + [entete.map(cell).join(";")].concat(lignes).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = el("a", { href: URL.createObjectURL(blob), download: "joueurs_identifies_" + dateLocale() + ".csv" });
  document.body.append(a); a.click(); a.remove();
  afficherMessage("Export prêt : " + lignes.length + " ligne(s).", "succes");
}

async function ecranJoueur(profil, club, numero, nk) {
  const lignes = BASE.lignes.filter((l) => l.club_id === club && l.numero === numero && (numero > 0 || normNom(l) === nk));
  const ref = refDe(club, numero, nk);
  const champNom = el("input", { id: "ref-nom", type: "text", maxlength: "80", value: ref ? ref.nom : "" });
  const champPrenom = el("input", { id: "ref-prenom", type: "text", maxlength: "80", value: ref ? ref.prenom || "" : "" });
  const champNat = el("input", { id: "ref-nat", type: "text", maxlength: "40", placeholder: "vide si béninois", value: ref && ref.nationalite ? ref.nationalite : "" });
  const selPoste = el("select", { id: "ref-poste" }, POSTES.map(([v, t]) => el("option", { value: v, text: t })));
  selPoste.value = ref && ref.poste ? ref.poste : "";
  const champNaiss = el("input", { id: "ref-naiss", type: "date", value: ref && ref.date_naissance ? ref.date_naissance : "" });
  const champNotes = el("textarea", { id: "ref-notes", maxlength: "500", placeholder: "Notes du staff (facultatif)" });
  champNotes.value = ref && ref.notes ? ref.notes : "";
  const enreg = el("button", { class: "btn", type: "submit", text: "Enregistrer la fiche" });
  const form = el("form", {}, [
    el("label", { for: "ref-nom", text: "Nom" }), champNom,
    el("label", { for: "ref-prenom", text: "Prénom" }), champPrenom,
    el("label", { for: "ref-nat", text: "Nationalité étrangère" }), champNat,
    el("label", { for: "ref-poste", text: "Poste" }), selPoste,
    el("label", { for: "ref-naiss", text: "Date de naissance" }), champNaiss,
    el("label", { for: "ref-notes", text: "Notes" }), champNotes, enreg]);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    enreg.disabled = true;
    try {
      const { error } = await sb.from("joueurs_ref").upsert({ club_id: club, numero, nom: champNom.value.trim(), prenom: champPrenom.value.trim(), nationalite: champNat.value.trim() || null, etranger: !!champNat.value.trim(), poste: selPoste.value || null, date_naissance: champNaiss.value || null, notes: champNotes.value.trim() || null }, { onConflict: "club_id,numero" });
      if (error) throw error;
      await chargerBase();
      afficherMessage("Fiche enregistrée.", "succes");
      ecranJoueur(profil, club, numero);
    } catch (err) { afficherMessage(messageErreur(err), "erreur"); enreg.disabled = false; }
  });
  const detail = lignes.slice().sort((a, b) => (b.created_at > a.created_at ? 1 : -1)).map((l) => el("div", { class: "obs-ligne" }, [
    el("strong", { text: jfr(l.created_at.slice(0, 10)) + " · " + libelleMatch(l.matchs) }),
    el("div", { class: "petit", text: (l.profiles ? l.profiles.nom : "Observateur") + (l.profiles && l.profiles.fonction ? " (" + l.profiles.fonction + ")" : "") }),
    el("div", {}, l.motifs.map((k) => el("span", { class: "puce", text: MOTIFS_COURT[k] || k }))),
    l.justification ? el("div", { text: l.justification }) : ""]));
  racine.replaceChildren(barreTitre((numero ? "N°" + numero : (ref ? nomJoueur(ref) : "Joueuse")) + " · " + nomClub(club), () => ecranBase(profil)),
    el("section", { class: "carte" }, [el("h2", { text: "Fiche du joueur" }), numero === 0 ? el("p", { text: (ref ? nomJoueur(ref) : "") + (ref && ref.date_naissance ? " · née le " + jfr(ref.date_naissance) : "") + " — joueuse saisie à la main, sans dossard : son nom et sa date de naissance viennent des observations." }) : form]),
    el("section", { class: "carte" }, [el("h2", { text: lignes.length + " désignation(s)" })].concat(detail)));
}

/* ---------- Staff : matchs, observateurs, clubs ---------- */
async function ecranMatchs(profil) {
  racine.replaceChildren(barreTitre("Matchs observés", () => ecranAccueil(profil)), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    await chargerBase();
    const par = new Map();
    for (const l of BASE.lignes) {
      if (!par.has(l.match_id)) par.set(l.match_id, { m: l.matchs, n: 0, obs: new Set() });
      const g = par.get(l.match_id); g.n++; g.obs.add(l.observateur_id);
    }
    const liste = [...par.values()].sort((a, b) => (b.m.date > a.m.date ? 1 : -1));
    racine.replaceChildren(barreTitre("Matchs observés", () => ecranAccueil(profil)), el("section", { class: "carte" },
      liste.length ? liste.map((g) => el("div", { class: "obs-ligne" }, [el("strong", { text: libelleMatch(g.m) }),
        el("div", { class: "petit", text: g.obs.size + " observateur(s) · " + g.n + " désignation(s)" })]))
        : [el("p", { class: "vide", text: "Aucun match observé pour l'instant." })]));
  } catch (err) { racine.replaceChildren(barreTitre("Matchs observés", () => ecranAccueil(profil)), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

async function ecranObservateurs(profil) {
  racine.replaceChildren(barreTitre("Observateurs", () => ecranAccueil(profil)), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const [pf, ids] = await Promise.all([
      toutLire(() => sb.from("profiles").select("*").order("nom")),
      toutLire(() => sb.from("identifications").select("id, observateur_id").order("id"))]);
    const compte = new Map(); for (const i of ids) compte.set(i.observateur_id, (compte.get(i.observateur_id) || 0) + 1);
    const carte = el("section", { class: "carte" }, [el("p", { class: "petit", text: "Les comptes se créent dans Supabase (Authentication → Users → Add user). Un nouvel utilisateur renseigne son nom et sa fonction à sa première connexion." })]);
    for (const p of pf) {
      const estMoi = p.id === profil.id;
      carte.append(el("div", { class: "obs-ligne" }, [el("div", { class: "ligne-haut" }, [
        el("div", {}, [el("strong", { text: p.nom || "(profil à compléter)" }), el("div", { class: "petit", text: [p.fonction, p.club_id ? nomClub(p.club_id) : "", (compte.get(p.id) || 0) + " désignation(s)"].filter(Boolean).join(" · ") })]),
        el("div", {}, [el("span", { class: "badge" + (p.role === "staff" ? " badge-staff" : ""), text: p.role === "staff" ? "Staff" : "Observateur" }),
          estMoi ? "" : el("button", { class: "btn btn-secondaire", type: "button", text: p.role === "staff" ? "Retirer staff" : "Passer staff", onclick: async () => {
            if (!confirm((p.role === "staff" ? "Retirer l'accès staff à " : "Donner l'accès à la base d'identification à ") + (p.nom || "ce compte") + " ?")) return;
            const { error } = await sb.from("profiles").update({ role: p.role === "staff" ? "observateur" : "staff" }).eq("id", p.id);
            if (error) return afficherMessage(messageErreur(error), "erreur");
            afficherMessage("Rôle modifié.", "succes"); ecranObservateurs(profil);
          } })])])]));
      if (p.role === "staff") { carte.lastChild.append(el("p", { class: "petit", text: "Accès à tous les championnats." })); continue; }
      const permis = Array.isArray(p.championnats) && p.championnats.length ? p.championnats : ["ligue1"];
      const cases = CHAMPIONNATS.map((c) => { const i = el("input", { type: "checkbox", value: c.cle }); i.checked = permis.includes(c.cle);
        return el("label", { class: "petit", style: "display:inline-flex;align-items:center;gap:4px;margin:4px 12px 4px 0" }, [i, c.nom]); });
      carte.lastChild.append(el("div", {}, [el("div", { class: "petit", text: "Championnats autorisés :" }), el("div", {}, cases),
        el("button", { class: "btn btn-secondaire", type: "button", text: "Enregistrer les accès", onclick: async () => {
          const cles = cases.map((l) => l.firstChild).filter((i) => i.checked).map((i) => i.value);
          if (!cles.length) return afficherMessage("Coche au moins un championnat.", "erreur");
          const { error } = await sb.from("profiles").update({ championnats: cles }).eq("id", p.id);
          if (error) return afficherMessage(/championnats/.test(error.message || "") ? "Colonne manquante : exécute d'abord le script SQL des accès." : messageErreur(error), "erreur");
          afficherMessage("Accès enregistrés.", "succes"); ecranObservateurs(profil);
        } })]));
    }
    racine.replaceChildren(barreTitre("Observateurs", () => ecranAccueil(profil)), carte);
  } catch (err) { racine.replaceChildren(barreTitre("Observateurs", () => ecranAccueil(profil)), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

async function ecranClubs(profil) {
  racine.replaceChildren(barreTitre("Clubs", () => ecranAccueil(profil)), el("p", { class: "chargement", text: "Chargement…" }));
  try { await chargerClubs(); } catch (err) { return racine.replaceChildren(barreTitre("Clubs", () => ecranAccueil(profil)), el("p", { class: "avertissement", text: messageErreur(err) })); }
  const champNom = el("input", { id: "club-nom", type: "text", maxlength: "60", placeholder: "Nom du club" });
  const champComp = el("input", { id: "club-comp", type: "text", maxlength: "60", value: CHAMP ? CHAMP.competition : "Celtiis Ligue 1", disabled: "" });
  const formAjout = el("form", {}, [el("h2", { text: "Ajouter un club" }), el("label", { for: "club-nom", text: "Nom" }), champNom, el("label", { for: "club-comp", text: "Compétition" }), champComp,
    el("button", { class: "btn", type: "submit", text: "Ajouter" })]);
  formAjout.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (champNom.value.trim().length < 2) return afficherMessage("Entre le nom du club.", "erreur");
    const { error } = await sb.from("clubs").insert({ nom: champNom.value.trim(), competition: champComp.value.trim() || "Celtiis Ligue 1" });
    if (error) return afficherMessage(String(error.message).includes("duplicate") ? "Ce club existe déjà." : messageErreur(error), "erreur");
    afficherMessage("Club ajouté.", "succes"); ecranClubs(profil);
  });
  const carte = el("section", { class: "carte" }, [el("h2", { text: CLUBS_CH().length + " club(s) · " + (CHAMP ? CHAMP.nom : "tous") })].concat(CLUBS_CH().map((c) => el("div", { class: "obs-ligne" }, [el("div", { class: "ligne-haut" }, [
    el("div", {}, [el("strong", { text: c.nom }), el("div", { class: "petit", text: c.competition + (c.actif ? "" : " · masqué") })]),
    el("button", { class: "btn btn-secondaire", type: "button", text: c.actif ? "Masquer" : "Réactiver", onclick: async () => {
      const { error } = await sb.from("clubs").update({ actif: !c.actif }).eq("id", c.id);
      if (error) return afficherMessage(messageErreur(error), "erreur");
      ecranClubs(profil);
    } })])]))));
  racine.replaceChildren(barreTitre("Clubs", () => ecranAccueil(profil)), el("section", { class: "carte" }, [formAjout]), carte);
}

/* ---------- Staff : interrupteur d'ouverture des observations ---------- */
async function ecranFenetre(profil) {
  const retour = () => ecranAccueil(profil);
  racine.replaceChildren(barreTitre("Ouverture des observations", retour), el("p", { class: "chargement", text: "Chargement…" }));
  await chargerModeFenetre();
  const zone = el("section", { class: "carte" });
  function bouton(texte, mode) {
    return el("button", { class: "btn" + (MODE_FENETRE === mode ? "" : " btn-secondaire"), type: "button", text: (MODE_FENETRE === mode ? "✓ " : "") + texte, onclick: async () => {
      const { error } = await sb.from("infos").upsert({ cle: "fenetre_obs", titre: "Ouverture des observations", contenu: mode, maj: new Date().toISOString() }, { onConflict: "cle" });
      if (error) return afficherMessage(messageErreur(error), "erreur");
      MODE_FENETRE = mode; afficherMessage("Enregistré.", "succes"); dessiner();
    } });
  }
  function dessiner() {
    const etat = MODE_FENETRE === "ouvert" ? "OUVERTES (forcé)" : MODE_FENETRE === "ferme" ? "FERMÉES (forcé)" : "AUTOMATIQUE : " + (fenetreObs() ? "ouvertes" : "fermées") + " en ce moment";
    zone.replaceChildren(el("h2", { text: "État : " + etat }),
      el("p", { class: "petit", text: "Automatique = ouvert du vendredi 00h00 au lundi 12h00 (heure du Bénin). Pour une journée jouée en semaine : « Ouvrir ». Pour bloquer tout de suite : « Fermer ». Pense à remettre « Automatique » ensuite. Le staff peut toujours observer." }),
      bouton("Ouvrir maintenant", "ouvert"), bouton("Fermer maintenant", "ferme"), bouton("Automatique (week-end)", "auto"));
  }
  dessiner();
  racine.replaceChildren(barreTitre("Ouverture des observations", retour), zone, signature());
}

/* ---------- Ligue 1 : informations complémentaires ---------- */
function paragraphes(texte) {
  const bloc = el("div", { class: "texte-info" });
  for (const p of String(texte || "").split(/\n{2,}/)) {
    const t = p.trim(); if (!t) continue;
    if (t.startsWith("## ")) bloc.append(el("h3", { text: t.slice(3) }));
    else bloc.append(el("p", { text: t }));
  }
  return bloc;
}
async function lireInfo(cle) {
  const { data, error } = await sb.from("infos").select("cle, titre, contenu, maj").eq("cle", cle).maybeSingle();
  if (error) throw error;
  return data || { cle, contenu: "", maj: null };
}
const FICHES_DEFAUT = [
  { id: "f01", theme: "Intelligence tactique", q: "Pourquoi les grands milieux de terrain regardent-ils autour d’eux avant même que le ballon ne leur soit transmis ?",
    r: "La prise d’information, ou scanning, aide à repérer partenaires, adversaires et espaces avant la réception. Elle facilite l’orientation du corps et la préparation de l’action suivante. La FIFA travaille cette capacité dans ses séances de franchissement des lignes.",
    pratique: "Dans un exercice de passes, demander au joueur de regarder autour de lui avant de recevoir, puis d’adapter son contrôle aux informations recueillies.",
    source: "FIFA Training Centre — Jonas Urias, Breaking lines, 3 octobre 2023" },
  { id: "f07", theme: "Préparation et programmation athlétique", date: "2026-12-01", q: "Pourquoi certains joueurs effectuent-ils des routines individuelles avant même le début de l’entraînement collectif ?",
    r: "Les joueurs de football effectuent des routines individuelles avant l'entraînement collectif principalement pour prévenir les blessures et cibler leurs propres faiblesses physiques. L'entraînement d'équipe est conçu pour le groupe, mais chaque athlète possède un passif médical et une morphologie uniques qui demandent une préparation sur mesure.",
    pratique: "Les joueurs réveillent des groupes musculaires spécifiques, comme les fessiers ou les ischio-jambiers, à l'aide d'élastiques ou de rouleaux de massage. Cela permet de préparer les tissus aux sprints et aux changements de direction brusques.\n\nUn joueur ayant déjà subi une entorse à la cheville ou une déchirure effectuera des exercices de proprioception ou de renforcement ciblé. Cette étape garantit que la zone fragilisée est prête à encaisser les chocs de la séance.",
    source: "FIFA Training Centre — Programme FIFA 11+" },
  { id: "f03", theme: "Arbitrage et lois du jeu", q: "Un attaquant peut-il se trouver derrière tous les défenseurs et marquer légalement après une rentrée de touche ?",
    r: "Oui, si le ballon est reçu directement sur la touche et qu’aucune autre infraction n’est commise. La loi 11 prévoit la même exception pour un corner et un coup de pied de but.",
    pratique: "La connaissance des lois du jeu ouvre des possibilités tactiques parfois méconnues.",
    source: "IFAB — Loi 11, Hors-jeu" }
];
const NOUVEAUTE_JOURS = 7; // or (Nouveauté) puis vert (Disponible)
function etatFiche(f) {
  if (f.statut === "avenir") return "gris";
  if (f.date) { const j = (Date.now() - new Date(f.date + "T00:00:00").getTime()) / 86400000; if (j >= 0 && j < NOUVEAUTE_JOURS) return "or"; }
  return "vert";
}
function paras(t) { return String(t || "").split(/\n{2,}/).map((x) => x.trim()).filter(Boolean); }
function blocFiche(t) {
  if (t.startsWith("## ")) return el("h3", { class: "fiche-sous-titre", text: t.slice(3) });
  const m = t.match(/^\[img:([^|\]]+)\|?([^\]]*)\]$/);
  if (m) return el("img", { class: "fiche-img", src: m[1].trim(), alt: m[2].trim(), onerror: (e) => e.target.remove() });
  return el("p", { text: t });
}
function ficheSaviez(f, titre, corps) {
  const etat = f.etatForce || etatFiche(f);
  const lib = etat === "or" ? "Nouveauté" : etat === "gris" ? "À venir" : "Disponible";
  const pastille = el("span", { class: "pastille-fiche", text: lib });
  if (etat === "gris") return el("div", { class: "fiche fiche-gris" }, [el("div", { class: "fiche-titre-gris" }, [pastille, titre || f.q]), el("p", { class: "petit", text: "Réponse à venir." })]);
  const pr = paras(f.pratique);
  return el("details", { class: "fiche fiche-" + etat }, [
    el("summary", {}, [pastille, titre || f.q]),
    el("div", { class: "fiche-corps" }, corps || [
      f.accroche ? el("p", { class: "fiche-accroche", text: f.accroche }) : document.createDocumentFragment(),
      ...paras(f.r).map(blocFiche),
      pr.length ? el("div", { class: "fiche-pratique" }, [el("strong", { text: "À retenir / application pratique" }), ...pr.map((t) => el("p", { text: t }))]) : document.createDocumentFragment(),
      f.essentiel ? el("div", { class: "fiche-essentiel" }, [el("strong", { text: "L’essentiel à retenir" }), el("p", { text: f.essentiel })]) : document.createDocumentFragment(),
      f.source ? el("p", { class: "petit fiche-source", text: "Source : " + f.source }) : document.createDocumentFragment()
    ])]);
}
const THEMES_RETIRES = ["Intelligence tactique", "Préparation et programmation athlétique", "Arbitrage et lois du jeu", "Le football en mouvement"];
async function lireFiches() {
  const toutes = await lireFichesBrutes();
  return toutes.filter((f) => !THEMES_RETIRES.includes(f.theme));
}
async function lireFichesBrutes() {
  try {
    const info = await lireInfo("saviez_fiches");
    const t = info.contenu && info.contenu.trim();
    if (t) { const a = JSON.parse(t); if (Array.isArray(a)) return a; }
  } catch (e) { /* valeurs par défaut */ }
  return FICHES_DEFAUT.map((f) => ({ ...f }));
}
async function sauverFiches(liste) {
  const { error } = await sb.from("infos").upsert({ cle: "saviez_fiches", titre: "Fiches Le saviez-vous", contenu: JSON.stringify(liste), maj: new Date().toISOString() }, { onConflict: "cle" });
  if (error) throw error;
}
function gestionFiches(fiches, apres) {
  const carte = el("section", { class: "carte" }, [el("h2", { text: "Gérer les fiches (staff)" }),
    el("p", { class: "petit", text: "Ajoute, modifie ou retire une fiche chaque mois. Une fiche publiée est « Nouveauté » (or) pendant 7 jours, puis « Disponible » (vert). « À venir » affiche la question en gris, sans réponse." })]);
  const zone = el("div");
  const themes = [...new Set(fiches.map((f) => f.theme))];
  function formulaire(f, index) {
    const themeIn = el("input", { type: "text", list: "themes-fiches", maxlength: "80", placeholder: "Thème (ex. Intelligence tactique)" }); themeIn.value = f.theme || "";
    const q = el("textarea", { rows: "2", maxlength: "400", placeholder: "Question" }); q.value = f.q || "";
    const r = el("textarea", { rows: "5", maxlength: "3000", placeholder: "Réponse (une ligne vide entre deux paragraphes)" }); r.value = f.r || "";
    const pr = el("textarea", { rows: "3", maxlength: "3000", placeholder: "À retenir / application pratique (facultatif)" }); pr.value = f.pratique || "";
    const src = el("input", { type: "text", maxlength: "300", placeholder: "Source (auteur, organisme, titre, date)" }); src.value = f.source || "";
    const ess = el("textarea", { rows: "2", maxlength: "400", placeholder: "L’essentiel à retenir (facultatif)" }); ess.value = f.essentiel || "";
    const statut = el("select", {}, [el("option", { value: "publie", text: "Publiée" }), el("option", { value: "avenir", text: "À venir (grise)" })]); statut.value = f.statut === "avenir" ? "avenir" : "publie";
    const date = el("input", { type: "date" }); date.value = f.date || dateLocale();
    const bouton = el("button", { class: "btn", type: "submit", text: "Enregistrer la fiche" });
    const annuler = el("button", { class: "btn btn-secondaire", type: "button", text: "Annuler", onclick: () => zone.replaceChildren() });
    const form = el("form", { novalidate: "" }, [el("datalist", { id: "themes-fiches" }, themes.map((t) => el("option", { value: t }))),
      el("label", { text: "Thème" }), themeIn, el("label", { text: "Question" }), q, el("label", { text: "Réponse" }), r,
      el("label", { text: "Application pratique" }), pr, el("label", { text: "L’essentiel à retenir" }), ess, el("label", { text: "Source" }), src,
      el("label", { text: "Statut" }), statut, el("label", { text: "Date de publication" }), date, bouton, annuler]);
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!themeIn.value.trim() || !q.value.trim()) return afficherMessage("Indique le thème et la question.", "erreur");
      if (statut.value === "publie" && !r.value.trim()) return afficherMessage("Une fiche publiée doit avoir une réponse.", "erreur");
      bouton.disabled = true;
      const nouv = { ...f, id: f.id || "f" + Date.now(), essentiel: ess.value.trim(), theme: themeIn.value.trim(), q: q.value.trim(), r: r.value.trim(), pratique: pr.value.trim(), source: src.value.trim(), statut: statut.value, date: date.value };
      const liste = fiches.slice(); if (index >= 0) liste[index] = nouv; else liste.push(nouv);
      try { await sauverFiches(liste); afficherMessage("Fiche enregistrée.", "succes"); apres(); }
      catch (err) { afficherMessage(messageErreur(err), "erreur"); bouton.disabled = false; }
    });
    return form;
  }
  fiches.forEach((f, i) => {
    carte.append(el("div", { class: "obs-ligne" }, [el("strong", { text: f.theme }), el("div", { class: "petit", text: f.q }),
      el("button", { class: "btn btn-secondaire", type: "button", text: "Modifier", onclick: () => { zone.replaceChildren(formulaire(f, i)); zone.scrollIntoView(); } }),
      el("button", { class: "btn btn-secondaire", type: "button", text: "Supprimer", onclick: async () => {
        if (!confirm("Supprimer cette fiche ?")) return;
        try { await sauverFiches(fiches.filter((_, k) => k !== i)); afficherMessage("Fiche supprimée.", "succes"); apres(); } catch (err) { afficherMessage(messageErreur(err), "erreur"); }
      } })]));
  });
  carte.append(el("button", { class: "btn", type: "button", text: "+ Ajouter une fiche", onclick: () => { zone.replaceChildren(formulaire({}, -1)); zone.scrollIntoView(); } }), zone);
  return carte;
}
async function sectionsProgrammation(profil) {
  const rp = await sb.from("programmation").select("semaine, thematique, question, publie_le, revele_le").order("publie_le", { ascending: false });
  if (rp.error || !rp.data || !rp.data.length) return [];
  const rr = await sb.from("programmation_reponses").select("semaine, titre");
  const dispo = new Map((rr.data || []).map((x) => [x.semaine, x.titre]));
  let ouverts = new Set();
  if (profil) { const rl = await sb.from("lectures_fiches").select("semaine"); ouverts = new Set((rl.data || []).map((x) => x.semaine)); }
  return rp.data.map((p) => {
    const zone = el("div", {});
    const pastille = (couleur) => el("span", { style: "display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:8px;vertical-align:middle;background:" + couleur });
    const etat = el("p", {});
    const majEtat = () => {
      const estDispo = dispo.has(p.semaine), estOuvert = ouverts.has(p.semaine);
      const couleur = !estDispo ? "#A4A8AC" : estOuvert ? "#008751" : "#E58A22";
      const texte = !estDispo ? "Réponse disponible " + dateBenin(p.revele_le) + " (heure du Bénin)" : estOuvert ? "Réponse ouverte, consultable à nouveau" : "Réponse disponible, pas encore ouverte";
      etat.replaceChildren(pastille(couleur), texte);
    };
    majEtat();
    const bouton = el("button", { class: "btn", type: "button", text: "Voir la réponse", onclick: async () => {
      bouton.disabled = true;
      const r = await sb.from("programmation_reponses").select("titre, html").eq("semaine", p.semaine).maybeSingle();
      if (r.error || !r.data) { bouton.disabled = false; zone.replaceChildren(el("p", { class: "avertissement", text: "La réponse n'est pas encore disponible." })); return; }
      const cadre = document.createElement("iframe");
      cadre.setAttribute("sandbox", "allow-same-origin");
      cadre.setAttribute("title", "Réponse");
      cadre.style.cssText = "width:100%;border:0;min-height:320px";
      cadre.onload = () => { try { cadre.style.height = cadre.contentDocument.documentElement.scrollHeight + 20 + "px"; } catch (e) { /* hauteur par défaut */ } };
      cadre.srcdoc = r.data.html;
      zone.replaceChildren(cadre);
      bouton.remove();
      if (profil && !ouverts.has(p.semaine)) {
        await sb.from("lectures_fiches").upsert({ semaine: p.semaine }, { onConflict: "user_id,semaine", ignoreDuplicates: true });
        ouverts.add(p.semaine);
        majEtat();
      }
    } });
    return el("section", { class: "carte" }, [
      el("h2", { text: "Le saviez-vous ? — " + p.thematique }),
      el("p", { text: p.question }),
      dispo.has(p.semaine) ? el("p", { class: "accroche", text: dispo.get(p.semaine) }) : document.createDocumentFragment(),
      etat,
      dispo.has(p.semaine) ? bouton : document.createDocumentFragment(),
      zone]);
  });
}
async function ecranSaviez(profil) {
  const retour = () => (profil ? ecranAccueil(profil) : ecranAuth());
  racine.replaceChildren(barreTitre("Le saviez-vous ?", retour), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const [info, fiches] = await Promise.all([lireInfo("saviez_vous"), lireFiches()]);
    const carte = el("section", { class: "carte" }, [el("h2", { text: "Détection et potentiel" })]);
    if (info.contenu && info.contenu.trim()) {
      const m = info.contenu.trim().match(/^## (.+)\n+([\s\S]*)$/);
      carte.append(ficheSaviez({ etatForce: "vert" }, m ? m[1] : "Détection et potentiel", [paragraphes(m ? m[2] : info.contenu)]),
        el("p", { class: "petit", text: "Mise à jour le " + jfr(String(info.maj).slice(0, 10)) + " · contenu actualisé une fois par mois." }));
    } else carte.append(el("p", { class: "vide", text: "Le contenu de ce mois arrive bientôt." }));
    const intro = el("section", { class: "carte" }, [el("p", { class: "accroche", text: "La curiosité donne envie d'apprendre. La connaissance donne envie de progresser. Le partage permet de grandir ensemble." }),
      el("p", { class: "petit", text: "Touche une question pour lire la réponse. " }, [el("span", { class: "pastille-fiche", text: "Disponible" }), " réponse à lire · ", el("span", { class: "pastille-fiche pastille-or", text: "Nouveauté" }), " publiée récemment."])]);
    const prog = await sectionsProgrammation(profil);
    const cartes = [intro, ...prog, carte];
    for (const th of [...new Set(fiches.map((f) => f.theme))]) cartes.push(el("section", { class: "carte" }, [el("h2", { text: th }), ...fiches.filter((f) => f.theme === th).map((f) => ficheSaviez(f))]));
    if (profil && profil.role === "staff") {
      cartes.push(gestionFiches(fiches, () => ecranSaviez(profil)));
      cartes.push(editeurInfo("saviez_vous", info, "Modifier le texte « Détection et potentiel »", () => ecranSaviez(profil)));
    }
    racine.replaceChildren(barreTitre("Le saviez-vous ?", retour), ...cartes, signature());
    marquerLu("saviez");
  } catch (err) { racine.replaceChildren(barreTitre("Le saviez-vous ?", retour), el("p", { class: "avertissement", text: messageErreur(err) })); }
}
function editeurInfo(cle, info, titre, apres) {
  const zone = el("textarea", { class: "zone-info", maxlength: "20000", rows: "10", placeholder: "Un paragraphe = une ligne vide entre deux textes. Titre : commence la ligne par ## " });
  zone.value = info.contenu || "";
  const bouton = el("button", { class: "btn", type: "submit", text: "Enregistrer" });
  const form = el("form", {}, [el("h2", { text: titre }), zone, bouton]);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault(); bouton.disabled = true;
    try {
      const { error } = await sb.from("infos").upsert({ cle, titre: info.titre || cle, contenu: zone.value.trim(), maj: new Date().toISOString() }, { onConflict: "cle" });
      if (error) throw error;
      afficherMessage("Enregistré.", "succes"); apres();
    } catch (err) { afficherMessage(messageErreur(err), "erreur"); bouton.disabled = false; }
  });
  return el("section", { class: "carte" }, [form]);
}
const RUBRIQUES_L1 = [
  ["buts", "Meilleurs buteurs", "buts"], ["passes", "Meilleurs passeurs", "passes déc."], ["jaunes", "Cartons jaunes", "jaunes"],
  ["rouges", "Cartons rouges", "rouges"], ["minutes", "Temps de jeu", "min"], ["blessure", "Blessures", ""]
];
async function ecranLigue1(profil) {
  const retour = () => ecranAccueil(profil);
  racine.replaceChildren(barreTitre("Ligue 1", retour), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const [stats, refs, info] = await Promise.all([
      toutLire(() => sb.from("stats_joueurs").select("club_id, numero, buts, passes, jaunes, rouges, minutes, blessure, maj").order("club_id")),
      toutLire(() => sb.from("joueurs_ref").select("club_id, numero, nom, prenom").order("id")),
      lireInfo("ligue1_info")
    ]);
    const nom = (c, n) => { const r = refs.find((x) => x.club_id === c && x.numero === n); return r ? (r.nom + " " + (r.prenom || "")).trim() : "N°" + n; };
    const selRub = el("select", {}, RUBRIQUES_L1.map(([v, t]) => el("option", { value: v, text: t })));
    const zone = el("div");
    const dernier = stats.reduce((m, s) => (s.maj > m ? s.maj : m), "");
    function afficher() {
      const [cle, , unite] = RUBRIQUES_L1.find((r) => r[0] === selRub.value);
      let lignes;
      if (cle === "blessure") lignes = stats.filter((s) => s.blessure && s.blessure.trim());
      else lignes = stats.filter((s) => s[cle] > 0).sort((a, b) => b[cle] - a[cle]).slice(0, 20);
      zone.replaceChildren(...(lignes.length ? lignes.map((s, i) => el("div", { class: "obs-ligne" }, [el("div", { class: "ligne-haut" }, [
        el("div", {}, [el("strong", { text: (cle === "blessure" ? "" : (i + 1) + ". ") + nom(s.club_id, s.numero) }), el("div", { class: "petit", text: nomClub(s.club_id) + (cle === "blessure" ? " · " + s.blessure : "") })]),
        cle === "blessure" ? "" : el("span", { class: "pastille-niv niv-vert", text: s[cle] + " " + unite })])]))
        : [el("p", { class: "vide", text: "Aucune donnée saisie pour le moment." })]));
    }
    selRub.addEventListener("change", afficher);
    const carteInfo = info.contenu && info.contenu.trim() ? [el("section", { class: "carte" }, [paragraphes(info.contenu)])] : [];
    const cartes = [
      ...carteInfo,
      el("section", { class: "carte" }, [el("p", { class: "petit", text: "Source : informations de la Ligue nationale de football." }), el("label", { text: "Classement" }), selRub, zone,
        el("p", { class: "petit", text: dernier ? "Informations de la Ligue nationale de football · dernière mise à jour le " + jfr(dernier.slice(0, 10)) + "." : "Informations de la Ligue nationale de football, saisies par le staff du programme." })])
    ];
    if (profil.role === "staff") {
      cartes.push(editeurInfo("ligue1_info", info, "Texte d'introduction Ligue 1", () => ecranLigue1(profil)));
      cartes.push(el("section", { class: "carte" }, [el("h2", { text: "Saisir les statistiques" }), el("p", { class: "petit", text: "Choisis un club, renseigne les chiffres de ses joueurs, puis enregistre." }),
        el("button", { class: "btn btn-secondaire", type: "button", text: "Ouvrir la saisie", onclick: () => ecranSaisieStats(profil) })]));
    }
    racine.replaceChildren(barreTitre("Ligue 1", retour), ...cartes, signature());
    afficher();
  } catch (err) { racine.replaceChildren(barreTitre("Ligue 1", retour), el("p", { class: "avertissement", text: messageErreur(err) })); }
}
async function ecranSaisieStats(profil) {
  const retour = () => ecranLigue1(profil);
  racine.replaceChildren(barreTitre("Saisie des statistiques", retour), el("p", { class: "chargement", text: "Chargement…" }));
  try {
    const [stats, refs] = await Promise.all([
      toutLire(() => sb.from("stats_joueurs").select("club_id, numero, buts, passes, jaunes, rouges, minutes, blessure").order("club_id")),
      toutLire(() => sb.from("joueurs_ref").select("club_id, numero, nom, prenom").order("numero"))
    ]);
    const selClub = el("select", {}, optionsClubs("Choisis un club…", (c) => c.actif));
    const zone = el("div");
    const champs = ["buts", "passes", "jaunes", "rouges", "minutes"];
    const entetes = { buts: "Buts", passes: "Passes déc.", jaunes: "Jaunes", rouges: "Rouges", minutes: "Minutes" };
    function afficher() {
      zone.replaceChildren();
      const club = Number(selClub.value); if (!club) return;
      const joueurs = refs.filter((r) => r.club_id === club).sort((a, b) => a.numero - b.numero);
      if (!joueurs.length) return zone.append(el("p", { class: "vide", text: "Aucun joueur dans l'effectif de ce club." }));
      const lignes = joueurs.map((j) => {
        const s = stats.find((x) => x.club_id === club && x.numero === j.numero) || {};
        const ins = champs.map((c) => el("input", { type: "number", min: "0", inputmode: "numeric", class: "stat-in", "aria-label": entetes[c], value: s[c] || 0 }));
        const bl = el("input", { type: "text", maxlength: "120", class: "stat-bl", placeholder: "Blessure (laisser vide si aucune)", value: s.blessure || "" });
        zone.append(el("div", { class: "obs-ligne" }, [el("strong", { text: "N°" + j.numero + " " + (j.nom + " " + (j.prenom || "")).trim() }),
          el("div", { class: "stat-grille" }, ins.map((i, k) => el("label", { class: "petit" }, [entetes[champs[k]], i]))), bl]));
        return { numero: j.numero, ins, bl };
      });
      const bouton = el("button", { class: "btn", type: "button", text: "Enregistrer ce club" });
      bouton.addEventListener("click", async () => {
        bouton.disabled = true;
        try {
          const rows = lignes.map((l) => {
            const o = { club_id: club, numero: l.numero, blessure: l.bl.value.trim() || null, maj: new Date().toISOString() };
            champs.forEach((c, k) => { o[c] = Math.max(0, parseInt(l.ins[k].value, 10) || 0); });
            return o;
          });
          const { error } = await sb.from("stats_joueurs").upsert(rows, { onConflict: "club_id,numero" });
          if (error) throw error;
          afficherMessage("Statistiques enregistrées pour " + nomClub(club) + ".", "succes");
          ecranLigue1(profil);
        } catch (err) { afficherMessage(messageErreur(err), "erreur"); bouton.disabled = false; }
      });
      zone.append(bouton);
    }
    selClub.addEventListener("change", afficher);
    racine.replaceChildren(barreTitre("Saisie des statistiques", retour), el("section", { class: "carte" }, [el("label", { text: "Club" }), selClub, zone]));
  } catch (err) { racine.replaceChildren(barreTitre("Saisie des statistiques", retour), el("p", { class: "avertissement", text: messageErreur(err) })); }
}

/* ---------- Démarrage ---------- */
async function demarrer() {
  if (!sb) return;
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { boutonDeconnexion.classList.add("cache"); return ecranAuth(); }
    boutonDeconnexion.classList.remove("cache");
    await chargerClubs();
    await chargerModeFenetre();
    const profil = await chargerProfil(session.user.id);
    if (!profil.consentement_at || !profil.nom || !profil.fonction) return ecranConsentement(profil);
    const permis = champsAutorises(profil);
    if (CHAMP && !permis.some((c) => c.cle === CHAMP.cle)) CHAMP = null;
    if (CHAMP) ecranAccueil(profil); else ecranChampionnats(profil);
  } catch (err) {
    racine.replaceChildren(el("div", { class: "carte" }, [el("h2", { text: "Impossible de charger tes données" }), el("p", { text: messageErreur(err) }),
      el("button", { class: "btn", type: "button", text: "Réessayer", onclick: demarrer })]));
  }
}
boutonDeconnexion.addEventListener("click", async () => {
  try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* session déjà effacée */ }
  BASE = null; CHAMP = null; await demarrer();
});
if (sb) sb.auth.onAuthStateChange((evt) => { if (evt === "SIGNED_IN" || evt === "SIGNED_OUT" || evt === "PASSWORD_RECOVERY") setTimeout(demarrer, 0); });
// Déconnexion automatique après 45 minutes sans activité
const DELAI_INACTIVITE = 45 * 60 * 1000;
let derniereActivite = Date.now();
function verifierInactivite() {
  if (sb && Date.now() - derniereActivite > DELAI_INACTIVITE) { derniereActivite = Date.now(); sb.auth.signOut({ scope: "local" }).catch(() => { /* déjà déconnecté */ }); }
}
["pointerdown", "keydown", "touchstart", "scroll"].forEach((t) => window.addEventListener(t, () => { derniereActivite = Date.now(); }, { passive: true, capture: true }));
setInterval(verifierInactivite, 30000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verifierInactivite(); });

// Féminisation : active uniquement sur les écrans d'observation et de base des joueuses
(() => {
  const avec = ["ecranAccueil", "ecranNouvelle", "ecranMesObservations", "ecranBase", "ecranJoueur", "ecranMatchs", "ecranClubs"];
  const sans = ["ecranPourquoi", "ecranInfoSimple", "ecranAuth", "ecranConsentement", "ecranChampionnats", "ecranTestProg", "ecranObservateurs", "ecranFenetre", "ecranSaviez", "ecranLigue1", "ecranSaisieStats"];
  for (const [noms, etat] of [[avec, true], [sans, false]]) {
    for (const n of noms) {
      const f = window[n];
      if (typeof f !== "function") continue;
      window[n] = function (...a) { FEM_ON = etat; return f.apply(this, a); };
    }
  }
  const confirmerOrigine = window.confirm.bind(window);
  window.confirm = (m) => confirmerOrigine(fem(m));
})();

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
demarrer();
