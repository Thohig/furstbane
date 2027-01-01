# Varelser från Ormtornet

Renderar varelserna ur ägarens spel Ormtornet (MIT, copyright (c) 2026 Thohig) med samma kamera, ljus och skala som våra vilda trupper. Filerna där läses bara och sparas aldrig.

    Blender -b -noaudio <ormtornet>/modeller/figurer/export/ormynglet/ormynglet.blend -t 4 -P blender/ormtornet/ormtornet.py -- orm 3.4 .80 1 58 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,anfall@4,anfall@9
    Blender -b -noaudio <ormtornet>/modeller/figurer/export/fjallhunden/fjallhunden.blend -t 4 -P blender/ormtornet/ormtornet.py -- hund 3.4 .70 1.3 58 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,anfall@4,anfall@9
    ... blekkryparen ... -- kryp 3.8 .70 1.15 40 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,ga@5@@-16@-.12,ga@1@@14@.38
    ... fladdrarna ... -- flad 3.8 .80 1.25 58 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,ga@5@@-14@-.15,ga@9@@22@.5
    ... fjallvakten ... -- vakt 3.8 1.05 .97 46 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,vila@1@@-6@-.1@35,ga@5@@12@.3@62
    ... ruvaren ... -- ruva 4.6 .8 1.7 50 <mapp>/ vila@1,vila@1@@@@22,anfall@4@@@@30,anfall@9@@@.1@-4
    ... benvaktaren ... -- benv 4.6 1.1 1.18 50 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,anfall@4,anfall@9,dod@20,upp@8,upp@14

Den stora ormen ligger i lösa delar och sätts ihop av `storm.py` (varianterna är gron, gammal, benvit, svart och horn):

    Blender -b -noaudio <ormtornet>/modeller/ormen/orm.blend -t 4 -P blender/ormtornet/storm.py -- storm 5.2 1.1 1.35 50 <mapp>/ horn 0:1.15:0:8:0,-.12:1.38:-12:20:0,.75:.75:12:38:0,.05:1.10:0:4:.1,.14:1.05:4:4:1.57,.05:1.0:0:4:3.14,-.04:1.05:-4:4:4.71

Rutorna tecknas sedan med `koncept/teckna.py`. `anpassa.py` tar bort sockeln, mjukar upp, färgar och gör ormens gång. Namnet (orm, hund, kryp, flad, vakt, ruva, benv) väljer anpassningen.

Inte inlagda i spelet ännu.
