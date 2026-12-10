/* Carnet PEV : réglages du site. © 2026 AKE Ange Eloi a.k.a Joker.
   Ce fichier contient seulement des informations PUBLIQUES.

   url     : l'adresse de votre projet Supabase (Project Settings > API > Project URL).
             Elle ressemble à https://abcdefghijklmnop.supabase.co
   cle     : la clé PUBLIQUE du projet (« anon public » ou « publishable », qui commence par sb_publishable_ ou eyJ).
             Elle peut être vue par tout le monde : ce sont les règles de la base de données qui protègent les fiches.
             NE COLLEZ JAMAIS ICI la clé secrète (« service_role » ou « secret », qui commence par sb_secret_) :
             le site la refuse, mais si elle a été publiée il faut la changer dans Supabase.
   contact : (facultatif) votre numéro WhatsApp ou votre e-mail, affiché aux agents en attente et à ceux qui ont perdu leur mot de passe.
             Exemple : '+225 07 00 00 00 00' */
window.CARNET_CONFIG = {
  url: '',
  cle: '',
  contact: ''
};
