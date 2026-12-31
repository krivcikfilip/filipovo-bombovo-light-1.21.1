// Filipovo Bombovo 2 - věci na nošení: medvěd na záda, figurka na rameno, aura. Jen na ozdobu, dají se vypnout sundáním.
// Nosí se v obrazovce doplňků (mod Accessories) ve vlastních místech, takže nezabírají místo batohu ani jiným věcem.
// Medvědi bossů z arény (plys_a_) a základní medvědi a figurky pro každého. Ostatní krejčí ušije až tomu, kdo je má ve sbírce (viz bombovo_mesto.js).
const ZAKLADNI = [["plys_z_hnedy", "plys/z_hnedy", "Hnědý medvěd"],
  ["plys_z_ledni", "plys/z_ledni", "Lední medvěd"],
  ["plys_z_panda", "plys/z_panda", "Panda"],
  ["plys_z_ruzovy", "plys/z_ruzovy", "Růžová medvědice"],
  ["plys_a_skor", "plys/a_skor", "Sněžný medvěd Skor"],
  ["plys_a_ignar", "plys/a_ignar", "Medvěd kat Ignár"],
  ["plys_a_helvar", "plys/a_helvar", "Medvěd rytíř Helvar"],
  ["plys_a_arachna", "plys/a_arachna", "Osminohá medvědice"],
  ["plys_a_morvan", "plys/a_morvan", "Bouřný mág Morvan"],
  ["plys_m_krecek", "plys/m_krecek", "Křeček"],
  ["plys_m_kapybara", "plys/m_kapybara", "Kapybara"],
  ["plys_m_vydra", "plys/m_vydra", "Vydra"],
  ["plys_m_panda_cervena", "plys/m_panda_cervena", "Červená panda"],
  ["plys_m_myval", "plys/m_myval", "Mýval"],
  ["plys_m_tucnak", "plys/m_tucnak", "Tučňák"],
  ["plys_m_ptacek", "plys/m_ptacek", "Sněžný ptáček"],
  ["plys_m_chobotnicka", "plys/m_chobotnicka", "Chobotnička"],
  ["plys_m_phyg", "plys/m_phyg", "Okřídlené prasátko"],
  ["plys_m_tulen", "plys/m_tulen", "Tuleňátko"],
  ["plys_m_kacenka", "plys/m_kacenka", "Kačenka"],
  ["plys_m_veverka", "plys/m_veverka", "Veverka"],
  ["plys_m_vez", "plys/m_vez", "Medvěd hodinář"],
  ["plys_m_hvezd", "plys/m_hvezd", "Medvěd hvězdář"],
  ["plys_m_lod", "plys/m_lod", "Medvěd vzduchoplavec"],
  ["plys_m_draha", "plys/m_draha", "Medvěd horník"],
  ["plys_m_kolo", "plys/m_kolo", "Medvěd pouťák"],
  ["plys_m_strom", "plys/m_strom", "Medvěd lesník"],
  ["plys_m_obr", "plys/m_obr", "Medvěd strojník"],
  ["plys_m_drak", "plys/m_drak", "Medvěd dráček"],
  ["plys_m_akvarium", "plys/m_akvarium", "Medvěd potápěč"],
  ["plys_m_ostrov", "plys/m_ostrov", "Medvěd boháč"],
  ["figurka_z_papousek", "figurka/z_papousek", "Papoušek"],
  ["figurka_z_kure", "figurka/z_kure", "Kuřátko"]]
