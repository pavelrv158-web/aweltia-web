# aweltia.sk

Statická webstránka spoločnosti Aweltia Consulting s. r. o. pre GitHub Pages.

## Obsah

| Súbor | Účel |
|---|---|
| `index.html` | úvodná stránka (služby, postup, o spoločnosti, kontakt) |
| `ochrana-osobnych-udajov.html` | informácie o spracúvaní osobných údajov (GDPR) |
| `404.html` | stránka pre neexistujúce odkazy |
| `assets/css/style.css` | vzhľad podľa dizajn manuálu Aweltia Consulting |
| `assets/fonts/Manrope-Variable.woff2` | písmo značky, uložené priamo na webe |
| `assets/img/` | značka, ikony a obrázok pre zdieľanie na sociálnych sieťach |
| `CNAME` | vlastná doména `aweltia.sk` |
| `robots.txt`, `sitemap.xml` | pre vyhľadávače |
| `.nojekyll` | GitHub Pages zverejní súbory bez úprav |

## Zverejnenie na GitHub Pages

1. Na github.com vytvor nový verejný repozitár, napríklad `aweltia.sk`.
2. Nahraj doň celý obsah tohto priečinka (Add file → Upload files). Súbory `CNAME` a `.nojekyll` musia byť v koreňovom priečinku.
3. V repozitári otvor Settings → Pages. Ako zdroj vyber *Deploy from a branch*, vetvu `main` a priečinok `/ (root)`, potom Save.
4. V tej istej sekcii do poľa *Custom domain* zadaj `aweltia.sk` a ulož.
5. U registrátora domény nastav DNS záznamy:

| Typ | Názov | Hodnota |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | `<tvoje-github-meno>.github.io` |

6. Keď DNS začne platiť (zvyčajne do niekoľkých hodín), v Settings → Pages zapni *Enforce HTTPS*.
7. Odporúčané: v nastaveniach GitHub účtu (Settings → Pages → Verified domains) over doménu `aweltia.sk`, aby ju nikto iný nemohol použiť pre svoj GitHub web.

## Úpravy

- Texty sú priamo v `index.html`. Po úprave stačí súbor znova nahrať do repozitára, web sa aktualizuje za pár minút.
- Firemný e-mail je zatiaľ `aweltia.consulting@gmail.com`. Po zriadení e-mailu na doméne ho nahraď vo všetkých HTML súboroch. GitHub Pages e-mail neposkytuje, schránku treba zriadiť u poskytovateľa e-mailu a doplniť jeho MX záznamy do DNS.
