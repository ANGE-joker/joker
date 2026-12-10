/* Carnet PEV : calendriers, comptes, registre des agents et espace parent.
   © 2026 AKE Ange Eloi a.k.a Joker. Tous droits réservés. */
/* ==== MOTEUR : calendriers PEV (nourrisson) et Td (femme enceinte) ==== */
var MS_JOUR = 86400000;
function parseISO(s) { var p = String(s).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function toISO(t) {
  var d = new Date(t);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}
function ajouterJours(t, n) { return t + n * MS_JOUR; }
function ajouterMois(t, n) {
  var d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + n, j = d.getUTCDate();
  var dernier = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(j, dernier));
}
function aujourdhui() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
function moisEntre(a, b) {
  var da = new Date(a), db = new Date(b);
  var m = (db.getUTCFullYear() - da.getUTCFullYear()) * 12 + db.getUTCMonth() - da.getUTCMonth();
  if (db.getUTCDate() < da.getUTCDate()) m--;
  return m;
}

var CONTACTS_ENFANT = [
  { k: 'c1', num: '1', label: 'À la naissance', rang: '1er', off: { d: 0 }, v: ['DN HépB', 'BCG', 'VPO 0'] },
  { k: 'c2', num: '2', label: '6 semaines', sub: '1 mois et demi', rang: '2ème', off: { d: 42 }, v: ['DTC-HépB-Hib 1', 'VPO 1', 'PCV13-1', 'Rota 1', 'VPI 1'] },
  { k: 'c3', num: '3', label: '10 semaines', sub: '2 mois et demi', rang: '3ème', off: { d: 70 }, v: ['DTC-HépB-Hib 2', 'VPO 2', 'PCV13-2', 'Rota 2'] },
  { k: 'c4', num: '4', label: '14 semaines', sub: '3 mois et demi', rang: '4ème', off: { d: 98 }, v: ['DTC-HépB-Hib 3', 'VPO 3', 'PCV13-3', 'VPI 2'] },
  { k: 'c5', num: '5', label: '24 semaines', sub: '6 mois', rang: '5ème', off: { d: 168 }, v: ['VAP 1'] },
  { k: 'c6', num: '6', label: '32 semaines', sub: '8 mois', rang: '6ème', off: { d: 224 }, v: ['VAP 2'] },
  { k: 'c7', num: '7', label: '9 mois', rang: '7ème', off: { m: 9 }, v: ['RR 1', 'VAA', 'MenA', 'VAP 3'] },
  { k: 'c8', num: '8', label: '15 mois', rang: '8ème', off: { m: 15 }, v: ['RR 2', 'VAP 4'] },
  { k: 'c9', num: 'H', label: '9 ans', sub: 'filles', rang: '1er', off: { m: 108 }, v: ['HPV'], seulement: 'F' }
];
var CONTACTS_TD = [
  { k: 'td1', num: '1', label: 'Td 1', sub: 'À la 1ère CPN', v: ['Td 1'], note: 'Protection après cette dose : aucune' },
  { k: 'td2', num: '2', label: 'Td 2', sub: '4 semaines après le Td 1 (2ème CPN)', v: ['Td 2'], after: { d: 28 }, note: 'Protection après cette dose : 3 ans' },
  { k: 'td3', num: '3', label: 'Td 3', sub: '6 mois après le Td 2', v: ['Td 3'], after: { m: 6 }, note: 'Protection après cette dose : 5 ans' },
  { k: 'td4', num: '4', label: 'Td 4', sub: '1 an après le Td 3', v: ['Td 4'], after: { m: 12 }, note: 'Protection après cette dose : 10 ans' },
  { k: 'td5', num: '5', label: 'Td 5', sub: '1 an après le Td 4', v: ['Td 5'], after: { m: 12 }, note: 'Protection après cette dose : à vie' }
];
var VACCINS = [
  [/^DN HépB/, 'Hépatite B'],
  [/^BCG/, 'Tuberculose'],
  [/^VPO/, 'Poliomyélite'],
  [/^VPI/, 'Poliomyélite'],
  [/^DTC-HépB-Hib/, 'Diphtérie, tétanos, coqueluche, hépatite B, méningite à Hib'],
  [/^PCV13/, 'Méningite à pneumocoque et infections respiratoires aiguës'],
  [/^Rota/, 'Diarrhées à rotavirus'],
  [/^VAP/, 'Paludisme'],
  [/^RR/, 'Rougeole, rubéole'],
  [/^VAA/, 'Fièvre jaune'],
  [/^MenA/, 'Méningite A'],
  [/^HPV/, 'Cancer du col de l’utérus'],
  [/^Td/, 'Tétanos et diphtérie']
];
function infoVaccin(code) {
  for (var i = 0; i < VACCINS.length; i++) if (VACCINS[i][0].test(code)) return VACCINS[i][1];
  return '';
}

/* Renvoie la liste des contacts avec leur date prévue et la date de vaccination si elle est faite. */
function planifier(rec) {
  var faits = rec.faits || {};
  var out = [];
  if (rec.type === 'enfant') {
    var n = parseISO(rec.naissance);
    CONTACTS_ENFANT.forEach(function (c) {
      if (c.seulement && c.seulement !== rec.sexe) return;
      var date = c.off.d != null ? ajouterJours(n, c.off.d) : ajouterMois(n, c.off.m);
      out.push(Object.assign({}, c, { date: date, fait: faits[c.k] || null }));
    });
  } else {
    var prev = null;
    CONTACTS_TD.forEach(function (c) {
      var date;
      if (!prev) date = parseISO(rec.cpn1);
      else {
        var base = prev.fait ? parseISO(prev.fait) : prev.date;
        date = c.after.d != null ? ajouterJours(base, c.after.d) : ajouterMois(base, c.after.m);
      }
      var it = Object.assign({}, c, { date: date, fait: faits[c.k] || null });
      out.push(it);
      prev = it;
    });
  }
  return out;
}
function statutDe(item, auj) {
  if (item.fait) return { t: 'fait', jours: 0 };
  var diff = Math.round((item.date - auj) / MS_JOUR);
  if (diff < 0) return { t: 'retard', jours: -diff };
  if (diff === 0) return { t: 'aujourdhui', jours: 0 };
  return { t: 'avenir', jours: diff };
}
function prochainDe(items) {
  for (var i = 0; i < items.length; i++) if (!items[i].fait) return items[i];
  return null;
}
function dureeTexte(n) {
  if (n < 14) return n + ' jour' + (n > 1 ? 's' : '');
  if (n < 60) { var s = Math.round(n / 7); return s + ' semaines'; }
  if (n < 730) { var m = Math.round(n / 30.44); return m + ' mois'; }
  var a = Math.floor(n / 365.25);
  return a + ' an' + (a > 1 ? 's' : '');
}
function statutTexte(st) {
  if (st.t === 'fait') return 'Fait';
  if (st.t === 'retard') return 'En retard de ' + dureeTexte(st.jours);
  if (st.t === 'aujourdhui') return 'Aujourd’hui';
  return st.jours === 1 ? 'Demain' : 'Dans ' + dureeTexte(st.jours);
}
function ageTexte(naissance, auj) {
  var jours = Math.floor((auj - naissance) / MS_JOUR);
  if (jours <= 0) return 'né(e) aujourd’hui';
  if (jours < 14) return jours + ' jour' + (jours > 1 ? 's' : '');
  if (jours < 120) return Math.floor(jours / 7) + ' semaines';
  var mois = moisEntre(naissance, auj);
  if (mois < 24) return mois + ' mois';
  return Math.floor(mois / 12) + ' ans';
}
/* ---- Rappels pour le calendrier du téléphone (fichier .ics) ---- */
function icsTexte(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
/* Les lignes d'un fichier .ics ne dépassent pas 75 octets : la suite commence par une espace. */
function icsPlier(ligne) {
  var out = [], cur = '', n = 0;
  Array.from(ligne).forEach(function (c) {
    var p = c.codePointAt(0), o = p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4;
    if (n + o > 75) { out.push(cur); cur = ' '; n = 1; }
    cur += c; n += o;
  });
  out.push(cur);
  return out;
}
/* Un rendez-vous par vaccin à venir, à 8 h (heure indicative). Alertes : la veille à 8 h et le jour même à 7 h.
   Le rendez-vous le plus proche, s'il est en retard, devient un rappel pour le lendemain. */
function fabriquerICS(rec, items, auj, maintenant) {
  var stamp = new Date(maintenant).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  var seq = Math.floor(maintenant / 60000);
  var prochain = prochainDe(items), lignes = [], n = 0;
  lignes.push('BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AKE Ange Eloi a.k.a Joker//Carnet PEV//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH');
  items.forEach(function (it) {
    if (it.fait) return;
    var jour = it.date, retard = false;
    if (jour < auj) {
      if (it !== prochain) return;
      jour = ajouterJours(auj, 1); retard = true;
    }
    var j = toISO(jour).replace(/-/g, '');
    var titre = rec.type === 'enfant'
      ? 'Vaccination de ' + rec.nom + ' : ' + it.label
      : 'Vaccin ' + it.label + ' : ' + rec.nom;
    if (retard) titre = 'En retard : ' + titre;
    var desc = 'Vaccins prévus : ' + it.v.join(', ') + '.\n' +
      (retard ? 'Le rendez-vous prévu n’a pas encore eu lieu : passez au centre de santé dès que possible.\n' : '') +
      'Pensez à apporter le carnet de santé.\n' +
      'Date et heure indicatives (calendrier PEV de Côte d’Ivoire) : confirmez-les avec l’agent de santé.\n' +
      'Carnet PEV';
    lignes.push('BEGIN:VEVENT',
      'UID:' + rec.id + '-' + it.k + '@carnet-pev',
      'DTSTAMP:' + stamp,
      'SEQUENCE:' + seq,
      'SUMMARY:' + icsTexte(titre),
      'DTSTART:' + j + 'T080000',
      'DTEND:' + j + 'T090000',
      'DESCRIPTION:' + icsTexte(desc),
      'TRANSP:TRANSPARENT');
    if (jour >= ajouterJours(auj, 2)) lignes.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTexte(titre), 'TRIGGER:-P1D', 'END:VALARM');
    if (jour > auj) lignes.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTexte(titre), 'TRIGGER:-PT1H', 'END:VALARM');
    lignes.push('END:VEVENT');
    n++;
  });
  lignes.push('END:VCALENDAR');
  var texte = lignes.reduce(function (acc, l) { return acc.concat(icsPlier(l)); }, []).join('\r\n') + '\r\n';
  return { texte: texte, n: n };
}
/* ==== FIN MOTEUR ==== */

/* ==== API : communication avec Supabase (sans bibliothèque externe) ==== */
/* Toutes les demandes partent vers l'adresse du projet Supabase donnée dans config.js, et nulle part ailleurs
   (la politique de sécurité de la page l'impose). La clé publique ne donne aucun droit à elle seule : ce sont
   les règles de la base de données qui décident de ce que chaque compte peut lire ou écrire. */