// Plyšáci z modu Plushie Buddies: [klíč, jméno, zvětšení na zádech]. Prodává je Plyšárna (server_scripts/bombovo_mesto.js).
const PLYS_PB = [["allay", "Allay", 1.4], ["armadillo", "Pásovec", 0.86], ["axolotl", "Axolotl", 1.13], ["bat", "Netopýr", 1.4], ["bee", "Včela", 1.4], ["blaze", "Blaze", 1.01], ["breeze", "Breeze", 1.19], ["camel", "Velbloud", 0.89], ["cat", "Kočka", 1.15], ["cave_spider", "Jeskynní pavouk", 1.22], ["chicken", "Slepička", 1.4], ["cow", "Kráva", 1.17], ["creeper", "Creeper", 1.27], ["dolphin", "Delfín", 1.0], ["donkey", "Osel", 1.11], ["drowned", "Utopenec", 1.38], ["elder_guardian", "Prastarý strážce", 0.36], ["enderdragon", "Drak", 0.36], ["enderman", "Enderman", 1.23], ["evoker", "Vyvolávač", 1.25], ["fox", "Liška", 1.32], ["frog", "Žába", 1.4], ["ghast", "Ghast", 0.61], ["glow_squid", "Svítící oliheň", 0.82], ["goat", "Koza", 1.14], ["guardian", "Strážce", 0.67], ["hoglin", "Hoglin", 1.04], ["horse", "Kůň", 1.11], ["husk", "Husk", 1.38], ["iron_golem", "Železný golem", 0.86], ["llama", "Lama", 0.94], ["magma_cube", "Magmatická kostka", 1.4], ["mooshroom", "Houbová kráva", 1.17], ["mule", "Mula", 1.12], ["panda", "Panda", 0.9], ["parrot", "Papoušek", 1.4], ["phantom", "Fantom", 0.92], ["pig", "Prasátko", 1.04], ["piglin", "Piglin", 1.4], ["piglin_brute", "Piglin bijec", 1.4], ["pillager", "Drancíř", 1.25], ["polar_bear", "Lední medvěd", 0.89], ["pufferfish", "Čtverzubec", 1.4], ["rabbit", "Králík", 1.4], ["ravanger", "Pustošitel", 0.49], ["sheep", "Ovečka", 1.13], ["shulker", "Shulker", 1.4], ["skeleton", "Kostlivec", 1.35], ["skeleton_horse", "Kostlivý kůň", 1.09], ["slime", "Sliz", 1.4], ["sniffer", "Čmuchal", 0.87], ["spider", "Pavouk", 1.22], ["squid", "Oliheň", 0.82], ["stray", "Zbloudilec", 1.32], ["strider", "Strider", 0.6], ["trader_lama", "Lama obchodníka", 0.94], ["turtle", "Želva", 1.24], ["vex", "Vex", 1.4], ["villager", "Vesničan", 1.25], ["vindicator", "Obránce", 1.25], ["wandering_trader", "Potulný obchodník", 1.25], ["warden", "Warden", 0.71], ["witch", "Čarodějnice", 0.95], ["wither", "Wither", 0.73], ["wither_skeleton", "Witherový kostlivec", 1.25], ["wolf", "Vlk", 1.32], ["zoglin", "Zoglin", 1.04], ["zombie", "Zombie", 1.38], ["zombie_villager", "Zombie vesničan", 1.25], ["zombified_piglin", "Zombie piglin", 1.4]]
global.bbPlysPB = PLYS_PB
const NOSITELNE = () => global.bbVeci.concat(ZAKLADNI.map(z => z.concat(["", "uncommon"])))   // až při použití: bombovo_sbirka.js se načítá později
StartupEvents.registry('block', event => {
  ZAKLADNI.forEach(z => {
    let plys = z[0].startsWith('plys_')
    let b = event.create('bombovo:' + z[0], 'cardinal').displayName(z[2]).parentModel('bombovo:block/' + z[1])
      .hardness(0.3).resistance(1200).opaque(false).notSolid().suffocating(false).viewBlocking(false).redstoneConductor(false)
      .item(i => i.maxStackSize(16)).soundType('wool')
    if (plys) b.box(3, 0, 3, 13, 13, 12); else b.box(4, 0, 4, 12, 12, 12)
  })
})
const DRUHY = [['srdce', 'Aura srdíček', 'Kolem tebe se vznášejí srdíčka.'], ['noty', 'Aura hudby', 'Kolem tebe poletují noty.'], ['vlocky', 'Aura zimy', 'Kolem tebe se snášejí vločky.'], ['hvezdy', 'Aura hvězd', 'Kolem tebe se třpytí hvězdičky.']]
StartupEvents.registry('item', event => {
  NOSITELNE().forEach(v => {
    let plys = v[0].startsWith('plys_'), jm = v[2]
    event.create('bombovo:nos_' + v[0]).displayName(jm + (plys ? ' na záda' : ' na rameno')).rarity(v[4]).unstackable()
      .parentModel('bombovo:block/' + v[1])
      .tooltip(Text.gray(plys ? 'Nosí se na zádech.' : 'Sedí ti na rameni.')).tooltip(Text.darkGray('Nasadíš pravým klikem, sundáš v inventáři přes tlačítko doplňků.'))
  })
  PLYS_PB.forEach(z => event.create('bombovo:nos_pb_' + z[0]).displayName(z[1] + ' na záda').rarity('uncommon').unstackable().parentModel('plushie_buddies:block/plushie_' + z[0])
    .tooltip(Text.gray('Nosí se na zádech.')).tooltip(Text.darkGray('Nasadíš pravým klikem, sundáš v inventáři přes tlačítko doplňků.')))
  DRUHY.forEach(a => event.create('bombovo:aura_' + a[0]).displayName(a[1]).rarity('rare').unstackable()
    .tooltip(Text.gray(a[2])).tooltip(Text.darkGray('Nasadíš pravým klikem, sundáš v inventáři přes tlačítko doplňků.')))
})
// Jak se věc na postavě kreslí. Je to výchozí vlastnost předmětu, takže úprava čísel se projeví i na už koupených věcech.
// Čísla jsou vyzkoušená na opravdovém klientovi: x do strany, y výš/níž, z od těla; m velikost; otoc ve stupních.
const naTelo = (strana, x, y, z, m, otoc, blok) => ({
  type: 'transformation',
  transformations: [{ type: 'transform_to', model_part: 'body', side: strana }, { type: 'translation', x: x, y: y, z: z }, { type: 'scale', x: m, y: m, z: m }, { type: 'axis_rotation', angle: otoc, axis: { x: 0, y: 1, z: 0 } }],
  rendering_function: { type: 'block', id: blok.indexOf(':') > 0 ? blok : 'bombovo:' + blok, properties: { facing: 'north' }, data: {} }
})
// [částice, jak často (s), rozptyl do stran, rozptyl do výšky]
const AURY = { srdce: ['heart', 0.9, 0.45, 0.5], noty: ['note', 0.7, 0.45, 0.5], vlocky: ['snowflake', 0.25, 0.45, 0.6], hvezdy: ['end_rod', 0.5, 0.45, 0.6] }
NativeEvents.onEvent('net.neoforged.neoforge.event.ModifyDefaultComponentsEvent', event => {
  const Rejstrik = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  // Kdyby se v modu Accessories něco změnilo, věc se jen nenakreslí na postavě; hra kvůli tomu nesmí spadnout.
  const nastav = (id, f) => { try { event.modify(Rejstrik.ITEM.get('bombovo:' + id), b => { try { b.set('accessories:custom_renderer', { rendering_functions: [f] }) } catch (e) { console.error('bombovo_doplnky: ' + id + ': ' + e) } }) } catch (e) { console.error('bombovo_doplnky: ' + id + ': ' + e) } }
  NOSITELNE().forEach(v => nastav('nos_' + v[0], v[0].startsWith('plys_') ? naTelo('BACK', 0, -0.55, -0.3, 1.3, 0, v[0]) : naTelo('TOP', -0.72, 0, 0, 0.8, 180, v[0])))
  PLYS_PB.forEach(z => nastav('nos_pb_' + z[0], naTelo('BACK', 0, -0.55, -0.3, z[2], 0, 'plushie_buddies:plushie_' + z[0])))
  for (let k in AURY) { let a = AURY[k]; nastav('aura_' + k, { type: 'particle', unique_id: 'bombovo:aura_' + k, particle_data: { type: 'minecraft:' + a[0] }, delay: a[1], x: a[2], y: a[3], z: a[2], speed: 0.01, count: 1, force: false }) }
})

