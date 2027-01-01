# Den tomma tronen på den egna datorn

Startar spelets server och sidan `spel/aventyr.html` lokalt. Ingår aldrig i det som läggs ut.

    node bygg.mjs
    node verktyg/provresa/server.mjs [port]

Öppna adressen som skrivs ut. Resorna sparas i `ut/provresa/`, eller i mappen `PROVRESOR`. `?ny` börjar en ny resa och `?rike=1` väljer rike 0 till 3.

Läget är öppet här. `PROVLAS=<fil>` slår på låset med koden i filen, som på servern.

Sidan ligger i `spel/aventyr.html` och `spel/resan/`. Reglerna i `spel/resan/delat/` byggs ur `delat/` av `bygg.mjs` och ändras aldrig där. Texterna står i `spel/resan/texter-sv.js` och `texter-en.js`. Köpfursten vilar (`RIVALEN_VILAR` i `server/resrum.ts`) tills sidan visar varningarna och tinget.
