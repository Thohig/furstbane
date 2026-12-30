# Så läggs Furstbanes server ut

Inget här är gjort på någon server. Stegen tas i ordning, och de med **JA** görs bara när ägaren har sagt till om just det steget. Kommandona körs från det publika repots rot om inget annat står. `<servern>` är namnet som ägaren själv använder med ssh, och `<webbnamnet>` serverns namn i webbadressen. Skriv aldrig in adressen, nycklar eller lösenord i någon fil i projektet.

| Steg | Vad | Kräver ja | Märks i de andra spelen |
| --- | --- | --- | --- |
| 1 | Prova allt på den egna datorn | nej | nej |
| 2 | Vägen och trafikvakten i serverrepot | **JA** | **ja, alla förbindelser bryts en gång** |
| 3 | Hela servern startas om, direkt efter steg 2 | **ja, redan givet** i samband med utläggningen | **ja, allt ligger nere en kort stund** |
| 4 | Ett nyckelpar för utläggningen | **JA**, ägaren gör det själv | nej |
| 5 | `installera.sh` på servern | **JA** | nej |
| 6 | Koden, flödena och hemligheterna på GitHub | **JA** | nej |
| 7 | Prova i Actions med Node 22 | **JA** | nej |
| 8 | Första utläggningen av servern | **JA** | nej |
| 9 | Sidan får knappen "Spela med andra" | **JA** | nej |
| 10 | Serverrepots tabeller | **JA** | nej |

Steg 2 och 3 stör de andra spelen. Därför görs de i ett svep, en stund då ingen spelar, så att det bara blir ett avbrott. Det ägaren måste göra med egna händer är nyckeln (steg 4), hemligheterna och miljöerna (steg 6), att godkänna körningarna (steg 8 och 9) och källan för GitHub Pages (steg 9).

## Vad som läggs ut

Den här versionen har guldets tre köp och uppdragens högre belöningar. Server, sida och motor hör ihop: **protokoll 4, motorns `VER` 5, partiformat 3**. Både servern och sidan byggs i Actions ur det publika repot: servern av `deploy/packa.sh` och sidan av `deploy/sida.mjs`. Det paket som byggs på den egna datorn läggs alltså inte ut, det är till för proven. Innehållet är detsamma, och `version` i hälsan blir densamma.

Lägg aldrig ut bara den ena delen. En äldre sida mot den här servern laddas om en gång av sig själv och säger sedan "Spelet har uppdaterats. Ladda om sidan."

## Varför de andra spelen inte störs

- Tjänsten får högst 384 MB minne, inget växlingsminne och högst en av de två kärnorna. När det är trångt går de andra före (halv vikt för processor och disk). Tar minnet slut på hela servern är det här spelet som stoppas först.
- Den har en egen tillfällig användare, skriver bara i `/var/lib/furstbane` och når bara den egna datorn.
- Kraschar den 20 gånger på 10 minuter slutar den försöka.
- Skripten startar och stoppar bara `furstbane`, `furstbane-prov` och `furstbane-byt`. De rör inte Caddy eller brandväggen.
- `installera.sh` avbryter innan något har ändrats om porten är upptagen, om mindre än 800 MB minne är ledigt eller om Node är äldre än 22.18.

Minnet och processorn är höjda från planens 256 MB och 50 %, efter mätningarna med robotar: servern använde som mest 226 MB, och med halva kärnan blev de korta stoppen dubbelt så långa.

## 1. Prova på den egna datorn

```
TSC=<sökvägen till tsc> bash prov/kor.sh
sh deploy/testa.sh
sh deploy/testa-sida.sh
```

Körs från mappen där `deploy/` ligger, med Node 22 först i sökvägen. Alla tre ska sluta med `ALLT OK`. **Utan `TSC` hoppas typkontrollen över, och så är det också i Actions.** Kör den därför här före varje push. `testa-sida.sh` bygger sidan med en påhittad adress. `testa.sh` kör installationen, utläggningen, väntan, återgången och avinstallationen i en tillfällig mapp, med låtsade systemkommandon. Skydden i systemd, sudo, ssh och Caddy provas inte där, utan först i steg 8.

**Kan gå fel:** porten är upptagen. Välj en annan: `PORT=8914 sh deploy/testa.sh`.

