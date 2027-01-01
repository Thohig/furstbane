# Varelser från Ormtornet

Renderar varelserna ur ägarens spel Ormtornet (MIT, copyright (c) 2026 Thohig) med samma kamera, ljus och skala som våra vilda trupper. Filerna där läses bara och sparas aldrig.

    Blender -b -noaudio <ormtornet>/modeller/figurer/export/ormynglet/ormynglet.blend -t 4 -P blender/ormtornet/ormtornet.py -- orm 3.4 .80 1 58 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,anfall@4,anfall@9
    Blender -b -noaudio <ormtornet>/modeller/figurer/export/fjallhunden/fjallhunden.blend -t 4 -P blender/ormtornet/ormtornet.py -- hund 3.4 .70 1.3 58 <mapp>/ vila@1,ga@1,ga@5,ga@9,ga@13,anfall@4,anfall@9

Rutorna tecknas sedan med `koncept/teckna.py`. `anpassa.py` tar bort sockeln, mjukar upp, färgar och gör ormens gång. Namnet (orm, hund) väljer anpassningen.

Inte inlagda i spelet ännu.
