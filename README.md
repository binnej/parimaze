# Doolhof: leren programmeren met een robotmuis

Leerlingen programmeren een robotmuis door een doolhof naar haar oplaadstation. Ze bouwen hun programma met blokken, typen het als tekst, of wisselen tussen beide.

**▶ Probeer het: https://binnej.github.io/parimaze/**

Niets te installeren en geen account nodig. Een browser met internet volstaat.

## Waarvoor is het goed? (graad 1 secundair)

- **Algoritmisch denken:** een probleem opdelen in stappen die in de juiste volgorde staan.
- **De basisbegrippen:** opeenvolging, herhaling (lussen), keuze (als … anders) en geheugens (variabelen).
- **Van blokken naar tekst:** leerlingen zien meteen hoe hun blokken er als code uitzien, een opstap naar Python.
- **Fouten leren opsporen:** uitvoeren, kijken waar de muis loopt, aanpassen.
- **Differentiëren:** van een rechte gang tot grote labyrinten.
- **Opvolgen:** leerlingen leveren een bestand in met hun programma, tijden en aantal pogingen, plus een PDF.

## Waarvoor is het ... beter? (graad 1 secundair)

- **Dwingt tot nadenken:** Een programma maken, zien dat het niet werkt, zonder nadenken een paar blokjes aanpassen en terug proberen? Dat lukt niet met parimaze. Na een uitvoering moet je standaard 30 seconden wachten voor je een aangepast programma kan uitvoeren (instelbaar per level).
- **Meer oefeningen:** Er is een doolhofmode, maar ook een kruimeltjesmode waar leerlingen zelf een pad moeten uitstippelen om alle kruimeltjes met zo weinig mogelijk blokjes te bereiken. Hier kunnen ze echt beginnen met algoritmisch denken.
- **Gemaakt met verbeteren in het achterhoofd:** Jij als leerkracht hebt niet veel tijd. Laat [`nakijken.html`](#nakijkenhtml-inzendingen-van-een-hele-klas-controleren) alle inzendingen van leerlingen controleren!

## In vijf minuten uitproberen

1. Open de link en kies **Rechtdoor!**.
2. Sleep *ga vooruit* naar het werkblad, meerdere keren na elkaar.
3. Klik op **▶ Uitvoeren** en kijk of de muis de oplader haalt.
4. Kies **Jammie!** en raap alle koekjes op.
5. Klik op **🐍 Tekstmodus** om je blokken als tekst te zien.
6. Klik op **Downloaden** en daarna op **Laden** om het bestand te controleren.

Na een uitvoering geldt standaard een wachttijd van 30 seconden voor een aangepast programma. Zo denken leerlingen eerst na in plaats van te gokken. Hetzelfde programma opnieuw bekijken kan meteen en telt niet als extra uitvoering.

## Features

### Hoofdstukken en levels
Kies bovenaan eerst een hoofdstuk en dan een level.

| Hoofdstuk | Levels |
|---|---|
| 1: Ga vooruit, draai links, draai rechts | Rechtdoor!, Bochtje, Draaien maar, Jammie!, Pari Party |
| 2: Herhaal ... keer | Veel vooruit, Hoekje om, Slalom, trapje op, Toertje |
| 3: Als ... doe ... anders, herhaal zolang | spiraal, simpel?, rond punt |
| 4: Gouden algoritme | Gouden algoritme, Doolhof met lussen |
| Eigen doolhoven | Verschijnt zodra je er zelf hebt |

Elk level bepaalt welke blokken beschikbaar zijn, vaak ook hoeveel je er mag gebruiken, en eventueel of je met blokken of tekst moet werken.

### Uitleg bij een level
Een level kan openen met een venstertje met instructies. Met **ℹ Uitleg** kan de leerling het opnieuw lezen. Voor eigen doolhoven vul je in de editor **Uitleg bij de start** in; voor standaardlevels het veld `uitleg` bij `LEVELS`.

### Meerdere doolhoven in één level
Sommige levels, zoals **Gouden algoritme**, hebben meerdere doolhoven. **Hetzelfde programma** moet ze allemaal oplossen. Bij het uitvoeren worden ze na elkaar afgewerkt; met de tabbladen boven het doolhof bekijk je ze apart.

### Opladers
Een level kan meerdere opladers hebben. Het level is gelukt als het programma **eindigt** op eender welke oplader en alle kruimeltjes op zijn. Onderweg over een oplader rijden mag.

### Kruimeltjes
In sommige doolhoven liggen kruimeltjes. De muis pikt ze op door eroverheen te rijden, in een volgorde naar keuze. Pas als alles op is, telt de oplader (een USB-stekker) als einddoel. In de editor kies je bij **Teken** voor **Kruimeltje**. Teken je een open vlak, dan moeten leerlingen zelf een route bedenken.

### Blokken
Bovenaan het werkblad staat een vast blok **▶ start**. Enkel blokken die daaraan vasthangen, worden uitgevoerd; losse blokken doen niets (ze tellen wel mee voor het maximum).

Sleep blokken uit het menu naar het werkblad. Met **Shift** ingedrukt kun je meerdere blokken selecteren, en die kopiëren en plakken met Ctrl+C en Ctrl+V (Cmd op Mac).

Er zijn blokken voor **beweging** (vooruit, links, rechts), **lussen** (herhaal ... keer, herhaal zolang), **geheugen** (instellen, verhogen, verlagen) en **logica** (als ... anders, pad vooruit/links/rechts, oplader, niet).

Het werk wordt per level in de browser bewaard, dus het staat er nog na het wisselen van level of het herladen van de pagina.

### Uitvoeren
- **▶ Uitvoeren** start altijd vanaf het begin en wist de vorige pootafdrukken.
- **■ Stop** breekt het programma af.
- **⏮ Terug naar start** zet de muis terug op de start en wist de pijltjes. De blokken blijven staan.
- Met de **schuifbalk** regel je de snelheid.
- **🔊 Geluid aan** zet de motor- en laadgeluidjes uit of aan, handig in een volle klas.
- De tellers tonen het aantal blokken en uitvoeringen.

### Tekstmodus
Met **🐍 Tekstmodus** neemt een tekstvak de plaats van het werkblad in. Wat je typt wordt blokken, en omgekeerd. Met **🧩 Terug naar blokken** wissel je terug.

```
while not charging:
    if path front:
        step
    elif path left:
        left
    else:
        right
```

| Opdracht | Betekenis |
|---|---|
| `step`, `left`, `right` | stap vooruit, draai links, draai rechts |
| `while not charging:` | herhaal zolang de muis niet op een oplader staat |
| `repeat 3:` | herhaal 3 keer |
| `if path front:` | ook `path left`, `path right`, `charging` en `not …` |
| `elif …:`, `else:` | anders als, anders |
| `while path front:` | herhaal zolang er vooraan een pad is |
| `if charging:` | staat de muis op een oplader? |
| `repeat geheugen1:` | herhaal zo vaak als de waarde van het geheugen |
| `geheugen1 = 3`, `geheugen1 += 1`, `geheugen1 -= 1` | een geheugen instellen, verhogen, verlagen |

Inspringen (Tab of 4 spaties) bepaalt wat binnen een lus of als-blok hoort. Dit is **geen echte Python**: de opdrachten hebben geen haakjes. Vermeld dat als je later naar Python overstapt.

Welke opdrachten je mag gebruiken hangt af van het level. In een level met enkel tekst staat de lijst onder het tekstvak.

Bij een typfout verschijnt het regelnummer. Commentaar met `#` verdwijnt zodra je de blokken aanpast.

### Printversie
**🖨 Printversie** opent een nieuwe pagina met de doolhoven in grijswaarden en het programma in blokken (of als tekst, in een level met enkel tekst). Klik daar op **🖨 Afdrukken**.

### Gelukt!
Na een geslaagd level verschijnt een venster met:
- **⬇ Downloaden**: bewaart het programma (`.json`) én een PDF met de doolhoven en het programma. Beide dient de leerling in.
- **Verder gaan ▶**: naar het volgende level van het hoofdstuk.

### Downloaden en laden
**Downloaden** onder het werkblad bewaart alleen het `.json`-bestand, bijvoorbeeld `hoofdstuk_1_Bochtje.json`. **Laden** opent het opnieuw.

### Zelf doolhoven maken (enkel voor leerkrachten)
1. Klik rechts onderaan op `*` en geef de code **666** in.
2. Kies naam, breedte en hoogte, en teken muren, paden, start en doel.
3. Kies de kijkrichting, de toegelaten blokken en het aantal geheugens.
4. Stel eventueel in: maximum aantal blokken, wachttijd, **Programmeren met** (blokken, tekst of beide) en **Uitleg bij de start**.
5. Wil je dat één programma meerdere doolhoven oplost? Klik op **➕ Doolhof** (maximaal 10). Met **Overnemen van** start je van een bestaand doolhof.
6. Klik op **Bewaren in lijst**. Een bewaard doolhof pas je later aan door erop te klikken in de lijst.

Eigen doolhoven blijven bewaard in die browser. Deel ze met **Eigen doolhoven opslaan**. Leerlingen openen het bestand via `*` en **Doolhoven laden**, dus jij geeft daarvoor de code in op hun toestel.

> De code is geen echte beveiliging: ze staat in de broncode en in deze readme.

## nakijken.html: inzendingen van een hele klas controleren

`nakijken.html` is een aparte pagina voor de leerkracht. Je geeft ze de zip met inzendingen uit Smartschool, en ze controleert alles in één keer. **Alles gebeurt in je browser: er worden geen leerlinggegevens verstuurd.**

Open https://binnej.github.io/parimaze/nakijken.html, of open het bestand zelf in een recente browser.

### Zo werk je
1. Download de inzendingen als zip uit Smartschool.
2. Sleep de zip op de pagina (of klik om te kiezen).
3. Vink bovenaan aan welke oefeningen verplicht zijn. Standaard staat alles aan. Alleen oefeningen die minstens één leerling indiende, staan in de lijst.
4. Kies een klas en klik op een vakje voor de details.

### Verwachte mappen in de zip
```
inzendingen.zip
└── 1A/
    └── Jan Jansen/
        ├── hoofdstuk_1_Bochtje.json
        └── hoofdstuk_1_Bochtje.pdf
```
Een map zoals `1A` of `3WeWi` wordt als klas herkend, de map eronder als leerling. Zonder zo'n klasmap gelden de twee diepste mappen als klas en leerling. Zips in de zip worden ook geopend. Bestanden die niet in een leerlingmap staan of niet herkend worden, worden vermeld.

### Wat wordt gecontroleerd
Het programma van elke leerling wordt **opnieuw uitgevoerd**, in alle doolhoven van het level. Voor standaardlevels gelden het echte doolhof, de echte blokkenlimiet en de toegelaten blokken, niet wat in het bestand staat.

Je krijgt een melding als:
- het bestand na het downloaden is aangepast;
- het ingeleverde doolhof afwijkt van het echte level;
- er te veel of niet toegelaten blokken gebruikt zijn;
- de teller van uitvoeringen gemanipuleerd of beschadigd is;
- het resultaat in het bestand verschilt van de nieuwe controle;
- er meerdere JSON-bestanden zijn voor dezelfde oefening (het nieuwste telt);
- bij een eigen doolhof: de versie anders is dan die van de meeste leerlingen.

Bij **Pari Party** hoeft de muis niet op de oplader te eindigen: een programma met blokken dat zonder botsen uitloopt, telt als dansje.

### Het overzicht
Per klas zie je een tabel met leerlingen en oefeningen, met het resultaat, het aantal pogingen en de tijd. De kolom **Ingediend** telt de verplichte oefeningen waarvoor zowel de JSON als de PDF er is.

| Kleur | Betekenis |
|---|---|
| Groen | Geslaagd, JSON en PDF aanwezig, geen opmerkingen |
| Oranje | Geslaagd, maar de PDF ontbreekt of er is een opmerking |
| Rood | Niet geslaagd, niet ingediend, onleesbaar, alleen een PDF of een ernstige opmerking |

### Details en export
Een klik op een vakje toont:
- het programma als tekst, met de actieve regel gemarkeerd;
- een animatie van de muis, stap voor stap of met instelbare snelheid;
- de PDF van de leerling;
- alle gegevens uit het bestand.

**⬇ Overzicht naar Excel** maakt `parimaze_overzicht.xlsx` met een overzichtsblad en een blad per klas. De pagina geeft zelf geen punten.

### Losse bestanden controleren met Python
Er is ook `lees_doolhof.py` (Python 3). De leerlingnaam wordt afgeleid uit de map:

```bash
python3 lees_doolhof.py inleveringen/*/*.json
python3 lees_doolhof.py --json bestand.json
```

> **Let op:** dit script volgt niet alle regels van de app. Het controleert alleen het eerste doolhof van een level, en rekent een level al als gelukt wanneer de muis over de oplader rijdt. Gebruik `nakijken.html` voor de beoordeling.

---

## Technisch

### Bestanden

| Bestand | Functie |
|---|---|
| `index.html` | De opbouw van de pagina (HTML) |
| `css/style.css` | Vormgeving |
| `css/print.css` | Afdrukpagina |
| `js/levels.js` | Wachttijd en levels |
| `js/maze.js` | Blokken, doolhoflogica en tekenen |
| `js/run.js` | Uitvoeren, geluid, selecteren, level laden |
| `js/print.js` | Printversie |
| `js/files.js` | Downloaden en laden van programma's |
| `js/text.js` | Tekstmodus |
| `js/counter.js` | Uitvoeringen tellen en wachttijd |
| `js/success.js` | Venster na een geslaagd level |
| `js/editor.js` | Eigen doolhoven, hoofdstukken, uitleg en opstarten |
| `nakijken.html` | Nakijkpagina voor een hele klas (op zichzelf staand) |
| `lees_doolhof.py` | Controle van losse bestanden in Python |

### Gebouwd met
- [Blockly](https://developers.google.com/blockly), geladen via unpkg
- [jsPDF](https://github.com/parallax/jsPDF), geladen via jsDelivr
- Google Fonts
- Geen build-stap, geen server

### Lokaal draaien

```bash
git clone https://github.com/binnej/parimaze.git
cd parimaze
python3 -m http.server 8000
# open http://localhost:8000
```

### Publiceren met GitHub Pages
**Settings → Pages → Deploy from a branch → `main` / `(root)`**

### Aanpassen
- Levels: `LEVELS` in `js/levels.js`
- Hoofdstukken: `CHAPTERS` in `js/editor.js`
- Wachttijd: `MIN_SECONDS_BETWEEN_RUNS` (standaard), of `wacht` per level (0 = geen wachttijd)
- `HASH_SALT`, `MAX_ACTIONS` en `MAX_LOOP_CHECKS` moeten gelijk zijn in `js/files.js`, `js/maze.js`, `nakijken.html` en `lees_doolhof.py`.
- `nakijken.html` heeft een eigen kopie van de levels (`EMBEDDED_LEVELS`). Staat `js/levels.js` ernaast, dan gaat dat voor. Werk de kopie bij als je het bestand los gebruikt.
- `nakijken.html` heeft ook een eigen versie van de uitvoerregels. Pas je blokken of regels aan in de app, pas ze dan ook daar aan.

### Gegevens en privacy
De app heeft geen eigen server. Voortgang, programma's en eigen doolhoven staan in `localStorage` van de browser. De externe bibliotheken en lettertypes worden wel van servers van derden geladen. Zet nooit ingeleverde bestanden of leerlingnamen in de repository.

De hash in een inzending vangt eenvoudig knoeien op, maar is geen beveiliging.