**Servern och sidan ska höra ihop.** Flödet för sidan kontrollerar det varje gång. För hand, med paketet från `packa.sh` och klienten i `spel/`:

```
sh deploy/packa.sh furstbane.tgz
node deploy/par.mjs kolla spel furstbane.tgz
```

Den ska svara `sidan och servern hör ihop`. Servern startar inte med ett annat protokoll eller en annan motor än den är byggd ihop med (`delat/par.ts`). Ändras motorn eller protokollet: kör `node deploy/par.mjs skriv spel` före `packa.sh`.

## 2. Vägen och trafikvakten (JA)

Görs i serverrepot, med dess egna skript. Porten 8804 och vägen `/furstbane` är redan inskrivna där.

1. `caddy/installera.sh` lägger ut vägen. Den väntar tills ingen spelar, men omladdningen bryter alla förbindelser i alla spel.
2. `trafik/installera.sh` gör att trafikvakten räknar `furstbane`.

På den egna datorn, i serverrepots mapp. `<servern>` är det som skrivs efter `ssh root@`:

```
git pull --ff-only
scp -r caddy root@<servern>:/root/caddy-furstbane
ssh root@<servern> sh /root/caddy-furstbane/installera.sh
scp -r trafik root@<servern>:/root/trafik-furstbane
ssh root@<servern> sh /root/trafik-furstbane/installera.sh
```

Mapparna på servern ska vara nya. Finns de redan lägger `scp` kopian i en undermapp, och då körs den gamla filen. Välj i så fall ett annat namn.

**Klart när** `/furstbane/halsa` svarar 502 utifrån och `sh deploy/halsa.sh <webbnamnet>` visar att alla andra spel svarar (sätt `UTAN_FURSTBANE=1` före `sh`).
**Kan gå fel:** omladdningen misslyckas. Då lägger skriptet själv tillbaka den förra filen.
**Tillbaka:** behövs inte. En väg utan tjänst svarar 502 och stör inget.

## 3. Hela servern startas om (ja, redan givet)

Ägaren har godkänt omstarten i samband med utläggningen. Den behövs efter en uppdatering av systemet. Den ligger här av tre skäl: förbindelserna är ändå nyss brutna av steg 2, inget av Furstbane är installerat än så ett fel kan inte bero på det, och minnet är som ledigast när steg 5 kontrollerar det.

Omstarten bryter reläets partier, Ormtornets vandringar, Ubåtssims värld och K-114:s rum. Kille och Tornet läser in sina bord och sitt hus igen. Därför först när ingen spelar.

**1. Före.** På den egna datorn:

```
UTAN_FURSTBANE=1 sh deploy/halsa.sh <webbnamnet>
```

Skriptet läser bara. Det ska sluta med `Alla svarar, och ingen spelar.` Står det `någon spelar`: vänta och kör igen. Svarar något spel inte **före** omstarten: stanna och ta reda på varför först, annars går det inte att veta vad omstarten gjorde. Kille räknar även bord där ingen sitter just nu.

Anteckna sedan läget på servern, som root:

```
uptime -s
systemctl is-active caddy msnt-relay kille-bord ormtornet ubatssim k114 tornet
systemctl is-enabled caddy msnt-relay kille-bord ormtornet ubatssim k114 tornet
systemctl --failed
```

Alla ska vara `active` **och** `enabled`. En tjänst som inte är `enabled` kommer inte tillbaka av sig själv: stanna där.

**2. Omstarten.** Kör hälsan en gång till, och direkt efter det, på servern:

```
systemctl reboot
```

**3. Efter.** Vänta en till två minuter och kör samma hälsa från den egna datorn. Den ska igen sluta med `Alla svarar, och ingen spelar.` (eller att någon spelar, om någon hann före). På servern ska `uptime -s` visa en ny tid, `is-active` ge `active` på alla rader och `systemctl --failed` inte visa något som inte stod där före. Öppna sedan varje spel i webbläsaren och anslut en gång.

| Kan gå fel | Gör så här |
| --- | --- |
| Servern svarar inte med ssh efter fem minuter | öppna konsolen hos leverantören och läs vad som står. Starta om därifrån |
| Ett spel svarar inte | `systemctl status <tjänsten>` och `journalctl -u <tjänsten> -b -n 50`, sedan `systemctl restart <tjänsten>` |
| Inget spel svarar utifrån, men tjänsterna är `active` | Caddy: `systemctl status caddy` och `journalctl -u caddy -b -n 50` |

