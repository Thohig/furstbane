# Varelser och annat från Vandrarens bok

1 januari 2027. Ägaren bad om en genomgång av Vandrarens bok i Ormtornet. **Godkänt av ägaren samma dag, inte byggt.** Alla tal sätts och mäts senare. Bild: `prov-vandrarens-bok.png`.

## Varför det är ovanligt användbart

Åtta av varelserna finns som **färdiga Blender-modeller** med skelett och rörelser: stå, gå, anfalla, bli träffad och dö (`modeller/figurer/export/` där). Det är samma rörelser som våra trupper behöver. De kan alltså renderas med vår kamera och tecknas i vår stil, i stället för att byggas från början. Varje figur måste ändå provas och visas för ägaren.

I dag har spelet sex vilda trupper: goblin, orch, grip, cyklop, troll och drake. Nio trakter behöver fler, så att de känns olika.

## Fem nya vilda trupper

| Varelse | Var | Hur den slåss |
| --- | --- | --- |
| **Ormynglet** | Träsket, Öknen | Svag men snabb att hugga. Giftet skadar en runda till |
| **Fjällhunden** | Öknen, Ruinlandet | Snabb och billig. Starkare i flock, som vargen |
| **Blekkryparen** | grottor i Bergariket | Mångbent, med lysande ögon. Vänder sig mot den som senast anföll |
| **Fladdrarna** | grottor, Ruinlandet | En flygande svärm. Svår att träffa, nästan ofarlig, men stör skyttar |
| **Fjällvakten** | Ruinlandet | Långsam med sköld. Tar mycket stryk och lämnar inte sin plats |

Tre av dem, hunden, vakten och ynglet, hör ihop: alla har fjäll. Spelaren ska kunna ana att något större ligger bakom.

## Tre på unika platser

- **Ruvaren** i Träsket. Ligger på sina ägg och guld, och anfaller bara den som går nära. Du kan låta den vara, smyga förbi med den sövande flöjten eller slåss.
- **Benväktaren** i Dödsriket. Byggd av revben från ett och samma väldiga djur. Blir besegrad en gång och reser sig en gång till.
- **Ormen** under Ruinlandet. En hemlig plats som inget rykte nämner rakt ut. Fjällen, skinnet, pärlan och vakterna pekar dit. Världens farligaste strid, men den som har den sövande flöjten kan ta en näve guld i taget och hoppas att den sover. Också en hälsning till den som har spelat Ormtornet.

## Folk på vägarna och i tavernorna

De blir bifigurer, inte följeslagare, eftersom de nio redan är valda:

| Person | Gör |
| --- | --- |
| **Örtkvinnan** | Säljer läkedryck och bryter förbannelser mot betalning |
| **Kartritaren** | Säljer kartor över en trakt, och köper det du har upptäckt |
| **Pilgrimen** | Berättar om de unika platserna. Vet vilka saker som hör ihop |
| **Ormtjusaren** | Spelar på marknaden i Öknen. Vet något om ormen, och säljer inte sin flöjt |

Legoknekten och tjuven behövs inte: Ragna och Selma fyller de rollerna.

## Saker som kan hända

- **Ägget:** ett uppdrag. Det är varmt, värt mycket och blir varmare för varje dag. Sälj det, lämna tillbaka det eller vänta och se.
- **Den döde vandraren:** där du har förlorat en strid kan något av ben resa sig senare, med en av sakerna som du tappade.
- **Det klingande guldet:** bär du mycket guld länge hörs det, och rövare söker upp dig. Lämna det i förrådet.
- **Tjuvormen:** skadar ingen, men tar guld och flyr. Hinner du ikapp den får du allt den har stulit.
- **Fällor i ruinerna:** fallgallret, ormgropen och den giftiga dimman. De syns i förväg för den som har spegelskärvan.

## Det som inte togs med

- **Gallgasten och vanliga benväsen:** spelet har redan gastar och skelett.
- **De tecknade bilderna av varelserna** används inte i strid. De är gjorda som små kort, och spökena är för gulliga för stilen. De duger som förlaga.
- **Rum, dörrar och solen:** hör till tornet.

## Ordning

1. **Först ett prov:** Ormynglet renderas och tecknas i vår stil och visas bredvid orchen. Då vet vi om modellerna håller.
2. **Etapp 2:** Ormynglet och Fjällhunden, Örtkvinnan i tavernan.
3. **Etapp 4:** resten.
4. De nya trupperna finns bara i Den tomma tronen. Det vanliga spelets balans rörs inte.

## Förslag på styrka (2 januari 2027, väntar på ägarens ja)

Mätt med `arbete/aventyr-prov/varelsemat.mjs`: 1 500 strider per rad, fyra rikens arméer mot en vakt med samma ledarskap (130). Siffran är hur ofta armén vinner i snitt. Inget är inlagt i spelet.

| Varelse | Liv | Skada | Fart | Ledarskap | Drag | Armén vinner |
| --- | --- | --- | --- | --- | --- | --- |
| Ormynglet | 9 | 1–4 | 3 | 4 | får inget tillbaka när det biter | 57 % |
| Fjällhunden | 13 | 2–5 | 4 | 5 | starkare i flock, som vargen | 53 % |
| Fladdrarna | 6 | 1–3 | 5 | 3 | flyger, får inget tillbaka | 66 % |
| Fjällvakten | 22 | 3–5 | 2 | 7 | seg | 59 % |
| Blekkryparen | 18 | 2–4 | 3 | 6 | seg och snabb | 60 % |
| Benväktaren | 70 | 10–16 | 3 | 24 | reser sig en gång, inte med i mätningen | 61 % |
| Ruvaren | 150 | 16–26 | 2 | 45 | stark men långsam | 19 % |
| Ormen | 260 | 30–46 | 4 | 60 | träffar även grannar | 0 %, farligast av alla |

Som jämförelse vinner armén 84 % mot orcher, 82 % mot svartalfer (goblin), 53 % mot vargar, 30 % mot troll och 7 % mot drakar. Alla siffror finns i `varelser-130.txt` och `varelser-180.txt`.

Varelserna behöver inga extra bilder för träffad och död: striden använder sju rutor och sköter resten med kod, som för dagens trupper.