var Api = (function () {
  'use strict';

  var cfg = window.CARNET_CONFIG || {};
  var BASE = String(cfg.url || '').trim().replace(/\/+$/, '');
  var CLE = String(cfg.cle || '').trim();

  function adresseValide(u) {
    if (/^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(u)) return true;
    /* adresse locale, acceptée seulement quand la page elle-même est ouverte en local (tests) */
    return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(u);
  }
  /* Refuse une clé secrète collée par erreur : elle donnerait tous les droits à n'importe quel visiteur du site. */
  function cleSecrete(k) {
    if (/^sb_secret_/.test(k)) return true;
    try {
      var p = k.split('.');
      if (p.length === 3) {
        var json = JSON.parse(atob(p[1].replace(/-/g, '+').replace(/_/g, '/')));
        return json && json.role === 'service_role';
      }
    } catch (e) { /* clé d'un autre format */ }
    return false;
  }
  var problemeConfig = '';
  if (!BASE || !CLE) problemeConfig = 'vide';
  else if (!adresseValide(BASE)) problemeConfig = 'adresse';
  else if (CLE.length < 20 || /\s/.test(CLE)) problemeConfig = 'cle';
  else if (cleSecrete(CLE)) problemeConfig = 'secrete';
  var configure = problemeConfig === '';

  var CLE_SESSION = 'carnetpev.session.v2';
  var session = lireSession();

  function lireSession() {
    try {
      var s = JSON.parse(localStorage.getItem(CLE_SESSION));
      if (s && typeof s.access_token === 'string' && typeof s.refresh_token === 'string' && s.user && typeof s.user.id === 'string') return s;
    } catch (e) { /* pas de session */ }
    return null;
  }
  function ecrireSession(s) {
    session = s;
    try { if (s) localStorage.setItem(CLE_SESSION, JSON.stringify(s)); else localStorage.removeItem(CLE_SESSION); } catch (e) { /* sans effet */ }
  }
  function normaliser(r) {
    var duree = Number(r.expires_in) || 3600;
    var exp = r.expires_at ? Number(r.expires_at) * 1000 : Date.now() + duree * 1000;
    var u = r.user || {};
    return { access_token: String(r.access_token), refresh_token: String(r.refresh_token), expire: exp, user: { id: String(u.id || ''), email: String(u.email || '') } };
  }

  function Erreur(statut, code, message, reseau) {
    var e = new Error(message || code || 'Erreur');
    e.statut = statut; e.code = code || ''; e.reseau = !!reseau;
    return e;
  }

  function lireReponse(rep, opt) {
    if (!rep.ok) {
      return rep.text().then(function (t) {
        var j = {};
        try { j = JSON.parse(t); } catch (e) { /* corps non JSON */ }
        var code = String(j.error_code || j.code || j.error || j.statusCode || '');
        var msg = String(j.msg || j.message || j.error_description || j.error || '');
        throw Erreur(rep.status, code, msg);
      });
    }
    if (opt.blob) return rep.blob();
    if (rep.status === 204) return null;
    return rep.text().then(function (t) { return t ? JSON.parse(t) : null; });
  }

  function appeler(methode, chemin, opt) {
    opt = opt || {};
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var minuteur = ctl ? setTimeout(function () { ctl.abort(); }, opt.delai || 20000) : null;
    var entetes = { apikey: CLE, Authorization: 'Bearer ' + (opt.jeton || CLE) };
    if (opt.json !== undefined) entetes['Content-Type'] = 'application/json';
    Object.keys(opt.entetes || {}).forEach(function (k) { entetes[k] = opt.entetes[k]; });
    /* Pas d'option `cache` : elle ajouterait les en-têtes Cache-Control et Pragma, que Supabase n'accepte pas forcément depuis un autre site (CORS). */
    return fetch(BASE + chemin, {
      method: methode, headers: entetes,
      body: opt.json !== undefined ? JSON.stringify(opt.json) : opt.corps,
      signal: ctl ? ctl.signal : undefined,
      credentials: 'omit', referrerPolicy: 'no-referrer'
    }).then(function (rep) {
      if (minuteur) clearTimeout(minuteur);
      return lireReponse(rep, opt);
    }, function () {
      if (minuteur) clearTimeout(minuteur);
      throw Erreur(0, 'reseau', 'Pas de connexion', true);
    });
  }

  var enCours = null;
  function rafraichir() {
    if (!session) return Promise.reject(Erreur(401, 'non_connecte', 'Session expirée'));
    if (enCours) return enCours;
    enCours = appeler('POST', '/auth/v1/token?grant_type=refresh_token', { json: { refresh_token: session.refresh_token } })
      .then(function (r) { ecrireSession(normaliser(r)); return session; })
      .catch(function (e) {
        /* jeton de renouvellement refusé : la session est perdue. Une simple coupure réseau ne la détruit pas. */
        if (e.statut >= 400 && e.statut < 500) { ecrireSession(null); throw Erreur(401, 'session_expiree', 'Session expirée'); }
        throw e;
      })
      .then(function (s) { enCours = null; return s; }, function (e) { enCours = null; throw e; });
    return enCours;
  }
  function jeton() {
    if (!session) return Promise.reject(Erreur(401, 'non_connecte', 'Non connecté'));
    if (session.expire - Date.now() < 60000) return rafraichir().then(function (s) { return s.access_token; });
    return Promise.resolve(session.access_token);
  }
  function authentifie(methode, chemin, opt) {
    opt = opt || {};
    return jeton().then(function (j) {
      opt.jeton = j;
      return appeler(methode, chemin, opt);
    }).catch(function (e) {
      if (e && e.statut === 401 && !opt.reessaye && session) {
        opt.reessaye = true;
        return rafraichir().then(function () { return authentifie(methode, chemin, opt); });
      }
      throw e;
    });
  }

  /* ---- comptes ---- */
  function inscrire(d) {
    return appeler('POST', '/auth/v1/signup', {
      json: { email: d.email, password: d.mdp, data: { role: d.role, nom: d.nom, telephone: d.telephone || '', centre: d.centre || '', fonction: d.fonction || '' } }
    }).then(function (r) {
      if (r && r.access_token) { ecrireSession(normaliser(r)); return { session: true }; }
      return { session: false }; /* confirmation par e-mail demandée par le projet */
    });
  }
  function connecter(email, mdp) {
    return appeler('POST', '/auth/v1/token?grant_type=password', { json: { email: email, password: mdp } })
      .then(function (r) { ecrireSession(normaliser(r)); return session; });
  }
  function deconnecter() {
    var j = session && session.access_token;
    ecrireSession(null);
    if (!j) return Promise.resolve();
    return appeler('POST', '/auth/v1/logout?scope=local', { jeton: j, delai: 8000 }).catch(function () { /* sans effet : la session locale est déjà effacée */ });
  }
  function changerMotDePasse(mdp) {
    return authentifie('PUT', '/auth/v1/user', { json: { password: mdp } });
  }
  /* Mot de passe oublié : Supabase envoie un e-mail avec un lien qui rouvre le site (adresse « Site URL » du projet). */
  function recuperer(email) {
    return appeler('POST', '/auth/v1/recover', { json: { email: email } }).then(function () { return null; });
  }
  /* Lecture du lien reçu : les jetons arrivent après le # de l'adresse. Le jeton est vérifié auprès de Supabase avant d'ouvrir la session. */
  function ouvrirLien(hash) {
    var p = {};
    try {
      String(hash || '').replace(/^#/, '').split('&').forEach(function (kv) {
        var i = kv.indexOf('=');
        if (i > 0) p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
      });
    } catch (e) { return Promise.resolve({ erreur: 'lien' }); }
    if (p.error || p.error_code) return Promise.resolve({ erreur: String(p.error_code || p.error) });
    if (p.type !== 'recovery' || !p.access_token || !p.refresh_token) return Promise.resolve(null);
    return appeler('GET', '/auth/v1/user', { jeton: p.access_token }).then(function (u) {
      if (!u || typeof u.id !== 'string') throw Erreur(401, 'lien', 'Lien invalide');
      ecrireSession(normaliser({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: p.expires_in, expires_at: p.expires_at, user: u }));
      return { ok: true };
    });
  }

  /* ---- données ---- */
  function majProfil(champs) {
    return authentifie('PATCH', '/rest/v1/profils?id=eq.' + encodeURIComponent(session.user.id), { json: filtrer(champs, ['nom', 'telephone', 'centre', 'fonction']), entetes: { Prefer: 'return=representation' } })
      .then(function (r) { if (!Array.isArray(r) || !r[0]) throw Erreur(404, 'introuvable', 'Profil introuvable'); return r[0]; });
  }
  function profil() {
    return authentifie('GET', '/rest/v1/profils?select=*&id=eq.' + encodeURIComponent(session.user.id))
      .then(function (r) { return Array.isArray(r) && r[0] ? r[0] : null; });
  }
  function fiches() {
    var tout = [];
    function page(depart) {
      return authentifie('GET', '/rest/v1/fiches?select=*&order=cree_le.asc,id.asc&limit=1000&offset=' + depart).then(function (r) {
        r = Array.isArray(r) ? r : [];
        tout = tout.concat(r);
        return r.length === 1000 && tout.length < 6000 ? page(depart + 1000) : tout;
      });
    }
    return page(0);
  }
  var COLONNES_AJOUT = ['type', 'nom', 'sexe', 'naissance', 'parent', 'tel', 'cpn1', 'faits'];
  var COLONNES_MAJ = ['nom', 'sexe', 'naissance', 'parent', 'tel', 'cpn1', 'faits'];
  function filtrer(obj, colonnes) {
    var out = {};
    colonnes.forEach(function (c) { if (obj[c] !== undefined && obj[c] !== null) out[c] = obj[c]; });
    return out;
  }
  function creerFiche(rec) {
    return authentifie('POST', '/rest/v1/fiches', { json: filtrer(rec, COLONNES_AJOUT), entetes: { Prefer: 'return=representation' } })
      .then(function (r) { if (!Array.isArray(r) || !r[0]) throw Erreur(500, 'vide', 'Fiche non enregistrée'); return r[0]; });
  }
  function importerFiches(liste) {
    var lignes = liste.map(function (r) {
      return { type: r.type, nom: r.nom, sexe: r.sexe || null, naissance: r.naissance || null, parent: r.parent || '', tel: r.tel || '', cpn1: r.cpn1 || null, faits: r.faits || {} };
    });
    return authentifie('POST', '/rest/v1/fiches', { json: lignes, entetes: { Prefer: 'return=representation' } })
      .then(function (r) { return Array.isArray(r) ? r : []; });
  }
  function idSur(id) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(id))) throw Erreur(400, 'id', 'Identifiant invalide');
    return encodeURIComponent(id);
  }
  function majFiche(id, champs) {
    return authentifie('PATCH', '/rest/v1/fiches?id=eq.' + idSur(id), { json: filtrer(champs, COLONNES_MAJ), entetes: { Prefer: 'return=representation' } })
      .then(function (r) { if (!Array.isArray(r) || !r[0]) throw Erreur(404, 'introuvable', 'Fiche introuvable'); return r[0]; });
  }
  function supprimerFiche(id) {
    return authentifie('DELETE', '/rest/v1/fiches?id=eq.' + idSur(id));
  }
  function rpc(nom, args) {
    return authentifie('POST', '/rest/v1/rpc/' + encodeURIComponent(nom), { json: args || {} });
  }

  /* ---- preuves (photos de justificatif des agents) ---- */
  var CHEMIN_PREUVE = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,80}$/;
  function envoyerPreuve(blob) {
    var chemin = session.user.id + '/preuve-' + Date.now().toString(36) + '.jpg';
    return authentifie('POST', '/storage/v1/object/preuves/' + chemin, { corps: blob, entetes: { 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, delai: 60000 })
      .then(function () { return rpc('deposer_preuve', { p_chemin: chemin }); })
      .then(function () { return chemin; });
  }
  function lirePreuve(chemin) {
    if (!CHEMIN_PREUVE.test(String(chemin))) return Promise.reject(Erreur(400, 'chemin', 'Chemin invalide'));
    return authentifie('GET', '/storage/v1/object/authenticated/preuves/' + chemin, { blob: true, delai: 40000 });
  }
  function supprimerPreuve(chemin) {
    if (!CHEMIN_PREUVE.test(String(chemin))) return Promise.reject(Erreur(400, 'chemin', 'Chemin invalide'));
    return authentifie('DELETE', '/storage/v1/object/preuves/' + chemin);
  }
  function supprimerCompte() {
    return rpc('supprimer_mon_compte').then(function () { ecrireSession(null); });
  }

  /* ---- messages en français pour chaque erreur ---- */
  function message(e) {
    if (!e) return 'Une erreur est survenue.';
    if (e.reseau) return 'Pas de connexion internet. Réessayez quand le réseau revient.';
    var c = String(e.code || '').toLowerCase(), m = String(e.message || '').toLowerCase();
    if (c === 'invalid_credentials' || c === 'invalid_grant' || m.indexOf('invalid login') !== -1) return 'E-mail ou mot de passe incorrect.';
    if (c === 'user_already_exists' || c === 'email_exists' || m.indexOf('already registered') !== -1) return 'Un compte existe déjà avec cet e-mail. Connectez-vous.';
    if (c === 'weak_password') return 'Mot de passe trop faible. Choisissez-en un plus long.';
    if (c === 'email_not_confirmed') return 'Confirmez d’abord votre e-mail, puis connectez-vous.';
    if (c === 'signup_disabled') return 'Les inscriptions sont fermées pour le moment.';
    if (c === 'validation_failed' || c === 'email_address_invalid') return 'Vérifiez l’adresse e-mail.';
    if (e.statut === 429 || c.indexOf('rate_limit') !== -1) return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
    if (c === 'p0002') return 'Ce compte est introuvable ou ne peut pas être modifié.';
    if (c === '54000') return 'Limite de fiches atteinte pour ce compte.';
    if (c === '42501' || e.statut === 403) return 'Accès refusé pour ce compte.';
    if (e.statut === 413) return 'La photo est trop lourde.';
    if (e.statut === 415) return 'Ce format de photo n’est pas accepté.';
    if (e.statut === 401) return 'Votre session a expiré. Reconnectez-vous.';
    if (e.statut >= 500) return 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.';
    return 'Une erreur est survenue' + (c ? ' (' + c + ')' : '') + '.';
  }

  return {
    configure: configure, probleme: problemeConfig,
    session: function () { return session; },
    inscrire: inscrire, connecter: connecter, deconnecter: deconnecter, changerMotDePasse: changerMotDePasse,
    recuperer: recuperer, ouvrirLien: ouvrirLien, majProfil: majProfil,
    profil: profil, fiches: fiches, creerFiche: creerFiche, majFiche: majFiche, supprimerFiche: supprimerFiche,
    importerFiches: importerFiches, rpc: rpc,
    envoyerPreuve: envoyerPreuve, lirePreuve: lirePreuve, supprimerPreuve: supprimerPreuve,
    supprimerCompte: supprimerCompte, message: message
  };
})();

