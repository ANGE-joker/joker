# Carnet PEV

Calendrier de vaccination du Programme élargi de vaccination (PEV) de Côte d'Ivoire, pensé pour le téléphone. Chaque personne a son propre espace, protégé par un compte.

- **Parent** : crée un compte, ajoute ses enfants (ou sa grossesse), voit les prochains rendez-vous et les ajoute au calendrier de son téléphone (alerte la veille à 8 h et le jour même à 7 h).
- **Agent de santé** : crée un compte, envoie la photo d'un justificatif (carte d'étudiant, carte de service…). Il n'accède au registre qu'après validation par l'administrateur. Le registre contient les enfants et les femmes enceintes, le prochain rendez-vous, les vaccins du contact et le rappel WhatsApp au parent.
- **Administrateur** : examine les justificatifs, valide ou refuse, retire un accès, avec un compteur de demandes en attente.
- **Calendriers** : PEV du nourrisson (naissance, 6, 10, 14 semaines, 6, 8, 9 et 15 mois, HPV à 9 ans pour les filles) et Td de la femme enceinte (Td 1 à Td 5).
- **Hors connexion** : une copie en lecture seule des fiches reste consultable sans internet.

## Comment c'est construit

- Le site est statique (GitHub Pages). Les comptes, les fiches et les photos sont dans un projet **Supabase** (offre gratuite), appelé directement depuis le téléphone.
- `config.js` contient l'adresse du projet et sa clé **publique**. Cette clé ne donne aucun droit par elle-même.
- Ce sont les **règles de la base de données** (`installation.sql`) qui protègent les données, pas le site : un agent non validé ne peut ni lire ni écrire de fiche, un compte ne voit jamais les fiches d'un autre, personne ne peut se déclarer administrateur ou valider son propre compte, les photos de justificatif ne sont lisibles que par leur auteur et l'administrateur.

## Sécurité

- Politique de sécurité du contenu (CSP) stricte : aucun script ni style en ligne ; les seules adresses externes autorisées sont Supabase et les polices Google.
- Le site refuse de s'afficher dans une iframe d'un autre site.
- Toutes les données reçues sont revérifiées avant affichage, et tous les textes sont échappés.
- Un code à 4 chiffres facultatif verrouille l'écran (PBKDF2, essais limités). Il garde les curieux à distance ; le vrai verrou est le compte.
- La clé secrète de Supabase (`service_role` / `secret`) ne doit jamais être mise dans ce site : le site la refuse et affiche un avertissement.
- La photo du justificatif est réduite et ré-encodée en JPEG sur le téléphone (les données cachées de l'appareil photo disparaissent) et peut être effacée automatiquement après validation.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `app.js` | Le code de l'application |
| `config.js` | Adresse et clé publique du projet Supabase, contact de l'administrateur |
| `style.css` | Le style |
| `boot.js` | Démarrage : protection anti-cadre et service worker |
| `sw.js` | Fonctionnement hors connexion |
| `manifest.webmanifest` | Installation sur l'écran d'accueil |
| `icon-*.png`, `apple-touch-icon.png`, `favicon.svg` | Icônes |

Hors du site : `installation.sql`, à coller une fois dans Supabase (SQL Editor). On peut le relancer sans danger.

## Mettre à jour

Remplacer les fichiers dans le dépôt (Add file, puis Upload files). GitHub Pages republie le site en une à deux minutes. Les téléphones reçoivent la nouvelle version à la deuxième ouverture. `config.js` est toujours relu en ligne : le modifier prend effet sans changer de version.

## Recommandations

- Activer la double authentification (ou une clé d'accès) sur les comptes GitHub **et** Supabase : qui les contrôle contrôle le code et les données.
- Dans Settings, Pages, garder « Enforce HTTPS » coché.
- Ne pas publier d'autres sites sur le même compte GitHub tant que l'application manipule de vraies données : tous les sites d'un même compte partagent la même origine, donc le même stockage. Un nom de domaine à soi règle ce point.
- L'offre gratuite de Supabase met le projet en pause après 7 jours sans activité (il se réactive d'un clic dans le tableau de bord), et limite les e-mails envoyés par le projet : la confirmation d'adresse e-mail est donc désactivée.

## Données de santé et vie privée

Dès que les fiches sont enregistrées sur un serveur, il s'agit de données personnelles de santé, y compris pour des enfants. En Côte d'Ivoire, la loi n° 2013-450 sur la protection des données à caractère personnel s'applique et l'ARTCI doit être consultée (déclaration ou autorisation). Prévoir un consentement clair des parents et un texte de confidentialité relu par une personne compétente avant tout usage réel. Ceci n'est pas un avis juridique.

## Avertissement

Les dates sont calculées d'après les calendriers PEV et Td. Le carnet de santé et l'agent de santé font foi.

## Droits d'auteur

© 2026 AKE Ange Eloi a.k.a Joker. Tous droits réservés.

Voir le fichier `LICENSE`. L'application s'utilise librement depuis son site ; la copier, la modifier ou la redistribuer demande l'accord écrit de l'auteur.