**Klart när** alla spel svarar. Gå inte vidare till steg 5 innan dess.
**Tillbaka:** en omstart går inte att ångra.

## 4. Nyckelparet (JA)

Ägaren gör det själv, i en mapp utanför projektet:

```
ssh-keygen -t ed25519 -N "" -C furstbane -f <mapp utanför projektet>/furstbane
```

`furstbane.pub` används i steg 5 och `furstbane` i steg 6. När steg 8 har gått bra kan båda filerna tas bort.

**Kan gå fel:** den privata nyckeln hamnar fel. Den kan bara lägga ut en ny version av Furstbane, men byt den ändå: gör ett nytt par och kör steg 5 och 6 igen, så slutar den gamla att gälla.

## 5. Installationen på servern (JA)

På den egna datorn, i mappen där `deploy/` ligger. Mappen på servern ska vara ny, av samma skäl som i steg 2:

```
scp -r deploy root@<servern>:/root/furstbane-deploy
scp <mapp utanför projektet>/furstbane.pub root@<servern>:/root/furstbane.pub
ssh root@<servern> 'sh /root/furstbane-deploy/installera.sh "$(cat /root/furstbane.pub)"'
```

Den gör en användare som bara får lägga ut Furstbane, och lägger in filerna i tabellen nedan. Spelet startar inte än. Det går att köra igen.

**Klart när** den skriver `Klart.` och `systemctl is-enabled furstbane` svarar `enabled`.
**Kan gå fel:** en kontroll stoppar den. Då står det varför, och att inget är ändrat.
**Tillbaka:** `ssh root@<servern> sh /root/furstbane-deploy/avinstallera.sh`.

### Filerna

| Fil på servern | Vad |
| --- | --- |
| `/etc/systemd/system/furstbane.service` | spelet |
| `/etc/systemd/system/furstbane-prov.service` | provstarten av en ny version |
| `/etc/systemd/system/furstbane-byt.service` och `.timer` | bytet, och var femte minut en koll om någon version väntar |
| `/usr/local/bin/furstbane-deploy` | tar emot och kontrollerar paketet. Det enda utläggningsnyckeln får köra |
| `/usr/local/bin/furstbane-byt` | byter och går tillbaka |
| `/usr/local/lib/furstbane/` | provstarten och utläggningsanvändarens nyckelfil |
| `/etc/sudoers.d/furstbane-deploy` | den användaren får starta bytet, inget annat |
| `/opt/furstbane/` | versionerna, högst fyra, och läget i filen `lage` |
| `/var/lib/furstbane/` | partierna, högst 200 filer och 60 MB |

## 6. Koden, flödena och hemligheterna (JA)

1. Filerna ligger redan rätt i det förberedda repot: `delat/`, `server/`, `prov/`, `deploy/`, `package.json`, `tsconfig.json` och `ts-foremal/` (motorn) i roten, flödena i `.github/workflows/`, urvalet av sidans filer i `verktyg/sida/` och klienten i `spel/`. `deploy/actions/` är källan till flödena: ändra där och kopiera. Kör `./kolla-publikt.sh`, som ska svara `OK`, och pusha sedan till `main`. En push lägger inte ut något: båda flödena startar bara för hand.
2. Gör miljön `furstbane-server` på GitHub: Settings, Environments, New environment. Kryssa i "Required reviewers" och välj ägaren. Välj "Selected branches and tags" under "Deployment branches and tags" och lägg till `main`.
3. Lägg in hemligheterna i den miljön, "Add environment secret". Ägaren skriver in dem själv.

| Hemlighet | Innehåll |
| --- | --- |
| `FURSTBANE_SSH_HOST` | servern, som ssh når den från GitHub |
| `FURSTBANE_SSH_KEY` | hela den privata nyckeln från steg 4 |
| `FURSTBANE_SSH_KNOWN_HOSTS` | serverns rad ur ägarens egen `known_hosts`: `ssh-keygen -F <servern>`, utan raderna som börjar med `#`. Ta med alla andra rader, de kan vara flera |
| `FURSTBANE_SERVER` | serverns namn på webben, utan `https://` och utan väg |

