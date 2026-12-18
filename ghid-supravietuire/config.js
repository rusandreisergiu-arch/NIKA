// Configurat pentru proiectul NIKA (valorile sunt cele din config.js al NIKA v381; ambele sunt publice prin design).
// Pune aici DOAR "Project URL" și cheia "anon" / "publishable". Niciodată cheia "service_role" sau "secret".
// Lăsate goale, aplicația merge complet local (kituri, fișe, plan, backup în fișier), fără comunitate și fără backup în cloud.
window.APP_CONFIG = {
  SUPABASE_URL: "https://rjkohhukkevubzzmuura.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_x3aOHuuki1ezlYSQId9ygw_GX3ugLDQ",

  // --- Doar dacă folosești conturile altei aplicații (ex. NIKA), pe ACELAȘI domeniu și ACELAȘI proiect Supabase ---
  // Sesiunea se preia automat din aplicația principală. Cu EXTERNAL_LOGIN_URL, aplicația nu mai afișează intrare proprie cu cod pe email.
  EXTERNAL_LOGIN_URL: "/",     // ex. "/" sau "/index.html" (pagina de login a aplicației principale)
  PROFILE_TABLE: "profiles",          // ex. "profiles": de aici se ia numele afișat
  PROFILE_NAME_COL: "name"
};