// >>> MODELY KASINA (vkládá assety.py) >>>
// Kasino a pouť: vlastní modely (vygenerováno z gen_assets.py). Vložit do kubejs/startup_scripts/; musí mít server i hráči, po přidání restart.
// [id, název, kolizní krabička]. Bloky mají čelo k hráči, který je pokládá; všechny jdou použít i jako item_display.
const KAS_BLOKY = [["kas_automat", "Výherní automat", [0, 0, 1, 16, 16, 16]],
  ["kas_stul", "Karetní stůl", [0, 0, 0, 16, 15, 16]],
  ["kas_bedna", "Bedna s překvapením", [1, 0, 1, 15, 14, 15]],
  ["kas_bedna_otevrena", "Otevřená bedna", [1, 0, 1, 15, 10, 15]]]
// [id, název]
const KAS_VECI = [["kas_kostka", "Hrací kostka"],
  ["kas_kolo", "Kolo štěstí"],
  ["kas_kolo_ukazatel", "Ukazatel kola"],
  ["kas_raketa", "Pouťová raketa"],
  ["kas_raketa_plamen1", "Plamen rakety 1"],
  ["kas_raketa_plamen2", "Plamen rakety 2"],
  ["kas_automat_valec", "Válec automatu"],
  ["kas_automat_paka", "Páka automatu"],
  ["kas_karta_rub", "Zakrytá karta"],
  ["kas_karta_srdce_a", "Srdcové eso"],
  ["kas_karta_srdce_2", "Srdcová 2"],
  ["kas_karta_srdce_3", "Srdcová 3"],
  ["kas_karta_srdce_4", "Srdcová 4"],
  ["kas_karta_srdce_5", "Srdcová 5"],
  ["kas_karta_srdce_6", "Srdcová 6"],
  ["kas_karta_srdce_7", "Srdcová 7"],
  ["kas_karta_srdce_8", "Srdcová 8"],
  ["kas_karta_srdce_9", "Srdcová 9"],
  ["kas_karta_srdce_10", "Srdcová 10"],
  ["kas_karta_srdce_j", "Srdcový kluk"],
  ["kas_karta_srdce_q", "Srdcová dáma"],
  ["kas_karta_srdce_k", "Srdcový král"],
  ["kas_karta_kary_a", "Kárové eso"],
  ["kas_karta_kary_2", "Kárová 2"],
  ["kas_karta_kary_3", "Kárová 3"],
  ["kas_karta_kary_4", "Kárová 4"],
  ["kas_karta_kary_5", "Kárová 5"],
  ["kas_karta_kary_6", "Kárová 6"],
  ["kas_karta_kary_7", "Kárová 7"],
  ["kas_karta_kary_8", "Kárová 8"],
  ["kas_karta_kary_9", "Kárová 9"],
  ["kas_karta_kary_10", "Kárová 10"],
  ["kas_karta_kary_j", "Kárový kluk"],
  ["kas_karta_kary_q", "Kárová dáma"],
  ["kas_karta_kary_k", "Kárový král"],
  ["kas_karta_piky_a", "Pikové eso"],
  ["kas_karta_piky_2", "Piková 2"],
  ["kas_karta_piky_3", "Piková 3"],
  ["kas_karta_piky_4", "Piková 4"],
  ["kas_karta_piky_5", "Piková 5"],
  ["kas_karta_piky_6", "Piková 6"],
  ["kas_karta_piky_7", "Piková 7"],
  ["kas_karta_piky_8", "Piková 8"],
  ["kas_karta_piky_9", "Piková 9"],
  ["kas_karta_piky_10", "Piková 10"],
  ["kas_karta_piky_j", "Pikový kluk"],
  ["kas_karta_piky_q", "Piková dáma"],
  ["kas_karta_piky_k", "Pikový král"],
  ["kas_karta_krize_a", "Křížové eso"],
  ["kas_karta_krize_2", "Křížová 2"],
  ["kas_karta_krize_3", "Křížová 3"],
  ["kas_karta_krize_4", "Křížová 4"],
  ["kas_karta_krize_5", "Křížová 5"],
  ["kas_karta_krize_6", "Křížová 6"],
  ["kas_karta_krize_7", "Křížová 7"],
  ["kas_karta_krize_8", "Křížová 8"],
  ["kas_karta_krize_9", "Křížová 9"],
  ["kas_karta_krize_10", "Křížová 10"],
  ["kas_karta_krize_j", "Křížový kluk"],
  ["kas_karta_krize_q", "Křížová dáma"],
  ["kas_karta_krize_k", "Křížový král"],
  ["kas_mince", "Mince: panna, nebo orel"],
  ["kas_prapor_1", "Praporek 1 (žlutý)"],
  ["kas_cislo_1", "Startovní číslo 1"],
  ["kas_prapor_2", "Praporek 2 (oranžový)"],
  ["kas_cislo_2", "Startovní číslo 2"],
  ["kas_prapor_3", "Praporek 3 (tyrkysový)"],
  ["kas_cislo_3", "Startovní číslo 3"],
  ["kas_prapor_4", "Praporek 4 (zelený)"],
  ["kas_cislo_4", "Startovní číslo 4"],
  ["kas_prapor_5", "Praporek 5 (fialový)"],
  ["kas_cislo_5", "Startovní číslo 5"],
  ["kas_prapor_6", "Praporek 6 (červený)"],
  ["kas_cislo_6", "Startovní číslo 6"],
  ["kas_cedule_cervena", "Červená vývěsní deska"],
  ["kas_cedule_zelena", "Zelená vývěsní deska"],
  ["kas_cedule_modra", "Modrá vývěsní deska"],
  ["kas_cedule_fialova", "Fialová vývěsní deska"],
  ["kas_cedule_hneda", "Hnědá vývěsní deska"],
  ["kas_sklo", "Skleněný díl"],
  ["kas_sklo_praskle", "Prasklé sklo"],
  ["kas_sklo_bezpecne", "Bezpečné sklo"]]
StartupEvents.registry('block', event => {
  KAS_BLOKY.forEach(z => {
    let k = z[2]
    event.create('bombovo:' + z[0], 'cardinal').displayName(z[1]).parentModel('bombovo:block/kas/' + z[0].slice(4))
      .hardness(0.6).resistance(1200).opaque(false).notSolid().suffocating(false).viewBlocking(false).redstoneConductor(false)
      .item(i => i.maxStackSize(16)).soundType('wood').box(k[0], k[1], k[2], k[3], k[4], k[5])
  })
})
StartupEvents.registry('item', event => {
  KAS_VECI.forEach(z => event.create('bombovo:' + z[0]).displayName(z[1]).maxStackSize(16).parentModel('bombovo:block/kas/' + z[0].slice(4)))
})
global.bbKasModely = KAS_BLOKY.concat(KAS_VECI).map(z => z[0])   // klient je podle toho schová z JEI
// <<< MODELY KASINA <<<