`FURSTBANE_SERVER` var en variabel i planen. Loggarna i ett publikt repo är publika, och variabler skrivs ut där men inte hemligheter.

**Tillbaka:** ta bort filerna i `.github/workflows/` och miljön.

## 7. Prova i Actions (JA)

Actions, "Furstbanes server", Run workflow, `prova`. Den kör alla prov med Node 22 och rör ingen server. Typkontrollen är inte med, den körs på den egna datorn i steg 1. Jämförelsen av segerrapporten med spelets `segervy.js` är med, eftersom `spel/` ligger i samma repo.

**Kan gå fel:** något prov faller, fast alla går igenom med Node 22 på ägarens dator. Då är det något som skiljer i Linux eller i hur filerna ligger i repot. Gå inte vidare till steg 8.

## 8. Första utläggningen (JA)

Samma flöde med `lägg ut`. Ägaren godkänner körningen. Flödet provar igen, skickar paketet och kontrollerar hälsan utifrån och att en främmande sida nekas.

Kontrollera sedan på servern:

```
systemctl status furstbane
systemctl show furstbane -p MemoryMax -p CPUQuotaPerSecUSec -p CPUWeight -p IPAccounting -p NRestarts
systemd-analyze security furstbane
cat /opt/furstbane/lage
journalctl -u furstbane -n 30
```

Minnet ska vara 402653184, processorn `1s`, vikten 50, `IPAccounting=yes` och `NRestarts=0`. Kör också `sh deploy/halsa.sh <webbnamnet>`: nu ska alla spel svara, även Furstbane. Prova sist `systemctl restart furstbane`: samma hälsa ska komma tillbaka inom några sekunder.

| Kan gå fel | Vad som händer | Gör så här |
| --- | --- | --- |
| Paketet är fel | inget ändras | läs svaret i Actions |
| Provstarten misslyckas | den version som går rörs inte | `journalctl -u furstbane-prov`. Troligast första gången: ett skydd i tjänstfilen är för hårt för Node |
| Den nya svarar inte inom 30 sekunder | den förra och partierna från före bytet läggs tillbaka | `journalctl -u furstbane`. Första gången finns ingen förra: tjänsten är då stoppad |
| Servern startar om mitt i bytet | klaras upp av nästa koll, inom fem minuter | inget |
| Disken är nästan full | inget byts och spelet stoppas inte. Så länge disken är full kan partierna inte heller sparas | gör plats: `df -h`, `du -xsh /var/* /opt/*`. Nästa koll försöker igen |
| Alla partier går inte att lägga tillbaka | de ligger i `/opt/furstbane/partier-<tid>` | stoppa spelet, kopiera dem till `/var/lib/furstbane` och starta. Ta sedan bort kopian, den innehåller partiernas nycklar |
| `ssh kom inte fram` i Actions | inget ändras | nyckeln eller raden i `known_hosts` är fel: steg 4–6 igen. Loggen visar med flit inte mer |
| Hälsan svarar på servern men inte utifrån | tjänsten går | steg 2 är inte gjort |

**Tillbaka:** `systemctl disable --now furstbane furstbane-byt.timer`. De andra spelen märker inget.

## 9. Sidan (JA)

Först när steg 8 är klart. Flödet "Furstbanes sida" (`.github/workflows/furstbane-sida.yml`) bygger sidan ur `spel/`, sätter in serverns adress i `<meta name="furstbane-server" content="">` och lägger ut den på GitHub Pages. I repot är adressen alltid tom.

**Ställs in en gång,** av ägaren på GitHub:

1. Hemligheten `FURSTBANE_SERVER` från steg 6 räcker. Inget nytt behövs, samma miljö används.
2. Settings, Environments, `github-pages`, "Deployment branches and tags": lägg till `main`. Låt `gh-pages` stå kvar, den behövs för att gå tillbaka. Utan `main` nekas utläggningen.
3. Settings, Pages, "Build and deployment", Source: byt "Deploy from a branch" till **"GitHub Actions"**. Välj inget av förslagen som visas. Den sida som redan ligger ute ligger kvar tills flödet har gått.