/* ==== INTERFACE : comptes, espaces parent et agent, validation des agents ==== */
(function () {
  'use strict';

  var cfg = window.CARNET_CONFIG || {};
  var memo = {};

  /* ---------- petit stockage local (copie hors connexion, code PIN) ---------- */
  function lire(k) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }
    catch (e) { return memo[k] != null ? memo[k] : null; }
  }
  function ecrire(k, v) {
    memo[k] = v;
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function effacer(k) {
    delete memo[k];
    try { localStorage.removeItem(k); } catch (e) { /* sans effet */ }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function maj(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function up(s) { return String(s == null ? '' : s).toLocaleUpperCase('fr-FR'); }
  function sansAccent(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function initiales(nom) {
    var m = String(nom).trim().split(/\s+/).filter(Boolean);
    if (!m.length) return '?';
    return (m[0].charAt(0) + (m.length > 1 ? m[1].charAt(0) : '')).toUpperCase();
  }
  function couleurAvatar(nom) {
    var h = 0, s = String(nom);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 5;
    return 'av' + h;
  }

  var fmtLong = function (t) { return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t); };
  var fmtJour = function (t) { return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(t); };
  var fmtCourt = function (t) { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(t); };
  var fmtMois = function (t) { return new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' }).format(t).replace('.', '').toUpperCase(); };

  function svg(corps, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (extra || 2.2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + corps + '</svg>';
  }
  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_CHEVRON = '<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_CLOCHE = svg('<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 004 0"/>');
  var ICON_CADENAS = svg('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>');
  var ICON_LISTE = svg('<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>', 2);
  var ICON_REGISTRE = svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M9 12h6M9 16h4"/>', 2);
  var ICON_COMPTE = svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.7-4 3.7-6 7.5-6s6.8 2 7.5 6"/>', 2);
  var ICON_ADMIN = svg('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', 2);
  var ICON_PARENT = svg('<circle cx="9" cy="8" r="3"/><path d="M3.5 20c.5-3.5 3-5.5 5.5-5.5s5 2 5.5 5.5"/><circle cx="17.5" cy="10" r="2.2"/><path d="M16 15.2c2.5-.3 4.5 1.3 5 4.3"/>', 2);
  var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="13" stroke-dasharray="4 3"/><path d="M10.5 16.5l4 4 7-8.5"/></svg>';
  var ART = '<svg class="hero-art" viewBox="0 0 96 96" aria-hidden="true"><path d="M48 8l32 12v22c0 22-14 38-32 46C30 80 16 64 16 42V20z" fill="#FFFFFF" fill-opacity="0.94"/><path d="M33 47l11 11 21-23" fill="none" stroke="#FF7A1A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="82" cy="12" r="5" fill="#FFFFFF" fill-opacity="0.75"/><circle cx="10" cy="72" r="3.5" fill="#FFFFFF" fill-opacity="0.65"/></svg>';

  /* ---------- données ---------- */
  var PROFIL = null;      /* le compte connecté */
  var DATA = [];          /* ses fiches */
  var ignorees = 0;
  var ADMIN = { filtre: 'en_attente', liste: null, erreur: '', refus: null, nb: 0 };
  var photo = { blob: null, url: '' };
  var blobs = [];

  var CHEMIN_PREUVE = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,80}$/;
  var UUID = /^[0-9a-f-]{36}$/;
  var FONCTIONS = ['Infirmier(ère)', 'Sage-femme / Maïeuticien', 'Médecin', 'Agent de vaccination', 'Étudiant(e) en santé', 'Autre'];

  /* Tout ce qui vient du réseau ou du stockage est traité comme non fiable : forme, dates et textes sont revérifiés. */
  function dateOk(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && toISO(parseISO(d)) === d; }
  var CLES_ENFANT = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];
  var CLES_MERE = ['td1', 'td2', 'td3', 'td4', 'td5'];
  function valider(r) {
    if (!r || typeof r !== 'object') return null;
    if (r.type !== 'enfant' && r.type !== 'mere') return null;
    var id = String(r.id == null ? '' : r.id);
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return null;
    var nom = up(String(r.nom == null ? '' : r.nom)).slice(0, 80);
    if (!nom) return null;
    var out = { id: id, type: r.type, nom: nom, tel: String(r.tel == null ? '' : r.tel).slice(0, 30), faits: {} };
    var cles;
    if (r.exemple === true) out.exemple = true;
    if (r.type === 'enfant') {
      if ((r.sexe !== 'F' && r.sexe !== 'M') || !dateOk(r.naissance)) return null;
      out.sexe = r.sexe; out.naissance = r.naissance; out.parent = up(String(r.parent == null ? '' : r.parent)).slice(0, 80);
      cles = CLES_ENFANT;
    } else {
      if (!dateOk(r.cpn1)) return null;
      out.cpn1 = r.cpn1;
      cles = CLES_MERE;
    }
    if (r.faits && typeof r.faits === 'object') {
      cles.forEach(function (k) { if (dateOk(r.faits[k])) out.faits[k] = r.faits[k]; });
    }
    return out;
  }
  function validerProfil(p) {
    if (!p || typeof p !== 'object') return null;
    if (p.role !== 'agent' && p.role !== 'parent') return null;
    if (typeof p.id !== 'string' || !UUID.test(p.id)) return null;
    return {
      id: p.id, role: p.role,
      nom: up(String(p.nom || '')).slice(0, 80),
      telephone: String(p.telephone || '').slice(0, 30),
      centre: String(p.centre || '').slice(0, 120),
      fonction: String(p.fonction || '').slice(0, 60),
      statut: p.statut === 'valide' || p.statut === 'refuse' ? p.statut : 'en_attente',
      motif: String(p.motif_refus || p.motif || '').slice(0, 300),
      preuve: typeof p.preuve === 'string' && CHEMIN_PREUVE.test(p.preuve) ? p.preuve : '',
      est_admin: p.est_admin === true
    };
  }
  function validerDemande(d) {
    if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !UUID.test(d.id)) return null;
    var p = validerProfil({ id: d.id, role: 'agent', nom: d.nom, telephone: d.telephone, centre: d.centre, fonction: d.fonction, statut: d.statut, motif_refus: d.motif_refus, preuve: d.preuve });
    if (!p) return null;
    p.email = String(d.email || '').slice(0, 160);
    p.cree = Date.parse(d.cree_le) || 0;
    return p;
  }
  function actif() { return !!PROFIL && PROFIL.statut === 'valide'; }
  function role() { return PROFIL ? PROFIL.role : 'parent'; }

  function enrichir(rec) {
    var items = planifier(rec), p = prochainDe(items);
    return { rec: rec, items: items, p: p, st: p ? statutDe(p, aujourdhui()) : null };
  }

  /* ---------- copie gardée sur le téléphone pour consulter sans internet ---------- */
  var CLE_COPIE = 'carnetpev.copie.v2';
  function copieEcrire() {
    if (!PROFIL) return;
    ecrire(CLE_COPIE, { uid: PROFIL.id, profil: PROFIL, fiches: DATA });
  }
  function copieLire(uid) {
    var c = lire(CLE_COPIE);
    if (!c || c.uid !== uid) return null;
    var p = validerProfil(c.profil);
    if (!p || p.id !== uid) return null;
    return { profil: p, fiches: Array.isArray(c.fiches) ? c.fiches.map(valider).filter(Boolean) : [] };
  }
  function nettoyerLocal(uid) {
    effacer(CLE_COPIE);
    if (uid) { effacer('carnetpev.pin.u.' + uid); effacer('carnetpev.essais.u.' + uid); }
  }

  /* ---------- état de l'écran ---------- */
  var S = {
    ecran: 'chargement', role: 'parent', id: null, recherche: '', ouvertFait: null, confirmSuppr: false,
    pinMode: 'creer', oubli: false, horsLigne: false, remplacer: false, confirmAnc: false,
    note: { m: '', t: 'info' }, occupe: false, probleme: ''
  };
  function reinit() { S.ouvertFait = null; S.confirmSuppr = false; }
  function noter(m, t) { S.note = { m: m || '', t: t || 'info' }; }

  /* ---------- code PIN par compte (garde les curieux à distance sur un téléphone partagé) ---------- */
  /* Le code ne chiffre pas les données : il verrouille l'écran. Le vrai verrou est le compte. */
  var deverrouille = false;
  var TOURS = 150000;
  var absentDepuis = 0;
  function pinCle() { return 'carnetpev.pin.u.' + (PROFIL ? PROFIL.id : ''); }
  function essaiCle() { return 'carnetpev.essais.u.' + (PROFIL ? PROFIL.id : ''); }
  function pinExiste() { var p = PROFIL && lire(pinCle()); return !!(p && p.h); }
  function verrouActif() { return actif() && pinExiste() && !deverrouille; }
  function octetsHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function selAleatoire() {
    try { var a = new Uint8Array(16); window.crypto.getRandomValues(a); return octetsHex(a); }
    catch (e) { return String(Math.random()).slice(2) + Date.now().toString(16); }
  }
  function lentDispo() { return !!(window.crypto && window.crypto.subtle && window.TextEncoder); }
  function hacherSimple(pin, sel) {
    var texte = 'carnetpev:' + sel + ':' + pin;
    try {
      if (lentDispo()) return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)).then(octetsHex);
    } catch (e) { /* repli ci-dessous */ }
    var h1 = 5381, h2 = 52711;
    for (var i = 0; i < texte.length; i++) { var c = texte.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31) ^ c; }
    return Promise.resolve('x' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16));
  }
  /* PBKDF2-SHA-256 à 150 000 tours : ralentit toute attaque par essais répétés */
  function hacherLent(pin, sel, tours) {
    var enc = new TextEncoder();
    return window.crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
      .then(function (cle) { return window.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(sel), iterations: tours }, cle, 256); })
      .then(octetsHex);
  }
  function nouveauCode(pin) {
    var sel = selAleatoire();
    if (lentDispo()) return hacherLent(pin, sel, TOURS).then(function (h) { return { s: sel, h: h, a: 'p2', n: TOURS }; });
    return hacherSimple(pin, sel).then(function (h) { return { s: sel, h: h }; });
  }
  function verifierPin(pin) {
    var p = lire(pinCle());
    if (!p || !p.h) return Promise.resolve(false);
    var calcul = (p.a === 'p2' && lentDispo()) ? hacherLent(pin, p.s, p.n || TOURS) : hacherSimple(pin, p.s);
    return calcul.then(function (h) { return h === p.h; }).catch(function () { return false; });
  }
  function essaisLire() { var e = lire(essaiCle()) || {}; return { n: Number(e.n) || 0, jusqua: Number(e.jusqua) || 0 }; }
  function essaisEcrire(n, jusqua) { ecrire(essaiCle(), { n: n, jusqua: jusqua }); }
  function dureeLongue(sec) {
    if (sec < 90) return sec + ' seconde' + (sec > 1 ? 's' : '');
    if (sec < 5400) return Math.ceil(sec / 60) + ' minutes';
    var h = Math.ceil(sec / 3600);
    return h + ' heure' + (h > 1 ? 's' : '');
  }

  /* ---------- fabrique de champs de formulaire ---------- */
  function champ(id, libelle, o) {
    o = o || {};
    var cls = [];
    if (o.maj) cls.push('maj');
    if (o.mdp) cls.push('mdp');
    var a = ' id="' + id + '" type="' + (o.type || 'text') + '"';
    if (cls.length) a += ' class="' + cls.join(' ') + '"';
    if (o.maj) a += ' autocapitalize="characters" spellcheck="false"';
    if (o.type === 'email') a += ' inputmode="email" autocapitalize="none" spellcheck="false"';
    if (o.type === 'tel') a += ' inputmode="tel"';
    a += ' autocomplete="' + (o.auto || 'off') + '"';
    if (o.max) a += ' maxlength="' + o.max + '"';
    if (o.ph) a += ' placeholder="' + esc(o.ph) + '"';
    if (o.val != null) a += ' value="' + esc(o.val) + '"';
    return '<label class="champ"><span>' + esc(libelle) + '</span><input' + a + '>' + (o.aide ? '<span class="aide">' + esc(o.aide) + '</span>' : '') + '</label>';
  }
  function choixFonction(id, courante) {
    return '<label class="champ"><span>Fonction</span><select id="' + id + '"><option value="">Choisir…</option>' +
      FONCTIONS.map(function (f) { return '<option value="' + esc(f) + '"' + (f === courante ? ' selected' : '') + '>' + esc(f) + '</option>'; }).join('') + '</select></label>';
  }
  function voirMdp() {
    return '<label class="case"><input type="checkbox" class="voir-mdp"><span>Afficher le mot de passe</span></label>';
  }
  function champPin(id, libelle) {
    return '<label class="champ"><span>' + libelle + '</span><input class="pin" id="' + id + '" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>';
  }
  var ERREUR = '<p class="erreur" data-erreur role="alert"></p>';

  /* ---------- vues communes ---------- */
  function entete(titre, sous, hero, stats) {
    var marque = '<div class="marque">' + LOGO + '<div><b>Carnet PEV</b><small>Programme élargi de vaccination · Côte d’Ivoire</small></div></div>';
    var h1 = '<h1 id="titre" tabindex="-1">' + esc(titre) + '</h1>';
    var s = sous ? '<p class="' + (hero ? 'sous-titre' : 'muted') + '">' + esc(sous) + '</p>' : '';
    if (hero) return '<header class="hero">' + ART + marque + h1 + s + (stats || '') + '</header>';
    return '<header class="entete">' + marque + h1 + s + '</header>';
  }
  function bandeau() {
    var h = '';
    if (S.horsLigne && PROFIL) {
      h += '<div class="bandeau info" role="status">Pas de connexion : vous voyez la dernière copie de vos fiches, en lecture seule. <button type="button" class="lien" data-act="reessayer">Réessayer</button></div>';
    }
    if (S.note.m) {
      var al = S.note.t === 'alerte';
      h += '<p class="bandeau ' + (al ? 'alerte' : 'info') + '" role="' + (al ? 'alert' : 'status') + '">' + esc(S.note.m) + '</p>';
    }
    return h;
  }
  function retourBtn(act, texte) {
    return '<button type="button" class="retour" data-act="' + act + '">' + ICON_CHEVRON + (texte || 'Retour') + '</button>';
  }
  function pastille(e) {
    if (!e.p) return '<span class="pastille ok">Calendrier complet</span>';
    var st = e.st, t = esc(statutTexte(st));
    if (st.t === 'retard') return '<span class="pastille late">' + t + '</span>';
    if (st.t === 'aujourdhui' || st.jours <= 7) return '<span class="pastille soon">' + t + '</span>';
    return '<span class="pastille calm">' + t + '</span>';
  }
  function pastilleStatut(s) {
    if (s === 'valide') return '<span class="pastille ok">Validé</span>';
    if (s === 'refuse') return '<span class="pastille late">Refusé</span>';
    return '<span class="pastille soon">En attente</span>';
  }
  function contactHTML() {
    var c = String(cfg.contact || '').trim().slice(0, 80);
    if (!c) return '';
    var chiffres = c.replace(/\D/g, '');
    if (chiffres.length >= 8 && !/@/.test(c)) {
      return '<a class="btn bloc" href="https://wa.me/' + esc(numeroWA(c)) + '" target="_blank" rel="noopener noreferrer">Écrire à l’administrateur (WhatsApp)</a>';
    }
    return '<p class="muted">Contact : <b>' + esc(c) + '</b></p>';
  }
  function confidentialiteHTML() {
    return '<details class="panneau"><summary>Confidentialité de vos informations</summary>' +
      '<p>Votre compte et vos fiches sont enregistrés sur des serveurs sécurisés (Supabase). Chaque compte ne voit que ses propres fiches : un autre parent, un autre agent ou un visiteur n’y a pas accès.</p>' +
      '<p>Les agents de santé sont validés par l’administrateur de l’application avant d’accéder au registre. Leur justificatif n’est vu que par l’administrateur.</p>' +
      '<p>Vous pouvez supprimer votre compte à tout moment depuis l’onglet Compte : vos fiches sont alors effacées.</p></details>';
  }

  /* ---------- écrans avant connexion ---------- */
  function vueConfig() {
    var causes = {
      vide: 'Le site n’est pas encore relié à sa base de données. Il manque l’adresse et la clé publique du projet dans le fichier config.js.',
      adresse: 'L’adresse du projet dans config.js n’est pas valide. Elle doit ressembler à https://abcdefghij.supabase.co',
      cle: 'La clé publique dans config.js semble incomplète. Copiez-la en entier depuis Supabase.',
      secrete: 'La clé collée dans config.js est une clé SECRÈTE. Retirez-la tout de suite : elle donnerait tous les droits à n’importe quel visiteur du site. Utilisez la clé publique (anon ou publishable) et changez la clé secrète dans Supabase.'
    };
    return entete('Configuration à terminer', '', false) +
      '<div class="vide"><h2>Le site ne peut pas encore s’ouvrir</h2><p class="muted">' + esc(causes[Api.probleme] || causes.vide) + '</p></div>';
  }
  function vueChargement() {
    return entete('Ouverture…', '', false) + '<div class="vide"><h2>Un instant</h2><p class="muted">Ouverture de votre espace personnel.</p></div>';
  }
  function vueProbleme() {
    return entete('Connexion impossible', '', false) +
      '<div class="vide"><h2>Votre espace ne s’est pas ouvert</h2><p class="muted">' + esc(S.probleme || 'Une erreur est survenue.') + '</p></div>' +
      '<div class="actions"><button type="button" class="btn primary bloc" data-act="reessayer">Réessayer</button>' +
      '<button type="button" class="btn bloc" data-act="deconnexion">Se déconnecter</button></div>';
  }
  function vueAccueil() {
    var h = entete('Bienvenue', 'Chaque personne a son espace personnel pour suivre les vaccins : parents, agents de santé.', true);
    h += '<div class="actions"><button type="button" class="btn primary bloc" data-act="vers-connexion">Se connecter</button></div>';
    h += '<section class="creer" aria-label="Créer un compte"><h2>Pas encore de compte ?</h2>' +
      '<button type="button" class="choix" data-act="vers-inscription" data-role="parent"><span class="ico">' + ICON_PARENT + '</span>' +
      '<span class="corps"><b>Je suis parent</b><small>Suivre les vaccins de mes enfants ou ma grossesse</small></span>' + ICON_CHEVRON + '</button>' +
      '<button type="button" class="choix" data-act="vers-inscription" data-role="agent"><span class="ico">' + ICON_ADMIN + '</span>' +
      '<span class="corps"><b>Je suis agent de santé</b><small>Registre des enfants et des femmes enceintes. Un justificatif est demandé.</small></span>' + ICON_CHEVRON + '</button></section>';
    h += confidentialiteHTML();
    return h;
  }
  function vueConnexion() {
    return retourBtn('vers-accueil') + entete('Se connecter', 'Entrez l’e-mail et le mot de passe de votre compte.', false) +
      '<form id="form-connexion" class="carte-form" novalidate>' +
      champ('c-email', 'Adresse e-mail', { type: 'email', auto: 'email', max: 120 }) +
      champ('c-mdp', 'Mot de passe', { type: 'password', mdp: true, auto: 'current-password', max: 72 }) + voirMdp() +
      ERREUR + '<button type="submit" class="btn primary bloc">Se connecter</button>' +
      '<button type="button" class="lien" data-act="vers-recup">Mot de passe oublié ?</button></form>' +
      '<div class="actions"><p class="muted centre">Pas encore de compte ?</p>' +
      '<button type="button" class="btn bloc" data-act="vers-inscription" data-role="parent">Créer un compte parent</button>' +
      '<button type="button" class="btn bloc" data-act="vers-inscription" data-role="agent">Créer un compte agent de santé</button></div>';
  }
  function vueInscription() {
    var ag = S.role === 'agent';
    var h = retourBtn('vers-accueil') + entete(ag ? 'Compte agent de santé' : 'Compte parent',
      ag ? 'Réservé aux professionnels et aux étudiants en santé. Après l’inscription, vous enverrez une photo de votre carte ou d’un justificatif.' : 'Pour suivre les vaccins de vos enfants ou votre propre calendrier.', false);
    h += '<form id="form-inscription" class="carte-form" novalidate>' +
      champ('i-nom', ag ? 'Nom et prénoms' : 'Votre nom ou prénom', { maj: true, auto: 'name', max: 80 }) +
      champ('i-email', 'Adresse e-mail', { type: 'email', auto: 'email', max: 120, aide: 'Elle sert à vous connecter.' }) +
      champ('i-tel', ag ? 'Téléphone (WhatsApp)' : 'Téléphone (facultatif)', { type: 'tel', auto: 'tel', max: 30, ph: '07 00 00 00 00' });
    if (ag) {
      h += champ('i-centre', 'Centre de santé ou école de formation', { max: 120, auto: 'organization' }) + choixFonction('i-fonction', '');
    }
    h += champ('i-mdp', 'Mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72, aide: '8 caractères au minimum.' }) +
      champ('i-mdp2', 'Confirmez le mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72 }) + voirMdp() +
      '<label class="case"><input type="checkbox" id="i-accord"><span>' + (ag
        ? 'J’accepte que mes informations soient conservées dans mon compte et que mon justificatif soit examiné par l’administrateur de l’application.'
        : 'J’accepte que mon nom, mon e-mail et les fiches que j’enregistre soient conservés dans mon compte pour afficher mes rendez-vous de vaccination.') + '</span></label>' +
      ERREUR + '<button type="submit" class="btn primary bloc">Créer mon compte</button></form>';
    h += '<button type="button" class="lien gris" data-act="vers-connexion">J’ai déjà un compte</button>';
    return h;
  }
  function vueRecup() {
    return retourBtn('vers-connexion') + entete('Mot de passe oublié', 'Entrez l’e-mail de votre compte. Vous recevrez un lien pour choisir un nouveau mot de passe.', false) +
      '<form id="form-recup" class="carte-form" novalidate>' + champ('r-email', 'Adresse e-mail', { type: 'email', auto: 'email', max: 120 }) +
      ERREUR + '<button type="submit" class="btn primary bloc">Envoyer le lien</button></form>' +
      '<p class="note">Le message peut mettre quelques minutes à arriver. Pensez à regarder dans les courriers indésirables.</p>' + contactHTML();
  }
  function vueNouveauMdp() {
    var s = Api.session();
    return entete('Nouveau mot de passe', '', false) +
      '<p class="note">Compte concerné : <b>' + esc(s ? s.user.email : '') + '</b>. Si ce n’est pas le vôtre, annulez.</p>' +
      '<form id="form-nouveau-mdp" class="carte-form" novalidate>' +
      champ('n-mdp', 'Nouveau mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72, aide: '8 caractères au minimum.' }) +
      champ('n-mdp2', 'Confirmez le mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72 }) + voirMdp() +
      ERREUR + '<div class="actions"><button type="submit" class="btn primary bloc">Enregistrer</button>' +
      '<button type="button" class="btn bloc" data-act="deconnexion">Annuler</button></div></form>';
  }

  /* ---------- agent en attente ou refusé ---------- */
  function formPreuve(titre) {
    return '<form id="form-preuve" class="carte-form" novalidate><h2>' + esc(titre) + '</h2>' +
      '<p class="muted">Photographiez votre carte d’étudiant ou de service, ou tout document qui montre votre nom et votre qualité. La photo doit être nette et lisible. Elle n’est vue que par l’administrateur.</p>' +
      '<label class="champ"><span>Photo du justificatif</span><input type="file" id="preuve-fichier" accept="image/*"></label>' +
      '<div id="apercu" class="apercu" aria-live="polite"></div>' + ERREUR +
      '<button type="submit" class="btn primary bloc">Envoyer la photo</button></form>';
  }
  function vueAttente() {
    var p = PROFIL, h = '';
    if (p.statut === 'refuse') {
      h += entete('Demande refusée', 'Votre accès au registre n’a pas été accordé.', true);
      h += '<section class="statut-carte refuse"><h2>Motif</h2><p>' + esc(p.motif || 'Aucun motif précisé.') + '</p></section>';
      h += formPreuve('Envoyer un nouveau justificatif');
      h += contactHTML();
    } else {
      h += entete('Vérification en cours', 'Votre compte agent est créé. Il sera ouvert dès que l’administrateur aura vérifié votre justificatif.', true);
      if (p.preuve && !S.remplacer) {
        h += '<section class="statut-carte attente"><h2>Justificatif envoyé</h2><p>Merci. Revenez plus tard ou appuyez sur « Vérifier mon statut ».</p>' +
          '<div id="zone-ma-preuve"><button type="button" class="btn bloc" data-act="voir-ma-preuve">Voir la photo envoyée</button></div></section>';
        h += '<div class="actions"><button type="button" class="btn primary bloc" data-act="reessayer">Vérifier mon statut</button>' +
          '<button type="button" class="btn bloc" data-act="remplacer">Envoyer une autre photo</button></div>';
        h += contactHTML();
      } else {
        h += formPreuve('Envoyez votre justificatif');
        if (p.preuve) h += '<button type="button" class="lien gris" data-act="annuler-remplacer">Annuler</button>';
      }
    }
    h += '<div class="actions"><button type="button" class="lien gris" data-act="aller-compte">Mon compte et déconnexion</button></div>';
    return h;
  }

  /* ---------- registre et espace parent ---------- */
  function ligne(e) {
    var r = e.rec, auj = aujourdhui();
    var sous = r.type === 'enfant'
      ? (r.sexe === 'F' ? 'Fille' : 'Garçon') + ' · ' + ageTexte(parseISO(r.naissance), auj)
      : 'Femme enceinte · vaccin Td';
    var prochain = e.p ? 'Prochain : ' + e.p.label + ' · ' + fmtCourt(e.p.date) : 'Tous les vaccins sont faits';
    return '<button type="button" class="ligne" data-act="ouvrir" data-id="' + esc(r.id) + '">' +
      '<span class="avatar ' + couleurAvatar(r.nom) + '" aria-hidden="true">' + esc(initiales(r.nom)) + '</span>' +
      '<span class="corps"><span class="nom">' + esc(r.nom) + '</span>' +
      '<span class="sous">' + esc(sous) + '</span>' + pastille(e) +
      '<span class="sous">' + esc(prochain) + '</span></span>' + ICON_CHEVRON + '</button>';
  }
  function trier(liste) {
    var cle = function (e) { return e.p ? e.p.date : 8.64e15; };
    return liste.sort(function (a, b) { return cle(a) - cle(b); });
  }
  function listeHTML() {
    var ag = role() === 'agent';
    var tout = trier(DATA.map(enrichir));
    var q = sansAccent(S.recherche.trim());
    var vus = q ? tout.filter(function (e) { return sansAccent(e.rec.nom + ' ' + (e.rec.parent || '')).indexOf(q) !== -1; }) : tout;
    if (!tout.length) {
      return '<div class="vide"><h2>Aucune fiche pour le moment</h2><p class="muted">' +
        (ag ? 'Enregistrez une naissance ou une femme enceinte pour voir ses rendez-vous.' : 'Ajoutez votre enfant avec sa date de naissance pour voir ses rendez-vous.') + '</p></div>';
    }
    if (!vus.length) return '<div class="vide"><h2>Aucun résultat</h2><p class="muted">Vérifiez l’orthographe du nom.</p></div>';
    return vus.map(ligne).join('');
  }
  /* fiches gardées par l'ancienne version de l'application (sur ce téléphone seulement) */
  function cleAncienne() { return 'carnetpev.' + role() + '.v1'; }
  function anciennesFiches() {
    var brut = lire(cleAncienne());
    if (!brut || !Array.isArray(brut.items)) return [];
    var reelles = brut.items.map(valider).filter(function (r) { return r && !r.exemple; });
    if (!reelles.length) effacer(cleAncienne());   /* il ne restait que les fiches d'exemple */
    return reelles;
  }
  function importHTML(anc) {
    var n = anc.length, pl = n > 1;
    var h = '<section class="import"><h2>' + n + ' fiche' + (pl ? 's' : '') + ' trouvée' + (pl ? 's' : '') + ' sur ce téléphone</h2>' +
      '<p>Elle' + (pl ? 's ont' : ' a') + ' été enregistrée' + (pl ? 's' : '') + ' avec l’ancienne version de l’application. Voulez-vous l' + (pl ? 'es' : 'a') + ' ajouter à votre compte ?</p><div class="actions">' +
      '<button type="button" class="btn primary bloc" data-act="importer">Ajouter à mon compte</button>';
    if (S.confirmAnc) {
      h += '<p class="erreur">Effacer ces fiches de ce téléphone sans les ajouter ? C’est définitif.</p>' +
        '<button type="button" class="btn danger bloc" data-act="anc-oui">Oui, effacer</button><button type="button" class="btn bloc" data-act="anc-non">Non, les garder</button>';
    } else {
      h += '<button type="button" class="lien gris" data-act="anc-effacer">Les effacer de ce téléphone</button>';
    }
    return h + '</div></section>';
  }
  function vueListe() {
    var ag = role() === 'agent', tout = DATA.map(enrichir);
    var retard = tout.filter(function (e) { return e.st && e.st.t === 'retard'; }).length;
    var semaine = tout.filter(function (e) { return e.st && (e.st.t === 'aujourdhui' || (e.st.t === 'avenir' && e.st.jours <= 7)); }).length;
    var h = '';
    if (ag) {
      var stats = tout.length
        ? '<div class="hero-stats"><span class="chip-h' + (retard ? ' late' : '') + '">' + retard + ' en retard</span>' +
          '<span class="chip-h">' + semaine + ' cette semaine</span>' +
          '<span class="chip-h">' + tout.length + ' fiche' + (tout.length > 1 ? 's' : '') + '</span></div>'
        : '';
      h += entete('Registre', 'Enfants et femmes enceintes suivis', true, stats);
      if (!S.horsLigne) h += '<button type="button" class="btn primary bloc" data-act="nouveau">' + ICON_PLUS + 'Nouvelle fiche</button>';
      if (tout.length) {
        h += '<label class="champ"><span>Chercher un nom</span><input class="recherche" id="recherche" type="search" autocomplete="off" value="' + esc(S.recherche) + '"></label>';
      }
    } else {
      h += entete('Mes rendez-vous', 'Les vaccins de mes enfants, avec les prochaines dates', true);
      var alertes = trier(tout.slice()).filter(function (e) { return e.st && (e.st.t === 'retard' || e.st.t === 'aujourdhui' || e.st.jours <= 7); });
      if (alertes.length) {
        h += '<div class="alertes" role="status">' + alertes.map(function (e) {
          var late = e.st.t === 'retard';
          return '<div class="alerte' + (late ? ' late' : '') + '"><span class="ico">' + ICON_CLOCHE + '</span><span><b>' + esc(e.rec.nom) + '</b> · ' + esc(statutTexte(e.st)) + ' · ' + esc(fmtJour(e.p.date)) +
            '<br>Vaccins : ' + esc(e.p.v.join(', ')) + '</span></div>';
        }).join('') + '</div>';
      }
      if (!S.horsLigne) h += '<button type="button" class="btn primary bloc" data-act="nouveau">' + ICON_PLUS + 'Ajouter mon enfant</button>';
    }
    if (!S.horsLigne) {
      var anc = anciennesFiches();
      if (anc.length) h += importHTML(anc);
    }
    h += '<div class="liste" id="liste">' + listeHTML() + '</div>';
    if (ignorees > 0) h += '<p class="note" role="status">' + ignorees + (ignorees > 1 ? ' fiches illisibles ont été ignorées.' : ' fiche illisible a été ignorée.') + '</p>';
    h += '<p class="note">Vos fiches sont enregistrées dans votre compte et visibles par vous seul. Les dates sont calculées d’après les calendriers PEV (nourrisson) et Td (femme enceinte). Le carnet de santé et l’agent de santé font foi.</p>';
    return h;
  }

  function vueNouveau() {
    var ag = role() === 'agent', auj = toISO(aujourdhui());
    var h = retourBtn('retour') + entete(ag ? 'Nouvelle fiche' : 'Ajouter', ag ? 'Choisissez le type de fiche' : 'Dites-nous qui vous voulez suivre', false);
    h += '<form id="form" class="carte-form" novalidate>';
    h += '<fieldset class="seg" role="radiogroup" aria-label="Type de fiche">' +
      '<label><input class="sr" type="radio" name="type" id="type-enfant" value="enfant" checked><span>' + (ag ? 'Enfant' : 'Mon enfant') + '</span></label>' +
      '<label><input class="sr" type="radio" name="type" id="type-mere" value="mere"><span>' + (ag ? 'Femme enceinte' : 'Je suis enceinte') + '</span></label></fieldset>';

    h += '<fieldset id="g-enfant">' +
      '<label class="champ"><span>' + (ag ? 'Nom et prénoms de l’enfant' : 'Prénom de l’enfant') + '</span><input type="text" id="f-nom" class="maj" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="80"></label>' +
      '<fieldset class="sexe" role="radiogroup" aria-label="Sexe de l’enfant">' +
      '<label><input class="sr" type="radio" name="sexe" id="sexe-f" value="F"><span>Fille</span></label>' +
      '<label><input class="sr" type="radio" name="sexe" id="sexe-m" value="M"><span>Garçon</span></label></fieldset>' +
      '<label class="champ"><span>Date de naissance</span><input type="date" id="f-naiss" max="' + auj + '"></label>' +
      '<label class="case"><input type="checkbox" id="f-naiss-fait" checked><span>Les vaccins de la naissance (DN HépB, BCG, VPO 0) sont déjà faits</span></label>';
    if (ag) {
      h += '<label class="champ"><span>Parent ou tuteur</span><input type="text" id="f-parent" class="maj" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="80"></label>' +
        '<label class="champ"><span>Téléphone du parent</span><input type="tel" id="f-tel" inputmode="tel" autocomplete="off" maxlength="30" placeholder="07 00 00 00 00"><span class="aide">Sert à envoyer le rappel par WhatsApp.</span></label>';
    }
    h += '</fieldset>';

    h += '<fieldset id="g-mere" hidden disabled>' +
      '<label class="champ"><span>' + (ag ? 'Nom et prénoms' : 'Mon prénom') + '</span><input type="text" id="m-nom" class="maj" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="80"></label>' +
      '<label class="champ"><span>Date de la 1ère CPN (Td 1)</span><input type="date" id="m-cpn" value="' + auj + '"></label>' +
      '<label class="case"><input type="checkbox" id="m-td1" checked><span>Le Td 1 a déjà été donné ce jour-là</span></label>';
    if (ag) {
      h += '<label class="champ"><span>Téléphone</span><input type="tel" id="m-tel" inputmode="tel" autocomplete="off" maxlength="30" placeholder="07 00 00 00 00"></label>';
    }
    h += '</fieldset>';

    h += ERREUR + '<div class="actions"><button type="submit" class="btn primary bloc">Enregistrer</button>' +
      '<button type="button" class="btn bloc" data-act="retour">Annuler</button></div></form>';
    return h;
  }

  function blocFait(cle, minISO) {
    if (S.ouvertFait !== cle) return '';
    var auj = toISO(aujourdhui());
    return '<div class="fait-form"><label class="champ"><span>Date de vaccination</span>' +
      '<input type="date" id="fait-date" value="' + auj + '" max="' + auj + '" min="' + esc(minISO) + '"></label>' + ERREUR +
      '<div class="rang-btn"><button type="button" class="btn primary" data-act="valider-fait" data-k="' + esc(cle) + '">Valider</button>' +
      '<button type="button" class="btn" data-act="annuler-fait">Annuler</button></div></div>';
  }

  /* ---------- messages de rappel ---------- */
  function numeroWA(tel) {
    var d = String(tel || '').replace(/\D/g, '').replace(/^00/, '');
    if (!d) return '';
    return d.length >= 11 ? d : '225' + d;
  }
  function messageRappel(rec, p, st, r) {
    var date = fmtLong(p.date), vacc = p.v.join(', ');
    if (rec.type === 'enfant') {
      var intro = r === 'agent' ? 'Bonjour' + (rec.parent ? ' ' + rec.parent : '') + ', ' : '';
      var corps = st.t === 'retard'
        ? 'rappel de vaccination : le rendez-vous de ' + rec.nom + ' prévu le ' + date + ' (' + p.label + ') n’a pas encore eu lieu. Merci de passer au centre de santé dès que possible. Vaccins prévus : ' + vacc + '. Pensez à apporter le carnet de santé.'
        : 'rappel de vaccination : ' + rec.nom + ' a rendez-vous le ' + date + ' (' + p.label + '). Vaccins prévus : ' + vacc + '. Pensez à apporter le carnet de santé.';
      return maj(intro + corps);
    }
    if (r === 'agent') {
      return 'Bonjour ' + rec.nom + ', rappel : votre dose ' + p.label + ' (vaccin contre le tétanos et la diphtérie) est prévue le ' + date + '. Pensez à apporter votre carnet de santé.';
    }
    return 'Rappel : ma dose ' + p.label + ' (tétanos et diphtérie) est prévue le ' + date + '.';
  }

  function vueFiche() {
    var ag = role() === 'agent', r = role();
    var rec = DATA.filter(function (x) { return x.id === S.id; })[0];
    if (!rec) { S.ecran = 'liste'; return vueListe(); }
    var e = enrichir(rec), auj = aujourdhui();
    var minISO = rec.type === 'enfant' ? rec.naissance : rec.cpn1;
    var h = retourBtn('retour');

    var meta;
    if (rec.type === 'enfant') {
      meta = (rec.sexe === 'F' ? 'Fille' : 'Garçon') + ' · ' + (rec.sexe === 'F' ? 'née' : 'né') + ' le ' + fmtCourt(parseISO(rec.naissance)) + ' · ' + ageTexte(parseISO(rec.naissance), auj);
    } else {
      meta = 'Femme enceinte · 1ère CPN le ' + fmtCourt(parseISO(rec.cpn1));
    }
    h += '<header class="identite"><h1 id="titre" tabindex="-1">' + esc(rec.nom) + '</h1><p>' + esc(meta) + '</p>' +
      (ag && (rec.parent || rec.tel) ? '<p>' + esc([rec.parent ? 'Parent : ' + rec.parent : '', rec.tel ? 'Tél. : ' + rec.tel : ''].filter(Boolean).join(' · ')) + '</p>' : '') + '</header>';

    var ecriture = !S.horsLigne;
    if (e.p) {
      var p = e.p, st = e.st, etat = st.t === 'retard' ? 'retard' : 'avenir';
      var msg = messageRappel(rec, p, st, r);
      var num = ag ? numeroWA(rec.tel) : '';
      var wa = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
      var sousl = p.rang ? (p.sub ? p.sub + ' · ' : '') + p.rang + ' contact' : p.sub;
      h += '<section class="prochain" data-etat="' + etat + '" aria-label="Prochain rendez-vous">' +
        '<p class="eyebrow">Prochain rendez-vous</p>' +
        '<div class="prochain-ligne"><div class="feuille"><span class="mois">' + esc(fmtMois(p.date)) + '</span><span class="jour">' + new Date(p.date).getUTCDate() + '</span><span class="an">' + new Date(p.date).getUTCFullYear() + '</span></div>' +
        '<div><p class="quand">' + esc(maj(fmtJour(p.date))) + '</p><p class="rel">' + esc(statutTexte(st)) + '</p><p class="sous">' + esc(p.label + (sousl ? ' · ' + sousl : '')) + '</p></div></div>' +
        '<ul class="vaccins">' + p.v.map(function (v) { return '<li><b>' + esc(v) + '</b><span>Protège contre : ' + esc(infoVaccin(v)) + '</span></li>'; }).join('') + '</ul>' +
        (p.note ? '<p class="sous">' + esc(p.note) + '</p>' : '') +
        (ecriture ? blocFait(p.k, minISO) : '') +
        '<div class="actions">' +
        (ecriture && S.ouvertFait !== p.k ? '<button type="button" class="btn primary bloc" data-act="fait" data-k="' + esc(p.k) + '">Marquer comme fait</button>' : '') +
        '<a class="btn bloc" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">' + (ag ? 'Rappel WhatsApp' : 'Partager par WhatsApp') + '</a>' +
        (ag && !num ? '<p class="sous">Ajoutez le numéro du parent pour envoyer le rappel directement.</p>' : '') +
        '<details class="msg" id="det-msg"><summary>Voir le message de rappel</summary><textarea id="msg-txt" readonly rows="5">' + esc(msg) + '</textarea></details>' +
        '<button type="button" class="btn bloc" data-act="copier" id="btn-copier">Copier le message</button>' +
        '</div></section>';
      if (!ag) {
        h += '<section class="rappel-cal" aria-label="Alertes sur ce téléphone"><h2>' + ICON_CLOCHE + 'Être alerté sur ce téléphone</h2>' +
          '<p>Ajoutez tous les rendez-vous à venir au calendrier du téléphone. Vous recevrez une alerte la veille à 8 h et le jour même à 7 h, même sans internet.</p>' +
          '<button type="button" class="btn primary bloc" data-act="calendrier">Ajouter les rappels au calendrier</button>' +
          '<p class="muted petit" id="cal-info" role="status" aria-live="polite"></p>' +
          '<p class="muted petit">Les rappels portent le nom inscrit sur la fiche et restent dans le calendrier de ce téléphone. Si votre calendrier est synchronisé avec Google ou iCloud, ils y seront aussi.</p></section>';
      }
    } else {
      h += '<section class="prochain" data-etat="complet"><p class="eyebrow">Calendrier</p><h2>Tous les vaccins du calendrier sont faits.</h2>' +
        '<p class="sous">Vérifiez toujours le carnet de santé avec l’agent de santé.</p></section>';
    }

    h += '<section class="section-frise"><h2>Calendrier complet</h2><ol class="frise">' + e.items.map(function (it) {
      var s = statutDe(it, auj), estP = e.p && it.k === e.p.k;
      var cls = it.fait ? 'fait' : (s.t === 'retard' ? 'retard' : (estP ? 'courant' : ''));
      var txt;
      if (it.fait) txt = '<span class="st-fait">Fait le ' + esc(fmtCourt(parseISO(it.fait))) + '</span>';
      else if (s.t === 'retard') txt = '<span class="st-retard">' + esc(statutTexte(s)) + '</span>';
      else if (estP) txt = '<span class="st-courant">Prochain rendez-vous</span>';
      else txt = '<span class="muted">' + esc(statutTexte(s)) + '</span>';
      var sousl = it.rang ? (it.sub ? it.sub + ' · ' : '') + it.rang + ' contact' : it.sub;
      var action = '';
      if (ecriture) {
        if (it.fait) action = '<button type="button" class="lien gris" data-act="defaire" data-k="' + esc(it.k) + '">Retirer la date</button>';
        else if (!estP) action = S.ouvertFait === it.k ? blocFait(it.k, minISO) : '<button type="button" class="lien" data-act="fait" data-k="' + esc(it.k) + '">Marquer comme fait</button>';
      }
      return '<li class="' + cls + '"><span class="marqueur" aria-hidden="true">' + (it.fait ? ICON_CHECK : esc(it.num)) + '</span>' +
        '<div class="titre-ligne"><b>' + esc(it.label) + '</b><span class="muted petit">' + esc(sousl || '') + '</span></div>' +
        '<p class="date">' + esc(fmtCourt(it.date)) + ' · ' + txt + '</p>' +
        '<p class="vlist">' + esc(it.note ? it.note : it.v.join(' · ')) + '</p>' + action + '</li>';
    }).join('') + '</ol></section>';

    if (ecriture) {
      h += '<div class="zone-suppr">' + (S.confirmSuppr
        ? '<p class="erreur">Supprimer cette fiche ? Cette action est définitive.</p><div class="actions"><button type="button" class="btn danger bloc" data-act="suppr-oui">Oui, supprimer</button><button type="button" class="btn bloc" data-act="suppr-non">Non, garder</button></div>'
        : '<button type="button" class="lien gris" data-act="suppr">' + (ag ? 'Supprimer cette fiche' : 'Retirer de ma liste') + '</button>') + '</div>';
    }
    return h;
  }

  /* ---------- verrou par code ---------- */
  function vueVerrou() {
    var ag = role() === 'agent';
    var h = entete('Espace verrouillé', ag ? 'Entrez votre code pour ouvrir le registre' : 'Entrez votre code pour voir vos rendez-vous', true);
    h += '<form id="form-verrou" class="carte-form" novalidate>' + champPin('pin-saisie', 'Code à 4 chiffres') +
      ERREUR + '<button type="submit" class="btn primary bloc">Ouvrir</button>';
    if (S.oubli) {
      h += '<p class="erreur">Se déconnecter et retirer le code de ce téléphone ? Vos fiches restent dans votre compte : il suffira de vous reconnecter.</p>' +
        '<div class="actions"><button type="button" class="btn danger bloc" data-act="pin-oubli-oui">Oui, me déconnecter</button>' +
        '<button type="button" class="btn bloc" data-act="pin-oubli-non">Non, annuler</button></div>';
    } else {
      h += '<button type="button" class="lien gris" data-act="pin-oubli">Code oublié ?</button>';
    }
    return h + '</form>';
  }
  function vuePin() {
    var creer = S.pinMode === 'creer';
    var h = retourBtn('aller-compte') + entete(creer ? 'Créer un code' : 'Retirer le code', creer ? 'Ce code sera demandé à chaque ouverture de l’application' : 'Entrez le code actuel pour le retirer', false);
    h += '<form id="form-pin" class="carte-form" novalidate>' +
      (creer ? champPin('pin-1', 'Choisissez un code à 4 chiffres') + champPin('pin-2', 'Confirmez le code') : champPin('pin-1', 'Code actuel')) +
      ERREUR + '<div class="actions"><button type="submit" class="btn primary bloc">' + (creer ? 'Enregistrer le code' : 'Retirer le code') + '</button>' +
      '<button type="button" class="btn bloc" data-act="aller-compte">Annuler</button></div></form>';
    return h;
  }
  function securiteHTML() {
    var a = pinExiste();
    return '<section class="securite" aria-label="Code de verrouillage"><div class="etat">' + ICON_CADENAS + (a ? 'L’application est protégée par un code' : 'Pas de code de verrouillage') + '</div>' +
      '<p>' + (a ? 'Le code est demandé à chaque ouverture et après 2 minutes d’absence.' : 'Ajoutez un code à 4 chiffres pour que personne d’autre ne puisse ouvrir votre espace si vous prêtez votre téléphone.') + '</p>' +
      '<div class="actions">' + (a
        ? '<button type="button" class="btn bloc" data-act="verrouiller">Verrouiller maintenant</button><button type="button" class="lien gris" data-act="pin-retirer">Retirer le code</button>'
        : '<button type="button" class="btn bloc" data-act="pin-creer">Créer un code</button>') + '</div></section>';
  }

  /* ---------- compte ---------- */
  function vueCompte() {
    var p = PROFIL, ag = p.role === 'agent', s = Api.session();
    var h = (actif() ? '' : retourBtn('retour-attente'));
    h += entete('Mon compte', ag ? 'Agent de santé' + (p.est_admin ? ' · administrateur' : '') : 'Parent', false);
    h += '<section class="carte-compte"><span class="avatar ' + couleurAvatar(p.nom) + '" aria-hidden="true">' + esc(initiales(p.nom)) + '</span>' +
      '<div class="corps"><b class="nom">' + esc(p.nom) + '</b><span class="sous">' + esc(s ? s.user.email : '') + '</span>' +
      (ag ? '<span class="sous">' + esc([p.fonction, p.centre].filter(Boolean).join(' · ')) + '</span>' + pastilleStatut(p.statut) : '') + '</div></section>';

    h += '<details class="panneau"><summary>Modifier mes informations</summary><form id="form-profil" class="carte-form" novalidate>' +
      champ('p-nom', 'Nom', { maj: true, max: 80, val: p.nom, auto: 'name' }) +
      champ('p-tel', 'Téléphone', { type: 'tel', max: 30, val: p.telephone, auto: 'tel' }) +
      (ag ? champ('p-centre', 'Centre de santé ou école', { max: 120, val: p.centre }) + choixFonction('p-fonction', p.fonction) : '') +
      ERREUR + '<button type="submit" class="btn primary bloc">Enregistrer</button></form></details>';

    h += '<details class="panneau"><summary>Changer le mot de passe</summary><form id="form-mdp" class="carte-form" novalidate>' +
      champ('m-mdp', 'Nouveau mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72, aide: '8 caractères au minimum.' }) +
      champ('m-mdp2', 'Confirmez le mot de passe', { type: 'password', mdp: true, auto: 'new-password', max: 72 }) + voirMdp() +
      ERREUR + '<button type="submit" class="btn primary bloc">Changer le mot de passe</button></form></details>';

    if (actif()) {
      h += securiteHTML();
      h += '<p class="note">Pour que vous puissiez consulter vos fiches sans internet, une copie est gardée sur ce téléphone. Elle est effacée quand vous vous déconnectez.</p>';
    }
    h += '<div class="actions"><button type="button" class="btn bloc" data-act="deconnexion">Se déconnecter</button></div>';

    if (!p.est_admin) {
      h += '<section class="zone-danger"><h2>Supprimer mon compte</h2>' +
        '<p class="muted">Votre compte' + (actif() ? ' et toutes vos fiches seront effacés' : ' sera effacé') + ' définitivement. Cette action ne peut pas être annulée.</p>';
      if (S.confirmCompte) {
        h += '<form id="form-suppr-compte" class="carte-form" novalidate>' +
          champ('s-conf', 'Écrivez SUPPRIMER pour confirmer', { max: 12, maj: true }) + ERREUR +
          '<div class="actions"><button type="submit" class="btn danger bloc">Supprimer définitivement</button>' +
          '<button type="button" class="btn bloc" data-act="suppr-compte-non">Annuler</button></div></form>';
      } else {
        h += '<button type="button" class="btn danger bloc" data-act="suppr-compte">Supprimer mon compte</button>';
      }
      h += '</section>';
    }
    h += confidentialiteHTML();
    return h;
  }

  /* ---------- validation des agents (administrateur) ---------- */
  function trouverDemande(id) {
    return (ADMIN.liste || []).filter(function (d) { return d.id === id; })[0];
  }
  function carteDemande(d) {
    var id = esc(d.id), tel = d.telephone;
    var h = '<article class="demande" data-id="' + id + '"><div class="demande-tete"><span class="avatar ' + couleurAvatar(d.nom) + '" aria-hidden="true">' + esc(initiales(d.nom)) + '</span>' +
      '<div class="corps"><b class="nom">' + esc(d.nom) + '</b>' + pastilleStatut(d.statut) + '</div></div>' +
      '<dl class="infos"><div><dt>E-mail</dt><dd>' + esc(d.email) + '</dd></div>' +
      '<div><dt>Téléphone</dt><dd>' + (tel ? esc(tel) : '—') + '</dd></div>' +
      '<div><dt>Centre</dt><dd>' + esc(d.centre || '—') + '</dd></div>' +
      '<div><dt>Fonction</dt><dd>' + esc(d.fonction || '—') + '</dd></div>' +
      (d.cree ? '<div><dt>Demande du</dt><dd>' + esc(fmtCourt(d.cree)) + '</dd></div>' : '') +
      (d.statut === 'refuse' && d.motif ? '<div><dt>Motif du refus</dt><dd>' + esc(d.motif) + '</dd></div>' : '') + '</dl>';
    if (tel && numeroWA(tel)) {
      h += '<a class="lien" href="https://wa.me/' + esc(numeroWA(tel)) + '" target="_blank" rel="noopener noreferrer">Contacter par WhatsApp</a>';
    }
    if (d.preuve) {
      h += '<div class="preuve-zone" id="pz-' + id + '"><button type="button" class="btn bloc" data-act="voir-preuve" data-id="' + id + '">Voir la photo du justificatif</button></div>';
    } else {
      h += '<p class="muted">Aucune photo envoyée' + (d.statut === 'valide' ? ' (ou effacée après validation).' : ' pour l’instant.') + '</p>';
    }
    if (PROFIL && d.id === PROFIL.id) {
      h += '<p class="muted">C’est votre propre compte.</p>';
    } else if (ADMIN.refus === d.id) {
      h += '<form class="form-refus carte-form" id="form-refus" data-id="' + id + '" novalidate>' +
        '<label class="champ"><span>Motif (vu par la personne)</span><input type="text" id="refus-motif" maxlength="300" autocomplete="off" placeholder="Ex. photo illisible, document non valable"></label>' +
        ERREUR + '<div class="actions"><button type="submit" class="btn danger bloc">Confirmer le refus</button>' +
        '<button type="button" class="btn bloc" data-act="annuler-refus">Annuler</button></div></form>';
    } else {
      h += '<div class="actions">';
      if (d.statut !== 'valide') {
        if (d.preuve) h += '<label class="case"><input type="checkbox" id="eff-' + id + '" checked><span>Effacer la photo après validation (recommandé)</span></label>';
        h += '<button type="button" class="btn primary bloc" data-act="valider-agent" data-id="' + id + '">Valider cet agent</button>';
      }
      h += '<button type="button" class="btn ' + (d.statut === 'valide' ? 'danger ' : '') + 'bloc" data-act="refuser-agent" data-id="' + id + '">' + (d.statut === 'valide' ? 'Retirer l’accès' : 'Refuser') + '</button></div>';
    }
    return h + '</article>';
  }
  function vueAdmin() {
    var h = entete('Demandes d’agents', 'Vérifiez le justificatif de chaque personne avant de valider.', true);
    h += '<div class="filtres" role="group" aria-label="Filtrer les demandes">' + [['en_attente', 'En attente'], ['valide', 'Validés'], ['refuse', 'Refusés']].map(function (f) {
      return '<button type="button" data-act="filtre" data-f="' + f[0] + '" aria-pressed="' + (ADMIN.filtre === f[0]) + '">' + f[1] + (f[0] === 'en_attente' && ADMIN.nb ? ' (' + ADMIN.nb + ')' : '') + '</button>';
    }).join('') + '</div>';
    if (ADMIN.erreur) h += '<p class="erreur" role="alert">' + esc(ADMIN.erreur) + '</p><button type="button" class="btn bloc" data-act="filtre" data-f="' + esc(ADMIN.filtre) + '">Réessayer</button>';
    else if (ADMIN.liste === null) h += '<div class="vide"><h2>Chargement…</h2></div>';
    else if (!ADMIN.liste.length) h += '<div class="vide"><h2>Aucune demande ici</h2><p class="muted">' + (ADMIN.filtre === 'en_attente' ? 'Toutes les demandes ont été traitées.' : 'Rien à afficher pour ce filtre.') + '</p></div>';
    else h += ADMIN.liste.map(carteDemande).join('');
    return h;
  }

  /* ---------- rendu ---------- */
  var $app = document.getElementById('app');
  var $nav = document.getElementById('nav');
  var $navIn = document.getElementById('nav-in');

  function vueErreur() {
    return '<div class="vide"><h2>Un problème est survenu</h2><p class="muted">Cette page n’a pas pu s’afficher. Vos fiches n’ont pas été effacées.</p>' +
      '<button type="button" class="btn primary bloc" data-act="retour">Revenir à l’accueil</button></div>';
  }
  function vueCourante() {
    var e = S.ecran;
    if (e === 'config') return vueConfig();
    if (e === 'chargement') return vueChargement();
    if (e === 'probleme') return vueProbleme();
    if (e === 'nouveau-mdp') return vueNouveauMdp();
    if (!PROFIL) {
      if (e === 'connexion') return vueConnexion();
      if (e === 'inscription') return vueInscription();
      if (e === 'recup') return vueRecup();
      return vueAccueil();
    }
    if (e === 'compte') return vueCompte();
    if (!actif()) return vueAttente();
    if (e === 'pin') return vuePin();
    if (e === 'admin' && PROFIL.est_admin) return vueAdmin();
    if (e === 'nouveau') return vueNouveau();
    if (e === 'fiche') return vueFiche();
    return vueListe();
  }
  function onglets() {
    if (!actif()) return [];
    var t = [{ k: 'liste', t: role() === 'agent' ? 'Registre' : 'Rendez-vous', ico: role() === 'agent' ? ICON_REGISTRE : ICON_LISTE }];
    if (PROFIL.est_admin) t.push({ k: 'admin', t: 'Demandes', ico: ICON_ADMIN, n: ADMIN.nb });
    t.push({ k: 'compte', t: 'Compte', ico: ICON_COMPTE });
    return t;
  }
  function ongletActif() {
    var e = S.ecran;
    if (e === 'admin') return 'admin';
    if (e === 'compte' || e === 'pin') return 'compte';
    return 'liste';
  }
  function libererBlobs() {
    blobs.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { /* sans effet */ } });
    blobs = [];
    if (photo.url) { try { URL.revokeObjectURL(photo.url); } catch (e) { /* sans effet */ } }
    photo = { blob: null, url: '' };
  }
  function render(haut) {
    libererBlobs();
    var page, verrou = false;
    try {
      if (PROFIL && S.ecran !== 'chargement' && S.ecran !== 'config' && verrouActif()) { verrou = true; page = vueVerrou(); }
      else page = vueCourante();
    } catch (e) {
      page = vueErreur();
      if (window.console && console.error) console.error(e);
    }
    $app.innerHTML = bandeau() + page;
    var t = verrou ? [] : onglets();
    $nav.hidden = !t.length;
    $navIn.className = 'nav-in n' + Math.max(t.length, 1);
    var cur = ongletActif();
    $navIn.innerHTML = t.map(function (o) {
      return '<button type="button" data-act="tab" data-tab="' + o.k + '"' + (o.k === cur ? ' aria-current="page"' : '') + '>' + o.ico + '<span>' + esc(o.t) + '</span>' +
        (o.n ? '<i class="badge" aria-label="' + o.n + ' en attente">' + o.n + '</i>' : '') + '</button>';
    }).join('');
    if (haut) {
      window.scrollTo(0, 0);
      var ti = document.getElementById('titre');
      if (ti) { try { ti.focus({ preventScroll: true }); } catch (e) { /* sans effet */ } }
    }
    if (verrou) { var fp = document.getElementById('pin-saisie'); if (fp) { try { fp.focus({ preventScroll: true }); } catch (e) { /* sans effet */ } } }
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function valBrut(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function recCourante() { return DATA.filter(function (r) { return r.id === S.id; })[0]; }
  function afficherErreur(m, ctx) {
    var el = (ctx || $app).querySelector('[data-erreur]');
    if (el) { el.textContent = m; return; }
    noter(m, 'alerte'); render(false);
  }
  /* un seul envoi à la fois : le bouton est bloqué pendant la demande */
  function lancer(zone, fn) {
    if (S.occupe) return;
    var b = zone && (zone.matches && zone.matches('button') ? zone : (zone.querySelector ? zone.querySelector('button[type="submit"]') : null));
    var txt = b ? b.textContent : '';
    S.occupe = true;
    if (b) { b.disabled = true; b.textContent = 'Patientez…'; }
    var fin = function () { S.occupe = false; if (b && b.isConnected) { b.disabled = false; b.textContent = txt; } };
    Promise.resolve().then(fn).then(fin, function (e) { fin(); gererErreur(e, zone); });
  }
  function gererErreur(e, ctx) {
    if (e && e.statut === 401 && !Api.session()) { sortir('Votre session a expiré. Reconnectez-vous.'); return; }
    var scope = ctx && ctx.closest ? (ctx.closest('form, .fait-form, article') || ctx) : ctx;
    afficherErreur(Api.message(e), scope && scope.querySelector ? scope : undefined);
    if (e && (e.code === '42501' || e.statut === 403) && PROFIL) chargerProfil(null, true);
  }

  /* ---------- connexion, chargement, sortie ---------- */
  function sortir(message) {
    var uid = PROFIL ? PROFIL.id : (Api.session() ? Api.session().user.id : '');
    Api.deconnecter();
    nettoyerLocal(uid);
    PROFIL = null; DATA = []; ignorees = 0; deverrouille = false; S.horsLigne = false;
    ADMIN = { filtre: 'en_attente', liste: null, erreur: '', refus: null, nb: 0 };
    S.id = null; S.recherche = ''; S.oubli = false; S.confirmCompte = false; S.remplacer = false; reinit();
    noter(message || '', 'info');
    S.ecran = 'accueil';
    render(true);
  }
  function entrer(voulu) {
    if (!actif()) S.ecran = voulu === 'compte' ? 'compte' : 'attente';
    else if (voulu === 'admin' && PROFIL.est_admin) S.ecran = 'admin';
    else S.ecran = (voulu && voulu !== 'attente') ? voulu : 'liste';
  }
  function horsLigne() {
    var s = Api.session(), c = s && copieLire(s.user.id);
    if (!c) { S.probleme = 'Pas de connexion internet. Réessayez quand le réseau revient.'; S.ecran = 'probleme'; render(true); return; }
    PROFIL = c.profil; DATA = c.fiches; ignorees = 0; S.horsLigne = true;
    if (S.ecran === 'chargement' || S.ecran === 'probleme') S.ecran = actif() ? 'liste' : 'attente';
    render(true);
  }
  /* Charge le compte puis, s'il est actif, ses fiches. `voulu` : écran à ouvrir ensuite ; `discret` : sans effacer l'écran. */
  function chargerProfil(voulu, discret) {
    if (!Api.session()) { sortir(''); return Promise.resolve(); }
    return Api.profil().then(function (p) {
      var pr = validerProfil(p);
      if (!pr) { sortir('Compte introuvable. Connectez-vous ou créez un compte.'); return null; }
      var changement = !PROFIL || PROFIL.statut !== pr.statut;
      PROFIL = pr; S.horsLigne = false;
      if (!actif()) { DATA = []; ignorees = 0; copieEcrire(); entrer(voulu || S.ecran); render(true); return null; }
      return Api.fiches().then(function (rows) {
        DATA = rows.map(valider).filter(Boolean); ignorees = rows.length - DATA.length;
        copieEcrire();
        entrer(changement && !voulu ? 'liste' : (voulu || (discret ? S.ecran : 'liste')));
        render(true);
        if (PROFIL.est_admin) majCompteurAdmin();
      });
    }).catch(function (e) {
      if (e && e.reseau) { horsLigne(); return; }
      if (!Api.session()) { sortir('Votre session a expiré. Reconnectez-vous.'); return; }
      S.probleme = Api.message(e); S.ecran = 'probleme'; render(true);
    });
  }
  function majCompteurAdmin() {
    Api.rpc('liste_agents', { p_statut: 'en_attente' }).then(function (r) {
      ADMIN.nb = Array.isArray(r) ? r.length : 0;
      if (S.ecran !== 'admin') render(false);
    }).catch(function () { /* sans effet : le compteur reste à sa valeur */ });
  }
  function chargerAdmin() {
    ADMIN.liste = null; ADMIN.erreur = ''; render(false);
    return Api.rpc('liste_agents', { p_statut: ADMIN.filtre }).then(function (r) {
      ADMIN.liste = (Array.isArray(r) ? r : []).map(validerDemande).filter(Boolean);
      if (ADMIN.filtre === 'en_attente') ADMIN.nb = ADMIN.liste.length;
      render(false);
    }).catch(function (e) {
      if (e && e.statut === 401 && !Api.session()) { sortir('Votre session a expiré. Reconnectez-vous.'); return; }
      ADMIN.erreur = Api.message(e); ADMIN.liste = []; render(false);
    });
  }

  /* ---------- photo du justificatif ---------- */
  /* La photo est réduite et ré-encodée en JPEG : poids léger pour le réseau mobile, et les données cachées de l'appareil photo (lieu, modèle) disparaissent. */
  function reduirePhoto(fichier) {
    return new Promise(function (ok, ko) {
      if (!fichier || !/^image\//.test(fichier.type)) return ko(new Error('format'));
      if (fichier.size > 30 * 1024 * 1024) return ko(new Error('taille'));
      var url = URL.createObjectURL(fichier), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) return ko(new Error('format'));
        var k = Math.min(1, 1600 / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { if (b && b.size) ok(b); else ko(new Error('format')); }, 'image/jpeg', 0.8);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('format')); };
      img.src = url;
    });
  }
  function afficherBlob(zoneId, blob, alt) {
    var z = document.getElementById(zoneId);
    if (!z) return null;
    var url = URL.createObjectURL(blob);
    blobs.push(url);
    z.innerHTML = '<img class="photo" alt="' + esc(alt) + '" src="' + url + '">';
    return url;
  }

  /* ---------- actions ---------- */
  function mdpOk(m1, m2, ctx) {
    if (m1.length < 8) { afficherErreur('Le mot de passe doit avoir au moins 8 caractères.', ctx); return false; }
    if (m1.length > 72) { afficherErreur('Le mot de passe est trop long (72 caractères au plus).', ctx); return false; }
    if (m1 !== m2) { afficherErreur('Les deux mots de passe ne sont pas identiques.', ctx); return false; }
    return true;
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function soumettreConnexion(f) {
    var email = val('c-email').toLowerCase(), mdp = valBrut('c-mdp');
    if (!EMAIL.test(email)) return afficherErreur('Vérifiez l’adresse e-mail.', f);
    if (!mdp) return afficherErreur('Entrez votre mot de passe.', f);
    lancer(f, function () {
      return Api.connecter(email, mdp).then(function () {
        noter('');
        S.ecran = 'chargement'; render(true);
        return chargerProfil('liste');
      });
    });
  }
  function soumettreInscription(f) {
    var ag = S.role === 'agent';
    var d = { role: S.role, nom: up(val('i-nom')), email: val('i-email').toLowerCase(), telephone: val('i-tel'), centre: val('i-centre'), fonction: val('i-fonction'), mdp: valBrut('i-mdp') };
    if (!d.nom) return afficherErreur('Écrivez votre nom.', f);
    if (!EMAIL.test(d.email)) return afficherErreur('Vérifiez l’adresse e-mail.', f);
    if (ag) {
      if (d.telephone.replace(/\D/g, '').length < 8) return afficherErreur('Entrez un numéro de téléphone valide : l’administrateur peut vous joindre pour vérifier.', f);
      if (!d.centre) return afficherErreur('Indiquez votre centre de santé ou votre école.', f);
      if (FONCTIONS.indexOf(d.fonction) === -1) return afficherErreur('Choisissez votre fonction.', f);
    }
    if (!mdpOk(d.mdp, valBrut('i-mdp2'), f)) return;
    if (!document.getElementById('i-accord').checked) return afficherErreur('Cochez la case pour accepter.', f);
    lancer(f, function () {
      return Api.inscrire(d).then(function (r) {
        if (r.session) { noter(''); S.ecran = 'chargement'; render(true); return chargerProfil('liste'); }
        noter('Compte créé. Un e-mail de confirmation vous a été envoyé : ouvrez-le, puis connectez-vous.', 'info');
        S.ecran = 'connexion'; render(true);
      });
    });
  }
  function soumettreRecup(f) {
    var email = val('r-email').toLowerCase();
    if (!EMAIL.test(email)) return afficherErreur('Vérifiez l’adresse e-mail.', f);
    lancer(f, function () {
      return Api.recuperer(email).then(function () {
        noter('Si un compte existe avec cette adresse, un message vient d’être envoyé. Ouvrez le lien qu’il contient.', 'info');
        S.ecran = 'connexion'; render(true);
      });
    });
  }
  function soumettreNouveauMdp(f) {
    var m1 = valBrut('n-mdp');
    if (!mdpOk(m1, valBrut('n-mdp2'), f)) return;
    lancer(f, function () {
      return Api.changerMotDePasse(m1).then(function () {
        noter('Mot de passe modifié.', 'info');
        S.ecran = 'chargement'; render(true);
        return chargerProfil('liste');
      });
    });
  }
  function soumettreProfil(f) {
    var ag = role() === 'agent';
    var c = { nom: up(val('p-nom')), telephone: val('p-tel') };
    if (!c.nom) return afficherErreur('Le nom ne peut pas être vide.', f);
    if (ag) {
      c.centre = val('p-centre'); c.fonction = val('p-fonction');
      if (!c.centre) return afficherErreur('Indiquez votre centre de santé ou votre école.', f);
      if (FONCTIONS.indexOf(c.fonction) === -1) return afficherErreur('Choisissez votre fonction.', f);
    }
    lancer(f, function () {
      return Api.majProfil(c).then(function (row) {
        var pr = validerProfil(row);
        if (pr) { PROFIL = pr; copieEcrire(); }
        noter('Informations enregistrées.', 'info'); render(false);
      });
    });
  }
  function soumettreMdp(f) {
    var m1 = valBrut('m-mdp');
    if (!mdpOk(m1, valBrut('m-mdp2'), f)) return;
    lancer(f, function () {
      return Api.changerMotDePasse(m1).then(function () { noter('Mot de passe modifié.', 'info'); render(false); });
    });
  }
  function soumettrePreuve(f) {
    if (!photo.blob) return afficherErreur('Choisissez d’abord une photo.', f);
    var ancien = PROFIL.preuve, blob = photo.blob;
    lancer(f, function () {
      return Api.envoyerPreuve(blob).then(function () {
        if (ancien) Api.supprimerPreuve(ancien).catch(function () { /* l'ancienne photo reste, sans conséquence */ });
        S.remplacer = false;
        noter('Justificatif envoyé. L’administrateur va l’examiner.', 'info');
        return chargerProfil('attente');
      });
    });
  }
  function soumettreSupprCompte(f) {
    if (up(val('s-conf')) !== 'SUPPRIMER') return afficherErreur('Écrivez SUPPRIMER pour confirmer.', f);
    var uid = PROFIL.id, preuve = PROFIL.preuve;
    lancer(f, function () {
      var avant = preuve ? Api.supprimerPreuve(preuve).catch(function () { /* la photo sera effacée par l'administrateur */ }) : Promise.resolve();
      return avant.then(function () { return Api.supprimerCompte(); }).then(function () {
        nettoyerLocal(uid);
        PROFIL = null; DATA = []; deverrouille = false; S.confirmCompte = false; S.horsLigne = false;
        noter('Votre compte a été supprimé.', 'info');
        S.ecran = 'accueil'; render(true);
      });
    });
  }

  function soumettreFiche(f) {
    var ag = role() === 'agent', auj = aujourdhui();
    var type = document.querySelector('input[name="type"]:checked').value;
    var rec;
    if (type === 'enfant') {
      var nom = up(val('f-nom')), naiss = val('f-naiss');
      var sx = document.querySelector('input[name="sexe"]:checked');
      if (!nom) return afficherErreur('Écrivez le nom de l’enfant.', f);
      if (!sx) return afficherErreur('Choisissez fille ou garçon.', f);
      if (!naiss) return afficherErreur('Choisissez la date de naissance.', f);
      var tn = parseISO(naiss);
      if (tn > auj) return afficherErreur('La date de naissance ne peut pas être dans le futur.', f);
      if (tn < ajouterMois(auj, -216)) return afficherErreur('Cette date semble trop ancienne pour un enfant.', f);
      var fait = document.getElementById('f-naiss-fait').checked;
      rec = { type: 'enfant', nom: nom, sexe: sx.value, naissance: naiss, faits: fait ? { c1: naiss } : {} };
      if (ag) { rec.parent = up(val('f-parent')); rec.tel = val('f-tel'); }
    } else {
      var nm = up(val('m-nom')), cpn = val('m-cpn');
      if (!nm) return afficherErreur('Écrivez le nom.', f);
      if (!cpn) return afficherErreur('Choisissez la date de la 1ère CPN.', f);
      var tc = parseISO(cpn);
      if (tc > ajouterMois(auj, 12) || tc < ajouterMois(auj, -12)) return afficherErreur('Cette date semble incorrecte. Vérifiez l’année.', f);
      rec = { type: 'mere', nom: nm, cpn1: cpn, faits: {} };
      if (document.getElementById('m-td1').checked) {
        if (tc > auj) return afficherErreur('Le Td 1 ne peut pas être déjà donné à une date future.', f);
        rec.faits.td1 = cpn;
      }
      if (ag) rec.tel = val('m-tel');
    }
    lancer(f, function () {
      return Api.creerFiche(rec).then(function (row) {
        var v = valider(row);
        if (!v) throw new Error('fiche');
        DATA.push(v); copieEcrire();
        S.id = v.id; S.ecran = 'fiche'; reinit(); render(true);
      });
    });
  }
  function changerFaits(rec, modif) {
    var faits = {};
    Object.keys(rec.faits).forEach(function (k) { faits[k] = rec.faits[k]; });
    modif(faits);
    return Api.majFiche(rec.id, { faits: faits }).then(function (row) {
      var v = valider(row);
      if (!v) throw new Error('fiche');
      var i = DATA.indexOf(rec);
      if (i !== -1) DATA[i] = v;
      copieEcrire(); S.ouvertFait = null; render(false);
    });
  }

  function soumettreVerrou(f) {
    var e = essaisLire(), maintenant = Date.now();
    if (maintenant < e.jusqua) return afficherErreur('Trop d’essais. Réessayez dans ' + dureeLongue(Math.ceil((e.jusqua - maintenant) / 1000)) + '.', f);
    var pin = val('pin-saisie');
    if (!/^\d{4}$/.test(pin)) return afficherErreur('Entrez les 4 chiffres du code.', f);
    verifierPin(pin).then(function (ok) {
      if (ok) { effacer(essaiCle()); deverrouille = true; render(true); return; }
      var n = essaisLire().n + 1;
      if (n % 5 === 0) {
        var palier = n / 5, delai = palier === 1 ? 30 : (palier === 2 ? 300 : 3600);
        essaisEcrire(n, Date.now() + delai * 1000);
        afficherErreur('Code incorrect. Patientez ' + dureeLongue(delai) + ' avant de réessayer.', f);
      } else {
        var reste = 5 - (n % 5);
        essaisEcrire(n, 0);
        afficherErreur('Code incorrect. Il reste ' + reste + ' essai' + (reste > 1 ? 's' : '') + '.', f);
      }
      var c = document.getElementById('pin-saisie'); if (c) { c.value = ''; c.focus(); }
    });
  }
  function soumettrePin(f) {
    var creer = S.pinMode === 'creer', p1 = val('pin-1');
    if (!/^\d{4}$/.test(p1)) return afficherErreur(creer ? 'Choisissez un code de 4 chiffres.' : 'Entrez les 4 chiffres du code actuel.', f);
    if (creer) {
      if (p1 !== val('pin-2')) return afficherErreur('Les deux codes ne sont pas identiques.', f);
      nouveauCode(p1).then(function (c) {
        ecrire(pinCle(), c); effacer(essaiCle());
        deverrouille = true; S.ecran = 'compte'; render(true);
      });
    } else {
      verifierPin(p1).then(function (ok) {
        if (!ok) return afficherErreur('Code incorrect.', f);
        effacer(pinCle()); effacer(essaiCle()); deverrouille = false; S.ecran = 'compte'; render(true);
      });
    }
  }
  /* après 2 minutes hors de la page, le code est redemandé ; un agent en attente revoit son statut */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { absentDepuis = Date.now(); return; }
    var long = absentDepuis && Date.now() - absentDepuis > 120000;
    absentDepuis = 0;
    if (long && PROFIL) { deverrouille = false; if (verrouActif()) render(true); }
    if (PROFIL && !actif() && S.ecran === 'attente' && !S.occupe) chargerProfil('attente', true);
  });

  /* ---------- administrateur : actions ---------- */
  function validerAgent(b) {
    var id = b.dataset.id, d = trouverDemande(id);
    if (!d) return;
    var eff = document.getElementById('eff-' + id), effacerPhoto = !!(eff && eff.checked && d.preuve);
    lancer(b, function () {
      return Api.rpc('valider_agent', { p_id: id }).then(function () {
        if (!effacerPhoto) return null;
        return Api.supprimerPreuve(d.preuve).then(function () { return Api.rpc('oublier_preuve', { p_id: id }); })
          .catch(function () { noter('Agent validé, mais la photo n’a pas pu être effacée.', 'alerte'); });
      }).then(function () {
        if (!S.note.m) noter('Agent validé : ' + d.nom + '.', 'info');
        return chargerAdmin();
      });
    });
  }
  function refuserAgent(f) {
    var id = f.dataset.id, motif = val('refus-motif');
    if (!motif) return afficherErreur('Écrivez le motif du refus.', f);
    lancer(f, function () {
      return Api.rpc('refuser_agent', { p_id: id, p_motif: motif }).then(function () {
        ADMIN.refus = null; noter('Demande mise à jour.', 'info');
        return chargerAdmin();
      });
    });
  }

  /* ---------- événements ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var a = b.dataset.act, rec, f;
    var nav = function (ecran) { noter(''); S.ecran = ecran; S.oubli = false; S.confirmCompte = false; reinit(); render(true); };

    if (a === 'tab') {
      var k = b.dataset.tab;
      S.recherche = ''; S.id = null;
      if (k === 'admin') { ADMIN.filtre = 'en_attente'; ADMIN.refus = null; nav('admin'); chargerAdmin(); }
      else nav(k === 'compte' ? 'compte' : 'liste');
    }
    else if (a === 'vers-accueil') nav('accueil');
    else if (a === 'vers-connexion') nav('connexion');
    else if (a === 'vers-recup') nav('recup');
    else if (a === 'vers-inscription') { S.role = b.dataset.role === 'agent' ? 'agent' : 'parent'; nav('inscription'); }
    else if (a === 'deconnexion') sortir('');
    else if (a === 'reessayer') {
      noter('');
      if (PROFIL && !actif()) {
        chargerProfil('attente', true).then(function () {
          if (PROFIL && !actif() && PROFIL.statut === 'en_attente') { noter('Votre demande est toujours en cours de vérification.', 'info'); render(false); }
        });
      } else { S.ecran = 'chargement'; render(true); chargerProfil('liste'); }
    }
    else if (a === 'aller-compte') nav('compte');
    else if (a === 'retour-attente') nav('attente');
    else if (a === 'remplacer') { S.remplacer = true; render(false); }
    else if (a === 'annuler-remplacer') { S.remplacer = false; render(false); }
    else if (a === 'voir-ma-preuve') {
      lancer(b, function () {
        return Api.lirePreuve(PROFIL.preuve).then(function (blob) { afficherBlob('zone-ma-preuve', blob, 'Photo du justificatif envoyé'); });
      });
    }
    else if (a === 'nouveau') nav('nouveau');
    else if (a === 'retour') nav(PROFIL && actif() ? (S.ecran === 'nouveau' || S.ecran === 'fiche' ? 'liste' : 'liste') : 'accueil');
    else if (a === 'ouvrir') { S.id = b.dataset.id; nav('fiche'); }
    else if (a === 'fait') { S.ouvertFait = b.dataset.k; render(false); var d = document.getElementById('fait-date'); if (d) d.focus({ preventScroll: false }); }
    else if (a === 'annuler-fait') { S.ouvertFait = null; render(false); }
    else if (a === 'valider-fait') {
      rec = recCourante(); if (!rec) return;
      var zone = b.closest('.fait-form'), dv = (zone.querySelector('input[type="date"]') || {}).value || '';
      if (!dv) return afficherErreur('Choisissez la date.', zone);
      var t = parseISO(dv), min = parseISO(rec.type === 'enfant' ? rec.naissance : rec.cpn1);
      if (t > aujourdhui()) return afficherErreur('La date ne peut pas être dans le futur.', zone);
      if (t < min) return afficherErreur('La date ne peut pas être avant ' + (rec.type === 'enfant' ? 'la naissance.' : 'la 1ère CPN.'), zone);
      var cle = b.dataset.k;
      lancer(b, function () { return changerFaits(rec, function (faits) { faits[cle] = dv; }); });
    }
    else if (a === 'defaire') {
      rec = recCourante(); if (!rec) return;
      var cle2 = b.dataset.k;
      lancer(b, function () { return changerFaits(rec, function (faits) { delete faits[cle2]; }); });
    }
    else if (a === 'copier') {
      var txt = document.getElementById('msg-txt'); if (!txt) return;
      var fin = function () { b.textContent = 'Message copié'; setTimeout(function () { if (b.isConnected) b.textContent = 'Copier le message'; }, 2000); };
      var secours = function () { var det = document.getElementById('det-msg'); if (det) det.open = true; txt.focus(); txt.select(); b.textContent = 'Appuyez longuement pour copier'; };
      try { navigator.clipboard.writeText(txt.value).then(fin, secours); } catch (e) { secours(); }
    }
    else if (a === 'calendrier') {
      rec = recCourante(); if (!rec) return;
      var info = document.getElementById('cal-info'), ics = fabriquerICS(rec, planifier(rec), aujourdhui(), Date.now());
      if (!ics.n) { if (info) info.textContent = 'Aucun vaccin à venir : rien à ajouter.'; return; }
      try {
        var url = URL.createObjectURL(new Blob([ics.texte], { type: 'text/calendar;charset=utf-8' }));
        var lien = document.createElement('a');
        lien.href = url; lien.download = 'rappels-carnet-pev.ics';
        document.body.appendChild(lien); lien.click(); lien.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
        if (info) info.textContent = ics.n + ' rappel' + (ics.n > 1 ? 's' : '') + ' prêt' + (ics.n > 1 ? 's' : '') + '. Ouvrez le fichier téléchargé puis choisissez « Ajouter au calendrier ». Si rien ne s’ouvre, ouvrez le site dans Safari ou Chrome (pas depuis l’icône) et réessayez.';
      } catch (e) { if (info) info.textContent = 'Impossible de créer le fichier sur ce téléphone.'; }
    }
    else if (a === 'suppr') { S.confirmSuppr = true; render(false); }
    else if (a === 'suppr-non') { S.confirmSuppr = false; render(false); }
    else if (a === 'suppr-oui') {
      rec = recCourante(); if (!rec) return;
      lancer(b, function () {
        return Api.supprimerFiche(rec.id).then(function () {
          DATA = DATA.filter(function (r) { return r.id !== rec.id; });
          copieEcrire(); S.ecran = 'liste'; reinit(); render(true);
        });
      });
    }
    else if (a === 'importer') {
      var anc = anciennesFiches(); if (!anc.length) return;
      lancer(b, function () {
        return Api.importerFiches(anc).then(function (rows) {
          var ajoutees = rows.map(valider).filter(Boolean);
          DATA = DATA.concat(ajoutees); effacer(cleAncienne()); copieEcrire();
          noter(ajoutees.length + ' fiche' + (ajoutees.length > 1 ? 's ajoutées' : ' ajoutée') + ' à votre compte.', 'info');
          render(false);
        });
      });
    }
    else if (a === 'anc-effacer') { S.confirmAnc = true; render(false); }
    else if (a === 'anc-non') { S.confirmAnc = false; render(false); }
    else if (a === 'anc-oui') { effacer(cleAncienne()); S.confirmAnc = false; render(false); }
    else if (a === 'pin-creer') { S.ecran = 'pin'; S.pinMode = 'creer'; render(true); }
    else if (a === 'pin-retirer') { S.ecran = 'pin'; S.pinMode = 'retirer'; render(true); }
    else if (a === 'verrouiller') { deverrouille = false; S.ecran = 'liste'; reinit(); render(true); }
    else if (a === 'pin-oubli') { S.oubli = true; render(false); }
    else if (a === 'pin-oubli-non') { S.oubli = false; render(false); }
    else if (a === 'pin-oubli-oui') sortir('Vous êtes déconnecté. Reconnectez-vous avec votre e-mail et votre mot de passe.');
    else if (a === 'suppr-compte') { S.confirmCompte = true; render(false); }
    else if (a === 'suppr-compte-non') { S.confirmCompte = false; render(false); }
    else if (a === 'filtre') { ADMIN.filtre = ['en_attente', 'valide', 'refuse'].indexOf(b.dataset.f) !== -1 ? b.dataset.f : 'en_attente'; ADMIN.refus = null; noter(''); chargerAdmin(); }
    else if (a === 'voir-preuve') {
      var dem = trouverDemande(b.dataset.id); if (!dem || !dem.preuve) return;
      var zid = 'pz-' + dem.id;
      lancer(b, function () {
        return Api.lirePreuve(dem.preuve).then(function (blob) { afficherBlob(zid, blob, 'Justificatif de ' + dem.nom); });
      });
    }
    else if (a === 'valider-agent') validerAgent(b);
    else if (a === 'refuser-agent') { ADMIN.refus = b.dataset.id; render(false); var m = document.getElementById('refus-motif'); if (m) m.focus(); }
    else if (a === 'annuler-refus') { ADMIN.refus = null; render(false); }
  });

  document.addEventListener('submit', function (ev) {
    var f = ev.target, id = f.id;
    ev.preventDefault();
    if (id === 'form') soumettreFiche(f);
    else if (id === 'form-connexion') soumettreConnexion(f);
    else if (id === 'form-inscription') soumettreInscription(f);
    else if (id === 'form-recup') soumettreRecup(f);
    else if (id === 'form-nouveau-mdp') soumettreNouveauMdp(f);
    else if (id === 'form-profil') soumettreProfil(f);
    else if (id === 'form-mdp') soumettreMdp(f);
    else if (id === 'form-preuve') soumettrePreuve(f);
    else if (id === 'form-suppr-compte') soumettreSupprCompte(f);
    else if (id === 'form-verrou') soumettreVerrou(f);
    else if (id === 'form-pin') soumettrePin(f);
    else if (id === 'form-refus') refuserAgent(f);
  });
  document.addEventListener('input', function (ev) {
    var cible = ev.target;
    if (cible.classList && cible.classList.contains('maj') && !ev.isComposing) {
      var debut = cible.selectionStart, fin = cible.selectionEnd, majuscule = up(cible.value);
      if (majuscule !== cible.value) {
        cible.value = majuscule;
        try { cible.setSelectionRange(debut, fin); } catch (e) { /* sans effet */ }
      }
    }
    if (cible.id === 'recherche') {
      S.recherche = cible.value;
      var l = document.getElementById('liste'); if (l) l.innerHTML = listeHTML();
    }
  });
  document.addEventListener('change', function (ev) {
    var c = ev.target;
    if (c.name === 'type') {
      var enfant = c.value === 'enfant';
      var ge = document.getElementById('g-enfant'), gm = document.getElementById('g-mere');
      ge.hidden = !enfant; ge.disabled = !enfant; gm.hidden = enfant; gm.disabled = enfant;
      afficherErreur('', c.closest('form'));
    }
    else if (c.classList && c.classList.contains('voir-mdp')) {
      var f = c.closest('form');
      if (f) Array.prototype.forEach.call(f.querySelectorAll('input.mdp'), function (i) { i.type = c.checked ? 'text' : 'password'; });
    }
    else if (c.id === 'preuve-fichier') {
      var fichier = c.files && c.files[0], form = c.closest('form');
      if (!fichier) return;
      afficherErreur('', form);
      reduirePhoto(fichier).then(function (b) {
        if (photo.url) { try { URL.revokeObjectURL(photo.url); } catch (e) { /* sans effet */ } }
        photo.blob = b; photo.url = URL.createObjectURL(b);
        var z = document.getElementById('apercu');
        if (z) z.innerHTML = '<img class="photo" alt="Aperçu de la photo choisie" src="' + photo.url + '">';
      }, function (e) {
        photo.blob = null;
        var z2 = document.getElementById('apercu'); if (z2) z2.innerHTML = '';
        afficherErreur(e && e.message === 'taille' ? 'Cette photo est trop lourde.' : 'Cette photo ne peut pas être lue. Essayez-en une autre.', form);
      });
    }
  });

  /* ---------- démarrage ---------- */
  function suite() {
    if (!Api.session()) { S.ecran = 'accueil'; render(true); return; }
    S.ecran = 'chargement'; render(false);
    chargerProfil('liste');
  }
  function demarrer() {
    if (!Api.configure) { S.ecran = 'config'; render(true); return; }
    var h = location.hash || '';
    if (!/(type=recovery|error=|error_code=)/.test(h)) { suite(); return; }
    Api.ouvrirLien(h).then(function (r) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sans effet */ }
      if (r && r.ok) { S.ecran = 'nouveau-mdp'; render(true); return; }
      if (r && r.erreur) noter('Ce lien n’est plus valable. Demandez-en un nouveau avec « Mot de passe oublié ».', 'alerte');
      suite();
    }, function () {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sans effet */ }
      noter('Ce lien n’est pas valable ou a expiré. Demandez-en un nouveau avec « Mot de passe oublié ».', 'alerte');
      suite();
    });
  }
  /* lien de récupération ouvert alors que le site est déjà affiché dans cet onglet */
  window.addEventListener('hashchange', function () {
    if (Api.configure && /(type=recovery|error=|error_code=)/.test(location.hash || '')) demarrer();
  });
  demarrer();
})();
