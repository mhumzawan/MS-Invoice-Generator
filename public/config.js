// Supabase project "MS Invoices". The publishable key is meant to be public:
// row-level security in the database decides who can read or change anything.
window.APP_CONFIG = {
  // Routed through this site's own domain (/sb → Supabase, see netlify.toml) because some
  // networks block *.supabase.co. Direct address: https://datubwtqzrjsclciebpn.supabase.co
  supabaseUrl: location.origin + '/sb',
  supabaseKey: 'sb_publishable_5P-no7TAB3I78C-l-ATaRw_IWghSe6n',
  // Voice dictation is switched off. Set to true to bring it back (also needs GEMINI_API_KEY on Netlify).
  // Google OAuth Client ID (public; from Google Cloud → Credentials). Must match the one in
  // Supabase → Authentication → Providers → Google.
  googleClientId: '52729442489-unm85iurvelpqb4v0qjltea7vg7b68tn.apps.googleusercontent.com',
  voiceEnabled: false
};