**Lägg ut:** Actions, "Furstbanes sida", Run workflow, grenen `main`. Ägaren godkänner körningen, eftersom hemligheten ligger i den skyddade miljön. Flödet stannar innan något har lagts ut om

- hemligheten saknas eller har fel form,
- sidan och servern i repot inte hör ihop (`deploy/par.mjs`),
- servern som är igång kör en annan version än den i repot (`deploy/svarar.mjs`). Lägg då ut servern först.

Adressen skrivs aldrig i loggen, inte heller vid fel. Den står däremot i den utlagda sidan, och i sidans paket under körningen, eftersom webbläsaren måste kunna läsa den.

**Klart när** `https://thohig.github.io/furstbane/` visar "Spela med andra" och två webbläsarfönster kan spela mot varandra. Ladda om en gång om knappen saknas: webbläsaren kan ha kvar den gamla sidan i tio minuter.

**Tillbaka till sidan utan flerspel:** Settings, Pages, Source: "Deploy from a branch", grenen `gh-pages`, mappen `/ (root)`, Save. Efter någon minut är den gamla sidan ute igen. Servern behöver inte röras. Grenen `gh-pages` uppdateras inte av flödet, så den visar sidan som den var när den senast ändrades för hand.

**Tillbaka till en tidigare sida med flerspel:** gör `git revert` på ändringen i `main` och kör flödet igen. Har servern också ändrats ska den backas först.

## 10. Serverrepots tabeller (JA)

Port 8804 är inte längre bara reserverad. Skriv in minnet (384 MB), processorn (100 %, vikt 50) och vad som sparas.

## Sedan, i vardagen

**Ny version.** Först "Furstbanes server" med `lägg ut`, sedan "Furstbanes sida". Svarade servern `väntar` stannar sidans flöde tills bytet är gjort.

- Samma `VER` i motorn: bytet görs direkt. Förbindelserna bryts några sekunder, och partierna fortsätter.
- Nytt `VER`: bytet väntar tills ingen är ansluten, högst ett dygn. Flödet slutar då med `väntar`. Partier med de gamla reglerna kan inte fortsätta, men filerna ligger kvar i 7 dygn.
- Är koden densamma händer inget.

**Tillbaka till den förra versionen,** som root på servern. Det går direkt, även om någon spelar:

```
furstbane-byt tillbaka
```

Den versionen gäller tills något nytt läggs ut. Partier som den kan läsa fortsätter.

**Undantag: en version utan köpen.** Köpen ändrade inte `VER` eller partiformatet, så att äldre partier kan fortsätta. Åt andra hållet går det inte: en server från före köpen skulle läsa in de nya partierna fast den inte känner till köpmannens varor, och inget stoppar det. Gäller bara om en sådan version någon gång har lagts ut före den här. Stoppa då spelet, flytta undan partifilerna i `/var/lib/furstbane` och gå sedan tillbaka.

**Stoppa:** `systemctl stop furstbane`. Partierna sparas. En utläggning startar den igen, så stäng också av `furstbane-byt.timer` om den ska vara stoppad länge.

**Ändrad tjänstfil eller ändrat skript i `deploy/`** följer inte med utläggningen. Gör steg 5 igen, och `systemctl restart furstbane` när ingen spelar.

**Ta bort allt:** `sh avinstallera.sh`. Partierna och versionerna ligger kvar tills ägaren tar bort dem.

## Inte provat

- systemd, sudo, ssh och Caddy: skydden, gränserna och tiduret är skrivna efter samma mönster som ett annat spel på servern, men några skydd är nya. Första provet är steg 8.
- Att Furstbane kommer igång av sig självt när hela servern startas om. Tjänsten är `enabled`, men omstarten i steg 3 görs före installationen. Kontrollera det vid nästa omstart.
- Node 22 är provat på ägarens dator (22.22.1, samma version som servern), men inte den här versionen på Linux. Första provet är steg 7.
- Flödena i Actions har aldrig körts på GitHub. Kommandona i dem är körda på den egna datorn, i en kopia med bara de filer som git tar med. Det gäller inte ssh, uppladdningen och GitHub Pages.
- Minnet är följt i 45 minuter med köpen, utan läcka: högst 190 av 384 MB. Längre än så är det inte följt. `systemctl show furstbane -p MemoryCurrent` efter några dygn visar det.
