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
- **Opvolgen:** leerlingen leveren een bestand in met hun programma, tijden en aantal pogingen.

## Waarvoor is het ... beter? (graad 1 secundair)

- **Dwingt tot nadenken:** Een programma maken, zien dat het niet werkt, zonder nadenken een paar blokjes aanpassen en terug proberen? Dat lukt niet met parimaze. Je kan standaard maar om de 30 seconden op de play knop drukken (instelbaar per level).
- **Meer oefeningen:** Er is een doolhofmode, maar ook een kruimeltjesmode waar leerlingen zelf een pad moeten uitstippelen om alle kruimeltjes met zo weinig mogelijk blokjes te bereiken. Hier kunnen ze echt beginnen met algoritmisch denken.
- **Gemaakt met verbeteren in het achterhoofd:** Jij als leerkracht hebt niet veel tijd. Laat het programma alle inzendingen van leerlingen controleren!

## In vijf minuten uitproberen

1. Open de link en kies **Rechtdoor!**.
2. Sleep *ga vooruit* naar het werkblad, meerdere keren na elkaar.
3. Klik op **▶ Uitvoeren** en kijk of de muis de oplader haalt.
4. Kies **Jammie!** en raap alle koekjes op.
5. Klik op **🐍 Tekstmodus** om je blokken als tekst te zien.
6. Klik op **Downloaden** en daarna op **Laden** om het bestand te controleren.

Tussen twee uitvoeringen geldt standaard een wachttijd van 30 seconden. Zo denken leerlingen eerst na in plaats van te gokken.

## Features

### Hoofdstukken en levels
Kies bovenaan eerst een hoofdstuk en dan een level.

| Hoofdstuk | Inhoud |
|---|---|
| Hoofdstuk 1 | Rechtdoor!, Bochtje, Draaien maar, Jammie!, Pari Party |
| Eigen doolhoven | Verschijnt zodra je er zelf hebt |

Elk level bepaalt welke blokken beschikbaar zijn en vaak ook hoeveel je er mag gebruiken.

### Uitleg bij een level
Een level kan openen met een venstertje met instructies. Met **ℹ Uitleg** kan de leerling het opnieuw lezen. Voor eigen doolhoven vul je in de editor **Uitleg bij de start** in; voor standaardlevels het veld `uitleg` bij `LEVELS`.

### Opladers
Een level kan meerdere opladers hebben. Het doel is bereikt op eender welke, zodra alle kruimeltjes op zijn.

### Kruimeltjes
In sommige doolhoven liggen kruimeltjes. De muis pikt ze op door eroverheen te rijden, in een volgorde naar keuze. Pas als alles op is, telt de oplader (een USB-C-stekker) als einddoel. In de editor kies je bij **Teken** voor **Kruimeltje**. Teken je een open vlak, dan moeten leerlingen zelf een route bedenken.

### Blokken
Bovenaan het werkblad staat een vast blok **▶ start**. Enkel blokken die daaraan vasthangen, worden uitgevoerd; losse blokken doen niets (ze tellen wel mee voor het maximum).

Sleep blokken uit het menu naar het werkblad. Met **Shift** ingedrukt kun je meerdere blokken selecteren, en die kopiëren en plakken met Ctrl+C en Ctrl+V (Cmd op Mac).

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
| `if path front:` | ook `left`, `right`, `charging` en `not` |
| `elif …:`, `else:` | anders als, anders |
| `while path front:` | herhaal zolang er vooraan een pad is |
| `if charging:` | staat de muis op een oplader? |
| `geheugen1 = 3`, `+= 1`, `-= 1` | een geheugen instellen, verhogen, verlagen |

Inspringen (Tab of 4 spaties) bepaalt wat binnen een lus of als-blok hoort. Dit is **geen echte Python**: de opdrachten hebben geen haakjes. Vermeld dat als je later naar Python overstapt.

Bij een fout verschijnt het regelnummer. Commentaar met `#` verdwijnt zodra je de blokken aanpast.

### Printversie
**🖨 Printversie** opent een nieuwe pagina met het doolhof in grijswaarden en het programma in blokken. Klik daar op **🖨 Afdrukken**.

### Downloaden en laden
**Downloaden** bewaart het werk als `.json`-bestand, dat de leerling kan indienen. **Laden** opent het opnieuw.

### Zelf doolhoven maken (enkel voor leerkrachten)
1. Klik rechts onderaan op `*` en geef de code **666** in.
2. Kies naam, breedte en hoogte, en teken muren, paden, start en doel.
3. Kies de kijkrichting, de toegelaten blokken, het aantal geheugens en eventueel het maximum aantal blokken.
4. Klik op **Bewaren in lijst**.

Eigen doolhoven blijven bewaard in die browser. Deel ze met **Eigen doolhoven opslaan**. Leerlingen openen het bestand via `*` en **Doolhoven laden**, dus jij geeft daarvoor de code in op hun toestel.

> De code is geen echte beveiliging: ze staat in de broncode en in deze readme.

## Inzendingen nakijken

Zet elk bestand in een map met de naam van de leerling en gebruik `lees_doolhof.py` (Python 3):

```
inleveringen/
└── Jan_Jansen/
    └── doolhof-level-3.json
```

Het script controleert of het bestand aangepast is, voert het programma opnieuw uit en toont tijden en pogingen. Het geeft zelf geen punten.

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
| `js/editor.js` | Eigen doolhoven, hoofdstukken, uitleg en opstarten |
| `lees_doolhof.py` | Controle van ingeleverde bestanden |

### Gebouwd met
- [Blockly](https://developers.google.com/blockly), geladen via unpkg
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

### Nakijkscript

```bash
python3 lees_doolhof.py inleveringen/*/*.json
python3 lees_doolhof.py --json bestand.json
```

### Aanpassen
- Levels: `LEVELS` in `js/levels.js`
- Hoofdstukken: `CHAPTERS` in `js/editor.js`
- Wachttijd: `MIN_SECONDS_BETWEEN_RUNS` (standaard), of `wacht` per level (0 = geen wachttijd)
- `HASH_SALT`, `MAX_ACTIONS` en `MAX_LOOP_CHECKS` moeten gelijk zijn in `lees_doolhof.py` en de JavaScript (`js/files.js`, `js/maze.js`).

### Gegevens en privacy
De app heeft geen eigen server. Voortgang en eigen doolhoven staan in `localStorage` van de browser. De externe bibliotheken en lettertypes worden wel van servers van derden geladen. Zet nooit ingeleverde bestanden of leerlingnamen in de repository.

De hash in een inzending vangt eenvoudig knoeien op, maar is geen beveiliging.
