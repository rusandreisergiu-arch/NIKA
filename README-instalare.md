# NIKA fără server (versiunea 475)

Aplicația rulează numai din fișiere: nu mai are nevoie de Supabase sau Cloudflare.
Datele sunt în folderul `data/`. Hostingul este GitHub Pages (gratuit).

## 1. Pune site-ul pe GitHub Pages
1. Pe github.com, creează un depozit nou (Repository), de exemplu `nika`. Poate fi public.
2. Încarcă tot conținutul acestui folder în depozit (Add file, Upload files). Include și folderele ascunse `.github` și fișierul `.nojekyll`.
3. Settings, Pages: la „Build and deployment" alege „Deploy from a branch", branch `main`, folder `/ (root)`.
4. Tot în Pages, la „Custom domain" scrie `jhs.cunoasteticredinta.ro` și bifează „Enforce HTTPS".
5. La cine îți gestionează domeniul (DNS), schimbă înregistrarea CNAME a lui `jhs` ca să arate către `NUMELE-TAU.github.io`. Până faci asta, site-ul rămâne unde e acum.
   Cât timp adresa rămâne aceeași, cei care au aplicația instalată din browser nu trebuie să facă nimic.

## 2. Lecturile zilnice (automat)
Fișierul `.github/workflows/data.yml` pornește în fiecare noapte `scripts/build-data.mjs`, care ia din catholica.ro agenda liturgică și textele biblice pentru următoarele 120 de zile și le salvează în `data/`.
Prima dată: în depozit, tab-ul Actions, „Lecturi zilnice", „Run workflow".
Dacă catholica.ro își schimbă formatul paginilor, scriptul trebuie reparat.

## 3. Un singur Google Sheet pentru Liturghii, Anunțuri și Program
Creează UN Google Sheet cu trei foi (taburi) și importă în fiecare fișierul de mai jos (Fișier, Import, „Inserează foaie nouă"):

| Foaia | Fișier de importat | Ce conține |
|---|---|---|
| Liturghii | `liturghii-sheet.csv` | un rând pe slujbă; parohia se repetă pe rândurile ei |
| Anunturi | `anunturi-sheet.csv` | coloane: `data`, `text`, `important`, `fixat`, `autor`. `important` = da apare pe Acasă; `fixat` = da apare primul; `data` ca 2026-12-18 sau 18.12.2026 |
| Program | `program-sheet.csv` | o singură coloană `text`: nota de deasupra programului de pe Acasă (gol = nu apare) |

Apoi, pentru FIECARE foaie: Fișier, Partajare, Publicare pe web, alegi foaia, formatul „Valori separate prin virgulă (.csv)", Publică. Copiezi linkul în `config.js`:
- `sheetLiturgii: "link-ul foii Liturghii"`
- `sheetAnunturi: "link-ul foii Anunturi"`
- `sheetProgram: "link-ul foii Program"`

Dă acces de editare (Share) celor care actualizează. Orice schimbare apare în aplicație în câteva minute. Dacă Sheet-ul nu răspunde sau nu e internet, aplicația folosește ultima variantă primită, apoi fișierele din `data/`. Un Sheet gol la Anunțuri sau Program înseamnă „nimic de afișat".

### Semnalarea schimbărilor de către oricine
Creează un formular Google (forms.google.com) cu câmpurile: parohia, ce s-a schimbat, sursa. Răspunsurile ajung într-un Sheet doar pentru tine. Pune linkul formularului în `config.js`, la `schimbareUrl`; în Liturghii apare butonul „Semnalează o schimbare". Cineva de încredere verifică și trece schimbarea în Sheet-ul principal.

## 4. Harta 3D și WhatsApp
În `config.js`: `mapsKey` (cheia Google Maps) și `whatsapp: { canal, grup, numar }`. Ce lași gol nu apare.

## Ce nu mai există
Conturi, postări, mesaje, apeluri, notificări, Radio NIKA din Drive, Shorturile și o parte din Cateheze. Unele necesită un server.
