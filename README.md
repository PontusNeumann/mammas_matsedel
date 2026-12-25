# Mammas matsedel

Lunch och middag två veckor framåt, två val per måltid, kalorier, inköpslista med ungefärlig kostnad och en kaloriräknare.

## Publicera

1. Settings → Pages → Source: **GitHub Actions**.
2. Actions → Matplan → Run workflow.

Sidan hamnar på https://pontusneumann.github.io/mammas_matsedel/. Med gratiskonto måste repot vara publikt.

## Hur det rullar

`.github/workflows/matplan.yml` körs varje torsdag. Varannan vecka, när nästa period saknar plan, hämtar den nya recept från Köket, Tasteline och Recepten.se, räknar kalorier per person, planerar och publicerar. Bara recept för 3–4 personer tas med, och bara namn, länk och ingredienser sparas.

## Egna recept

Kopiera `recept-egna/_mall.txt`, byt namn på filen och fyll i. Filer som börjar med `_` hoppas över. Recepten syns under fliken Recept och blandas med de hämtade när matsedeln planeras. `Kcal:` är per person, utan den räknas det ut. `Sort:` (vego, fisk, kyckling, fläsk, nöt) kan anges om gissningen blir fel. Rätter med korv eller mycket grädde finns under Recept men väljs inte automatiskt.

## Receptkorten

ICA-kortens egen text visas i appen efter inloggning. Den ligger krypterad i `data/kort.js`, eftersom repot är publikt. För att ändra: `ANVANDARE=... LOSEN=... node scripts/kort.mjs las`, redigera `kort.json` och kör samma kommando med `spara`. Byts lösenordet behöver korten krypteras om.

## Priser och kalorier

`data/ravaror.json`: `pris` gäller en förpackning på `fp` gram, `kcal` är per 100 g. Rader med `ica` är avlästa hos ICA Maxi Nacka det datumet, övriga är uppskattade. ICA släpper inte in automatiska hämtningar, så priserna uppdateras för hand, här eller direkt i appen.

## Lokalt

    node scripts/bygg.mjs
    python3 -m http.server

`node scripts/hamta.mjs --nu` hämtar nya recept direkt. Kräver Node 22, inga paket.

## Inloggning

Ett enkelt lås i webbläsaren. Det håller nyfikna borta men skyddar inte hemligheter, så lägg inget känsligt i repot. Val, bockar och kalorier sparas i den webbläsare där de görs.
