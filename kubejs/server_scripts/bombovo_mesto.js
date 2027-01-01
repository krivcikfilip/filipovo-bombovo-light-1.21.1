// Filipovo Bombovo 2 - život ve městě na spawnu (2026-12-29)
// Zakázky města, aréna, ochrana spawnu. Stavbu a postavy dodává datapack mesto_v2 (svět/datapacks).
// Data: <svět>/kubejs_persistent_data.nbt, klíč "bombovo_mesto" (JSON).
// Ovládá se kliknutím na postavy (starosta, správce arény, průvodce, kronikář, portrétista).
// Příkazy pro jistotu: /zakazka, /zakazka predat, /arena ..., pro správce /mesto postav | prestav | ozivit | ochrana | zkontroluj

// ---------- NASTAVENÍ ----------
const ScoreHolder = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
const ChestMenuData = Java.loadClass('dev.latvian.mods.kubejs.gui.chest.ChestMenuData')
const CustomChestMenu = Java.loadClass('dev.latvian.mods.kubejs.gui.chest.CustomChestMenu')
const Container = Java.loadClass('net.minecraft.world.Container')
const SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
const NbtIo = Java.loadClass('net.minecraft.nbt.NbtIo')
const MemoryModuleType = Java.loadClass('net.minecraft.world.entity.ai.memory.MemoryModuleType')
const LevelResource = Java.loadClass('net.minecraft.world.level.storage.LevelResource')
const TAG_MOB = 'bb_arena_mob'   // příšery v aréně (správce arény má tag bb_arena, proto jiný název)
const DEN = 24 * 3600 * 1000   // město žije po dnech, nový den začíná v 5 ráno
const ODMENA_ZAKAZKA = 6        // grošů každému hráči (s Hodinovou věží o groš víc)
const odmenaZak = () => ODMENA_ZAKAZKA + (maVelkou('vez') ? 1 : 0)
const FOND_DNE = 5               // kolik grošů denně přibude každému do fondu arény
const ZAKAZEK_CEKA = 3           // kolik nesplněných zakázek nejvýš počká
const CENA_HLAVY = 5

const ZAKAZKY = [
  ['Dláždění náměstí', { 'minecraft:stone_bricks': 512, 'minecraft:lantern': 64 }],
  ['Městská pekárna', { 'minecraft:bread': 128, 'farmersdelight:apple_pie': 16 }],
  ['Oprava hradeb', { 'minecraft:cobblestone': 1024, 'minecraft:iron_ingot': 128 }],
  ['Tesaři', { 'minecraft:spruce_log': 256, 'minecraft:oak_log': 256 }],
  ['Knihovna', { 'minecraft:book': 96, 'minecraft:bookshelf': 32 }],
  ['Rozšíření nádraží', { 'create:track': 128, 'create:andesite_alloy': 128 }],
  ['Sklenáři', { 'minecraft:glass': 384, 'minecraft:blue_dye': 32 }],
  ['Kovárna', { 'minecraft:iron_ingot': 256, 'minecraft:coal': 256 }],
  ['Městské stáje', { 'minecraft:hay_block': 64, 'minecraft:carrot': 128, 'minecraft:leather': 32 }],
  ['Květinová slavnost', { 'minecraft:poppy': 48, 'minecraft:dandelion': 48, 'minecraft:cornflower': 32 }],
  ['Hostina v krčmě', { 'minecraft:cooked_beef': 96, 'minecraft:baked_potato': 128 }],
  ['Rybí trh', { 'minecraft:cod': 64, 'minecraft:salmon': 64 }],
  ['Ohňostroj', { 'minecraft:gunpowder': 96, 'minecraft:paper': 192 }],
  ['Krejčí', { 'minecraft:white_wool': 192, 'minecraft:string': 96 }],
  ['Cihlárna', { 'minecraft:bricks': 256, 'minecraft:clay_ball': 128 }],
  ['Zlatník', { 'minecraft:gold_ingot': 96, 'minecraft:amethyst_shard': 64 }],
  ['Alchymistka', { 'minecraft:glass_bottle': 64, 'minecraft:nether_wart': 64, 'minecraft:blaze_rod': 16 }],
  ['Včelař', { 'minecraft:honeycomb': 48, 'minecraft:sugar': 192 }],
  ['Dílna strojů', { 'create:cogwheel': 96, 'create:shaft': 192, 'create:iron_sheet': 64 }],
  ['Městský park', { 'minecraft:oak_sapling': 48, 'minecraft:bone_meal': 192, 'minecraft:moss_block': 64 }],
  ['Tavírna', { 'minecraft:copper_ingot': 256, 'minecraft:redstone': 256 }],
  ['Zásoby na zimu', { 'minecraft:coal_block': 32, 'minecraft:snow_block': 128, 'minecraft:packed_ice': 64 }],
  ['Sochař', { 'minecraft:quartz': 256, 'minecraft:glowstone_dust': 128 }],
  ['Svíčkárna', { 'minecraft:candle': 64, 'minecraft:honeycomb': 32 }]
]

const MISTA = /*MISTA*/[["Hlavní náměstí", "minecraft:bell", 0, 1, 16],
  ["Tržiště", "minecraft:emerald", 35, 1, -1],
  ["Radnice a zakázky", "minecraft:writable_book", 4, 1, -49],
  ["Nether portál", "minecraft:obsidian", 55, 1, -66],
  ["End portál", "minecraft:ender_eye", 34, 1, -52],
  ["Aether portál", "minecraft:glowstone", 56, 1, -33],
  ["Twilight portál", "twilightforest:naga_trophy", 72, 1, -42],
  ["Kosmodrom", "minecraft:firework_rocket", 76, 1, -66],
  ["Aréna", "minecraft:iron_sword", 0, 1, 103],
  ["Síň hrdinů", "minecraft:dragon_head", 56, 1, 109],
  ["Nádraží", "create:track_station", -112, 1, 0],
  ["Krčma", "brewinandchewin:beer", -13, 1, -25],
  ["Knihovna", "minecraft:bookshelf", -45, 1, -42],
  ["Park a rybník", "minecraft:lily_pad", -40, 1, 47],
  ["Kovárna", "minecraft:anvil", 62, 1, 45],
  ["Jižní brána", "minecraft:oak_door", 0, 1, 79]]/*KONEC*/
const BOSSOVE = /*BOSS*/[["drak", "Ender drak", "minecraft:dragon_head", null],
  ["wither", "Wither", "minecraft:nether_star", null],
  ["warden", "Warden", "minecraft:sculk_catalyst", null],
  ["naga", "Naga", "twilightforest:naga_trophy", null],
  ["lich", "Lich", "twilightforest:lich_trophy", null],
  ["minoshroom", "Minoshroom", "twilightforest:minoshroom_trophy", null],
  ["hydra", "Hydra", "twilightforest:hydra_trophy", null],
  ["rytiri", "Fantomoví rytíři", "twilightforest:knight_phantom_trophy", null],
  ["urghast", "Ur-Ghast", "twilightforest:ur_ghast_trophy", null],
  ["alfayeti", "Alfa yeti", "twilightforest:alpha_yeti_trophy", null],
  ["kralovna", "Sněžná královna", "twilightforest:snow_queen_trophy", null],
  ["slider", "Slider", "aether:bronze_dungeon_key", null],
  ["valkyra", "Královna valkýr", "aether:silver_dungeon_key", null],
  ["slunce", "Sluneční duch", "aether:gold_dungeon_key", null],
  ["boure", "Oko bouře", "deep_aether:storm_sword", null],
  ["strazce", "Prastarý strážce", "minecraft:prismarine_crystals", null],
  ["jezdec", "Bezhlavý jezdec", "luminous_beasts:horseless_headsman_trophy", null],
  ["luxtructo", "Luxtructosaurus", "alexscaves:tectonic_shard", null],
  ["kat", "Piglin kat", "luminous_beasts:executioner_trophy", null],
  ["forsaken", "Forsaken", "alexscaves:pure_darkness", null],
  ["anu", "Anu", "fossil:figurine_anu_pristine", null],
  ["cerv", "Červ prázdnoty", "alexsmobs:void_worm_eye", null],
  ["golem", "Endový golem", "unusualend:golem_orb", null],
  ["krab", "Krabí král", "luminous_beasts:hermit_king_trophy", null],
  ["yeti", "Yeti", "luminous_beasts:yeti_trophy", null],
  ["fenix", "Fénix", "luminous_beasts:phoenix_trophy", null]]/*KONEC*/

// Aréna. Souřadnice jsou od značky města (střed náměstí).
const AR = {
  stred: [0, 6, 139], tribuna: [0.5, 9, 122.5], hala: 32,
  start: [[-4, 137], [4, 137], [-4, 141], [4, 141], [-6, 139], [6, 139]],
  kruh: [[20, 142], [18, 144], [15, 146], [11, 148], [5, 149], [0, 149], [-5, 149], [-10, 148], [-15, 146], [-18, 144], [-20, 142], [-20, 136], [-18, 134], [-15, 132], [-11, 130], [-5, 129], [0, 129], [5, 129], [11, 130], [15, 132], [18, 134], [20, 136]]
}
const ruka = x => 'HandItems:[{id:"minecraft:' + x + '",count:1},{}]'
const MEC = ruka('iron_sword'), SEK = ruka('iron_axe'), LUK = ruka('bow'), KUS = ruka('crossbow'), KAMEN = ruka('stone_sword'), KRUMPAC = ruka('iron_pickaxe')
const BRUTE = ruka('golden_axe') + ',IsImmuneToZombification:1b'
// Každá vlna má několik možných sestav zhruba stejné síly, při zápase se jedna vylosuje.
const OBTIZNOST = {
  panos: { jmeno: 'Panoš', odmena: 3, vlny: [
    [ [['minecraft:zombie', 4]],
      [['minecraft:husk', 3]],
      [['twilightforest:helmet_crab', 4]],
      [['twilightforest:hostile_wolf', 4]] ],
    [ [['minecraft:zombie', 3], ['twilightforest:kobold', 3]],
      [['minecraft:skeleton', 2, LUK], ['minecraft:zombie', 3]],
      [['twilightforest:kobold', 6]],
      [['twilightforest:redcap', 2, KRUMPAC], ['twilightforest:helmet_crab', 3]] ],
    [ [['twilightforest:redcap', 3, KRUMPAC], ['minecraft:zombie', 3, MEC]],
      [['minecraft:stray', 2, LUK], ['minecraft:husk', 3, KAMEN]],
      [['twilightforest:hostile_wolf', 4], ['minecraft:skeleton', 2, LUK]],
      [['minecraft:witch', 1], ['minecraft:zombie', 4, KAMEN]] ]] },
  rytir: { jmeno: 'Rytíř', odmena: 6, vlny: [
    [ [['minecraft:pillager', 4, KUS]],
      [['minecraft:bogged', 3, LUK], ['minecraft:zombie', 3, MEC]],
      [['twilightforest:winter_wolf', 4]],
      [['minecraft:husk', 5, MEC]] ],
    [ [['minecraft:husk', 4, MEC], ['minecraft:skeleton', 3, LUK]],
      [['minecraft:stray', 3, LUK], ['minecraft:vindicator', 2, SEK]],
      [['minecraft:witch', 1], ['minecraft:pillager', 4, KUS]],
      [['twilightforest:skeleton_druid', 3, ruka('golden_hoe')], ['twilightforest:redcap', 4, KRUMPAC]] ],
    [ [['twilightforest:minotaur', 3, SEK], ['minecraft:pillager', 2, KUS]],
      [['minecraft:piglin_brute', 2, BRUTE], ['minecraft:skeleton', 2, LUK]],
      [['twilightforest:winter_wolf', 3], ['minecraft:bogged', 3, LUK]] ],
    [ [['minecraft:vindicator', 4, SEK], ['twilightforest:minotaur', 2, SEK]],
      [['minecraft:piglin_brute', 3, BRUTE], ['minecraft:stray', 2, LUK]],
      [['minecraft:wither_skeleton', 4, KAMEN], ['minecraft:witch', 1], ['minecraft:pillager', 2, KUS]] ]] },
  sampion: { jmeno: 'Šampion', odmena: 12, vlny: [
    [ [['minecraft:wither_skeleton', 4, KAMEN]],
      [['minecraft:piglin_brute', 3, BRUTE]],
      [['minecraft:bogged', 3, LUK], ['minecraft:husk', 4, SEK]],
      [['twilightforest:winter_wolf', 6]] ],
    [ [['minecraft:vindicator', 4, SEK], ['minecraft:pillager', 3, KUS]],
      [['twilightforest:minotaur', 4, SEK], ['minecraft:stray', 3, LUK]],
      [['minecraft:piglin_brute', 3, BRUTE], ['minecraft:witch', 2]] ],
    [ [['minecraft:ravager', 1], ['minecraft:pillager', 3, KUS]],
      [['minecraft:ravager', 1], ['minecraft:vindicator', 3, SEK]],
      [['minecraft:ravager', 1], ['minecraft:witch', 2]] ],
    [ [['minecraft:wither_skeleton', 4, SEK], ['minecraft:blaze', 3]],
      [['minecraft:piglin_brute', 3, BRUTE], ['minecraft:blaze', 3]],
      [['twilightforest:minotaur', 5, SEK], ['minecraft:blaze', 2]] ],
    [ [['luminous_beasts:horseless_headsman', 1], ['minecraft:wither_skeleton', 3, SEK]],
      [['luminous_beasts:horseless_headsman', 1], ['minecraft:piglin_brute', 2, BRUTE]],
      [['luminous_beasts:horseless_headsman', 1], ['minecraft:pillager', 4, KUS]] ]] },
  nekonecna: { jmeno: 'Nekonečná', odmena: 0, neko: true, vlny: [] },
  boss: { jmeno: 'Boss dne', odmena: 0, vlny: [] }
}
const HLAVNI = ['panos', 'rytir', 'sampion']
const MILNIKY = { 4: 2, 8: 4, 12: 6 }     // nekonečná: groše za dosaženou vlnu (z fondu)
// Vylepšení v nekonečné aréně. Atributy se nasazují dočasně (neukládají se), takže po pádu ani odpojení nezůstanou.
const VYLEPSENI = {
  srdce: { jm: 'Srdce', ik: 'minecraft:golden_apple', max: 3, popis: ['+2 srdíčka navíc'], attr: [['minecraft:generic.max_health', 4, 'ADD_VALUE']] },
  sila: { jm: 'Síla', ik: 'minecraft:iron_sword', max: 3, popis: ['Údery dávají o 10 % víc'], attr: [['minecraft:generic.attack_damage', 0.1, 'ADD_MULTIPLIED_TOTAL']] },
  svih: { jm: 'Švih', ik: 'minecraft:feather', max: 2, popis: ['Zbraň se nabíjí o 10 % rychleji'], attr: [['minecraft:generic.attack_speed', 0.1, 'ADD_MULTIPLIED_TOTAL']] },
  nohy: { jm: 'Rychlé nohy', ik: 'minecraft:leather_boots', max: 2, popis: ['Běháš o 6 % rychleji'], attr: [['minecraft:generic.movement_speed', 0.06, 'ADD_MULTIPLIED_TOTAL']] },
  kuze: { jm: 'Tvrdá kůže', ik: 'minecraft:leather_chestplate', max: 2, popis: ['+3 brnění'], attr: [['minecraft:generic.armor', 3, 'ADD_VALUE']] },
  kov: { jm: 'Kalený kov', ik: 'minecraft:netherite_scrap', max: 2, popis: ['+2 odolnost brnění', '(pomáhá proti silným ranám)'], attr: [['minecraft:generic.armor_toughness', 2, 'ADD_VALUE']] },
  dosah: { jm: 'Dlouhá ruka', ik: 'minecraft:stick', max: 1, popis: ['Dosáhneš o půl bloku dál'], attr: [['minecraft:player.entity_interaction_range', 0.5, 'ADD_VALUE']] },
  rozmach: { jm: 'Rozmach', ik: 'minecraft:iron_axe', max: 2, popis: ['Máchnutí mečem víc zraní', 'i nepřátele okolo'], attr: [['minecraft:player.sweeping_damage_ratio', 0.25, 'ADD_VALUE']] },
  kotva: { jm: 'Kotva', ik: 'minecraft:anvil', max: 2, popis: ['Nepřátelé tě hůř odhodí'], attr: [['minecraft:generic.knockback_resistance', 0.3, 'ADD_VALUE']] },
  skokan: { jm: 'Skokan', ik: 'minecraft:rabbit_foot', max: 1, popis: ['Skáčeš výš a pády nebolí'], attr: [['minecraft:generic.jump_strength', 0.1, 'ADD_VALUE'], ['minecraft:generic.safe_fall_distance', 3, 'ADD_VALUE']] },
  upir: { jm: 'Upír', ik: 'minecraft:redstone', max: 2, popis: ['Za každého, koho sám porazíš,', 'se trochu vyléčíš'] },
  dech: { jm: 'Druhý dech', ik: 'minecraft:glistering_melon_slice', max: 2, popis: ['Po každé vlně se vyléčíš víc'] },
  lovec: { jm: 'Lovec', ik: 'minecraft:bow', max: 2, popis: ['Šípy a střely dávají o 20 % víc'] },
  sance: { jm: 'Druhá šance', ik: 'minecraft:totem_of_undying', max: 1, popis: ['Jednou přežiješ smrtelnou ránu'] },
  navrat: { jm: 'Návrat', ik: 'minecraft:ender_pearl', max: 9, popis: ['Vrátí do boje jednoho', 'padlého kamaráda'] }
}
// Dobrovolné kletby: víc bodů a titul, žádné groše navíc.
const KLETBY = [
  { k: 'zivot', b: 1, jm: 'Houževnatí', ik: 'minecraft:iron_chestplate', popis: 'Nepřátelé vydrží o čtvrtinu víc.' },
  { k: 'sila', b: 1, jm: 'Krutí', ik: 'minecraft:iron_axe', popis: 'Rány bolí o pětinu víc.' },
  { k: 'rychlost', b: 1, jm: 'Hbití', ik: 'minecraft:sugar', popis: 'Nepřátelé jsou rychlejší.' },
  { k: 'leceni', b: 1, jm: 'Bez léčení', ik: 'minecraft:poisonous_potato', popis: 'Mezi vlnami se nevyléčíš.' },
  { k: 'cas', b: 2, jm: 'Spěch', ik: 'minecraft:clock', popis: 'Na každou vlnu máš jen 90 sekund.' },
  { k: 'ravager', b: 2, jm: 'Bestie', ik: 'minecraft:saddle', popis: 'V poslední vlně přijde ravager navíc.' }
]
const ZAKLAD_SKORE = { panos: 0, rytir: 2, sampion: 4 }
const TITULY = [[3, 'Odvážlivec', 'green'], [7, 'Šampion písku', 'aqua'], [11, 'Nepřemožitelný', 'gold']]
const titulZa = sk => { let t = null; TITULY.forEach((x, i) => { if ((sk || 0) >= x[0]) t = i }); return t }
const nahoda = seed => { let x = Math.abs(Math.floor(seed)) % 2147483646 + 1; let f = () => (x = x * 48271 % 2147483647) / 2147483647; f(); f(); f(); return f }
// Pravidlo dne: střídají se samy každý den. pocet/zivot násobí obyčejné nepřátele (ne bosse), velikost, rychli = nepřátelé.
const PRAVIDLA = [
  { jmeno: 'Čistý boj', popis: ['Bez zvláštních pravidel.'] },
  { jmeno: 'Splašení', popis: ['Nepřátelé jsou rychlejší.'], rychli: 1 },
  { jmeno: 'Krvavý písek', popis: ['Za každého poraženého nepřítele', 'se všichni trochu vyléčí.'], krev: 2 },
  { jmeno: 'Přesila', popis: ['Nepřátel je skoro dvakrát tolik,', 'ale vydrží jen polovinu.'], pocet: 1.7, zivot: 0.5 },
  { jmeno: 'Zatmění', popis: ['Bojuje se ve tmě.'], hraciEfekt: ['darkness'] },
  { jmeno: 'Trpaslíci', popis: ['Nepřátelé jsou malí a rychlí,', 'špatně se do nich trefuje.'], velikost: 0.55, zivot: 0.75, rychli: 1 },
  { jmeno: 'Lehké nohy', popis: ['Běháš rychleji a skáčeš výš.'], hraciEfekt: ['speed', 'jump_boost'] },
  { jmeno: 'Obři', popis: ['Nepřátel je méně,', 'ale jsou velcí a vydrží víc.'], velikost: 1.5, pocet: 0.7, zivot: 1.4 },
  { jmeno: 'Bez oddechu', popis: ['Další vlna přijde hned', 'a mezi vlnami se neléčíš.'], bezOddechu: true }
]

// ---------- DATA ----------
let D = null
// Po /reload doběhnou ještě staré časovače a otevřená okna. Podle téhle značky poznají, že už neplatí, a nic nevyplatí podruhé.
const GEN = 'g' + Date.now() + Math.random()
const zivy = () => String(global.bbPrikazy.gen) === GEN
const mince = n => {
  let v = []
  for (let k = n; k > 0; k -= 64) v.push(Item.of('bombovo:gros', Math.min(64, k)))
  return v
}
const nacti = server => {
  if (D) return D
  let s = server.persistentData.getString('bombovo_mesto')
  D = s ? JSON.parse(s) : {}
  if (!D.hraci) D.hraci = {}
  if (!D.rekordy) D.rekordy = {}
  if (!D.zak) D.zak = { hotovo: 0, dodano: {} }
  if (D.ochrana === undefined) D.ochrana = true
  if (D.verzeAreny !== 2) { D.verzeAreny = 2; HLAVNI.forEach(k => { delete D.rekordy[k] }) }   // od úkolů a elit se časy nedají srovnat
  return D
}
const uloz = server => { let t = JSON.stringify(D); if (t.length > 45000 && !DLOUHE) { DLOUHE = true; console.warn('bombovo_mesto: data města mají ' + t.length + ' znaků, nad 65535 bajtů by se neuložila') } server.persistentData.putString('bombovo_mesto', t) }
let DLOUHE = false
// Zapíše naráz hráče i data města na disk, aby si po pádu serveru neprotiřečily (věci předané, ale nezapočítané apod.).
// Ukládání. Zápis všech hráčů na disk trvá v tomhle packu skoro vteřinu a server při něm stojí, proto se při kliknutí nic nezapisuje.
// Hráče i data města ukládá server sám ve stejnou chvíli (autosave, vypnutí), takže se ani po pádu nerozejdou.
// Jediná výjimka je odhlášení: soubor hráče se zapíše hned, a tak se musí zapsat i data města (viz loggedOut).
const ZMENENI = {}   // kdo má od posledního úplného uložení něco nového; '*' = všichni
const ulozHned = (server, p) => { uloz(server); ZMENENI[p ? String(p.uuid) : '*'] = true }
const zapis = (server, odesel) => {
  let zbyva = Object.keys(ZMENENI).some(k => k !== odesel) && server.players.length > 0
  delete ZMENENI[odesel]
  try {
    if (zbyva) { server.getPlayerList().saveAll(); Object.keys(ZMENENI).forEach(k => { delete ZMENENI[k] }) }
    NbtIo.writeCompressed(server.persistentData, server.getWorldPath(new LevelResource('kubejs_persistent_data.nbt')))
  } catch (e) { console.error('bombovo_mesto: uložení se nepovedlo: ' + e) }
}
// Když jeden odejde uprostřed zápasu ostatních, velký zápis počká na konec (nejdýl minutu), ať se jim hra nezasekne. Když není co zapisovat za ostatní, je zápis malý a udělá se hned.
let ODLOZENO = null
const zapisKlidne = (server, odesel) => {
  if (A && A.stav !== 'cekani' && Object.keys(ZMENENI).some(k => k !== odesel) && server.players.length > 0) { ODLOZENO = { u: odesel, do: ted() + 60000 }; return }
  zapis(server, odesel)
}
const ted = () => Number(Date.now())
const grosu = n => n === 1 ? '1 groš' : n > 1 && n < 5 ? n + ' groše' : n + ' grošů'
const zlata = t => Text.of(t).gold()
const nazev = id => Item.of(id).hoverName

const zapisHrace = player => {
  let d = nacti(player.server), u = String(player.uuid)
  if (!d.hraci[u]) { d.hraci[u] = { jmeno: String(player.username), od: ted(), ceka: 0, fz: FOND_DNE, fd: cisloDne() }; uloz(player.server) }
  return d.hraci[u]
}
const vyplat = (player, n) => { mince(n).forEach(i => player.give(i)) }
// Fond arény: co hráči zbylo (fz) k danému dni (fd), od té doby přibývá každý den. Kdo má ještě starý týdenní fond, zůstatek si přenese.
const fond = h => {
  if (h.fd === undefined) { h.fz = Math.max(0, 15 * (1 + Math.floor((ted() - h.od) / (7 * DEN))) - (h.vyplaceno || 0)); h.fd = cisloDne(); delete h.vyplaceno }
  return h.fz + FOND_DNE * (cisloDne() - h.fd)
}
const zFondu = (h, n) => { fond(h); h.fz -= n }

// Výplata: mrtvému nebo nepřipojenému hráči by groše propadly, proto počkají na něj.
const zaplat = (h, p, n) => { if (p && p.isAlive()) { vyplat(p, n); return true } h.ceka += n; return false }
const doplat = server => {
  let zmena = false
  server.players.forEach(p => {
    let h = D.hraci[String(p.uuid)]
    if (h && h.vyhraVec && p.isAlive() && !TOCI[String(p.uuid)]) { let v = h.vyhraVec; h.vyhraVec = null; dejVec(p, v); zmena = true }
    if (h && h.veci && h.veci.length && p.isAlive()) { let v = h.veci; h.veci = []; v.forEach(x => { p.give(Item.of(x[0])); p.tell(zlata(x[1])) }); zmena = true }
    if (!h || !h.ceka || !p.isAlive()) return
    let n = h.ceka; h.ceka = 0; zmena = true
    vyplat(p, n); p.tell(zlata('Město ti vyplatilo, co na tebe čekalo: ' + grosu(n) + '.'))
  })
  if (zmena) ulozHned(server)
}
PlayerEvents.loggedIn(event => {
  let h = zapisHrace(event.player), p = event.player
  // Kdyby server spadl uprostřed hry v kasinu: výhra i rozehraná sázka se vrátí.
  if (h.vyhra || h.vsazeno) { h.ceka += (h.vyhra || 0) + (h.vsazeno || 0); h.vyhra = 0; h.vsazeno = 0; ulozHned(p.server, p) }
  h.jmeno = String(p.username)
  if (p.getTags().contains('bb_bar') && D.mesto && !(A && A.hraci[String(p.uuid)])) {   // server spadl uprostřed zápasu
    p.removeTag('bb_bar'); let sa = W(AR.stred)
    if (jeOW(p.level) && Math.abs(p.x - sa[0]) <= 36 && Math.abs(p.z - sa[2]) <= 22 && p.y < sa[1] + 3 && p.y > sa[1] - 3) p.server.scheduleInTicks(10, () => { naTribunu(p); p.tell(Text.yellow('Zápas přerušil restart serveru. O nic jsi nepřišel/nepřišla.')) })
  }
  // Quark dřív každému odemkl přes 16 tisíc receptů a server je pak při každém připojení a uložení dlouho zpracovával. Jednou je smazat; na výrobu ani JEI to nemá vliv.
  if (!h.recPryc) { h.recPryc = 1; p.server.scheduleInTicks(100, () => { if (zivy()) p.server.runCommandSilent('recipe take ' + p.username + ' *') }) }
  modulySpust('prichod', p)
  if (h.zpravy && h.zpravy.length) { let zp = h.zpravy; h.zpravy = []; p.server.scheduleInTicks(40, () => zp.forEach(t => p.tell(zpravaText(t)))) }
  if (h.nosi || h.barva) nosTitul(p, h)
  vratLuk(p)
  if (h.hlaska && (!HLASKA_KDY[h.jmeno] || ted() - HLASKA_KDY[h.jmeno] > 600000)) {
    HLASKA_KDY[h.jmeno] = ted()
    p.server.scheduleInTicks(20, () => { if (zivy()) p.server.tell(jmenoHrace(p.server, h).append(Text.gray(': ')).append(Text.of('„' + h.hlaska + '“').white().italic(true))) })
  }
})

// Číslo dne. Mění se ve 4:00 UTC (u nás v 5 ráno, v létě v 6), aby se nic nepřeklopilo uprostřed večera.
const cisloDne = () => Math.floor((ted() - 4 * 3600000) / DEN)
const doRana = () => { let h = Math.ceil(((cisloDne() + 1) * DEN + 4 * 3600000 - ted()) / 3600000); return h <= 1 ? 'do hodiny' : 'za ' + h + (h < 5 ? ' hodiny' : ' hodin') }
const denAreny = d => {
  let t = cisloDne() + (d.posun || 0)
  if (d.denAr !== t) { d.denAr = t; d.rekDen = {} }
  return PRAVIDLA[t % PRAVIDLA.length]
}

// ---------- ZAKÁZKY ----------
// Každý den přibude jedna, nesplněné čekají ve frontě (nejvýš ZAKAZEK_CEKA). d.zak.den = den první zakázky.
const vydano = d => {
  let z = d.zak; if (!z.od) return 0
  if (z.den === undefined) {   // přechod ze starých týdenních: rozdělaná zůstane, ostatní přibudou po dnech
    z.den = cisloDne() - z.hotovo; let c = ZAKAZKY[z.hotovo % ZAKAZKY.length][1]
    for (let id in z.dodano) z.dodano[id] = Math.min(z.dodano[id], c[id] || 0)
  }
  let v = 1 + cisloDne() - z.den, navic = v - z.hotovo - ZAKAZEK_CEKA
  if (navic > 0) { z.den += navic; v -= navic }
  return v
}
const aktualni = d => d.zak.hotovo < vydano(d) ? ZAKAZKY[d.zak.hotovo % ZAKAZKY.length] : null
const zbyva = (d, z) => { let r = {}; for (let id in z[1]) { let k = z[1][id] - (d.zak.dodano[id] || 0); if (k > 0) r[id] = k } return r }

const ukazZakazku = p => {
  let d = nacti(p.server), z = aktualni(d)
  if (!d.zak.od) { p.tell(Text.gray('Město zatím žádnou zakázku nevypsalo.')); return }
  if (!z) {
    p.tell(zlata('Všechno je splněno! ').append(Text.gray('Další zakázka přibude ' + doRana() + '.'))); return
  }
  p.tell(zlata('Zakázka města: ' + z[0]))
  for (let id in z[1]) {
    let m = d.zak.dodano[id] || 0, c = z[1][id]
    p.tell(Text.of(m >= c ? ' ✔ ' : ' • ').color(m >= c ? 'green' : 'gray').append(nazev(id)).append(Text.of('  ' + m + ' / ' + c).color(m >= c ? 'green' : 'yellow')))
  }
  p.tell(Text.gray('Odměna: ' + grosu(odmenaZak()) + ' každému hráči, i kdo zrovna není online.'))
}

const predej = p => {
  let d = nacti(p.server), z = aktualni(d)
  if (!z) { ukazZakazku(p); return }
  let chybi = zbyva(d, z), dal = []
  for (let id in chybi) {
    let vzato = 0
    for (let i = 0; i < 36 && vzato < chybi[id]; i++) {
      let s = p.inventory.getStackInSlot(i)
      if (s.isEmpty() || String(s.id) !== id) continue
      let n = Math.min(s.count, chybi[id] - vzato)
      s.shrink(n); vzato += n
    }
    if (vzato) { d.zak.dodano[id] = (d.zak.dodano[id] || 0) + vzato; dal.push([id, vzato]) }
  }
  if (!dal.length && Object.keys(chybi).length) { p.tell(Text.red('Nemáš u sebe nic, co město potřebuje.')); ukazZakazku(p); return }
  p.sendInventoryUpdate()
  let t = Text.of(p.username).white().append(Text.gray(' přinesl/a pro město: '))
  dal.forEach((x, i) => { t.append(Text.of((i ? ', ' : '') + x[1] + '× ').yellow()).append(nazev(x[0])) })
  if (dal.length) p.server.tell(t)
  if (Object.keys(zbyva(d, z)).length === 0) {
    d.zak.hotovo++; d.zak.dodano = {}
    p.server.tell(zlata('✦ Zakázka „' + z[0] + '“ je splněná! Každý dostává ' + grosu(odmenaZak()) + '.'))
    for (let u in d.hraci) d.hraci[u].ceka += odmenaZak()
    p.server.players.forEach(x => { let h = zapisHrace(x); if (x.isAlive()) { let n = h.ceka; h.ceka = 0; vyplat(x, n) } })
    p.server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.6 1')
  }
  ulozHned(p.server, p); tabule(p.server)
}

// ---------- TABULE ----------
const js = o => "'" + JSON.stringify(o).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
const cas = s => Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2)
const lepsiNeko = r => { let a = r.neko1, b = r.nekoT; return !a ? b : !b ? a : b.vlna > a.vlna ? b : a }
const tabule = server => {
  let d = nacti(server), z = aktualni(d), t = ['', { text: 'ZAKÁZKA MĚSTA\n', color: 'gold', bold: true }]
  if (z) {
    t.push({ text: z[0] + '\n', color: 'white' })
    for (let id in z[1]) {
      let m = d.zak.dodano[id] || 0, c = z[1][id]
      t.push({ translate: String(Item.of(id).descriptionId), color: m >= c ? 'green' : 'gray' }, { text: '  ' + m + '/' + c + '\n', color: m >= c ? 'green' : 'yellow' })
    }
    t.push({ text: 'Odměna: ' + grosu(odmenaZak()) + ' každému', color: 'yellow' })
  } else t.push({ text: 'Všechno splněno,\ndíky! Další zakázka\npřibude zítra.', color: 'green' })
  if (d.zak.hotovo) t.push({ text: '\nSplněno celkem: ' + d.zak.hotovo, color: 'dark_gray' })
  server.runCommandSilent('data merge entity @e[type=text_display,tag=bb_tab_zakazka,limit=1] {text:' + js(t) + '}')
  let pr = denAreny(d), r = ['', { text: 'DNEŠNÍ REKORDY\n', color: 'gold', bold: true }, { text: 'Pravidlo: ' + pr.jmeno + '\nBoss dne: ' + bossDne().jm.split(',')[0] + '\n', color: 'aqua' }]
  HLAVNI.forEach(k => {
    let a = d.rekDen[k + '1'], b = d.rekDen[k + 'T'], q = !a ? b : !b ? a : a.cas <= b.cas ? a : b
    r.push({ text: OBTIZNOST[k].jmeno + ': ', color: 'yellow' }, q ? { text: cas(q.cas) + '  ' + q.kdo + '\n', color: 'white' } : { text: 'zatím nikdo\n', color: 'gray' })
  })
  let nk = lepsiNeko(d.rekDen)
  r.push({ text: 'Nekonečná: ', color: 'yellow' }, nk ? { text: 'vlna ' + nk.vlna + '  ' + nk.kdo + '\n', color: 'white' } : { text: 'zatím nikdo\n', color: 'gray' })
  server.runCommandSilent('execute as @e[type=text_display,tag=bb_tab_rekordy] run data merge entity @s {text:' + js(r) + '}')
}

// ---------- MĚSTO ----------
const vMeste = (x, y, z, okraj) => {
  let m = D && D.mesto; if (!m) return false
  let a = x - m[0], c = z - m[2], b = y - m[1]; okraj = okraj || 0
  if ((b < -12 || b > 85) && !poutUzemi(a, b, c, okraj)) return false   // až nad Létající ostrov
  return a >= -92 - okraj && a < 93 + okraj && c >= -92 - okraj && c < 177 + okraj || a >= -140 - okraj && a < -92 && c >= -40 - okraj && c < 41 + okraj || a >= -99 - okraj && a < -43 + okraj && c >= 130 - okraj && c < 190 + okraj || poutUzemi(a, b, c, okraj)   // předposlední je hřiště, přesahuje město na západ i na jih
}
const jeOW = level => String(level.dimension) === 'minecraft:overworld'
const nadrazi = (x, z) => { let m = D.mesto; return x - m[0] < -122 && Math.abs(z - m[2]) <= 41 }   // kolejiště: tam se stavět smí
const smi = p => !D || !D.ochrana || p.isCreative()

const cislo = (server, objektiv, kdo) => {
  let o = server.scoreboard.getObjective(objektiv); if (!o) return 0
  let i = server.scoreboard.getPlayerScoreInfo(ScoreHolder.forNameOnly(kdo), o)
  return i ? i.value() : 0
}
// Najde značku města a zapamatuje si, kde stojí. Volá se samo po dostavění.
const najdiMesto = (server, x, z) => {
  let nej = null, vz = e => x === undefined ? 0 : (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z)
  server.getLevel('minecraft:overworld').getEntities().forEach(e => {
    if (String(e.type) === 'minecraft:marker' && e.getTags().contains('bombovo_mesto') && (!nej || vz(e) < vz(nej))) nej = e
  })
  if (!nej) return false
  let d = nacti(server)
  d.mesto = [Math.floor(nej.x), Math.floor(nej.y), Math.floor(nej.z)]
  if (!d.zak.od) d.zak.od = ted()
  uloz(server)
  server.scheduleInTicks(20, () => tabule(server))
  return true
}
const ozivit = p => {
  if (!najdiMesto(p.server, p.x, p.z)) { p.tell(Text.red('Nevidím město. Stoupni si na hlavní náměstí a zkus to znovu.')); return }
  p.server.runCommandSilent('function stavby:ozivit')
  p.tell(zlata('Volám obyvatele, chvilku to potrvá. ').append(Text.gray('Pak si promluv s průvodcem na náměstí.')))
}
// Přestavba na stejném místě. Obsah truhel by zmizel, proto se nejdřív spočítá.
const prestav = (p, presto) => {
  let s = p.server
  if (A) { p.tell(Text.red('V aréně se bojuje, počkej na konec zápasu.')); return }
  if (!najdiMesto(s, p.x, p.z)) { p.tell(Text.red('Nevidím město. Stoupni si na hlavní náměstí a zkus to znovu.')); return }
  let m = D.mesto, level = s.getLevel('minecraft:overworld'), kde = [], n = 0
  sNactenym(p, m[0], m[2], () => {
  OBRYS.forEach(o => {
    for (let cx = (m[0] + o[0]) >> 4; cx <= (m[0] + o[2]) >> 4; cx++) for (let cz = (m[2] + o[1]) >> 4; cz <= (m[2] + o[3]) >> 4; cz++) {
      level.getChunk(cx, cz).getBlockEntities().forEach((q, be) => {
        let a = q.getX() - m[0], c = q.getZ() - m[2], b = q.getY() - m[1]
        if (a < o[0] || a > o[2] || c < o[1] || c > o[3] || b < -11 || b > 40) return
        if (!(be instanceof Container) || be.isEmpty()) return
        n++; if (kde.length < 6) kde.push(q.getX() + ' ' + q.getY() + ' ' + q.getZ())
      })
    }
  })
  if (n && !presto) {
    p.tell(Text.red('Nepřestavuji: ve městě je ' + n + ' truhel, sudů nebo strojů, ve kterých něco je, a obsah by zmizel.'))
    p.tell(Text.gray('Například: ' + kde.join('  |  '))); p.tell(Text.gray('Vyber je, nebo potvrď: /mesto prestav presto')); return
  }
  s.runCommandSilent('function stavby:prestav')
  return true
  })
}

// Prohlídka staveniště: co by stavba přepsala.
const OBRYS = [[-92, -92, 92, 176], [-140, -40, -93, 40]]
// Načte staveniště kousek po kousku (nový terén se teprve tvoří) a pak zavolá f. Příkaz forceload čeká na každý kus,
// takže celé naráz by server na minutu zmrazilo a hlídač by ho shodil. Když f vrátí true, oblast zůstane načtená (stavba si ji uvolní sama).
let NACITAM = false
const sNactenym = (p, x, z, f) => {
  if (NACITAM) { p.tell(Text.gray('Ještě načítám krajinu, chvilku vydrž.')); return }
  NACITAM = true
  let s = p.server, level = s.getLevel('minecraft:overworld'), kusy = [], i = 0, dil = 0
  OBRYS.forEach(o => { for (let cx = (x + o[0]) >> 4; cx <= (x + o[2]) >> 4; cx++) for (let cz = (z + o[1]) >> 4; cz <= (z + o[3]) >> 4; cz++) kusy.push([cx, cz]) })
  p.tell(Text.gray('Načítám krajinu, může to trvat pár minut...'))
  let drzKus = (co, k) => s.runCommandSilent('execute in minecraft:overworld run forceload ' + co + ' ' + (k[0] * 16) + ' ' + (k[1] * 16))
  let uvolni = () => { kusy.forEach(k => drzKus('remove', k)); if (D && D.mesto) s.runCommandSilent('function stavby:trofeje_priprav') }
  let krok = () => {
    let zac = ted()
    while (i < kusy.length && ted() - zac < 40) drzKus('add', kusy[i++])
    if (Math.floor(i / kusy.length * 4) > dil && i < kusy.length) { dil++; p.tell(Text.gray('  ' + dil * 25 + ' %')) }
    if (i < kusy.length) { s.scheduleInTicks(1, krok); return }
    NACITAM = false
    let nech = false
    try { nech = f() === true } finally { if (!nech) uvolni() }
  }
  s.scheduleInTicks(1, krok)
}
const NEVADI = ['naturalist:ant_hill', 'minecraft:bee_nest', 'minecraft:suspicious_sand', 'minecraft:suspicious_gravel', 'minecraft:sculk_sensor', 'minecraft:sculk_catalyst', 'minecraft:sculk_shrieker']   // příroda, ne hráčské věci
const zkontroluj = (p, x, y, z) => {
  let level = p.server.getLevel('minecraft:overworld'), n = 0, veci = {}, kde = [], max = -999, min = 999
  OBRYS.forEach(o => {
    for (let cx = (x + o[0]) >> 4; cx <= (x + o[2]) >> 4; cx++) for (let cz = (z + o[1]) >> 4; cz <= (z + o[3]) >> 4; cz++) {
      let ch = level.getChunk(cx, cz)
      ch.getBlockEntities().keySet().forEach(q => {
        let a = q.getX() - x, c = q.getZ() - z, b = q.getY() - y
        if (a < o[0] || a > o[2] || c < o[1] || c > o[3] || b < -11 || b > 40) return
        let id = String(level.getBlock(q).id); if (NEVADI.indexOf(id) >= 0 || /_(bush|crop|plant|vine|sapling|leaves)$/.test(id)) return; n++; veci[id] = (veci[id] || 0) + 1
        if (kde.length < 5) kde.push(q.getX() + ' ' + q.getY() + ' ' + q.getZ())
      })
      let h = level.getHeight('world_surface', (cx << 4) + 8, (cz << 4) + 8); if (h > max) max = h; if (h < min) min = h
    }
  })
  p.tell(zlata('Prohlídka staveniště'))
  p.tell(Text.gray('Terén: ' + min + ' až ' + max + ', náměstí by bylo ve výšce ' + y + '.'))
  if (max > y + 41) p.tell(Text.red('Pozor: kopce jsou o ' + (max - y) + ' bloků výš. Stavba uklízí jen 40 bloků nad náměstím, zbytek by zůstal viset.'))
  if (y - min > 12) p.tell(Text.yellow('Pozor: terén klesá o ' + (y - min) + ' bloků, okraj města by tam visel nad zemí.'))
  if (n) { p.tell(Text.red('Stojí tu ' + n + ' bloků s obsahem (truhly, stroje...), stavba je SMAŽE:')); Object.keys(veci).slice(0, 12).forEach(k => p.tell(Text.gray(' • ' + veci[k] + '× ' + k))); p.tell(Text.gray('Například na: ' + kde.join('  |  '))) }
  else p.tell(Text.green('Žádné truhly ani stroje tu nestojí.'))
  return n
}
const postav = (p, presto) => {
  if (!jeOW(p.level)) { p.tell(Text.red('Město se staví jen v Overworldu.')); return }
  if (D && D.mesto && !presto) { p.tell(Text.red('Město už stojí na ' + D.mesto.join(' ') + '. ').append(Text.gray('Opravíš ho příkazem /mesto prestav. Druhé postavíš jen přes /mesto postav presto.'))); return }
  if (A) { p.tell(Text.red('V aréně se bojuje, počkej na konec zápasu.')); return }
  let s = p.server, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z)
  sNactenym(p, x, z, () => {
  let n = zkontroluj(p, x, y, z)
  if (n && !presto) { p.tell(Text.red('Nestavím. ').append(Text.gray('Buď věci odnes, nebo potvrď: /mesto postav presto'))); return }
  s.runCommandSilent('scoreboard objectives add bb_stav dummy'); s.runCommandSilent('scoreboard players set #hotovo bb_stav 0')
  nacti(s).stavi = [x, y, z]; uloz(s)
  s.runCommandSilent('execute in minecraft:overworld positioned ' + x + ' ' + y + ' ' + z + ' run function stavby:mesto')
  return true
  })
}
const dostaveno = server => {
  let c = nacti(server).stavi
  if (!(c ? najdiMesto(server, c[0], c[2]) : najdiMesto(server))) return
  server.runCommandSilent('scoreboard players set #hotovo bb_stav 0')
  if (c) { server.runCommandSilent('setworldspawn ' + c[0] + ' ' + c[1] + ' ' + (c[2] + 18)); server.runCommandSilent('gamerule spawnRadius 3') }
  delete D.stavi; D.postavy2 = 0; D.stavba2 = 0; D.stavba4 = 0; D.velV = 0; poutPrestaveno(server); ulozHned(server)
  postavy2(server)
  server.tell(zlata('Město je připravené. ').append(Text.gray('Obchodníci, starosta i aréna fungují. Průvodce čeká na náměstí.')))
}

// Postavy, které přibyly později. Jsou v kubejs/data (ne v datapacku světa), takže se po aktualizaci packu objeví samy.
const POSTAVY2 = /*P2*/[["potulny", -13, 1, 21], ["svaca", 12, 1, 101], ["vycep", -11, 2, -30], ["krupier", 9, 2, 73], ["sberatelka", 50, 1, 104], ["krejci", 24, 1, 10], ["semena", 38, 1, 27], ["strelec", 19, 1, 98], ["popisek", 30, 1, -19], ["popisek", -13, 1, 21], ["popisek", 24, 1, 10], ["popisek", 31, 1, -9], ["popisek", 40, 1, 9], ["popisek", 40, 1, 14], ["popisek", 40, 1, 19], ["popisek", -16, 1, -16], ["popisek", 30, 1, -14], ["popisek", 16, 1, 16], ["popisek", 16, 1, -16], ["popisek", 31, 1, 24], ["popisek", 38, 1, 27], ["popisek", 19, 1, 98], ["popisek", -16, 1, 16], ["popisek", 24, 1, -6], ["popisek", 12, 1, 101], ["popisek", 4, 1, -52], ["popisek", 5, 1, 104], ["popisek", 9, 2, 73], ["popisek", 50, 1, 104], ["popisek", 63, 1, 107], ["popisek", -11, 2, -30], ["popisek", 3, 1, 15]]/*KONEC*/
const POSTAVY2_VERZE = /*V2*/144604239/*KONEC*/
// Stavby, které přibyly později (střelnice). Postaví se jednou, a pak jen když se změní.
const STAVBA2_VERZE = /*V3*/257122835/*KONEC*/
const STAVBA2_KDE = [['', 13, 1, 89], ['', 18, 1, 96], ['', 26, 1, 92], ['', 33, 1, 92], ['', 39, 1, 89], ['', 39, 1, 95], ['', 12, 1, 12], ['', -12, 1, 12], ['', 12, 1, -12], ['', -12, 1, -12], ['', -27, 1, 90], ['', -27, 1, 103], ['', -35, 1, 97], ['', -18, 1, 97], ['', -57, 1, 97], ['', -57, 1, 103], ['', -50, 1, 99], ['', -65, 1, 99], ['', 34, 1, -6]]
const STAVBA4_VERZE = /*V5*/166722840/*KONEC*/, STAVBA4_KUSU = /*V6*/66/*KONEC*/
const STAVBA4_CHUNKY = /*V7*/[[-94, 135, -44, 181], [22, 96, 59, 147], [-77, 6, -75, 8], [-22, -8, -20, -6], [-8, 20, -6, 22], [6, -22, 8, -20], [3, 75, 5, 77], [7, 91, 12, 97], [20, 6, 22, 8], [55, -51, 57, -49], [75, -8, 77, -6], [88, -9, 121, 9], [-29, -84, -18, -50], [-71, -84, -56, -76], [-85, 9, -80, 30], [24, -28, 41, -21], [23, 21, 47, 28], [-34, 92, -20, 103], [-63, 98, -62, 99], [41, 133, 46, 137], [-99, 134, -44, 190], [39, 153, 92, 176]]/*KONEC*/   // oblasti [x0, z0, x1, z1] vůči městu; pouť za hradbou se přidá, až stojí
let STAVIM2 = false
const postavy2 = server => {
  if (!D.mesto || STAVIM2 || !POSTAVY2) return
  STAVIM2 = true
  let m = D.mesto, kusy = {}
  POSTAVY2.concat(STAVBA2_KDE).forEach(q => { kusy[((m[0] + q[1]) >> 4) + ',' + ((m[2] + q[3]) >> 4)] = 1 })
  STAVBA4_CHUNKY.concat(poutStoji() ? [POUT.obl] : []).forEach(q => { for (let x = (m[0] + q[0]) >> 4; x <= (m[0] + q[2]) >> 4; x++) for (let z = (m[2] + q[1]) >> 4; z <= (m[2] + q[3]) >> 4; z++) kusy[x + ',' + z] = 1 })
  let drz2 = co => { for (let k in kusy) { let a = k.split(','); server.runCommandSilent('execute in minecraft:overworld run forceload ' + co + ' ' + a[0] * 16 + ' ' + a[1] * 16) } }
  drz2('add')
  server.scheduleInTicks(160, () => {
    STAVIM2 = false; if (!zivy()) return
    //   // 8 s: ať se stihnou načíst i entity, jinak by vznikli dvojníci
    server.runCommandSilent('kill @e[tag=bb_npc2]')
    if (D.stavba2 !== STAVBA2_VERZE) { server.runCommandSilent('execute in minecraft:overworld positioned ' + (m[0] + 0.5) + ' ' + m[1] + ' ' + (m[2] + 0.5) + ' run function bombovo:stavba2'); D.stavba2 = STAVBA2_VERZE }
    if (D.stavba4 !== STAVBA4_VERZE) { let f = []; for (let i = 0; i < STAVBA4_KUSU; i++) f.push('stavba4_' + i); velRada(server, f, () => {}); D.stavba4 = STAVBA4_VERZE }
    server.runCommandSilent('execute in minecraft:overworld positioned ' + (m[0] + 0.5) + ' ' + m[1] + ' ' + (m[2] + 0.5) + ' run function bombovo:postavy2'); velFce(server, 'postavy3'); velFce(server, 'postavy4'); if (poutStoji()) { for (let i = 0; i < POUT.n.e; i++) velFce(server, 'pout_e_' + i); poutQ().e = POUT.e; server.scheduleInTicks(5, () => { if (zivy()) modulySpust('pout', server) }) } else velFce(server, 'pout_cedule'); velTabule(server); server.scheduleInTicks(5, () => vsechnyTabule(server))
    for (let i = 0; i < 4; i++) { podstavec(server, i); socha(server, i) }
    strTabule(server)
    D.postavy2 = POSTAVY2_VERZE; uloz(server); STAVIM3 = Math.max(STAVIM3, ted() + 6000 + STAVBA4_KUSU * 120)   // dokud se staveniště neuvolní, nic dalšího nezačínat
    server.runCommandSilent('save-all')   // jinak by po pádu data tvrdila, že postavy stojí, ale ve světě by nebyly
    server.scheduleInTicks(40 + STAVBA4_KUSU * 2, () => { drz2('remove'); server.runCommandSilent('function stavby:trofeje_priprav') })
  })
}

const HLASKA = {}
const zakaz = p => {
  p.inventoryMenu.sendAllDataToRemote()   // jinak by klient chvíli ukazoval špatný počet kusů
  let u = String(p.uuid)
  if (!HLASKA[u] || ted() - HLASKA[u] > 4000) { HLASKA[u] = ted(); p.setStatusMessage(Text.red('Město je chráněné. Stavět se tu dá jen v creative.')) }
}
BlockEvents.broken(event => {
  let p = event.player, b = event.block
  if (!p || !D || !jeOW(event.level) || smi(p) || !vMeste(b.x, b.y, b.z) || nadrazi(b.x, b.z)) return
  zakaz(p); event.cancel()
})
BlockEvents.placed(event => {
  let p = event.player, b = event.block
  if (!p || !D || !jeOW(event.level) || smi(p) || !vMeste(b.x, b.y, b.z) || nadrazi(b.x, b.z)) return
  zakaz(p); event.cancel()
})
// Kbelíky neposílají událost o položení bloku, proto zvlášť.
ItemEvents.rightClicked(event => {
  let p = event.player, id = String(event.item.id)
  if (!p || !D || !D.mesto || !jeOW(p.level) || smi(p) || !(id === 'minecraft:bucket' || id.endsWith('_bucket')) || id === 'minecraft:milk_bucket') return
  if (vMeste(p.x, p.y, p.z, 6) && !nadrazi(p.x, p.z)) { zakaz(p); event.cancel() }
})
// Stojany a rámečky jsou entity, ne bloky.
const ENTITNI = ['minecraft:armor_stand', 'minecraft:item_frame', 'minecraft:glow_item_frame', 'minecraft:painting']
BlockEvents.rightClicked(event => {
  let p = event.player, b = event.block
  if (!p || !D || !D.mesto || !jeOW(event.level) || smi(p) || ENTITNI.indexOf(String(event.item.id)) < 0) return
  if (vMeste(b.x, b.y, b.z) && !nadrazi(b.x, b.z)) { zakaz(p); event.cancel() }
})
LevelEvents.beforeExplosion(event => {
  if (D && D.ochrana && jeOW(event.level) && vMeste(event.x, event.y, event.z)) event.cancel()
})
BlockEvents.farmlandTrampled(event => {
  let b = event.block
  if (D && D.ochrana && jeOW(event.level) && vMeste(b.x, b.y, b.z)) event.cancel()
})
// Enderman nic neodnese, ravager v aréně nic nerozdupe.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityMobGriefingEvent', event => {
  let e = event.getEntity()
  if (D && D.ochrana && D.mesto && e && jeOW(e.level) && vMeste(e.x, e.y, e.z)) event.setCanGrief(false)
})
EntityEvents.spawned(event => {
  let e = event.entity
  if (D && D.ochrana && D.mesto && String(e.type) === 'minecraft:lightning_bolt' && jeOW(event.level) && vMeste(e.x, e.y, e.z, 8)) event.cancel()
  if (!D || !D.mesto || !e.isLiving() || e.isPlayer() || !jeOW(event.level)) return
  if (e.getTags().contains(TAG_MOB)) {
    if (!A || !A.mobove[String(e.uuid)]) { if (!SPAWNUJI) event.cancel() }
    return
  }
})
// Příšery se ve městě nerodí. Jen přirozené zrození: ochočené, přivedené a vyvolané potvory tu být smí.
const RODI = ['natural', 'chunk_generation', 'spawner', 'trial_spawner', 'structure', 'jockey', 'event', 'reinforcement', 'patrol']
EntityEvents.checkSpawn(event => {
  let e = event.entity
  if (D && D.ochrana && D.mesto && e.isMonster() && RODI.indexOf(String(event.type).toLowerCase()) >= 0 && jeOW(event.level) && vMeste(event.x, event.y, event.z)) event.cancel()
})
// Výbuch těsně za hradbami: ven ať bourá, bloky města vynechá.
NativeEvents.onEvent('net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  if (D && D.ochrana && D.mesto && jeOW(event.getLevel())) event.getAffectedBlocks().removeIf(q => vMeste(q.getX(), q.getY(), q.getZ()))
})

// ---------- ARÉNA ----------
let A = null            // právě probíhající zápas
let SPAWNUJI = false
const W = r => { let m = D.mesto; return [m[0] + r[0], m[1] + r[1], m[2] + r[2]] }
const vArene = u => A && A.stav !== 'cekani' && A.hraci[u] && A.hraci[u].hraje
const hrac = (server, u) => { let q = null; server.players.forEach(x => { if (String(x.uuid) === u) q = x }); return q }
const ucastnici = (server, jenHrajici) => Object.keys(A.hraci).filter(u => !jenHrajici || A.hraci[u].hraje).map(u => hrac(server, u)).filter(p => p)
const kdoBojoval = () => { let v = Object.keys(A.hraci).filter(u => !A.hraci[u].vzdal && !A.hraci[u].odpojen); return (v.length ? v : Object.keys(A.hraci)).map(u => A.hraci[u].jmeno).join(', ') }
const vsem = (server, t) => ucastnici(server).forEach(p => p.tell(t))
const titul = (server, a, b) => ucastnici(server).forEach(p => {
  server.runCommandSilent('title ' + p.username + ' times 5 40 10')
  server.runCommandSilent('title ' + p.username + ' subtitle ' + JSON.stringify({ text: b || '', color: 'yellow' }))
  server.runCommandSilent('title ' + p.username + ' title ' + JSON.stringify({ text: a, color: 'gold' }))
})
const lista = (server, text, hodnota, max) => {
  server.runCommandSilent('bossbar set bombovo:arena name ' + JSON.stringify({ text: text, color: 'gold' }))
  server.runCommandSilent('bossbar set bombovo:arena max ' + Math.max(1, max))
  server.runCommandSilent('bossbar set bombovo:arena value ' + hodnota)
}
const naTribunu = p => {
  let t = W(AR.tribuna)
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + t[0] + ' ' + t[1] + ' ' + t[2] + ' 0 20')
}

const sundej = p => { for (let k in VYLEPSENI) (VYLEPSENI[k].attr || []).forEach((a, i) => p.removeAttribute(a[0], 'bombovo:' + k + i)) }
const nasad = p => {
  let z = A.hraci[String(p.uuid)]
  for (let k in z.ma) (VYLEPSENI[k].attr || []).forEach((a, i) => p.modifyAttribute(a[0], 'bombovo:' + k + i, a[1] * z.ma[k], a[2]))
}
const maVyl = (u, k) => A && A.hraci[u] && A.hraci[u].ma[k] || 0
const padli = server => Object.keys(A.hraci).filter(u => !A.hraci[u].hraje && !A.hraci[u].vzdal).map(u => hrac(server, u)).filter(p => p && p.isAlive() && naTribune(p) && !p.isCreative() && !p.isSpectator())
const nabidni = server => {
  let nekdoPadl = padli(server).length > 0
  ucastnici(server, true).forEach(p => {
    let z = A.hraci[String(p.uuid)], mozne = Object.keys(VYLEPSENI).filter(k => (z.ma[k] || 0) < VYLEPSENI[k].max && (k !== 'navrat' || nekdoPadl)), n = []
    while (n.length < 3 && mozne.length) n.push(mozne.splice(Math.floor(Math.random() * mozne.length), 1)[0])
    if (nekdoPadl && n.indexOf('navrat') < 0) n[2] = 'navrat'   // kamarád čeká na tribuně, ať je vždycky z čeho vybrat
    z.nabidka = n
    let t = Text.aqua('Vyber si vylepšení: ')
    n.forEach((k, i) => { t = t.append(Text.yellow('[' + VYLEPSENI[k].jm + '] ').clickRunCommand('/arena vyber' + (i + 1)).hover(VYLEPSENI[k].popis.join(' '))) })
    p.tell(t); oknoVolba(p)
  })
}
const vyberVyl = (p, i, sam) => {
  let u = String(p.uuid)
  if (!vArene(u) || A.stav !== 'volba' || !A.hraci[u].nabidka) return
  let z = A.hraci[u], k = z.nabidka[i]
  if (!k) return
  z.nabidka = null; z.ma[k] = (z.ma[k] || 0) + 1
  if (k === 'navrat') {
    let q = padli(p.server)[0]
    if (q) {
      let s = W(AR.stred); vratDoBoje(p.server, q, s[0] + 0.5, s[2] + 0.5, 0.5)
      vsem(p.server, Text.green(p.username + ' vrátil/a do boje: ' + q.username + '!'))
    } else p.heal(8)
  } else { nasad(p); if (k === 'srdce') p.heal(4) }
  p.tell(Text.green((sam ? 'Vybráno za tebe: ' : 'Máš vylepšení: ') + VYLEPSENI[k].jm + '. '))
  if (p.containerMenu instanceof CustomChestMenu) p.closeMenu()
}
// Sestava vlny v nekonečné aréně. Losuje se podle dne, takže celý den mají všichni stejné vlny.
const nekoVlna = v => {
  let r = nahoda((cisloDne() + (D.posun || 0)) * 7919 + 17), ven = null, minule = ''
  for (let w = 1; w <= v; w++) {   // projede se od začátku, aby po sobě nešly dvě stejné sestavy
    let druh = w <= 3 ? 'panos' : w <= 7 || r() < 0.25 ? 'rytir' : 'sampion', vse = []
    OBTIZNOST[druh].vlny.forEach(x => x.forEach(y => { if (!y.some(m => m[0] === 'minecraft:ravager' || m[0] === 'luminous_beasts:horseless_headsman') && y[0][0] !== minule) vse.push(y) }))
    ven = vse[Math.floor(r() * vse.length)]; minule = ven[0][0]
  }
  ven = ven.slice()
  let k = v / 5
  if (v % 5 === 0) {
    for (let i = 0; i < Math.min(3, Math.floor(k / 2)); i++) ven.push(['luminous_beasts:horseless_headsman', 1])
    for (let i = 0; i < k % 2; i++) ven.push(['minecraft:ravager', 1])
  }
  return ven
}
// Průběžně po každé vlně, aby výkon nezmizel, když server uprostřed zápasu skončí.
const zapisVlnu = server => {
  let d = nacti(server), v = A.hotovo, k = A.pocet > 1 ? 'nekoT' : 'neko1', z = { vlna: v, kdo: kdoBojoval() }
  denAreny(d)
  if (!d.rekDen[k] || v > d.rekDen[k].vlna) d.rekDen[k] = z
  if (!d.rekordy[k] || v > d.rekordy[k].vlna) d.rekordy[k] = z
  uloz(server)
}
const zapisNeko = server => {
  let v = A.hotovo || 0, d = nacti(server), jm = kdoBojoval(), k = A.pocet > 1 ? 'nekoT' : 'neko1'
  if (!v) return
  denAreny(d)
  let t = A.staryT, q = A.staryQ, z = { vlna: v, kdo: jm }   // porovnává se se stavem před zápasem
  server.tell(zlata('✦ Nekonečná aréna: ' + jm + ' – přežitých vln: ' + v + '!'))
  zapisVlnu(server)
  if (!q || v > q.vlna) { server.tell(zlata('Nový rekord všech dob' + (A.pocet > 1 ? ' pro skupinu' : ' pro jednotlivce') + '!')) }
  else if (!t || v > t.vlna) server.tell(zlata('Dnešní rekord!'))
  else if (t.vlna - v <= 2) vsem(server, Text.gray(t.vlna === v ? 'Vyrovnali jste dnešní rekord!' : 'Do dnešního rekordu chyběly jen ' + (t.vlna - v + 1) + ' vlny.'))
}
const milnik = (server, v) => {
  let n0 = MILNIKY[v], d = nacti(server); if (!n0) return
  Object.keys(A.hraci).forEach(u => {
    let p = hrac(server, u), h = d.hraci[u]; if (!p || !(A.hraci[u].hraje || naTribune(p))) return
    let n = Math.max(0, Math.min(n0, fond(h))); if (!n) return
    zFondu(h, n); zaplat(h, p, n); p.tell(zlata('Vlna ' + v + ' přežita: ' + grosu(n) + '. ').append(Text.gray('Ve fondu ti zbývá ' + grosu(fond(h)) + '.')))
  })
  ulozHned(server)
}
const VYBRANE = {}   // zapnuté kletby jednotlivých hráčů
const kletbaPlati = (k, pr) => !(k === 'rychlost' && pr.rychli || k === 'leceni' && pr.bezOddechu)

const prihlas = (p, kod, bs) => {
  let d = nacti(p.server), u = String(p.uuid)
  if (!d.mesto) { p.tell(Text.red('Město ještě neožilo (správce: /mesto ozivit).')); return }
  if (A && A.stav !== 'cekani') { p.tell(Text.red('V aréně se právě bojuje. Sleduj to z tribuny a zkus to za chvíli.')); return }
  if (!uAreny(p)) { p.tell(Text.red('Přijď nejdřív k aréně.')); return }
  if (p.isSpectator() || p.isCreative()) { p.tell(Text.red('V aréně se bojuje jen v survivalu.')); return }
  if (maJetpack(p)) { p.tell(Text.red('S jetpackem tě do arény nepustím. Sundej si ho a zkus to znovu.')); return }
  if (IN_HRA[u]) { p.tell(Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return }
  if (!A) {
    if (!OBTIZNOST[kod]) { p.tell(Text.gray('Nikdo zápas nezačal. Vyber obtížnost u správce arény.')); return }
    if (kod === 'boss' && !bs) return
    if (S && S.hraci[u]) { p.tell(Text.yellow('Nejdřív dostřílej na střelnici.')); return }
    let sam = p.server.players.length < 2
    if (String(p.server.worldData.difficulty).toLowerCase() === 'peaceful') { p.tell(Text.red('Na mírumilovné obtížnosti nejsou žádní nepřátelé.')); return }
    A = { kod: kod, o: OBTIZNOST[kod], pr: denAreny(d), vlny: OBTIZNOST[kod].vlny.map(v => v[Math.floor(Math.random() * v.length)]), stav: 'cekani', do: ted() + (sam ? 5000 : 20000), boss: bs || null, efekty: [], hraci: {}, mobove: {}, vlna: 0, celkem: 0, hotovo: 0, mezi: [], kl: {}, body: 0, neko: !!OBTIZNOST[kod].neko }
    if (bs) { A.o = { jmeno: bs.jm, odmena: 0, vlny: [1] }; A.pr = PRAVIDLA[0] }
    if (!A.neko && !bs) KLETBY.forEach(x => { if ((VYBRANE[u] || {})[x.k] && kletbaPlati(x.k, A.pr)) { A.kl[x.k] = true; A.body += x.b } })
    p.server.runCommandSilent('bossbar add bombovo:arena "Aréna"')
    drz(p.server, 'add')
    p.server.runCommandSilent('bossbar set bombovo:arena color red')
    p.server.tell(zlata('⚔ ' + p.username + (bs ? ' vyzývá bosse: ' + bs.jm + '! ' : A.neko ? ' se pouští do Nekonečné arény! ' : ' vyzývá arénu na obtížnosti ' + A.o.jmeno + '! ')).append(bs ? Text.of('') : Text.aqua('Pravidlo dne: ' + A.pr.jmeno + '. ')).append(A.body ? Text.lightPurple('Kletby: ' + KLETBY.filter(x => A.kl[x.k]).map(x => x.jm).join(', ') + '. ') : Text.of('')).append(Text.yellow('[Přidat se]').clickRunCommand('/arena pridat').hover('Klikni, když stojíš u arény')).append(Text.gray(' Začíná za ' + (sam ? 5 : 20) + ' sekund.')))
  }
  if (A.hraci[u]) { p.tell(Text.gray('Už jsi přihlášen/a.')); return }
  zapisHrace(p)
  A.hraci[u] = { hraje: true, jmeno: String(p.username), ma: {} }
  p.tell(Text.green('Jsi přihlášen/a. ').append(Text.gray('Při prohře o nic nepřijdeš, jen tě to vrátí na tribunu.')))
}

const drz = (server, co) => { let a = W([-24, 0, 122]), b = W([24, 0, 156]); server.runCommandSilent('execute in minecraft:overworld run forceload ' + co + ' ' + a[0] + ' ' + a[2] + ' ' + b[0] + ' ' + b[2]) }   // písek zůstane načtený po celý zápas
const zvukVsem = (server, z) => ucastnici(server).forEach(p => server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + z + ' master @s ~ ~ ~ 0.8 1'))

const naTribune = p => { let s = W(AR.stred); return jeOW(p.level) && Math.abs(p.x - s[0]) <= 52 && Math.abs(p.z - s[2]) <= 38 && p.y > s[1] - 8 && p.y < s[1] + 40 }   // celá budova arény
const uAreny = p => { let s = W(AR.stred); return jeOW(p.level) && Math.abs(p.x - s[0]) <= 70 && Math.abs(p.z - s[2]) <= 60 }
const zacni = server => {
  let i = 0
  Object.keys(A.hraci).forEach(u => {
    let p = hrac(server, u)
    if (p && p.isAlive() && !p.isCreative() && !p.isSpectator() && uAreny(p)) return
    delete A.hraci[u]; if (p) p.tell(Text.gray('Zápas začal bez tebe, nebyl/a jsi u arény.'))
  })
  if (!Object.keys(A.hraci).length) { uklid(server); return }
  ucastnici(server).forEach(p => {
    let r = AR.start[i++ % AR.start.length], w = W([r[0] + 0.5, AR.stred[1], r[1] + 0.5])
    server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + w[0] + ' ' + w[1] + ' ' + w[2])
  })
  A.stav = 'pauza'; A.do = ted() + 8000; A.start = ted() + 3000; A.pocet = i
  if (A.neko) { let d = nacti(server), k = i > 1 ? 'nekoT' : 'neko1'; denAreny(d); A.staryT = d.rekDen[k]; A.staryQ = d.rekordy[k] }
  titul(server, 'Připravit!', A.boss ? A.boss.jm : A.neko ? 'Kolik vln přežijete?' : A.o.jmeno + ' – ' + A.o.vlny.length + (A.o.vlny.length < 5 ? ' vlny' : ' vln'))
  if (A.boss) napisZa(server, 65, 'Jak na něj', BOSS_RADA[A.boss.k], A.boss.barva, 75)
  else napisZa(server, 65, 'Pravidlo: ' + A.pr.jmeno, A.pr.popis.join(' '), 'aqua', 75)
  if (!A.boss) vsem(server, Text.aqua('Pravidlo dne – ' + A.pr.jmeno + ': ').append(Text.gray(A.pr.popis.join(' '))))
}

// Piglin brute si cíl bere z "paměti", obyčejné setTarget na něj neplatí a jen by stál.
const poslat = (e, p) => {
  if (String(e.type) === 'minecraft:piglin_brute') {
    e.getBrain().setMemoryWithExpiry(MemoryModuleType.ANGRY_AT, p.uuid, 600)
    e.getNavigation().moveTo(p.x, p.y, p.z, 1)   // zaútočí až na 16 bloků, do té doby ať jde k hráči
  }
  else if (e.setTarget) e.setTarget(p)
}
const arenaBox = () => { let s = W(AR.stred); return AABB.of(s[0] - 60, s[1] - 12, s[2] - 45, s[0] + 60, s[1] + 45, s[2] + 45) }   // hledat jen v aréně, ne v celém světě
// Vlna se rozdělí: příprava, nástup po čtyřech za tik (viz arenaTik) a až pak začne boj. Naráz by se server zakoukal.
const vlna = server => {
  if (A.boss) { zacniBosse(server); return }
  A.ukol = null; A.elity = []
  let pr = A.pr, cv = A.vlna + 1, v = A.neko ? nekoVlna(cv) : A.vlny[A.vlna], poradi = Math.floor(Math.random() * AR.kruh.length), krok = 7
  if (A.kl.ravager && cv === A.o.vlny.length) v = v.concat([['minecraft:ravager', 1]])
  svet(server).getEntitiesWithin(arenaBox()).forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  let silni = v.filter(m => m[1] === 1).map(m => m[0])   // bosse pravidla neoslabují ani neposilují
  A.vlna++; A.mobove = {}; A.zivi = []; A.celkem = 0; A.efekty = []; A.fronta = []
  let kus = m => Math.max(1, Math.round(m[1] * (m[1] === 1 ? 1 : (pr.pocet || 1) * (A.neko ? Math.min(1.6, 1 + 0.05 * (cv - 1)) : 1)) * (1 + (m[1] === 1 ? 0.3 : 0.6) * (A.pocet - 1))))
  let vsech = 0; v.forEach(m => { vsech += kus(m) })
  v.forEach(m => {
    let n = vsech > 34 ? Math.max(1, Math.floor(kus(m) * 34 / vsech)) : kus(m)   // silné kusy přibývají pomaleji
    for (let i = 0; i < n; i++) {
      let r = AR.kruh[poradi % AR.kruh.length], w = W([r[0] + 0.5, AR.stred[1], r[1] + 0.5]); poradi += krok
      A.fronta.push('execute in minecraft:overworld run summon ' + m[0] + ' ' + w[0] + ' ' + w[1] + ' ' + w[2] +
        ' {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,CanPickUpLoot:0b,DeathLootTable:"minecraft:empty",ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f],active_effects:[{id:"minecraft:fire_resistance",duration:-1,show_particles:0b}' + (pr.rychli || A.kl.rychlost ? ',{id:"minecraft:speed",duration:-1,show_particles:0b}' : '') + ']' + (pr.velikost ? ',attributes:[{id:"minecraft:generic.scale",base:' + pr.velikost + 'd}]' : '') + (m[2] ? ',' + m[2] : '') + '}')
    }
  })
  let navic = vsech > 34 ? vsech / 34 : 1   // co se nevejde do počtu, přidá se na životech
  A.stav = 'nastup'; A.hotovyNastup = () => {
  svet(server).getEntitiesWithin(arenaBox()).forEach(e => {
    if (!e.getTags().contains('bb_novy')) return
    e.removeTag('bb_novy')
    let zv = (silni.indexOf(String(e.type)) < 0 ? (pr.zivot || 1) * navic : 1) * (A.kl.zivot ? 1.25 : 1) * (A.neko ? 1 + (silni.indexOf(String(e.type)) < 0 ? 0.08 : 0.04) * (cv - 1) : 1)
    if (zv !== 1) { e.setMaxHealth(Math.max(4, e.getMaxHealth() * zv)); e.setHealth(e.getMaxHealth()) }
    e.skipDropExperience(); A.mobove[String(e.uuid)] = true; A.zivi.push(e); A.celkem++
  })
  if (!A.celkem) {   // příšery se neobjevily (třeba nenačtený kus světa): zkusit znovu, ne prohrát
    A.pokus = (A.pokus || 0) + 1; A.vlna--
    console.warn('bombovo_mesto: vlna ' + (A.vlna + 1) + ' se neobjevila, pokus ' + A.pokus)
    if (A.pokus > 5) { prohra(server, 'Nepřátelé nedorazili'); return }
    A.stav = 'pauza'; A.do = ted() + 2000; return
  }
  A.predtim = A.celkem
  A.stav = 'boj'; A.do = ted() + (A.kl.cas ? 90000 : 5 * 60000)
  A.sila = (A.kl.sila ? 1.2 : 1) * (A.neko ? Math.min(2.5, 1 + 0.06 * Math.max(0, cv - 6)) : 1)
  let h = ucastnici(server, true)
  if (h.length) A.zivi.forEach(e => poslat(e, h[Math.floor(Math.random() * h.length)]))
  titul(server, 'Vlna ' + A.vlna + (A.neko ? '' : ' / ' + A.o.vlny.length), A.celkem + (A.celkem === 1 ? ' nepřítel' : A.celkem < 5 ? ' nepřátelé' : ' nepřátel'))
  zvukVsem(server, 'minecraft:event.raid.horn')
  if (maUkol(A.vlna)) { zadejUkol(server, silni); A.sestava = v }
  if (A.vlna >= 2 && !A.kl.klasika) elity(server, silni)
  }
}

const nastupTik = server => {
  SPAWNUJI = true
  try { for (let i = 0; i < 4 && A.fronta.length; i++) server.runCommandSilent(A.fronta.shift()) } finally { SPAWNUJI = false }
  if (!A.fronta.length) { let f = A.hotovyNastup; A.hotovyNastup = null; f() }
}
// První setkání s novým druhem je pro server drahé (načítá si o něm všechno). Proto se během odpočtu od každého druhu vyrobí jeden kus, který se do světa nikdy nedostane.
const ZAHRATO = {}
const zahrej = server => {
  if (!A.zahrat) { A.zahrat = []; let q = m => { if (typeof m === 'string' && m.indexOf(':') > 0 && !ZAHRATO[m] && A.zahrat.indexOf(m) < 0) A.zahrat.push(m) }; if (A.boss) { q(A.boss.mod || ''); q('minecraft:zombie') } else (A.neko ? ['panos', 'rytir'] : [A.kod]).forEach(k => OBTIZNOST[k].vlny.forEach(w => w.forEach(x => x.forEach(m => q(m[0]))))) }
  let m = A.zahrat.shift(); if (!m) return
  ZAHRATO[m] = true
  try { let e = svet(server).createEntity(m); if (e) { e.isAlive(); e.getTags(); String(e.type); String(e.uuid); e.isMonster(); e.discard() } } catch (x) {}
}
const posila = server => {
  SPAWNUJI = true; let pr = A.pr, n = 0, max = 4 + 2 * A.pocet
  A.sestava.forEach(m => { if (m[1] === 1) return; for (let i = 0; i < Math.ceil(m[1] / 2) && n < max; i++, n++) { let r = AR.kruh[Math.floor(Math.random() * AR.kruh.length)], w = W([r[0] + 0.5, 0, r[1] + 0.5]); server.runCommandSilent(summonB(m[0], w[0], w[2], (pr.velikost ? 'attributes:[{id:"minecraft:generic.scale",base:' + pr.velikost + 'd}],' : '') + (m[2] || 'Silent:0b'))) } })
  let v = seber(server), h = ucastnici(server, true); SPAWNUJI = false; A.celkem = Math.max(A.celkem, v.length); A.predtim = v.length
  v.forEach(e => { if (pr.zivot && pr.zivot !== 1) zesil(e, pr.zivot); if (h.length) poslat(e, h[Math.floor(Math.random() * h.length)]) })
  zvukVsem(server, 'minecraft:event.raid.horn'); return v.length
}
const uklid = server => {
  server.players.forEach(panelPryc)
  if (D && D.mesto) uklidBosse(server)
  server.runCommandSilent('bossbar remove bombovo:arena')
  server.players.forEach(p => { sundej(p); if (A && naTribune(p)) p.clearFire() })
  if (D && D.mesto) svet(server).getEntitiesWithin(arenaBox()).forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  if (D && D.mesto) drz(server, 'remove')
  server.runCommandSilent('tag @a remove bb_bar')
  A = null
}

const vyhra = server => {
  let d = nacti(server), s = Math.round((ted() - A.start) / 1000), jm = kdoBojoval()
  titul(server, 'Vítězství!', cas(s)); zvukVsem(server, 'minecraft:ui.toast.challenge_complete')
  ohnostroj(server)
  server.tell(zlata('✦ Aréna: ' + jm + ' – ' + A.o.jmeno + ' zdolán za ' + cas(s) + '!'))
  denAreny(d)
  let kl = A.kod + (A.pocet > 1 ? 'T' : '1'), q = d.rekordy[kl], t = d.rekDen[kl]
  if (!t || s < t.cas) d.rekDen[kl] = { cas: s, kdo: jm, mezi: A.mezi }
  if (!q || s < q.cas) { d.rekordy[kl] = { cas: s, kdo: jm, mezi: A.mezi }; server.tell(zlata('Nový rekord všech dob' + (A.pocet > 1 ? ' pro skupinu' : ' pro jednotlivce') + '!')) }
  else if (!t || s < t.cas) server.tell(zlata('Nejlepší dnešní čas!'))
  if (A.body) for (let u in A.hraci) {
    if (A.hraci[u].vzdal || A.hraci[u].odpojen) continue
    let h = d.hraci[u], sk = A.body + ZAKLAD_SKORE[A.kod], pred = titulZa(h.skore)
    if (sk <= (h.skore || 0)) continue
    h.skore = sk
    let t = titulZa(sk), p = hrac(server, u)
    if (p) p.tell(Text.lightPurple('Skóre za kletby: ' + sk + ' (tvoje nejlepší). '))
    if (t !== null && t !== pred) { server.tell(zlata('✦ ' + A.hraci[u].jmeno + ' získává titul ' + TITULY[t][1] + '!')); if (p) { if (h.nosi) nosTitul(p, h); else p.tell(Text.gray('Nosit ho můžeš z okna u správce arény.')) } }
  }
  for (let u in A.hraci) {
    if (A.hraci[u].vzdal || A.hraci[u].odpojen) continue
    let h = d.hraci[u], n = Math.max(0, Math.min(A.o.odmena, fond(h))), p = hrac(server, u)
    zFondu(h, n)
    if (p) {
      if (n) { zaplat(h, p, n); p.tell(zlata('Odměna: ' + grosu(n) + '. ').append(Text.gray('Ve fondu ti zbývá ' + grosu(fond(h)) + ', každý den přibude ' + FOND_DNE + '.'))) }
      else p.tell(Text.gray('Fond máš teď vybraný, tenhle zápas byl pro slávu. Každý den přibude ' + FOND_DNE + ' grošů.'))
      if (A.hraci[u].hraje && p.isAlive()) { p.setHealth(p.getMaxHealth()); naTribunu(p) }
    } else h.ceka += n
  }
  ulozHned(server); uklid(server); tabule(server)
}
const prohra = (server, duvod) => { console.info('bombovo_mesto: zápas skončil: ' + duvod); titul(server, 'Konec', A.neko && A.hotovo ? 'Přežité vlny: ' + A.hotovo : duvod); if (A.neko && A.hotovo) zapisNeko(server); else vsem(server, Text.red('Aréna tentokrát vyhrála. ').append(Text.gray('O nic jste nepřišli, zkuste to znovu.'))); ucastnici(server, true).forEach(naTribunu); let nk = A.neko; uklid(server); if (nk) { ulozHned(server); tabule(server) } }

const SKODI = ['poison', 'wither', 'slowness', 'weakness', 'hunger', 'darkness', 'blindness', 'nausea', 'mining_fatigue', 'levitation']
// Titul z arény a barva jména. Hráč může být jen v jednom týmu, proto má každý svůj vlastní (bbj_...) a v něm obojí.
const nosTitul = (p, h) => {
  let s = p.server, t = h.nosi ? titulZa(h.skore) : null, muj = p.team ? String(p.team.name) : '', nas = 'bbj_' + String(p.uuid).replace(/-/g, '').slice(0, 11)
  if (muj && !muj.startsWith('bb_t') && !muj.startsWith('bbj_')) { p.tell(Text.red('Jsi v jiném týmu, titul ani barva jména teď nejdou.')); h.nosi = false; return false }
  if (t === null && !h.barva) { if (muj) s.runCommandSilent('team leave ' + p.username); s.runCommandSilent('team remove ' + nas); return true }
  s.runCommandSilent('team add ' + nas)
  s.runCommandSilent('team modify ' + nas + ' prefix ' + JSON.stringify(t === null ? '' : { text: '[' + TITULY[t][1] + '] ', color: TITULY[t][2] }))
  s.runCommandSilent('team modify ' + nas + ' color ' + (h.barva || 'reset'))
  if (muj !== nas) s.runCommandSilent('team join ' + nas + ' ' + p.username)
  return true
}
const vyrad = (p, vzdal) => {
  let u = String(p.uuid)
  if (!vArene(u)) return
  A.hraci[u].hraje = false; A.hraci[u].padl = ted(); A.hraci[u].vzdal = !!vzdal; A.hraci[u].nabidka = null; sundej(p)
  let ceka = !vzdal && A.stav !== 'pauza' && polozPadleho(p, p.x, p.z)
  p.server.scheduleInTicks(1, () => {
    if (!vzdal) p.setHealth(p.getMaxHealth())
    p.clearFire(); p.setAirSupply(p.getMaxAirSupply()); p.fallDistance = 0
    SKODI.forEach(x => p.server.runCommandSilent('effect clear ' + p.username + ' minecraft:' + x))
    naTribunu(p)
    if (vzdal) { p.tell(Text.gray('Vzdal/a ses. Věci máš všechny.')); return }
    p.tell(Text.red('Padl/a jsi! ').append(Text.gray((ceka ? 'Vydrž, ostatní tě můžou zachránit. ' : 'O nic nepřicházíš. ') + 'Když ostatní vyhrají, odměnu dostaneš taky.')))
  })
}

// Smrtelná rána v aréně: poškození se zruší dřív, než se spustí totemy, hrob nebo ztráta věcí.
const prave = u => { let z = A && A.hraci[u]; return !!(z && z.padl && ted() - z.padl < 5000) }   // právě vyřazený: ještě chvíli ho nic nezraní
EntityEvents.beforeHurt('minecraft:player', event => {
  if (!A) return
  let p = event.entity, u = String(p.uuid), kdo = event.source.actual
  // Během zápasu se divákům v celé budově nestane nic: ani střela, ani oheň od ohnivé koule.
  if (!vArene(u)) { if (prave(u) || A.stav !== 'cekani' && naTribune(p) || (kdo && kdo.getTags().contains(TAG_MOB))) event.damage = 0; return }
  let z = A.hraci[u]
  if (z.nezr > ted()) { event.damage = 0; return }
  if (kdo && A.sila > 1 && kdo.getTags().contains(TAG_MOB)) event.damage = event.damage * A.sila
  if (event.damage < p.health + p.absorptionAmount) return
  event.damage = 0
  if (z.ma.sance) {
    z.ma.sance = 0; z.pouzitaSance = true; z.nezr = ted() + 1500; p.setHealth(8)
    p.tell(Text.gold('Druhá šance! Tohle bylo o fous.')); p.server.runCommandSilent('execute at ' + p.username + ' run playsound minecraft:item.totem.use master @a[distance=..30] ~ ~ ~ 0.6 1')
  } else vyrad(p)
})
// Pojistka, kdyby poškození přišlo jinudy (třeba /kill).
EntityEvents.death('minecraft:player', event => {
  let p = event.entity, u = String(p.uuid)
  if (!A || !(vArene(u) || prave(u))) return
  p.setHealth(1); if (vArene(u)) vyrad(p); event.cancel()
})
// Vylepšení Upír a Lovec
EntityEvents.beforeHurt(event => {
  if (!A || !A.neko || event.entity.isPlayer() || !event.entity.getTags().contains(TAG_MOB)) return
  let kdo = event.source.actual, cim = event.source.immediate
  if (kdo && kdo.isPlayer() && cim && cim !== kdo && !cim.isPlayer()) { let n = maVyl(String(kdo.uuid), 'lovec'); if (n) event.damage = event.damage * (1 + 0.2 * n) }
})
EntityEvents.death(event => {
  if (!A || !A.neko || event.entity.isPlayer() || !event.entity.getTags().contains(TAG_MOB)) return
  let kdo = event.source.actual
  if (kdo && kdo.isPlayer() && vArene(String(kdo.uuid))) { let n = maVyl(String(kdo.uuid), 'upir'); if (n) kdo.heal(n) }
})
EntityEvents.drops(event => { if (event.entity.getTags().contains(TAG_MOB)) event.cancel() })
PlayerEvents.loggedOut(event => {
  delete PANEL[String(event.player.uuid)]
  modulySpust('odchod', event.player); pustHrace(String(event.player.uuid))
  vratLuk(event.player); if (S) delete S.hraci[String(event.player.uuid)]
  let u = String(event.player.uuid), srv = event.player.server
  srv.scheduleInTicks(1, () => { if (zivy()) zapisKlidne(srv, u) })
  if (OKO[u]) { delete OKO[u]; let h = zapisHrace(event.player); h.vsazeno = 0; ulozHned(event.server || event.player.server) }   // odejít od rozehraných karet = prohra
  delete TOCI[u]
  if (!A || !A.hraci[u]) return
  if (A.stav === 'cekani') { delete A.hraci[u]; return }
  if (A.hraci[u].hraje || prave(u)) { let p = event.player; if (A.hraci[u].hraje) A.hraci[u].odpojen = true; A.hraci[u].hraje = false; A.hraci[u].nabidka = null; sundej(p); sundej(p); p.setHealth(p.getMaxHealth()); p.clearFire(); naTribunu(p) }
})

// ---------- ARÉNA: CO MÁM DĚLAT (na obrazovce, ne v chatu) ----------
// Panel vpravo drží pravidlo, úkol, zvláštní nepřátele a rady k bossovi po celý zápas. Řádek nad lištou předmětů říká, co dělat právě teď.
// Panel se posílá jen hráčům v zápase (paket přímo jim), ostatní na serveru ho nevidí.
const UKOLY_KRATCE = { kruh: 'Stůj ve svítícím kruhu', kapitan: 'Zabij Kapitána (svítí)', prezij: 'Hlavně přežij' }
const ELITY_KRATCE = { stit: 'kryje ostatní, zabij ho první', buben: 'zrychluje ostatní, zabij ho', lecitel: 'léčí ostatní, zabij ho', mstitel: 'po smrti bouchne, uteč od něj' }
const BOSS_RADA = { skor: 'Skáče a mrazí okolí, drž se dál od dopadu', ignar: 'Vlnu přeskoč, z pruhu uteč', helvar: 'Až se mu zasekne meč, praštěním mu ho seber', arachna: 'Nestůj na místě, plive jed', morvan: 'Když má štít, zabij jeho sluhy' }
const PANEL = {}   // co má kdo zrovna na panelu
let Pak = null, CHYBA_HUD = 0
const pakety = () => {
  if (Pak) return Pak
  let c = x => Java.loadClass('net.minecraft.' + x), sb = new (c('world.scores.Scoreboard'))()
  Pak = { obj: c('network.protocol.game.ClientboundSetObjectivePacket'), misto: c('network.protocol.game.ClientboundSetDisplayObjectivePacket'), bod: c('network.protocol.game.ClientboundSetScorePacket'), pryc: c('network.protocol.game.ClientboundResetScorePacket'), O: Java.loadClass('java.util.Optional'), slot: c('world.scores.DisplaySlot').SIDEBAR,
    o: sb.addObjective('bb_panel', c('world.scores.criteria.ObjectiveCriteria').DUMMY, Text.of('ARÉNA').gold().bold(true), c('world.scores.criteria.ObjectiveCriteria$RenderType').INTEGER, false, c('network.chat.numbers.BlankFormat').INSTANCE) }
  return Pak
}
const panelPryc = p => { let u = String(p.uuid); if (!PANEL[u]) return; delete PANEL[u]; try { p.connection.send(new (pakety().obj)(pakety().o, 1)) } catch (e) {} }
const panel = (p, radky) => {   // radky = [[text, barva], ...] shora dolů
  let k = pakety(), u = String(p.uuid), ma = PANEL[u], novy = radky.map(r => r[1] + '|' + r[0])
  if (!ma) { p.connection.send(new k.obj(k.o, 1)); p.connection.send(new k.obj(k.o, 0)); p.connection.send(new k.misto(k.slot, k.o)); ma = [] }
  novy.forEach((x, i) => { if (ma[i] !== x) p.connection.send(new k.bod('r' + i, 'bb_panel', 100 - i, k.O.of(st(radky[i][0], radky[i][1])), k.O.empty())) })
  for (let i = novy.length; i < ma.length; i++) p.connection.send(new k.pryc('r' + i, 'bb_panel'))
  PANEL[u] = novy
}
// Velký nápis přes obrazovku; dole pod ním vysvětlení. drzi = v ticích.
const napisVsem = (server, a, b, barva, drzi) => ucastnici(server).forEach(p => {
  server.runCommandSilent('title ' + p.username + ' times 5 ' + (drzi || 60) + ' 10')
  server.runCommandSilent('title ' + p.username + ' subtitle ' + JSON.stringify({ text: b || '', color: 'yellow' }))
  server.runCommandSilent('title ' + p.username + ' title ' + JSON.stringify({ text: a || '', color: barva || 'gold' }))
})
const napisZa = (server, ticku, a, b, barva, drzi) => { let z = A; server.scheduleInTicks(ticku, () => { if (zivy() && A && A === z) napisVsem(server, a, b, barva, drzi) }) }
const SIPKY = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']
const sipka = (p, x, z) => { let uhel = Math.atan2(-(x - p.x), z - p.z) * 180 / Math.PI - p.getYaw(); return SIPKY[((Math.round(uhel / 45) % 8) + 8) % 8] + ' ' + Math.round(Math.sqrt((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z))) + ' m' }
// Hrozí hráči teď něco z vyznačených útoků?
const hrozba = p => {
  let v = null, t = ted()
  A.efekty.forEach(q => {
    if (q.typ === 'kruh') { if (t < q.kdy && vKruhu(p, q.x, q.z, q.r + 0.6)) v = '⚠ UTEČ Z KRUHU! ⚠' }
    else if (q.typ === 'vlna') { let d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z)); if (!v && !q.dostal[String(p.uuid)] && d > q.r - 1) v = t < q.kdy ? '⚠ Jde vlna, připrav se skočit ⚠' : d - q.r < 4 ? '⬆ SKOČ! ⬆' : '⚠ Přeskoč vlnu ⚠' }
    else if (t < q.kdy) { let dx = q.x1 - q.x, dz = q.z1 - q.z, d = Math.max(0.1, Math.sqrt(dx * dx + dz * dz)), a = ((p.x - q.x) * dx + (p.z - q.z) * dz) / d, o = Math.abs(-(p.x - q.x) * dz + (p.z - q.z) * dx) / d; if (a > -1 && a < d + 1.5 && o < 2.1) v = '⚠ UTEČ Z PRUHU! ⚠' }
  })
  return v
}
const coTed = p => {   // [text, barva] do řádku nad předměty
  let z = A.hraci[String(p.uuid)], q = A.ukol, u = String(p.uuid)
  if (!z.hraje) return (A.lezi || []).some(x => x.u === u) ? ['Kamarád tě může vrátit: stačí stát 4 s v modrém kruhu', 'aqua'] : null
  if (z.letRek && ted() - z.letRek < 1500) return ['V aréně se nelétá!', 'red']
  if (A.stav !== 'boj') return null
  let h = hrozba(p); if (h) return [h, 'red']
  let l = (A.lezi || []).filter(x => x.u !== u)
  if (l.length) { if (vKruhu(p, l[0].x, l[0].z, 2.2)) return null; if (!q) return ['Zachraň kamaráda, stoupni si do modrého kruhu  ' + sipka(p, l[0].x, l[0].z), 'aqua'] }
  if (q && q.t === 'kruh') return vKruhu(p, q.misto[0], q.misto[1], 4) ? ['Zůstaň v kruhu!  ' + Math.floor(q.ma) + ' / 25 s', 'green'] : ['Běž do svítícího kruhu  ' + sipka(p, q.misto[0], q.misto[1]), 'gold']
  if (q && q.t === 'kapitan') return ['Zabij Kapitána  ' + sipka(p, q.e.x, q.e.z), 'gold']
  if (q && q.t === 'prezij') return ['Přežij ještě ' + Math.max(0, Math.ceil(45 - (ted() - q.od) / 1000)) + ' s', 'gold']
  if (A.boss && A.stit && A.stit.length) return ['Má štít! Zabij jeho sluhy  ' + sipka(p, A.stit[0].x, A.stit[0].z), 'aqua']
  if (A.boss && A.lehl && A.bossE.health <= 0.2) return ['Ještě není po něm! Běž k němu  ' + sipka(p, A.bossE.x, A.bossE.z), 'light_purple']
  let e = (A.elity || []).filter(x => x.e.isAlive())[0]
  if (e) return [ELITY[e.t][0] + ': ' + ELITY_KRATCE[e.t] + '  ' + sipka(p, e.e.x, e.e.z), ELITY[e.t][1]]
  return null
}
const radkyPanelu = server => {
  let v = [], q = A.ukol, pr = A.pr
  if (A.boss) { v.push([A.boss.jm.split(',')[0], A.boss.barva], [' ', 'white']); A.boss.popis.forEach(x => v.push([x, 'white'])) }
  else {
    v.push([A.neko ? 'Vlna ' + Math.max(1, A.vlna) : 'Vlna ' + Math.max(1, A.vlna) + ' z ' + A.o.vlny.length, 'yellow'], [' ', 'white'], ['PRAVIDLO: ' + pr.jmeno, 'aqua']); if (pr.jmeno !== 'Čistý boj') pr.popis.forEach(x => v.push([x, 'gray']))
    v.push(['  ', 'white'])
    if (q) v.push(['ÚKOL', 'gold'], [UKOLY_KRATCE[q.t], 'white'], [q.t === 'kruh' ? Math.floor(q.ma) + ' z 25 s' : 'zbývá ' + Math.max(0, Math.ceil(45 - (ted() - q.od) / 1000)) + ' s', 'green'])
    else v.push([A.stav === 'boj' ? 'Poraz všechny nepřátele' : A.stav === 'volba' ? 'Vyber si vylepšení' : 'Připrav se', 'white'])
    let el = (A.elity || []).filter(x => x.e.isAlive()); if (el.length) { v.push(['   ', 'white']); el.forEach(x => { v.push([ELITY[x.t][0], ELITY[x.t][1]], [ELITY_KRATCE[x.t], 'gray']) }) }
  }
  let l = (A.lezi || []).map(x => A.hraci[x.u].jmeno); if (l.length) v.push(['    ', 'white'], ['Zachraň: ' + l.join(', '), 'red'], ['stůj 4 s v modrém kruhu', 'aqua'])
  return v
}
const hudTik = server => {
  try {
    let hr = {}; ucastnici(server).forEach(p => { if (!A.hraci[String(p.uuid)].vzdal) hr[String(p.uuid)] = p })
    if (server.tickCount % 10 === 0) { let r = radkyPanelu(server); for (let u in hr) panel(hr[u], r); server.players.forEach(p => { if (PANEL[String(p.uuid)] && !hr[String(p.uuid)]) panelPryc(p) }) }
    if (server.tickCount % 4 === 0) for (let u in hr) { let z = A.hraci[u], t = coTed(hr[u]); if (t) { hr[u].setStatusMessage(st(t[0], t[1]).bold(true)); if (t[1] === 'red' && z.varov !== t[0]) zvuk(hr[u], 'minecraft:block.note_block.pling'); z.radek = 1 } else if (z.radek) { if (!(A.lezi || []).length) hr[u].setStatusMessage(Text.of('')); z.radek = 0 }; z.varov = t && t[0] }
  } catch (e) { if (ted() - CHYBA_HUD > 600000) { CHYBA_HUD = ted(); console.error('bombovo_mesto: panel arény: ' + e) } }
}

// V zápase se nelétá: jetpack, elytra, létání z obleků i cokoliv jiného. Pozná se to podle toho, že hráč nestojí déle, než trvá skok,
// nebo je moc vysoko; pak ho to stáhne na písek (bez zranění pádem). Věci mu zůstávají, jen tu nefungují.
const VZDUCH_MAX = 30, VZDUCH_VYSKA = 3.6
const nelitat = server => {
  let y = W(AR.stred)[1]
  ucastnici(server, true).forEach(p => {
    if (!jeOW(p.level) || p.isCreative() || p.isSpectator()) return
    let z = A.hraci[String(p.uuid)]
    if (p.isFallFlying()) { p.stopFallFlying(); z.vzduch = VZDUCH_MAX }
    if (p.abilities.flying) { p.abilities.flying = false; p.onUpdateAbilities(); z.vzduch = VZDUCH_MAX }
    if (p.onGround() || p.isInWater() || p.onClimbable() || p.isPassenger() || p.hasEffect('minecraft:levitation')) { z.vzduch = 0; return }
    z.vzduch = (z.vzduch || 0) + 1
    if (z.vzduch <= (z.letRek && ted() - z.letRek < 3000 ? 12 : VZDUCH_MAX) && p.y <= y + VZDUCH_VYSKA) return   // kdo to zkouší dál, tomu už se hodně nedovolí
    if (z.vzduch > 12 && p.y > y + 1.5) { let m = naPisek(p.x, p.z); server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + m[0] + ' ' + y + ' ' + m[1]); z.letRek = ted(); z.vzduch = 0; p.fallDistance = 0 }
    let v = p.getDeltaMovement(); p.setDeltaMovement(new Vektor(v.x() * 0.6, -0.9, v.z() * 0.6)); p.hurtMarked = true; p.fallDistance = 0
    if (z.vzduch > VZDUCH_MAX) z.letRek = ted()
  })
}
const arenaTik = server => {
  if (A && A.stav === 'cekani') { zahrej(server); if (server.tickCount % 20 === 0) pakety() }
  if (A && A.stav !== 'cekani') { nelitat(server); hudTik(server) }
  if (A && A.stav === 'boj' && A.efekty.length && server.tickCount % 2 === 0) efektyTik(server)
  if (A && A.stav === 'nastup') { nastupTik(server); return }
  if (!A || server.tickCount % 10 !== 0) return
  let zbyvaS = Math.max(0, Math.ceil((A.do - ted()) / 1000))
  let jm = ucastnici(server).map(p => p.username)
  server.runCommandSilent('tag @a remove bb_bar'); jm.forEach(j => server.runCommandSilent('tag ' + j + ' add bb_bar'))
  server.runCommandSilent('bossbar set bombovo:arena players @a[tag=bb_bar]')

  if (A.stav === 'cekani') {
    if (!Object.keys(A.hraci).length) { uklid(server); return }
    lista(server, 'Zápas začíná za ' + zbyvaS + ' s', zbyvaS, 20)
    if (zbyvaS === 0) zacni(server)
    return
  }
  if (!ucastnici(server, true).length && !A.padlKdy) { prohra(server, 'Všichni padli'); return }
  // kdo z písku uteče, končí (když ho jen něco odhodí a hned se vrátí, nevadí)
  let s = W(AR.stred)
  ucastnici(server, true).forEach(p => {
    let z = A.hraci[String(p.uuid)], dx = Math.abs(p.x - s[0]), dz = Math.abs(p.z - s[2]), daleko = !jeOW(p.level) || dx > AR.hala + 20 || dz > 38
    if (!daleko && dx <= AR.hala + 6 && dz <= 22 && !(dz > 14.5 && p.y > s[1] + 2.5)) { z.venku = 0; return }
    z.venku = (z.venku || 0) + 1
    if (A.boss && !daleko && z.venku === 3) {   // bossové umí hráče odhodit až na tribunu, za to nikdo nevypadne
      let m = naPisek(p.x, p.z); server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + m[0] + ' ' + s[1] + ' ' + m[1]); p.fallDistance = 0; z.venku = 0; return
    }
    if (daleko || z.venku > 6) { z.hraje = false; z.vzdal = true; z.nabidka = null; sundej(p); p.tell(Text.gray('Opustil/a jsi arénu, zápas pro tebe končí.')) }
    else if (z.venku === 1) p.tell(Text.yellow('Vrať se na písek, jinak pro tebe zápas skončí!'))
  })
  if (A.pr.hraciEfekt) ucastnici(server, true).forEach(p => A.pr.hraciEfekt.forEach(x => server.runCommandSilent('effect give ' + p.username + ' minecraft:' + x + ' 4 0 true')))
  if (A.stav === 'volba') {
    let ceka = ucastnici(server, true).filter(p => A.hraci[String(p.uuid)].nabidka)
    lista(server, 'Vyberte si vylepšení – ' + zbyvaS + ' s', zbyvaS, 15)
    if (zbyvaS === 0) { ceka.forEach(p => vyberVyl(p, Math.floor(Math.random() * A.hraci[String(p.uuid)].nabidka.length), true)); ceka = [] }
    if (!ceka.length) { A.stav = 'pauza'; A.do = ted() + (A.pr.bezOddechu ? 2000 : 4000) }
    return
  }
  if (A.stav === 'pauza') {
    lista(server, (A.vlna ? 'Další vlna za ' : 'Začínáme za ') + zbyvaS + ' s', zbyvaS, 8)
    if (zbyvaS === 0) vlna(server)
    return
  }
  zachranaTik(server)
  let bojuji = ucastnici(server, true)
  server.players.forEach(p => { if (!vArene(String(p.uuid)) && naTribune(p)) p.clearFire() })
  if (A.boss) {
    if (bossTik(server)) vyhraBoss(server); else if (zbyvaS === 0 && !A.padlKdy) prohra(server, 'Došel čas')
    return
  }
  let uk = ukolTik(server); elityTik(server)
  let zije = 0
  A.zivi.forEach(e => {
    if (!e.isAlive()) return
    zije++
    let cil = e.getTarget ? e.getTarget() : null   // nemíří na diváky ani na sebe navzájem (vlci jinak honí kostlivce)
    if (bojuji.length && (!cil || !vArene(String(cil.uuid)))) poslat(e, bojuji[Math.floor(Math.random() * bojuji.length)])
    if (Math.abs(e.x - s[0]) > AR.hala + 2 || Math.abs(e.z - s[2]) > 16 || e.y < s[1] - 3 || e.y > s[1] + 12) e.teleportTo(s[0] + 5, s[1], s[2])
  })
  if (A.pr.krev && zije < A.predtim) bojuji.forEach(p => p.heal(A.pr.krev * (A.predtim - zije)))
  A.predtim = zije
  if (zije === 0 && uk && A.ukol && A.ukol.t === 'prezij') zije = posila(server)
  if (zije > 0 && zije <= 2 && !A.sviti) { A.sviti = true; A.zivi.forEach(e => { if (e.isAlive()) e.setGlowing(true) }) } else if (zije > 2) A.sviti = false
  lista(server, uk ? uk + ' – zbývá ' + zije : A.o.jmeno + ' – vlna ' + A.vlna + (A.neko ? '' : ' / ' + A.o.vlny.length) + ' – zbývá ' + zije, zije, A.celkem)
  if (zije === 0) {
    A.ukol = null; A.lezi = A.lezi || []
    A.hotovo = A.vlna; A.mezi.push(Math.round((ted() - A.start) / 1000))
    if (!A.neko && A.vlna >= A.o.vlny.length) vyhra(server)
    else {
      let bez = A.pr.bezOddechu || A.kl.leceni, kl = A.kod + (A.pocet > 1 ? 'T' : '1'), rk = !A.neko && (nacti(server).rekDen[kl] || nacti(server).rekordy[kl]), ref = rk && rk.mezi && rk.mezi[A.vlna - 1]
      A.stav = 'pauza'; A.do = ted() + (A.pr.bezOddechu ? 2000 : 7000)
      ucastnici(server, true).forEach(p => {
        let leci = bez ? 0 : 8 + 4 * maVyl(String(p.uuid), 'dech')
        if (leci) p.heal(leci)
        p.tell(Text.green('Vlna ' + A.vlna + ' zdolaná! ').append(Text.gray(A.pr.bezOddechu ? 'Pozor, další je tu hned.' : leci ? 'Trochu ses vyléčil/a.' : 'Léčení ti kletba nedovolí.')))
      })
      if (ref) { let ro = A.mezi[A.vlna - 1] - ref; vsem(server, ro === 0 ? Text.gray('  Stejně rychle jako rekord') : ro < 0 ? Text.green('  O ' + -ro + ' s rychleji než rekord') : Text.yellow('  O ' + ro + ' s pomaleji než rekord')) }
      if (A.neko) {
        milnik(server, A.vlna)
        zapisVlnu(server)
        let t = A.staryT
        if (t && t.vlna > A.vlna && t.vlna - A.vlna <= 3) vsem(server, Text.aqua('  Do dnešního rekordu zbývá vln: ' + (t.vlna - A.vlna + 1)))
        if (A.vlna % 2 === 0) { A.stav = 'volba'; A.do = ted() + 15000; nabidni(server) }
      }
      zvukVsem(server, 'minecraft:entity.player.levelup')
    }
  } else if (zbyvaS === 0) prohra(server, 'Došel čas')
}
let CHYBA_VEL = 0
ServerEvents.tick(event => {
  let server = event.server
  if (!D) {
    nacti(server)
    if (D.mesto) {
      let s = W(AR.stred), zbyli = []
      server.players.forEach(p => { if (p.getTags().contains('bb_bar') && jeOW(p.level) && Math.abs(p.x - s[0]) <= 34 && Math.abs(p.z - s[2]) <= 17 && p.y < s[1] + 2.5) zbyli.push(p) })
      uklid(server)
      zbyli.forEach(p => { p.setHealth(p.getMaxHealth()); p.clearFire(); naTribunu(p); p.tell(Text.yellow('Zápas přerušila údržba serveru. O nic jsi nepřišel/nepřišla.')) })
    }
  }   // po /reload: hned zapnout ochranu a uklidit rozehraný zápas
  if (!zivy()) {
    global.bbPrikazy.gen = GEN
    server.players.forEach(p => { PANEL[String(p.uuid)] = []; panelPryc(p) })
    modulyUklid(server)
    if (D.mesto) { uklidStrelnici(server); strTabule(server); vsechnyTabule(server); if (!A) { uklid(server) } if (D.griefPo && ted() - D.griefPo[1] < 900000) server.runCommandSilent('gamerule mobGriefing ' + D.griefPo[0]) }
    server.players.forEach(p => { let h = D.hraci[String(p.uuid)]; if (h && (h.vyhra || h.vsazeno)) { h.ceka += (h.vyhra || 0) + (h.vsazeno || 0); h.vyhra = 0; h.vsazeno = 0 } })
  }
  if (S) try { strelniceTik(server) } catch (e) { console.error('bombovo_mesto: střelnice: ' + e); strelciZde(server).forEach(vratLuk); S = null; uklidStrelnici(server) }
  if (ODLOZENO && (!A || ted() > ODLOZENO.do)) { let q = ODLOZENO; ODLOZENO = null; zapis(server, q.u) }
  poutTik(server)
  ferTik(server)
  modulyTik(server)
  if (server.tickCount % 60 === 0) { doplat(server); server.players.forEach(p => { if (!ferHra(String(p.uuid))) vratLuk(p) }) }
  if (server.tickCount % 200 === 100 && D.mesto && D.postavy2 !== POSTAVY2_VERZE && !D.stavi) postavy2(server)
  if (server.tickCount % 40 === 20 && D.mesto) try { velTik(server); hodinyTik(server) } catch (e) { if (ted() - CHYBA_VEL > 600000) { CHYBA_VEL = ted(); console.error('bombovo_mesto: velké stavby: ' + e) } }
  if (server.tickCount % 1200 === 0 && nacti(server).mesto) { tabule(server); strTabule(server); vsechnyTabule(server) }
  if (server.tickCount % 40 === 0 && cislo(server, 'bb_stav', '#hotovo') === 1) dostaveno(server)
  if (A) try { arenaTik(server) } catch (e) {   // chyba by se jinak opakovala každý tik
    console.error('bombovo_mesto: aréna: ' + e); SPAWNUJI = false
    if (A) { vsem(server, Text.yellow('Zápas se kvůli chybě ukončil. O nic jste nepřišli.')); ucastnici(server, true).forEach(naTribunu); uklid(server) }
  }
})

// ---------- ARÉNA: ELITY, ÚKOLY, ZÁCHRANA, BOSSOVÉ ----------
const Prach = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
const Vek = Java.loadClass('org.joml.Vector3f')
const Pravidla = Java.loadClass('net.minecraft.world.level.GameRules')
const Vektor = Java.loadClass('net.minecraft.world.phys.Vec3')
const Castice = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
const BARVA_P = { cervena: new Prach(new Vek(1, 0.15, 0.1), 1.6), zelena: new Prach(new Vek(0.3, 1, 0.3), 1.6), zlata: new Prach(new Vek(1, 0.8, 0.2), 1.6), modra: new Prach(new Vek(0.3, 0.6, 1), 1.6), fialova: new Prach(new Vek(0.7, 0.3, 1), 1.6), oranz: new Prach(new Vek(1, 0.5, 0.1), 1.6) }
const svet = server => server.getLevel('minecraft:overworld')
const kruhC = (server, op, x, z, r, n) => { let l = svet(server), y = W(AR.stred)[1] + 0.15; n = n || Math.max(10, Math.round(r * 5)); for (let i = 0; i < n; i++) { let a = i / n * 6.2832; l.spawnParticles(op, true, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, 0, 0, 1, 0) } }
const naPisek = (x, z) => { let s = W(AR.stred), dx = (x - s[0]) / 21, dz = (z - s[2]) / 10.5, d = Math.sqrt(dx * dx + dz * dz); return d <= 1 ? [x, z] : [s[0] + (x - s[0]) / d, s[2] + (z - s[2]) / d] }   // bod vždycky uvnitř oválu
const vKruhu = (p, x, z, r) => { let y = W(AR.stred)[1]; return (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) <= r * r && p.y < y + 2.5 && p.y > y - 1.5 }

// Elitní nepřítel: jeden (od tří hráčů dva) z vlny je silnější a něco umí. Pozná se podle záře a jména.
const ELITY = {
  stit: ['Štítonoš', 'aqua', 'Kdo stojí u něj, dostává jen poloviční rány. Zabij ho první nebo ho odlákej.', 'modra', 6],
  buben: ['Bubeník', 'gold', 'Pohání ostatní kolem sebe, jsou rychlejší.', 'oranz', 8],
  lecitel: ['Léčitel', 'green', 'Každé 4 vteřiny léčí všechny okolo.', 'zelena', 8],
  mstitel: ['Mstitel', 'red', 'Dvě vteřiny po smrti bouchne. Uteč od něj!', 'cervena', 4]
}
const pojmenuj = (e, jm, barva) => { e.setCustomName(Text.of(jm).color(barva)); e.setCustomNameVisible(true); e.setGlowing(true) }
const zesil = (e, n) => { e.setMaxHealth(e.getMaxHealth() * n); e.setHealth(e.getMaxHealth()) }
const elity = (server, silni) => {
  let mozni = A.zivi.filter(e => silni.indexOf(String(e.type)) < 0 && String(e.uuid) !== (A.ukol && A.ukol.kapitan)), n = A.pocet >= 3 ? 2 : 1, typy = Object.keys(ELITY)
  A.elity = []
  for (let i = 0; i < n && mozni.length > 2; i++) {
    let e = mozni.splice(Math.floor(Math.random() * mozni.length), 1)[0], t = typy.splice(Math.floor(Math.random() * typy.length), 1)[0], x = ELITY[t]
    zesil(e, 1.5); pojmenuj(e, x[0], x[1]); A.elity.push({ e: e, t: t, uuid: String(e.uuid) })
    if (i === 0) napisZa(server, A.ukol ? 105 : 60, x[0], ELITY_KRATCE[t], x[1], 70)
    ucastnici(server).forEach(p => { let h = zapisHrace(p); if (!h.elity) h.elity = {}; p.tell(st('⚑ ' + x[0], x[1]).append(st(h.elity[t] ? '' : ' – ' + x[2], 'gray'))); h.elity[t] = 1 })
  }
}
const elityTik = server => {
  A.elity = (A.elity || []).filter(q => {
    let x = ELITY[q.t], e = q.e
    if (!e.isAlive()) {
      if (q.t === 'mstitel') A.efekty.push({ typ: 'kruh', x: q.x || e.x, z: q.z || e.z, r: 4, kdy: ted() + 2000, dmg: 8, barva: 'cervena' })
      return false
    }
    q.x = e.x; q.z = e.z; kruhC(server, BARVA_P[x[3]], e.x, e.z, x[4], 18)
    if (q.t === 'buben') A.zivi.forEach(o => { if (o.isAlive() && blizko(o, e, 8)) o.potionEffects.add('minecraft:speed', 30, 0, false, false) })
    if (q.t === 'lecitel' && ted() > (q.leci || 0)) {
      if (q.leci) A.zivi.forEach(o => { if (o.isAlive() && o.health < o.maxHealth && blizko(o, e, 8)) { o.heal(o.maxHealth * 0.1); svet(server).spawnParticles(Castice.HEART, true, o.x, o.y + 1.5, o.z, 0.3, 0.3, 0.3, 2, 0) } })
      q.leci = ted() + 4000
    }
    return true
  })
}
const blizko = (a, b, r) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z) <= r * r

// Vlna s úkolem. Když se nestihne, nic se neděje, vlna se dohraje normálně.
const UKOLY = { kruh: ['Udržte kruh!', 'Někdo z vás musí být celkem 25 s v zeleném kruhu.'], kapitan: ['Zabijte kapitána!', 'Máte 45 s. Když padne, ostatní utečou.'], prezij: ['Přežijte 45 vteřin!', 'Nepřátelé budou pořád přicházet.'] }
const maUkol = v => A.boss ? false : A.neko ? v % 3 === 0 && v % 5 !== 0 : A.kod === 'panos' ? v === 2 : v === 2 || v === (A.kod === 'rytir' ? 3 : 4)
const novyKruh = () => { let s = W(AR.stred), a = Math.random() * 6.2832, d = 0.35 + Math.random() * 0.5, m = naPisek(s[0] + Math.cos(a) * 19 * d, s[2] + Math.sin(a) * 9 * d); return m }
const zadejUkol = (server, silni) => {
  let typy = Object.keys(UKOLY).filter(k => k !== A.minuly), t = typy[Math.floor(Math.random() * typy.length)]
  let k = A.zivi.filter(e => silni.indexOf(String(e.type)) < 0); if (t === 'kapitan' && k.length < 2) t = 'kruh'
  A.minuly = t; A.ukol = { t: t, od: ted(), ma: 0 }
  if (t === 'kruh') { A.ukol.misto = novyKruh(); A.ukol.zmena = ted() + 12000 }
  if (t === 'kapitan') { let e = k[Math.floor(Math.random() * k.length)]; zesil(e, 1.6); pojmenuj(e, 'Kapitán', 'red'); A.ukol.kapitan = String(e.uuid); A.ukol.e = e }
  napisVsem(server, UKOLY[t][0], { kruh: 'Stůjte celkem 25 s ve svítícím kruhu', kapitan: 'Máte 45 s, pak ostatní utečou', prezij: 'Nepřátelé budou pořád přicházet' }[t], 'gold', 80); vsem(server, st('⚑ ' + UKOLY[t][0] + ' ', 'gold').append(st(UKOLY[t][1], 'gray')))
}
// Vrací text do lišty; po splnění zbylé nepřátele odvolá, a tím vlna skončí.
const ukolTik = server => {
  let q = A.ukol; if (!q) return null
  let ub = (ted() - q.od) / 1000, hotovo = false, text = null
  if (q.t === 'kruh') {
    if (ted() > q.zmena) { q.misto = novyKruh(); q.zmena = ted() + 12000; zvukVsem(server, 'minecraft:block.note_block.chime') }
    let uvnitr = ucastnici(server, true).some(p => vKruhu(p, q.misto[0], q.misto[1], 4)); if (uvnitr) q.ma += 0.5
    kruhC(server, BARVA_P[uvnitr ? 'zelena' : 'zlata'], q.misto[0], q.misto[1], 4, 30)
    svet(server).spawnParticles(Castice.END_ROD, true, q.misto[0], W(AR.stred)[1] + 2, q.misto[1], 0.05, 1.5, 0.05, 6, 0)
    text = 'Udržte kruh – ' + Math.floor(q.ma) + ' / 25 s'; hotovo = q.ma >= 25
  } else if (q.t === 'kapitan') {
    hotovo = !q.e.isAlive(); let z = Math.ceil(45 - ub)
    if (!hotovo && z <= 0) { A.ukol = null; napisVsem(server, '', 'Kapitán se udržel, dobojujte vlnu', 'gold', 40); vsem(server, st('Kapitán se udržel. Dobojujte vlnu.', 'yellow')); return null }
    text = 'Kapitán – ' + z + ' s'
  } else { let z = Math.ceil(45 - ub); hotovo = z <= 0; text = 'Přežijte ještě ' + z + ' s' }
  if (!hotovo) return text
  A.ukol = null; A.elity = []
  A.zivi.forEach(e => { if (e.isAlive()) { svet(server).spawnParticles(Castice.POOF, true, e.x, e.y + 1, e.z, 0.3, 0.6, 0.3, 12, 0.02); e.discard() } })
  ucastnici(server, true).forEach(p => p.heal(8)); napisVsem(server, 'Úkol splněn!', 'Zbytek utekl a máte 4 srdíčka navíc', 'green', 40); vsem(server, Text.green('Úkol splněn! ').append(Text.gray('Zbytek utekl a vy máte 4 srdíčka navíc.'))); zvukVsem(server, 'minecraft:ui.toast.challenge_complete')
  return ''
}

// Záchrana: na místě pádu svítí kruh, kdo v něm vydrží 4 s, vrátí padlého do boje. Jednou za zápas.
const vratDoBoje = (server, q, x, z, podil) => {
  let zq = A.hraci[String(q.uuid)]
  zq.hraje = true; zq.padl = 0; zq.venku = 0; zq.nezr = ted() + 3000
  server.runCommandSilent('execute in minecraft:overworld run tp ' + q.username + ' ' + x + ' ' + W(AR.stred)[1] + ' ' + z)
  nasad(q); q.setHealth(q.getMaxHealth() * podil)
}
const zachranaTik = server => {
  A.lezi = (A.lezi || []).filter(q => {
    let p = hrac(server, q.u), z = A.hraci[q.u]
    if (!p || !z || z.hraje || z.vzdal) return false
    let kdo = ucastnici(server, true).filter(x => vKruhu(x, q.x, q.z, 2.2))[0]
    q.ma = kdo ? q.ma + 0.5 : 0
    kruhC(server, BARVA_P[kdo ? 'zelena' : 'modra'], q.x, q.z, 2, 14); svet(server).spawnParticles(Castice.SOUL_FIRE_FLAME, true, q.x, W(AR.stred)[1] + 1.2, q.z, 0.05, 0.8, 0.05, 3, 0)
    if (kdo) kdo.setStatusMessage(st('Zachraňuješ hráče ' + p.username + '  ' + '█'.repeat(Math.round(q.ma * 2)) + '░'.repeat(Math.max(0, 8 - Math.round(q.ma * 2))), 'green'))
    if (q.ma < 4) return true
    if (!p.isAlive() || !naTribune(p) || p.isCreative() || p.isSpectator()) { q.ma = 3.5; return true }
    z.zachranen = true; vratDoBoje(server, p, q.x, q.z, 0.4); zvukVsem(server, 'minecraft:item.totem.use')
    vsem(server, Text.green(kdo.username + ' vrátil/a do boje: ' + p.username + '!')); return false
  })
}
const polozPadleho = (p, x, z) => {
  let u = String(p.uuid); if (A.hraci[u].zachranen || !ucastnici(p.server, true).length) return false
  let m = naPisek(x, z); A.lezi = (A.lezi || []).filter(q => q.u !== u); A.lezi.push({ u: u, x: m[0], z: m[1], ma: 0 })
  ucastnici(p.server, true).forEach(q => { p.server.runCommandSilent('title ' + q.username + ' times 5 50 10'); p.server.runCommandSilent('title ' + q.username + ' subtitle ' + JSON.stringify({ text: 'Stoupni si na 4 s do modrého kruhu', color: 'aqua' })); p.server.runCommandSilent('title ' + q.username + ' title ' + JSON.stringify({ text: p.username + ' padl/a!', color: 'red' })) })
  ucastnici(p.server, true).forEach(q => q.tell(st('☠ ' + p.username + ' padl/a! ', 'red').append(st('Stoupni si do modrého kruhu a za 4 s ho vrátíš.', 'aqua'))))
  return true
}

// Naplánované útoky bossů a Mstitele: nejdřív je vidět, kam to přijde, teprve pak to zraní.
const zran = (server, p, dmg, ef) => {
  let b = A.bossE && A.bossE.isAlive() ? ' by ' + A.bossE.uuid : ''
  server.runCommandSilent('damage ' + p.username + ' ' + dmg + ' minecraft:mob_attack' + b)
  if (ef && vArene(String(p.uuid))) server.runCommandSilent('effect give ' + p.username + ' ' + ef)
}
const efektyTik = server => {
  let l = svet(server), y = W(AR.stred)[1], t = ted(), zbyde = []
  A.efekty.forEach(q => {
    if (q.typ === 'kruh') {
      if (t < q.kdy) { if (server.tickCount % 4 === 0) { kruhC(server, BARVA_P[q.barva], q.x, q.z, q.r); kruhC(server, BARVA_P[q.barva], q.x, q.z, q.r * (1 - Math.max(0, q.kdy - t) / (q.trva || 2000))) } zbyde.push(q); return }
      l.spawnParticles(Castice[q.vybuch || 'EXPLOSION'], true, q.x, y + 0.5, q.z, q.r / 3, 0.3, q.r / 3, q.vybuch ? 40 : 4, 0.05)
      if (!A.zvukT || t - A.zvukT > 150) { A.zvukT = t; server.runCommandSilent('execute in minecraft:overworld run playsound minecraft:' + (q.zvuk || 'entity.generic.explode') + ' hostile @a[distance=..60] ' + q.x + ' ' + y + ' ' + q.z + ' 0.8 1.1') }
      ucastnici(server, true).forEach(p => { if (vKruhu(p, q.x, q.z, q.r + 0.3)) zran(server, p, q.dmg, q.ef) })
    } else if (q.typ === 'vlna') {
      if (t < q.kdy) { if (server.tickCount % 4 === 0) kruhC(server, BARVA_P[q.barva], q.x, q.z, 2.5, 20); zbyde.push(q); return }
      q.r += 0.8; kruhC(server, BARVA_P[q.barva], q.x, q.z, q.r, Math.min(60, Math.round(q.r * 5)))
      ucastnici(server, true).forEach(p => { let u = String(p.uuid), d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z)); if (!q.dostal[u] && Math.abs(d - q.r) < 0.9 && p.y < y + 0.6) { q.dostal[u] = 1; zran(server, p, q.dmg, q.ef) } })
      if (q.r < 24) zbyde.push(q)
    } else {   // výpad v pruhu
      let dx = q.x1 - q.x, dz = q.z1 - q.z, d = Math.max(0.1, Math.sqrt(dx * dx + dz * dz)), nx = -dz / d, nz = dx / d
      if (t < q.kdy) { if (server.tickCount % 4 === 0) for (let i = 0; i <= d; i += 1) [-1.4, 1.4].forEach(o => l.spawnParticles(BARVA_P[q.barva], true, q.x + dx * i / d + nx * o, y + 0.15, q.z + dz * i / d + nz * o, 0, 0, 0, 1, 0)); zbyde.push(q); return }
      for (let i = 0; i <= d; i += 1.5) l.spawnParticles(Castice.CLOUD, true, q.x + dx * i / d, y + 0.8, q.z + dz * i / d, 0.4, 0.3, 0.4, 5, 0.02)
      if (A.bossE && A.bossE.isAlive()) { A.bossE.teleportTo(q.x1, y, q.z1); server.runCommandSilent('execute in minecraft:overworld run playsound minecraft:entity.ravager.attack hostile @a[distance=..60] ' + q.x1 + ' ' + y + ' ' + q.z1 + ' 1 0.7') }
      ucastnici(server, true).forEach(p => { let a = ((p.x - q.x) * dx + (p.z - q.z) * dz) / d, o = Math.abs((p.x - q.x) * nx + (p.z - q.z) * nz); if (a > -1 && a < d + 1.5 && o < 1.8 && p.y < y + 2.5) zran(server, p, q.dmg, q.ef) })
    }
  })
  A.efekty = zbyde
}

// Bossové jen pro arénu. mod = z Bosses'Rise (umí všechno sám), ostatní jsou z příšer z packu a útoky jim řídí tenhle skript.
const HP_HRAC = 0.7   // o kolik víc životů za každého dalšího hráče
const BOSS_DNE = [
  { k: 'skor', jm: 'Skor, sněžný obr', plys: 'Sněžný medvěd Skor', barva: 'aqua', ik: 'minecraft:packed_ice', mod: 'block_factorys_bosses:yeti', hp: 230, popis: ['Skáče a mrazí celé okolí.', 'Pod půlkou životů se rozzuří.'] },
  { k: 'ignar', jm: 'Ignár, ohnivý kat', plys: 'Medvěd kat Ignár', barva: 'gold', ik: 'minecraft:netherite_axe', hp: 260, popis: ['Rázovou vlnu přeskoč.', 'Z vyznačeného pruhu uteč.'],
    co: 'minecraft:wither_skeleton', nbt: 'HandItems:[{id:"minecraft:netherite_axe",count:1},{}],ArmorItems:[{},{},{},{id:"minecraft:golden_helmet",count:1}],attributes:[{id:"minecraft:generic.scale",base:2.2d},{id:"minecraft:generic.attack_damage",base:7d},{id:"minecraft:generic.movement_speed",base:0.27d},{id:"minecraft:generic.knockback_resistance",base:1d},{id:"minecraft:generic.follow_range",base:60d},{id:"minecraft:generic.step_height",base:1.5d}]',
    utoky: ['vlna', 'rada', 'ohen', 'vlna', 'rada', 'rada'] },
  { k: 'helvar', jm: 'Helvar, rytíř podsvětí', plys: 'Medvěd rytíř Helvar', barva: 'light_purple', ik: 'minecraft:netherite_sword', mod: 'block_factorys_bosses:underworld_knight', hp: 140, popis: ['Kryje ho štít. Když se mu po těžké', 'ráně zasekne meč, praštěním mu ho', 'sebereš a pak teprve jde zranit.', 'A první smrtí to nekončí.'] },
  { k: 'arachna', jm: 'Arachna, matka pavouků', plys: 'Osminohá medvědice', barva: 'green', ik: 'minecraft:spider_eye', hp: 230, popis: ['Plive jed tam, kde stojíš.', 'Volá pavoučata.'],
    co: 'minecraft:spider', nbt: 'attributes:[{id:"minecraft:generic.scale",base:3d},{id:"minecraft:generic.attack_damage",base:10d},{id:"minecraft:generic.movement_speed",base:0.36d},{id:"minecraft:generic.knockback_resistance",base:1d},{id:"minecraft:generic.follow_range",base:60d}]',
    utoky: ['jed', 'mladata', 'rada', 'jed', 'jed', 'rada'] },
  { k: 'morvan', jm: 'Morvan, pán bouří', plys: 'Bouřný mág Morvan', barva: 'blue', ik: 'minecraft:lightning_rod', hp: 210, popis: ['Hází blesky a přemisťuje se.', 'Když má štít, zabijte jeho sluhy.'],
    co: 'minecraft:stray', nbt: 'HandItems:[{id:"minecraft:bow",count:1},{}],ArmorItems:[{},{id:"minecraft:leather_leggings",count:1,components:{"minecraft:dyed_color":{rgb:2371195}}},{id:"minecraft:leather_chestplate",count:1,components:{"minecraft:dyed_color":{rgb:2371195}}},{id:"minecraft:leather_helmet",count:1,components:{"minecraft:dyed_color":{rgb:2371195},"minecraft:enchantment_glint_override":true}}],attributes:[{id:"minecraft:generic.scale",base:2d},{id:"minecraft:generic.knockback_resistance",base:1d},{id:"minecraft:generic.follow_range",base:60d}]',
    utoky: ['blesk', 'skok', 'blesk', 'sluhove', 'blesk', 'vlna'] }
]
const bossDne = () => BOSS_DNE[(cisloDne() + (D.posun || 0)) % BOSS_DNE.length]
const POZUSTATKY = ['ice_spike', 'ice_spike_cluster', 'ice_spike_pr', 'glacial_shove', 'knight_mark', 'rift', 'rift_projectile', 'big_rift_projectile', 'soul_shockwave', 'sword_wave', 'soul_skeleton', 'soul_knight_wither_skeleton', 'yeti', 'underworld_knight'].map(x => 'block_factorys_bosses:' + x)
const uklidBosse = server => {
  let s = W(AR.stred)
  svet(server).getEntitiesWithin(arenaBox()).forEach(e => { if (POZUSTATKY.indexOf(String(e.type)) >= 0 && Math.abs(e.x - s[0]) < 60 && Math.abs(e.z - s[2]) < 45) e.discard() })
  if (D.grief !== undefined) { server.runCommandSilent('gamerule mobGriefing ' + D.grief); D.griefPo = [D.grief, ted()]; delete D.grief; uloz(server) }
}
const summonB = (co, x, z, nbt) => 'execute in minecraft:overworld run summon ' + co + ' ' + x + ' ' + W(AR.stred)[1] + ' ' + z + ' {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,CanPickUpLoot:0b,DeathLootTable:"minecraft:empty",ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f],active_effects:[{id:"minecraft:fire_resistance",duration:-1,show_particles:0b}]' + (nbt ? ',' + nbt : '') + '}'
const seber = server => { let v = []; svet(server).getEntitiesWithin(arenaBox()).forEach(e => { if (!e.getTags().contains('bb_novy')) return; e.removeTag('bb_novy'); e.skipDropExperience(); A.mobove[String(e.uuid)] = true; A.zivi.push(e); v.push(e) }); return v }
const zacniBosse = server => {
  let b = A.boss, s = W(AR.stred), hp = Math.round(b.hp * (1 + HP_HRAC * (A.pocet - 1)))
  A.vlna = 1; A.mobove = {}; A.zivi = []; SPAWNUJI = true
  if (b.mod) {
    if (D.grief === undefined) { D.grief = String(server.gameRules.getBoolean(Pravidla.RULE_MOBGRIEFING)); uloz(server) }
    server.runCommandSilent('bossbar set bombovo:arena visible false')   // tihle bossové mají vlastní lištu
    server.runCommandSilent('gamerule mobGriefing false')   // jinak by si prosekal cestu tribunou; po zápase se vrátí
    server.runCommandSilent('execute in minecraft:overworld positioned ' + (s[0] + 14.5) + ' ' + s[1] + ' ' + (s[2] + 0.5) + ' summon ' + b.mod + ' run data merge entity @s {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,Rotation:[90f,0f]' + (b.k === 'helvar' ? ',HomeFacing:"west"' : '') + '}')
  } else server.runCommandSilent(summonB(b.co, s[0] + 12.5, s[2] + 0.5, b.nbt + ',CustomName:' + js({ text: b.jm, color: b.barva })))
  let e = seber(server)[0]; SPAWNUJI = false
  if (!e) { prohra(server, 'Boss nedorazil'); return }
  e.setMaxHealth(hp); e.setHealth(hp); A.bossE = e; A.bossU = String(e.uuid); A.bossHp = hp; A.celkem = 1
  A.stav = 'boj'; A.do = ted() + 10 * 60000; A.sila = 1; A.utok = 0; A.dalsi = ted() + 4000
  let h = ucastnici(server, true); if (h.length) poslat(e, h[0])
  titul(server, b.jm.split(',')[0], b.jm.split(', ')[1]); zvukVsem(server, 'minecraft:entity.ender_dragon.growl')
  vsem(server, st('⚔ ' + b.jm + '. ', b.barva).append(st(b.popis.join(' '), 'gray')))
}
const bossUtok = (server, druh, zur) => {
  let e = A.bossE, h = ucastnici(server, true), t = ted(), s = W(AR.stred); if (!h.length) return
  let kruhy = (r, za, dmg, ef, barva, vybuch, zv) => h.forEach(p => { let m = naPisek(p.x, p.z); A.efekty.push({ typ: 'kruh', x: m[0], z: m[1], r: r, kdy: t + za, trva: za, dmg: dmg, ef: ef, barva: barva, vybuch: vybuch, zvuk: zv }) })
  if (druh === 'jed') kruhy(3, 1400, 9, 'minecraft:poison 5 1', 'zelena', 'ITEM_SLIME', 'entity.llama.spit')
  else if (druh === 'ohen') { kruhy(2.6, 1300, 11, null, 'oranz', 'LAVA', 'entity.blaze.shoot'); if (zur) server.scheduleInTicks(14, () => { if (zivy() && A && A.bossE === e) { h = ucastnici(server, true); t = ted(); kruhy(2.6, 1300, 11, null, 'oranz', 'LAVA', 'entity.blaze.shoot') } }) }
  else if (druh === 'blesk') for (let i = 0; i < (zur ? 3 : 2); i++) server.scheduleInTicks(i * 13 + 1, () => { if (zivy() && A && A.bossE === e) { h = ucastnici(server, true); t = ted(); kruhy(2.4, 1200, 10, null, 'modra', 'ELECTRIC_SPARK', 'entity.lightning_bolt.impact') } })
  else if (druh === 'vlna') A.efekty.push({ typ: 'vlna', x: e.x, z: e.z, r: 1.5, kdy: t + 1000, dmg: 12, barva: A.boss.k === 'morvan' ? 'modra' : 'cervena', dostal: {} })
  else if (druh === 'rada') {
    let p = h[Math.floor(Math.random() * h.length)], dx = p.x - e.x, dz = p.z - e.z, d = Math.max(1, Math.sqrt(dx * dx + dz * dz)), m = naPisek(e.x + dx / d * (d + 4), e.z + dz / d * (d + 4))
    A.efekty.push({ typ: 'rada', x: e.x, z: e.z, x1: m[0], z1: m[1], kdy: t + (zur ? 1000 : 1300), dmg: 15, barva: A.boss.k === 'arachna' ? 'zelena' : 'cervena' })
  } else if (druh === 'skok') {
    let m = novyKruh(), y = s[1]; svet(server).spawnParticles(Castice.REVERSE_PORTAL, true, e.x, e.y + 2, e.z, 0.6, 1.4, 0.6, 80, 0.1); e.teleportTo(m[0], y, m[1])
    server.runCommandSilent('execute in minecraft:overworld run playsound minecraft:entity.enderman.teleport hostile @a[distance=..60] ' + m[0] + ' ' + y + ' ' + m[1] + ' 1 0.6')
    A.efekty.push({ typ: 'vlna', x: m[0], z: m[1], r: 1.5, kdy: t + 900, dmg: 10, barva: 'modra', dostal: {} })
  } else if (druh === 'mladata' || druh === 'sluhove') {
    let maj = A.zivi.filter(x => x !== e && x.isAlive()).length, n = Math.min(8 - maj, (druh === 'mladata' ? 2 : 1) + A.pocet); if (n <= 0) return
    SPAWNUJI = true
    for (let i = 0; i < n; i++) { let a = i / n * 6.2832, m = naPisek(e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4); server.runCommandSilent(druh === 'mladata' ? summonB('minecraft:cave_spider', m[0], m[1], 'Health:10f') : summonB('minecraft:zombie', m[0], m[1], 'Health:16f,CustomName:\'{"text":"Sluha bouře","color":"blue"}\',CustomNameVisible:1b,Glowing:1b,ArmorItems:[{},{},{},{id:"minecraft:chainmail_helmet",count:1}]')) }
    let v = seber(server); SPAWNUJI = false; v.forEach(x => poslat(x, h[Math.floor(Math.random() * h.length)]))
    if (druh === 'sluhove') { A.stit = v; napisVsem(server, '', 'Morvan má štít! Zabijte jeho sluhy', 'gold', 40); vsem(server, st('Morvan má štít! Zabijte jeho sluhy.', 'aqua')) }
  }
}
// Každých 10 tiků místo obyčejné vlny. Vrací true, když boss padl.
const bossTik = server => {
  let e = A.bossE, b = A.boss, s = W(AR.stred), hp = Math.max(0, e.health)
  // Skor neumírá obyčejně (zůstane mu 0,1 života a zkamení v led), Helvar jednou jen předstírá smrt a vstane.
  let zije = !A.bossMrtvy && !e.isRemoved() && (b.k === 'helvar' || (b.k === 'skor' ? hp > 0.2 : e.isAlive()))
  if (!zije) {
    if (!A.padlKdy) { A.padlKdy = ted(); A.efekty = []; A.zivi.forEach(x => { if (x !== e && x.isAlive()) x.discard() }) }
    lista(server, 'Poraženo: ' + b.jm, 0, A.bossHp)
    return ted() - A.padlKdy > (b.mod ? 8000 : 1000)   // bossové z modu mají závěrečnou scénu, ať se nepřeruší
  }
  if (b.k === 'helvar' && hp <= 0.2) {   // předstírá smrt a vstane, až když je někdo do 20 bloků
    if (!A.lehl) { A.lehl = ted(); napisVsem(server, 'Ještě není po něm!', 'Běžte k němu, teprve pak vstane', 'light_purple', 60); vsem(server, st('Helvar leží, ale není mrtvý. Vstane, jakmile se k němu přiblížíte!', 'light_purple')) }
    let h0 = ucastnici(server, true)[0]
    if (h0 && ted() - A.lehl > 12000 && !A.priveden && !ucastnici(server, true).some(p => blizko(p, e, 18))) { A.priveden = true; let m = naPisek(h0.x + 8, h0.z); e.teleportTo(m[0], s[1], m[1]) }
  }
  let zur = hp < A.bossHp / 2
  if (!b.mod) {
    if (A.stit) { A.stit = A.stit.filter(x => x.isAlive()); kruhC(server, BARVA_P.modra, e.x, e.z, 1.8, 14); if (!A.stit.length) { A.stit = null; napisVsem(server, '', 'Štít je pryč, do něj!', 'gold', 30); vsem(server, Text.green('Štít je pryč, do něj!')) } }
    if (zur && !A.zuri) { A.zuri = true; napisVsem(server, '', b.jm.split(',')[0] + ' zuří! Útočí rychleji', 'red', 40); vsem(server, st(b.jm.split(',')[0] + ' zuří!', 'red')); zvukVsem(server, 'minecraft:entity.ravager.roar') }
    if (ted() > A.dalsi) { bossUtok(server, b.utoky[A.utok++ % b.utoky.length], zur); A.dalsi = ted() + (zur ? 3600 : 5000) }
    if (Math.abs(e.x - s[0]) > AR.hala + 1 || Math.abs(e.z - s[2]) > 15 || e.y < s[1] - 3 || e.y > s[1] + 6) e.teleportTo(s[0] + 5, s[1], s[2])
  } else if (Math.abs(e.x - s[0]) > AR.hala + 8 || Math.abs(e.z - s[2]) > 22 || e.y < s[1] - 6 || e.y > s[1] + 25) e.teleportTo(s[0] + 5, s[1], s[2])
  A.zivi.forEach(x => { if (x !== e && x.isAlive() && (Math.abs(x.x - s[0]) > AR.hala + 2 || Math.abs(x.z - s[2]) > 16 || x.y < s[1] - 3)) x.teleportTo(s[0] + 5, s[1], s[2]) })
  let h = ucastnici(server, true); A.zivi.forEach(x => { if (!x.isAlive() || b.mod) return; let c = x.getTarget ? x.getTarget() : null; if (h.length && (!c || !vArene(String(c.uuid)))) poslat(x, h[Math.floor(Math.random() * h.length)]) })
  lista(server, b.jm + (A.stit ? ' – štít!' : ''), Math.ceil(hp), A.bossHp)
  return false
}
const ODMENA_BOSS = 6
const vyhraBoss = server => {
  let d = nacti(server), b = A.boss, sek = Math.round((ted() - A.start) / 1000), k = b.k + (A.pocet > 1 ? 'T' : '1'), jm = kdoBojoval(), dnes = b.k === bossDne().k
  if (!d.bossR) d.bossR = {}
  titul(server, 'Vítězství!', b.jm.split(',')[0] + ', čas ' + cas(sek)); zvukVsem(server, 'minecraft:ui.toast.challenge_complete'); ohnostroj(server)
  server.tell(zlata('✦ Boss poražen: ' + b.jm + '. ').append(Text.white(jm + ', čas ' + cas(sek))))
  let q = d.bossR[k]; if (!q || sek < q.cas) { d.bossR[k] = { cas: sek, kdo: jm }; server.tell(zlata('Nový rekord' + (A.pocet > 1 ? ' skupiny' : ' jednotlivce') + ' v tomhle souboji!')) }
  for (let u in A.hraci) {
    let z = A.hraci[u], h = d.hraci[u], p = hrac(server, u); if (z.vzdal || z.odpojen || !h) continue
    if (!h.bossi) h.bossi = {}; if (!h.plys) h.plys = {}
    let n = dnes ? Math.max(0, Math.min(ODMENA_BOSS, fond(h))) : 0
    if (n) { zFondu(h, n); if (zaplat(h, p, n)) p.tell(zlata('Odměna: ' + grosu(n) + '. ').append(Text.gray('Ve fondu ti zbývá ' + grosu(fond(h)) + '.'))) }
    h.bossi[b.k] = (h.bossi[b.k] || 0) + 1
    if (!h.plys['a_' + b.k]) { h.plys['a_' + b.k] = 1; dejVeci(h, p, 'bombovo:plys_a_' + b.k, zlata('Do sbírky: ' + b.plys + '! ').append(Text.gray('Krejčí ti ho ušije i na záda.'))) }
    if (p && z.hraje && p.isAlive()) { p.setHealth(p.getMaxHealth()); naTribunu(p) }
  }
  ulozHned(server); uklid(server); tabule(server)
}
const ohnostroj = server => { for (let i = 0; i < 6; i++) { let w = W([-20 + i * 8, 7, i % 2 ? 130 : 148]); server.runCommandSilent('execute in minecraft:overworld positioned ' + w.join(' ') + ' run summon minecraft:firework_rocket ~ ~ ~ {LifeTime:' + (20 + i * 4) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1b,explosions:[{shape:"large_ball",colors:[I;15790080,16711680],has_trail:1b}]}}}}') } }
const oknoBoss = p => {
  let d = nacti(p.server), h = zapisHrace(p), dnes = bossDne(), od = BOSS_DNE.indexOf(dnes); if (!h.bossi) h.bossi = {}; if (!d.bossR) d.bossR = {}
  otevri(p, Text.of('Boss dne'), 3, g => {
    ram(g, 3)
    BOSS_DNE.forEach((x, i) => {
      let b = BOSS_DNE[(od + i) % BOSS_DNE.length], je = i === 0, smi_ = je || h.bossi[b.k], r1 = d.bossR[b.k + '1'], rT = d.bossR[b.k + 'T']
      let pop = b.popis.slice(); if (r1) pop.push(st('Rekord sám: ' + cas(r1.cas) + ' – ' + r1.kdo, 'dark_aqua')); if (rT) pop.push(st('Rekord spolu: ' + cas(rT.cas) + ' – ' + rT.kdo, 'dark_aqua'))
      pop.push(st(je ? 'Dnes za ' + grosu(ODMENA_BOSS) + ' z fondu' : smi_ ? 'Znovu jen pro slávu' : i === 1 ? 'Přijde zítra' : 'Přijde za ' + i + ' dny', je ? 'yellow' : 'gray')); if (!(h.plys || {})['a_' + b.k]) pop.push(st('Poprvé za něj dostaneš plyšáka', 'light_purple'))
      if (smi_) pop.push(st('Klikni a začni!', 'green'))
      tlac(g, i * 2, 1, vec(smi_ ? b.ik : 'minecraft:gray_dye', b.jm, je ? b.barva : 'gray', pop), () => { if (!smi_) return; p.closeMenu(); prihlas(p, 'boss', b) })
    })
    tlac(g, 4, 0, vec('minecraft:clock', 'Každý den jiný boss', 'aqua', ['Koho jednou porazíš,', 'toho si můžeš dát kdykoliv znovu.']))
    tlac(g, 4, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoArena(p)); zavri(g, 8, 2, p)
  })
}
// Štítonoš kryje okolí, Morvanův štít kryje jeho.
EntityEvents.beforeHurt(event => {
  if (!A || A.stav !== 'boj' || event.entity.isPlayer() || !event.entity.getTags().contains(TAG_MOB)) return
  let e = event.entity
  if (A.stit && A.bossU === String(e.uuid)) { event.damage = 0; return }
  if ((A.elity || []).some(q => q.t === 'stit' && q.e.isAlive() && q.uuid !== String(e.uuid) && blizko(e, q.e, 6))) event.damage = event.damage * 0.5
})
EntityEvents.death(event => { if (A && A.bossU && !event.entity.isPlayer() && String(event.entity.uuid) === A.bossU) A.bossMrtvy = true })

// ---------- MODULY A SPOLEČNÉ PRO HRY ----------
// Kasino, hřiště a velké stavby si sem samy zapisují okna, práci v tiku a úklid; jádro o nich nemusí nic vědět.
const MODULY = { okna: {}, tik: [], uklid: [], odchod: [], prichod: [], udery: [], bloky: [], smrt: [], kde: [], mista: [], prikazy: {} }
let CHYBA_MOD = 0
const modulyUklid = server => MODULY.uklid.forEach(f => { try { f(server) } catch (e) { console.error('bombovo_mesto: úklid modulu: ' + e) } })
const modulySpust = (co, a, b) => MODULY[co].forEach(f => { try { f(a, b) } catch (e) { console.error('bombovo_mesto: modul (' + co + '): ' + e) } })
const modulyTik = server => {
  for (let i = 0; i < MODULY.tik.length; i++) try { MODULY.tik[i](server) } catch (e) {   // po chybě se rozehrané hry uklidí, jinak by se opakovala každý tik
    if (ted() - CHYBA_MOD > 5000) { CHYBA_MOD = ted(); console.error('bombovo_mesto: modul: ' + e); modulyUklid(server) }
  }
}
// Kdo je v jaké hře. Hráč smí být jen v jedné (aréna a střelnice se počítají taky).
const IN_HRA = {}
const zaberHrace = (p, klic) => { IN_HRA[String(p.uuid)] = klic }
const pustHrace = u => { delete IN_HRA[u] }
const maMekJet = Platform.isLoaded('mekanism') ? Java.loadClass('mekanism.common.item.interfaces.IJetpackItem') : null
const maJetpack = p => {
  let id = String(p.getItemBySlot('chest').id)
  if (id.indexOf('jetpack') >= 0 || id === 'ad_astra:jet_suit') return true
  try { return maMekJet !== null && !maMekJet.getActiveJetpack(p).isEmpty() } catch (e) { return false }
}
// Kdo může začít hru na skóre. Výhody z výbavy, jídla a lektvarů neřeší: ty na dobu hry srovná ferTik níž.
const strazStart = p => {
  let u = String(p.uuid)
  if (p.isCreative() || p.isSpectator()) return 'Hraje se jen v survivalu.'
  if (A && A.hraci[u] && !A.hraci[u].vzdal) return 'Jsi přihlášený/á v aréně.'
  if (S && S.hraci[u]) return 'Nejdřív dostřílej na střelnici.'
  if (IN_HRA[u]) return 'Už hraješ jinou hru.'
  if (p.isPassenger()) return 'Nejdřív vystup.'
  return null
}
// Volá se každý tik; z je záznam hráče ve hře (ukládá si do něj minulou polohu). Hra po vlastním přesunu hráče zavolá strazPresun(z).
const strazPresun = z => { z.sx = undefined }
const strazTik = (p, z, o) => {
  o = o || {}
  if (p.isFallFlying() || p.abilities.flying) return 'Tady se nelétá.'
  if (!o.vozidlo && p.isPassenger()) return 'Nasedl/a jsi, hra pro tebe končí.'
  let sx = z.sx, sy = z.sy, sz = z.sz, max = o.skok || 3; z.sx = p.x; z.sy = p.y; z.sz = p.z
  if (sx === undefined) { z.spo = p.server.tickCount; return null }
  if (p.server.tickCount - (z.spo || 0) < 10) return null   // po přesunu chvíli tolerance
  if (Math.abs(p.x - sx) > max || Math.abs(p.z - sz) > max || p.y - sy > max) return 'Teleportovat se tu nedá.'
  return null
}
// Výsledky her: denní a věčný rekord, tabule u hry, groš za první dohrání každého druhu (nejvýš tři denně).
const HRY_INFO = {}
const HRY_GROSU = 3
const hryDen = d => { let t = cisloDne(); if (!d.hry) d.hry = { den: t, dnes: {}, max: {} }; if (!d.hry.vse) hryPrevod(d); if (d.hry.den !== t) { d.hry.den = t; d.hry.dnes = {} } return d.hry }
// Nejlepší výsledek každého hráče všech dob: d.hry.vse[hra][hráč] = { jm, b }. Poprvé se naplní z toho, co se pamatovalo dřív.
const uuidPodleJmena = (d, jm) => { for (let u in d.hraci) if (d.hraci[u] && d.hraci[u].jmeno === jm) return u; return 'jm:' + jm }
const hryPrevod = d => {
  let v = d.hry.vse = {}
  for (let k in d.hry.dnes) { v[k] = {}; for (let u in d.hry.dnes[k]) v[k][u] = { jm: d.hry.dnes[k][u].jm, b: d.hry.dnes[k][u].b } }
  for (let k in d.hry.max) { let m = d.hry.max[k]; if (!v[k]) v[k] = {}; v[k][uuidPodleJmena(d, m.jm)] = { jm: m.jm, b: m.b } }
}
const poradi = (R, mensi, n) => Object.keys(R || {}).map(u => R[u]).sort((a, b) => mensi ? a.b - b.b : b.b - a.b).slice(0, n)
const hryLepsi = (a, b, mensi) => b === undefined || (mensi ? a < b : a > b)
const hraBody = (klic, b) => { let i = HRY_INFO[klic] || {}; return i.mensi ? (b >= 60 ? Math.floor(b / 60) + ':' + ('0' + (b % 60).toFixed(2)).slice(-5) : b.toFixed(2) + ' s') : b + (i.jed || ' b.') }
const hraMensi = klic => (HRY_INFO[klic] || {}).mensi
const hraSerad = klic => poradi(hryDen(D).dnes[klic], hraMensi(klic), 4)
const hraPoradi = (klic, kolik) => {
  let v = poradi(hryDen(D).vse[klic], hraMensi(klic), kolik || 6), t = hraSerad(klic)
  return (v.length ? v.map((q, i) => st((i + 1) + '. ' + q.jm + ': ' + hraBody(klic, q.b), i ? 'white' : 'gold')) : [st('Rekord čeká na tebe', 'gold')]).concat([st(t.length ? 'Dnes: ' + t.map(q => q.jm + ' ' + hraBody(klic, q.b)).slice(0, 3).join(', ') : 'Dnes zatím nikdo', 'aqua')])
}
// Pokyn nad lištu (odmítnutí, rada) a výsledek přes obrazovku. Do chatu patří jen to, co je pro všechny.
const pokyn = (p, t, barva) => { p.setStatusMessage(typeof t === 'string' ? st(t, barva || 'yellow') : t) }
const naObraz = (p, titul, pod, barva) => {
  let s = p.server, j = p.username
  s.runCommandSilent('title ' + j + ' times 5 50 10')
  s.runCommandSilent('title ' + j + ' subtitle ' + JSON.stringify({ text: pod || '', color: 'white' }))
  s.runCommandSilent('title ' + j + ' title ' + JSON.stringify({ text: titul || '', color: barva || 'gold', bold: true }))
}
// Tabule ukazuje jen výsledky, název hry je na ceduli vedle. Prázdná nemá ani pozadí.
const tabText = (server, kde, t) => vOW(server, 'data merge entity @e[type=minecraft:text_display,' + kde + ',limit=1] {background:' + (t.length ? -1342177280 : 0) + ',text:' + js(t.length ? t : '') + '}')
let HRA_STRIDA = 1
const hraTabule = (server, klic) => {
  if (!D || !D.mesto) return
  let I = HRY_INFO[klic] || {}, kde = klic, t = []; if (I.zakl) klic = kde = I.zakl
  let O = (HRY_INFO[kde] || {}).obt
  if (O) {   // víc obtížností: ukazuje se ta, která je zrovna na řadě a někdo v ní má výsledek
    let ma = O.filter(o => Object.keys(hryDen(D).vse[kde + o[0]] || {}).length > 0); if (!ma.length) { tabText(server, 'tag=bb_tab_' + kde, []); return }
    let o = ma[HRA_STRIDA % ma.length]; klic = kde + o[0]; t.push({ text: o[1] + '\n', color: o[2], bold: true })
  }
  let v = poradi(hryDen(D).vse[klic], hraMensi(klic), 3), m = hraSerad(klic)[0]
  v.forEach((q, n) => t.push({ bold: false, text: (n ? '\n' : '') + (n + 1) + '. ' + q.jm + '  ' + hraBody(klic, q.b), color: 'white' }))
  if (m) t.push({ text: '\nDnes: ' + m.jm + '  ' + hraBody(klic, m.b), color: 'aqua', bold: false })
  tabText(server, 'tag=bb_tab_' + kde, t)
}
const hraVysledek = (p, klic, body, o) => {
  if (o) { let i = HRY_INFO[klic] || (HRY_INFO[klic] = {}); if (o.jm) i.jm = o.jm; if (o.mensi !== undefined) i.mensi = o.mensi; if (o.jed) i.jed = o.jed }
  let d = nacti(p.server), y = hryDen(d), i = HRY_INFO[klic] || {}, u = String(p.uuid), h = zapisHrace(p)
  if (!body || body <= 0) return
  let R = y.dnes[klic] || (y.dnes[klic] = {}), nej = undefined; for (let k in R) if (hryLepsi(R[k].b, nej, i.mensi)) nej = R[k].b
  if (!R[u] || hryLepsi(body, R[u].b, i.mensi)) R[u] = { jm: String(p.username), b: body }
  let V = y.vse[klic] || (y.vse[klic] = {}), muj = V[u]; delete V['jm:' + p.username]
  if (!muj || hryLepsi(body, muj.b, i.mensi)) { V[u] = { jm: String(p.username), b: body }; if (muj) p.server.scheduleInTicks(60, () => { if (zivy()) pokyn(p, zlata('Tvůj nejlepší výsledek: ' + hraBody(klic, body))) }) }
  if (!y.max[klic] || hryLepsi(body, y.max[klic].b, i.mensi)) { y.max[klic] = { jm: String(p.username), b: body }; p.server.tell(zlata('✦ ' + p.username + ' má nový rekord! ' + (i.jm || klic) + ': ' + hraBody(klic, body))) }
  else if (hryLepsi(body, nej, i.mensi)) p.server.tell(zlata('✦ ' + p.username + ' dnes vede. ' + (i.jm || klic) + ': ' + hraBody(klic, body)))
  if (!h.hryD || h.hryD.den !== y.den) h.hryD = { den: y.den, k: [] }
  let zk_ = i.zakl || klic; if (h.hryD.k.indexOf(zk_) < 0 && h.hryD.k.length < HRY_GROSU) { h.hryD.k.push(zk_); zaplat(h, p, 1); let zb = HRY_GROSU - h.hryD.k.length; p.server.scheduleInTicks(4, () => { if (zivy()) pokyn(p, zlata('Za dnešní první hru máš groš. ').append(Text.gray(zb ? 'Dnes ještě ' + zb + '× v jiných hrách.' : 'Víc už dnes ne.'))) }) }
  ulozHned(p.server, p); hraTabule(p.server, klic)
}
const vsechnyTabule = server => { for (let k in HRY_INFO) if (!HRY_INFO[k].zakl || HRY_INFO[k].zakl === k) hraTabule(server, k) }
// Ve hře se nepoužívají vlastní věci (perla, trojzubec, hák, lektvar…), jen ty půjčené. Jíst se smí, bonusy z jídla se srovnají.
ItemEvents.rightClicked(event => {
  let p = event.player, i = event.item; if (!p || i.isEmpty() || !ferHra(String(p.uuid))) return
  let F = FER[String(p.uuid)], hned = F && F.blok && ted() - F.blok < 250   // tentýž klik už obsloužil herní blok
  if (ferListek(i)) { if (!hned && String(event.hand) === 'MAIN_HAND') ferOdejdi(p); event.cancel() }
  if (jeNase(i)) return
  let id = String(i.id); if (id !== 'minecraft:chorus_fruit' && i.has('minecraft:food')) return
  if (!hned) p.setStatusMessage(Text.red('Ve hře tohle nefunguje.')); event.cancel()
})
// Úder do herní věci (krtek, terč…): vanilla útok na interaction jen zapíše, my ho hned zpracujeme.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', event => {
  let e = event.getTarget(), p = event.getEntity()
  if (!e || !p || !e.getTags().contains('bb_uder') || !p.server) return
  for (let i = 0; i < MODULY.udery.length; i++) try { if (MODULY.udery[i](p, e)) break } catch (x) { console.error('bombovo_mesto: úder: ' + x) }
  event.setCanceled(true)
})
BlockEvents.rightClicked(event => {
  let p = event.player, b = event.block
  if (!p || !D || !D.mesto || !MODULY.bloky.length || String(event.hand) !== 'MAIN_HAND' || !jeOW(event.level) || !vMeste(b.x, b.y, b.z)) return
  let m = D.mesto, ano = false
  for (let i = 0; i < MODULY.bloky.length && !ano; i++) try { ano = MODULY.bloky[i](p, b.x - m[0], b.y - m[1] + 1, b.z - m[2]) === true } catch (x) { console.error('bombovo_mesto: blok: ' + x) }
  if (ano) { let F = FER[String(p.uuid)]; if (F) F.blok = ted(); event.cancel() }
})
EntityEvents.death('minecraft:player', event => { modulySpust('smrt', event.entity) })
// ---------- STEJNÉ PODMÍNKY PRO VŠECHNY ----------
// Kdo hraje hru na skóre, hraje s holýma rukama: bonusy z jídla, lektvarů, výbavy i doplňků se na tu dobu srovnají a po hře se vrátí.
// 1) Atributy (rychlost, skok, krok, dosah…) dorovná jeden dočasný modifikátor na základní hodnotu. Do souboru hráče se neukládá, po pádu serveru nic nezbyde.
// 2) Účinky, které atributem dorovnat nejde, se pozastaví a po hře vrátí se zbylým časem.
// 3) Elytra, jetpack a zbroj se zvláštními schopnostmi se odloží. Odložené věci i účinky leží v souboru hráče (bb_fer) vedle jeho inventáře,
//    takže se uloží vždycky společně: věc se nemůže ztratit ani zdvojit, ani když server spadne uprostřed hry.
const FER_VETA = () => [st('Bonusy z jídla, lektvarů', 'dark_gray'), st('a výbavy se na hru vypnou.', 'dark_gray')]
// Jak se odchází: hra -> co udělat. Ve hře je v posledním políčku lišty lístek „Odejít ze hry“, dvojí kliknutí hráče ze hry pustí (všude stejně).
const HRY_ODCHOD = {
  strelnice: p => { delete S.hraci[String(p.uuid)]; vratLuk(p); pokyn(p, 'Tak zase příště.') }
}
const ferListek = i => !i.isEmpty() && String(i.get('minecraft:custom_data') || '').indexOf('bb_odchod') >= 0
const ferDejListek = (p, F) => {
  let v = p.inventory, i = v.getItem(8); if (ferListek(i)) return
  if (!(F.rekl & 4)) { F.rekl |= 4; p.tell(st('Odejít můžeš kdykoliv: v posledním políčku lišty máš lístek, klikni s ním dvakrát.' + (i.isEmpty() || jeNase(i) ? '' : ' Co tam bylo, ti po hře vrátím.'), 'gray')) }
  for (let n = 0; n < v.getContainerSize(); n++) if (ferListek(v.getItem(n))) return   // přendal si ho jinam
  if (ferListek(p.containerMenu.getCarried())) return
  if (!i.isEmpty()) {
    let kam = -1; for (let n = 0; n < 36 && kam < 0; n++) if (n !== 8 && v.getItem(n).isEmpty()) kam = n
    if (jeNase(i)) { if (kam < 0) return; v.setItem(kam, i.copy()) }   // půjčený luk nebo prut
    else { let o = F.odlozil; ferOdloz(p, 'inv', i, F); F.odlozil = o }
  }
  if (v.selected === 8) { v.selected = 0; p.connection.send(new FerRuka(0)) }   // ať ho hráč hned nedrží v ruce
  v.setItem(8, Item.of('minecraft:red_dye[minecraft:custom_data={bb_odchod:1b},minecraft:max_stack_size=1,minecraft:item_name=\'{"text":"Odejít ze hry (klikni dvakrát)","color":"red"}\']'))
}
const ferVemListek = p => {
  let v = p.inventory; for (let n = 0; n < v.getContainerSize(); n++) if (ferListek(v.getItem(n))) v.setItem(n, Item.of('minecraft:air'))
  if (ferListek(p.containerMenu.getCarried())) p.containerMenu.setCarried(Item.of('minecraft:air'))
}
const ferOdejdi = p => {
  let u = String(p.uuid), k = ferHra(u), F = FER[u], t = ted(); if (!k || !F) return
  let drzi = F.klikPosl && t - F.klikPosl < 350; F.klikPosl = t; if (drzi) return   // podržené tlačítko kliká samo, to není druhé kliknutí
  if (!F.klik || t - F.klik > 3000) { F.klik = t; naObraz(p, '', 'Klikni ještě jednou a odejdeš ze hry'); zvuk(p, 'minecraft:ui.button.click'); return }
  F.klik = 0; let f = HRY_ODCHOD[k]; try { if (f) f(p) } catch (e) { console.error('bombovo_mesto: odchod ze hry ' + k + ': ' + e) }
  if (IN_HRA[u] === k && k !== 'most') pustHrace(u)   // kdyby hra hráče už neznala, nesmí v ní zůstat viset
}
const FER_DOSAH = { hlava: 6 }   // na rohy stěny se má dosáhnout odkudkoliv z hracího místa, všem stejně
const FER = {}, FER_ID = 'bombovo:fer', FER_NECH = { strom: 'minecraft:slow_falling' }   // skok kmenem prastromu padá pomalu schválně
const FER_ATR = [['generic.movement_speed', 0.1], ['generic.jump_strength', 0.42], ['generic.step_height', 0.6], ['generic.gravity', 0.08], ['generic.scale', 1], ['generic.movement_efficiency', 0], ['generic.water_movement_efficiency', 0], ['player.sneaking_speed', 0.3], ['player.entity_interaction_range', 3], ['player.block_interaction_range', 4.5]]
const FER_MISTA = ['feet', 'legs', 'chest', 'head'], FER_ZBROJ = ['minecraft', 'weavers_cosmetics', 'bombovo', 'mekanismtools', 'advancednetherite', 'creategoggles', 'fossil', 'beachparty', 'candlelight', 'vinery', 'brewery', 'bakery', 'farm_and_charm', 'minecolonies', 'meadow'], FER_DOPLNKY = ['aether', 'deep_aether', 'unusualend']
const FerRL = Java.loadClass('net.minecraft.resources.ResourceLocation'), FerReg = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), FerMod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'), FerOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const FerStack = Java.loadClass('net.minecraft.world.item.ItemStack'), FerEfekt = Java.loadClass('net.minecraft.world.effect.MobEffectInstance'), FerTag = Java.loadClass('net.minecraft.nbt.CompoundTag'), FerList = Java.loadClass('net.minecraft.nbt.ListTag')
const FerCurios = Platform.isLoaded('curios') ? Java.loadClass('top.theillusivec4.curios.api.CuriosApi') : null, FerAcc = Platform.isLoaded('accessories') ? Java.loadClass('io.wispforest.accessories.api.AccessoriesCapability') : null
const FerRuka = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSetCarriedItemPacket')
const FER_RL = FerRL.parse(FER_ID), FER_SPRINT = 'minecraft:sprinting'
const FER_DRZ = FER_ATR.map(a => { let h = FerReg.ATTRIBUTE.getHolder(FerRL.parse('minecraft:' + a[0])); return h.isPresent() ? [h.get(), a[1], 'minecraft:' + a[0]] : null }).filter(a => a)
const ferHra = u => { let k = IN_HRA[u]; return k && k !== 'kolo' ? k : S && S.hraci[u] ? 'strelnice' : null }
const ferJeKridlo = id => id.indexOf('elytra') >= 0 || id.indexOf('jetpack') >= 0 || id.indexOf('jet_suit') >= 0
const ferZbroj = id => ferJeKridlo(id) || FER_ZBROJ.indexOf(id.split(':')[0]) < 0
const ferDoplnek = id => ferJeKridlo(id) || id.indexOf('_cape') >= 0 && id.indexOf('bombovo') !== 0 && id.indexOf('weavers') !== 0 || FER_DOPLNKY.indexOf(id.split(':')[0]) >= 0

const ferUloz = p => { let d = p.persistentData; if (!d.contains('bb_fer')) { let t = new FerTag(); t.put('veci', new FerList()); t.put('ucinky', new FerList()); d.put('bb_fer', t) } return d.getCompound('bb_fer') }
const ferOdloz = (p, kde, i, F) => {   // nejdřív zapsat, teprve potom sundat (dělá volající)
  let t = new FerTag(); t.putString('kde', kde); t.put('vec', i.save(p.registryAccess())); ferUloz(p).getList('veci', 10).add(t); F.odlozil = true
}
const ferCurios = p => { if (FerCurios === null) return null; let o = FerCurios.getCuriosInventory(p); return o.isPresent() ? o.get().getEquippedCurios() : null }
const ferAcc = (p, f) => { if (FerAcc === null) return; let c = FerAcc.get(p); if (!c) return; let m = c.getContainers(); m.keySet().toArray().forEach(k => f(String(k), m.get(k).getAccessories())) }
const ferVybava = (p, F, doplnky) => {
  FER_MISTA.forEach(m => {
    let i = p.getItemBySlot(m); if (i.isEmpty() || !ferZbroj(String(i.id))) return
    ferOdloz(p, m, i, F); p.setItemSlot(m, Item.of('minecraft:air'))
  })
  if (!doplnky) return
  let c = ferCurios(p)
  if (c) for (let i = 0; i < c.getSlots(); i++) { let q = c.getStackInSlot(i); if (q.isEmpty() || !ferDoplnek(String(q.id))) continue; ferOdloz(p, 'curios ' + i, q, F); c.setStackInSlot(i, Item.of('minecraft:air')) }
  ferAcc(p, (k, a) => { for (let i = 0; i < a.getContainerSize(); i++) { let q = a.getItem(i); if (q.isEmpty() || !ferDoplnek(String(q.id))) continue; ferOdloz(p, 'acc ' + i + ' ' + k, q, F); a.setItem(i, Item.of('minecraft:air')) } })
}
const ferUcinky = (p, F, nech) => {
  if (p.getActiveEffects().isEmpty()) return
  let pryc = []
  p.getActiveEffects().forEach(e => {
    let id = String(e.getEffect().unwrapKey().get().location())
    if (id === nech || id.indexOf('xaero') === 0 || id.indexOf('minecraft:') === 0 && id !== 'minecraft:jump_boost' && id !== 'minecraft:slow_falling' && id !== 'minecraft:levitation') return
    pryc.push([id, e])
  })
  pryc.forEach(q => {
    let s = ferUloz(p).getList('ucinky', 10), t = q[1].save(), n = -1
    for (let i = 0; i < s.size(); i++) if (String(s.getCompound(i).getString('id')) === q[0]) n = i
    if (n < 0) s.add(t); else { let a = s.getCompound(n).getInt('duration'), b = q[1].getDuration(); if (a !== -1 && (b === -1 || b > a)) s.set(n, t) }   // maják ho dává pořád dokola: nechat jen ten nejdelší
    p.removeEffect(q[1].getEffect()); F.bonus = true
  })
}
// Vypočte hodnotu bez našeho modifikátoru a bez běhu a dorovná ji na základ. Běh sám zůstává.
const ferAtributy = (p, F) => {
  FER_DRZ.forEach((a, n) => {
    let q = p.getAttribute(a[0]); if (!q) return
    let cil = F.dosah && a[2] === 'minecraft:player.block_interaction_range' ? F.dosah : a[1]
    let ma = q.getModifier(FER_RL), zakl = q.getBaseValue(), pl = 0, na = 0, kr = 1
    if (zakl === cil || Math.abs(zakl - cil) < 1e-6) { let kolik = q.getModifiers().size() - (ma ? 1 : 0) - (n === 0 && q.hasModifier(FER_BEH) ? 1 : 0); if (kolik === 0) { if (ma) p.removeAttribute(a[2], FER_ID); return } }
    q.getModifiers().forEach(m => {
      let id = String(m.id()); if (id === FER_ID || id === FER_SPRINT) return
      let o = String(m.operation()); if (o === 'ADD_VALUE') pl += m.amount(); else if (o === 'ADD_MULTIPLIED_BASE') na += m.amount(); else kr *= 1 + m.amount()
    })
    let bez = (zakl + pl) * (1 + na) * kr
    if (Math.abs(bez - cil) < 1e-5) { if (ma) p.removeAttribute(a[2], FER_ID); return }
    if (bez <= 0) return   // na nule nejde nic násobit; takový hráč výhodu nemá
    let kolik = cil / bez - 1
    if (ma && Math.abs(ma.amount() - kolik) < 1e-6) return
    q.addOrUpdateTransientModifier(new FerMod(FER_RL, kolik, FerOp.ADD_MULTIPLIED_TOTAL))
    if (kolik < -0.001) F.bonus = true
  })
}
const FER_BEH = FerRL.parse(FER_SPRINT)
const ferVrat = p => {   // vrátí odložené věci a účinky; volá se po hře, po připojení i při smrti
  FER_DRZ.forEach(a => { let q = p.getAttribute(a[0]); if (q && q.hasModifier(FER_RL)) p.removeAttribute(a[2], FER_ID) })
  ferVemListek(p)
  let d = p.persistentData; if (!d.contains('bb_fer')) return 0
  let t = d.getCompound('bb_fer'), v = t.getList('veci', 10), e = t.getList('ucinky', 10), n = v.size(), c = null, vybava = 0, zbylo = new FerList()
  d.remove('bb_fer')
  for (let i = 0; i < n; i++) {
    let q = v.getCompound(i), sedi = false
    try {
      let kde = String(q.getString('kde')).split(' '), vec_ = FerStack.parseOptional(p.registryAccess(), q.getCompound('vec'))
      if (vec_.isEmpty()) throw 'věc nejde načíst'
      if (kde[0] !== 'inv') vybava++
      try {
        if (kde[0] === 'curios') { c = c || ferCurios(p); let j = Number(kde[1]); if (c && j < c.getSlots() && c.getStackInSlot(j).isEmpty() && c.isItemValid(j, vec_)) { c.setStackInSlot(j, vec_); sedi = true } }
        else if (kde[0] === 'acc') ferAcc(p, (k, a) => { let j = Number(kde[1]); if (!sedi && k === kde[2] && j < a.getContainerSize() && a.getItem(j).isEmpty()) { a.setItem(j, vec_); sedi = true } })
        else if (kde[0] === 'inv') { if (p.inventory.getItem(8).isEmpty()) { p.inventory.setItem(8, vec_); sedi = true } }
        else if (p.getItemBySlot(kde[0]).isEmpty()) { p.setItemSlot(kde[0], vec_); sedi = true }
      } catch (x) { console.error('bombovo_mesto: vrácení na místo: ' + x) }
      if (!sedi) p.give(vec_)   // místo si mezitím obsadil něčím jiným
    } catch (x) { zbylo.add(q); console.error('bombovo_mesto: odložená věc se nevrátila, zůstává schovaná u hráče: ' + x + ' ' + q) }
  }
  if (zbylo.size()) { let z = d.getList('bb_fer_zbylo', 10); zbylo.forEach(q => z.add(q)); d.put('bb_fer_zbylo', z) }
  if (p.isAlive()) for (let i = 0; i < e.size(); i++) try { let q = FerEfekt.load(e.getCompound(i)); if (q) p.addEffect(q) } catch (x) { console.error('bombovo_mesto: vrácení účinku: ' + x) }
  return vybava
}
const ferTik = server => {
  let t = server.tickCount
  server.players.forEach(p => {
    let u = String(p.uuid), k = ferHra(u), F = FER[u]
    try {
      if (!k || !p.isAlive()) {
        if (F === 0 || !p.isAlive()) return
        FER[u] = 0; let n = ferVrat(p)
        if (n) p.tell(st('Odloženou výbavu máš zase na sobě.', 'gray'))
        return
      }
      if (!F) F = FER[u] = { odlozil: false, bonus: false, rekl: 0 }
      F.dosah = FER_DOSAH[k]
      if (p.containerMenu !== p.inventoryMenu && !(p.containerMenu instanceof CustomChestMenu)) p.closeMenu()   // do truhly se při hře nic neukládá
      ferVybava(p, F, t % 10 === 0 || !F.poprve); ferUcinky(p, F, FER_NECH[k] && F.poprve ? FER_NECH[k] : ''); ferAtributy(p, F)
      if (p.isFallFlying() && !F.poprve) p.stopFallFlying()
      F.poprve = true; if (t % 10 === 0) ferDejListek(p, F)
      if (F.odlozil && !(F.rekl & 1)) { F.rekl |= 1; p.tell(st('Elytru, jetpack a zvláštní zbroj ti po dobu hry podržím, pak ti je hned vrátím.', 'gray')) }
      if (F.bonus && !(F.rekl & 2)) { F.rekl |= 2; p.tell(st('Bonusy z jídla, lektvarů a výbavy jsou na hru vypnuté, ať mají všichni stejné šance.', 'gray')) }
    } catch (x) { if (t % 200 === 0 || !F || !F.chyba) { if (F) F.chyba = true; console.error('bombovo_mesto: stejné podmínky: ' + x) } }
  })
}
EntityEvents.death('minecraft:player', event => { let p = event.entity, u = String(p.uuid); if (p.persistentData.contains('bb_fer')) { try { ferVrat(p) } catch (x) { console.error('bombovo_mesto: vrácení při smrti: ' + x) } FER[u] = 0 } })
PlayerEvents.loggedOut(event => { delete FER[String(event.player.uuid)] })
// ---------- NOVÁ POUŤ (přestavba za běhu) ----------
// Pouť se staví na jih od města. Nejdřív se prohlédne místo, kde se bude něco odstraňovat nebo stavět, a když tam není nic od hráčů, po troškách se uklidí a postaví.
// Co se odstraní a postaví, počítá lom.py + build.py. Postup je v D.pout: m = kde stálo město, ok = prohlédnuto a naše (odtud platí ochrana),
// f + i = rozdělaná práce, v + e = hotová verze bloků a postav, stop = zastavil správce, cizi + vadi + cv = co na místě vadí (a které verzi),
// sila = správce řekl postavit i tak, chran = truhly a stroje, které se přitom nechaly stát.
const POUT = /*PT*/{"v":946591,"e":169948170,"kop":[[13,[22,196,1,3,21,197,1,1,23,197,1,1,12,220,1,3,11,221,1,1,13,221,1,1]],[12,[21,195,3,5,20,196,1,3,24,196,1,3,19,197,1,1,11,219,3,5,10,220,1,3,14,220,1,3,11,224,1,3,10,225,1,1,12,225,1,1]],[11,[63,177,1,3,62,178,1,1,64,178,1,1,52,181,1,3,51,182,1,1,53,182,1,1,23,189,1,3,22,190,1,1,24,190,1,1,19,195,5,4,18,196,1,3,24,196,1,3,20,199,4,1,11,219,3,8,10,220,1,8,14,220,1,3,15,221,1,3,16,222,1,1,9,225,1,2,11,227,2,1]],[10,[63,177,2,2,32,178,1,3,62,178,1,2,31,179,1,1,33,179,1,1,63,179,1,1,51,181,2,3,53,182,1,1,14,187,1,3,13,188,1,1,15,188,1,1,23,189,2,2,22,190,1,2,23,191,1,1,19,195,5,4,18,196,1,3,24,196,1,4,29,197,1,3,28,198,1,1,30,198,1,1,20,199,4,1,21,200,3,1,21,206,1,1,22,210,1,3,21,211,1,1,23,211,1,1,11,219,3,8,10,220,1,8,14,220,2,5,16,222,2,2,16,224,1,1,9,225,1,2,11,227,2,1]],[9,[61,177,5,3,31,178,3,2,32,180,1,1,50,180,5,4,62,180,3,1,66,180,1,3,65,181,1,1,67,181,1,1,51,184,4,1,14,187,2,2,13,188,1,2,22,188,3,5,12,189,1,1,14,189,1,1,21,189,1,3,25,189,1,3,19,192,1,1,24,194,1,6,19,195,3,4,23,195,1,6,25,195,1,1,18,196,1,3,22,196,1,6,28,197,2,3,20,199,2,1,21,200,1,1,19,208,8,1,20,209,3,1,25,209,1,1,21,210,3,2,21,212,2,1,11,215,1,3,10,216,1,1,12,216,1,1,9,220,1,2,12,220,1,8,10,221,2,7,13,221,1,6,9,224,1,3,14,224,3,1]],[8,[30,177,4,4,61,177,5,3,34,178,1,3,50,180,4,4,62,180,5,1,31,181,3,1,54,181,1,4,65,181,3,1,66,182,2,1,51,184,3,1,19,185,1,3,12,186,4,3,18,186,1,1,20,186,1,1,16,187,1,4,56,187,1,3,22,188,3,5,55,188,1,1,57,188,1,1,13,189,3,1,21,189,1,3,25,189,1,3,14,190,2,1,19,192,1,1,23,193,3,5,22,194,1,8,26,194,1,3,20,196,2,5,30,196,2,5,19,197,1,3,23,198,2,2,23,200,1,1,11,213,1,6,12,214,1,5,13,215,1,3,10,216,1,3,13,220,2,2,10,221,1,6,12,221,1,6,11,222,1,5,13,222,1,4,14,223,1,2,16,223,2,1,9,224,1,2,15,224,2,1,8,225,1,2]],[7,[31,177,4,5,63,177,1,3,23,178,3,2,30,178,1,4,62,178,1,1,64,178,1,1,70,178,3,1,65,179,3,5,24,180,2,1,64,180,1,3,68,180,1,3,84,180,1,1,52,182,1,1,18,185,2,2,12,186,5,3,20,186,1,2,19,187,1,1,44,187,2,3,55,187,2,3,46,188,1,1,57,188,1,1,13,189,4,1,23,189,1,3,14,190,2,1,22,190,1,1,24,190,1,1,21,191,1,3,19,192,2,1,22,192,1,1,48,192,1,3,23,193,2,5,37,193,2,2,47,193,1,2,49,193,1,1,22,194,1,8,25,194,1,1,36,194,1,2,37,195,1,1,25,196,1,1,30,196,2,4,20,197,2,4,44,197,3,3,19,198,1,2,23,198,1,3,34,198,1,3,33,199,1,1,35,199,1,1,30,200,1,1,57,200,3,3,21,201,1,1,40,201,2,2,40,203,1,1,23,208,1,3,25,208,3,3,18,209,1,2,21,209,2,2,19,210,1,1,11,212,2,7,21,212,3,2,13,213,1,5,10,216,1,3,14,216,1,1,13,220,2,5,10,221,1,6,12,221,1,6,11,222,1,5,15,223,2,1,15,224,1,1,9,225,1,1,13,225,1,1]],[6,[23,177,2,4,38,177,2,1,25,178,1,4,63,178,1,1,68,178,1,1,72,178,1,3,22,179,1,2,26,179,1,1,32,179,1,1,37,179,2,2,64,179,4,5,71,179,1,1,73,179,1,1,84,179,1,3,39,180,1,2,68,180,1,3,83,180,1,1,85,180,1,1,24,181,1,1,38,181,1,1,36,182,2,2,47,182,1,3,52,182,1,1,35,183,1,1,46,183,1,1,48,183,1,1,18,184,3,2,41,184,1,3,60,184,2,2,17,185,1,3,21,185,1,1,40,185,1,1,42,185,1,2,62,185,1,2,18,186,2,3,44,186,2,5,54,186,4,4,61,186,1,1,43,187,1,3,46,187,1,3,58,187,1,4,14,188,1,1,47,188,1,1,78,188,1,1,23,190,1,1,55,190,3,1,21,191,2,3,40,191,2,2,47,191,2,5,53,191,2,3,20,192,1,2,37,192,1,8,42,192,1,2,46,192,1,2,49,192,2,2,52,192,1,1,23,193,3,5,36,193,1,8,38,193,1,4,41,193,1,1,60,193,2,2,22,194,1,6,26,194,1,3,35,194,1,1,49,194,1,1,62,194,1,1,61,195,1,1,45,196,1,5,34,197,2,4,44,197,1,4,46,197,2,3,49,197,2,2,21,198,1,3,32,198,2,3,38,198,1,1,43,198,1,2,51,198,1,1,20,199,1,1,50,199,1,1,58,199,1,5,40,200,1,5,46,200,1,1,56,200,2,2,59,200,1,3,34,201,1,1,41,201,2,3,60,201,1,2,38,202,1,1,57,202,1,2,10,205,1,1,23,208,1,3,25,208,3,2,17,209,3,1,24,209,1,2,18,210,2,2,25,210,2,1,22,211,1,1,10,212,3,7,13,213,1,6,9,216,1,2,14,216,1,2,13,220,2,5,12,221,1,4,11,223,1,3,15,223,2,1,9,224,2,1,15,224,1,1,9,225,1,1]],[5,[24,177,1,5,39,177,1,5,44,177,7,4,64,178,1,1,66,178,4,1,72,178,1,3,83,178,3,3,22,179,2,1,25,179,2,1,32,179,1,1,37,179,2,1,68,179,2,1,71,179,1,2,73,179,1,1,86,179,1,3,36,180,1,3,45,181,5,1,66,181,1,1,84,181,2,1,34,182,2,1,37,182,2,1,52,182,1,1,40,183,3,2,46,183,3,2,60,183,2,4,18,184,3,1,43,184,1,6,62,184,1,3,17,185,3,1,21,185,1,1,35,185,2,1,41,185,2,1,59,185,1,1,17,186,2,2,42,186,1,1,44,186,3,5,55,186,4,4,19,187,1,2,47,187,1,3,54,187,1,8,61,187,1,1,67,187,2,3,14,188,1,1,18,188,1,1,69,188,1,2,78,188,2,1,19,190,5,4,40,190,2,5,52,190,2,4,55,190,3,1,39,191,1,5,42,191,1,3,47,191,3,5,51,191,1,3,55,191,1,3,36,192,3,8,43,192,1,2,46,192,1,3,50,192,1,3,60,192,2,4,35,193,1,3,59,193,1,2,62,193,2,3,19,194,4,1,24,194,1,3,53,194,1,1,23,195,1,1,25,195,1,1,44,196,3,5,50,196,2,5,61,196,1,1,22,197,1,1,33,197,3,5,39,197,1,8,43,197,1,3,47,197,1,3,49,197,1,3,32,198,1,3,48,198,1,1,52,198,1,1,57,199,3,5,36,200,2,1,40,200,2,5,56,200,1,3,60,200,1,3,38,201,1,3,42,201,1,3,46,201,1,3,45,202,1,1,47,202,1,2,10,205,1,1,36,205,2,1,17,208,4,2,25,208,1,1,18,210,3,2,22,211,1,1,10,212,3,5,18,212,2,1,9,213,1,3,13,213,1,6,11,217,2,1,14,217,1,1,12,218,1,1,12,221,1,2,14,221,1,3,13,222,1,1,11,223,1,1]],[4,[23,177,3,5,37,177,3,5,41,177,1,1,22,178,1,3,26,178,1,3,47,178,1,1,62,178,2,1,66,178,9,1,32,179,1,1,36,179,1,3,67,179,8,1,84,179,1,3,70,180,5,1,83,180,1,1,85,180,1,1,35,181,1,1,46,181,4,1,66,181,1,1,71,181,4,1,34,182,1,1,39,182,1,1,48,182,2,3,52,182,1,1,36,183,2,1,40,183,3,4,45,183,3,2,60,183,3,5,39,184,1,2,43,184,1,6,59,184,1,3,35,185,3,1,46,185,3,1,19,186,1,1,44,186,3,5,63,186,1,1,68,186,1,5,41,187,2,1,47,187,1,3,67,187,1,4,69,187,1,3,77,187,3,2,14,188,1,1,56,188,1,1,66,188,1,1,70,188,1,1,76,188,1,5,80,188,1,1,20,190,4,5,40,190,3,5,52,190,3,5,63,190,1,6,79,190,2,2,19,191,1,3,39,191,1,5,47,191,3,5,51,191,1,3,55,191,1,3,62,191,1,6,64,191,1,2,75,191,1,3,36,192,3,9,43,192,1,2,46,192,1,3,50,192,1,3,60,192,2,5,74,192,1,2,35,193,1,3,59,193,1,3,23,196,1,1,44,196,3,5,49,196,3,5,65,196,2,3,22,197,1,1,33,197,3,5,39,197,1,8,43,197,1,3,47,197,2,3,52,197,1,3,64,197,1,1,32,198,1,3,57,199,3,5,40,200,2,5,47,200,1,4,56,200,1,3,60,200,1,3,38,201,1,3,42,201,1,3,45,201,2,3,44,202,1,1,48,202,1,1,53,203,3,3,9,204,3,3,36,204,2,2,46,204,1,1,34,205,2,1,17,208,3,2,25,208,1,1,36,208,1,1,20,209,1,4,18,210,2,3,22,211,1,1,11,213,1,5,10,214,1,1,12,214,2,5,14,217,1,1,12,221,1,1]],[3,[24,177,1,5,37,177,5,1,22,178,2,2,25,178,1,3,37,178,4,3,47,178,1,1,63,178,1,1,67,178,5,2,73,178,2,4,26,179,1,2,32,179,1,1,36,179,1,5,72,179,1,3,23,180,1,1,70,180,2,2,83,180,2,1,35,181,1,2,37,181,3,2,45,181,4,1,66,181,1,1,84,181,1,1,34,182,1,1,45,182,1,9,47,182,3,4,52,182,1,1,37,183,1,1,40,183,3,5,46,183,1,7,60,183,3,5,43,184,1,3,59,184,1,3,36,185,1,1,39,185,1,2,63,185,1,2,19,186,1,1,67,186,3,5,44,187,1,3,66,187,1,3,70,187,1,3,76,187,4,2,82,187,3,2,14,188,1,1,43,188,1,1,47,188,1,2,56,188,1,1,71,188,2,3,80,188,1,1,63,189,1,7,73,189,1,2,76,189,1,6,83,189,2,1,23,190,1,1,40,190,3,5,52,190,3,5,62,190,1,7,64,190,1,4,75,190,1,5,79,190,2,1,39,191,1,4,43,191,1,3,48,191,2,5,51,191,1,3,55,191,1,3,61,191,1,6,65,191,1,2,74,191,1,3,79,191,1,1,21,192,1,1,36,192,2,9,46,192,2,3,60,192,1,5,73,192,1,1,38,193,1,8,50,193,1,1,59,193,1,3,35,194,1,1,65,195,2,4,74,195,1,3,83,195,1,3,44,196,3,8,49,196,3,5,64,196,1,3,67,196,1,3,73,196,1,1,75,196,1,1,82,196,1,1,84,196,1,2,22,197,1,1,34,197,2,5,39,197,1,7,48,197,1,3,52,197,1,3,63,197,1,1,32,198,2,3,43,198,1,1,47,198,1,7,57,199,2,4,65,199,1,1,40,200,1,5,59,200,1,3,41,201,2,3,48,201,1,3,56,201,1,1,60,201,1,1,38,202,1,1,53,202,3,1,52,203,1,3,56,203,1,3,58,203,1,1,60,203,2,2,9,204,3,3,35,204,3,2,45,204,2,1,54,204,1,1,62,204,1,1,34,205,1,1,38,205,1,1,50,205,2,3,61,205,1,1,49,206,1,2,53,206,3,1,35,208,3,1,18,210,1,1,22,211,1,1,13,215,1,3,11,216,2,1,12,221,1,1]],[2,[38,177,3,1,38,178,2,4,47,178,1,1,63,178,1,1,67,178,3,1,24,179,1,1,32,179,1,1,36,179,2,5,40,179,1,2,68,179,1,1,72,179,1,1,84,180,1,1,35,181,1,2,66,181,1,1,34,182,1,1,38,182,1,1,52,182,1,1,41,183,2,4,47,183,1,1,61,183,1,5,40,184,1,4,59,184,2,3,62,184,1,4,39,185,1,2,43,185,1,1,63,185,1,1,19,186,1,1,67,186,3,2,82,186,2,4,41,187,1,1,66,187,1,3,70,187,1,3,72,187,2,1,84,187,2,3,14,188,1,1,45,188,1,1,56,188,1,1,67,188,1,3,69,188,1,3,71,188,1,3,73,188,1,10,81,188,1,1,62,189,3,1,68,189,1,2,72,189,1,3,74,189,1,10,23,190,1,1,40,190,2,4,53,190,1,5,61,190,3,5,65,190,1,3,75,190,2,5,83,190,1,1,42,191,1,4,51,191,2,2,54,191,1,3,64,191,1,3,21,192,1,1,39,192,1,1,43,192,1,1,55,192,1,1,60,192,1,4,48,193,1,1,52,193,1,1,37,194,1,1,41,194,1,1,59,194,1,1,83,194,1,5,61,195,2,2,64,195,3,5,75,195,1,4,81,195,2,2,84,195,1,4,37,196,2,5,49,196,2,5,63,196,1,3,67,196,1,3,72,196,1,2,76,196,1,1,85,196,1,2,22,197,1,1,36,197,1,4,51,197,2,3,82,197,1,1,35,198,1,2,39,198,1,2,45,198,1,1,48,198,1,1,34,199,1,1,45,200,3,5,51,200,1,1,44,201,1,3,48,201,1,3,58,201,1,1,40,202,1,1,53,202,3,1,60,202,3,4,8,203,5,5,52,203,1,4,56,203,1,3,63,203,1,3,35,204,3,2,49,204,3,4,54,204,1,1,59,204,1,1,34,205,1,1,38,205,1,1,48,206,1,1,53,206,3,1,60,206,1,1,62,206,1,1,35,208,2,1,49,208,2,1,54,209,3,2,18,210,1,1,22,211,1,1,55,211,1,1,11,216,1,1,12,221,1,1]],[1,[25,178,1,1,63,178,1,1,23,179,2,1,32,179,1,1,72,179,1,1,38,180,1,1,84,180,1,1,14,181,1,1,16,181,1,1,32,181,1,1,66,181,1,1,52,182,1,1,36,183,1,1,47,183,1,1,41,185,1,1,61,185,1,1,19,186,1,1,22,186,1,1,68,186,2,2,82,186,3,2,66,187,2,1,71,187,3,1,81,187,1,1,85,187,1,3,14,188,1,1,45,188,1,1,56,188,1,1,83,188,2,3,62,189,3,1,66,189,9,1,23,190,1,1,61,190,3,3,65,190,1,3,68,190,9,1,71,191,6,1,21,192,1,1,41,192,1,1,53,192,1,1,73,192,4,6,48,193,1,1,62,193,2,1,37,194,1,1,61,194,1,1,83,194,2,5,65,195,2,5,72,195,1,3,81,195,1,2,85,195,1,3,63,196,1,3,67,196,1,3,22,197,1,1,37,198,1,1,45,198,1,1,50,198,1,1,73,198,3,1,34,199,1,1,45,200,3,5,58,201,1,1,26,202,1,1,40,202,1,1,44,202,1,2,48,202,1,1,53,202,3,1,62,202,1,4,36,203,1,3,52,203,1,5,56,203,1,3,59,203,3,2,63,203,1,3,9,204,3,3,35,204,1,1,49,204,3,5,54,204,1,1,24,205,1,1,48,205,1,3,59,205,2,1,53,206,3,1,35,208,2,1,54,208,3,5,18,210,1,1,53,210,1,1,57,210,1,1,22,211,1,1,21,213,1,1,19,214,1,1,12,215,1,1,11,216,1,2,18,216,1,1,12,219,1,3,20,219,1,1,13,220,1,1]],[0,[64,180,1,1,84,180,1,1,66,181,1,1,82,186,3,2,71,187,3,1,81,187,1,1,85,187,1,3,14,188,1,1,83,188,2,3,23,190,1,1,21,192,1,1,83,194,2,3,85,195,1,3,22,197,1,1,84,197,1,2,83,198,1,1,10,205,1,1,16,205,1,1,19,205,1,1,24,205,1,1,11,216,1,1]],[-1,[82,186,3,2,71,187,3,1,83,188,3,1,83,189,2,1,83,190,1,1,83,194,2,3,85,195,1,2,84,197,1,2,83,198,1,1,61,202,1,2,39,203,3,1,62,206,1,1,48,207,4,1,53,209,5,3,20,223,2,1]],[-2,[83,188,1,1,72,189,1,1,78,189,1,1,75,192,1,1,74,196,1,1,83,196,1,1,65,197,1,1,61,204,1,1,50,206,1,1,55,208,1,5,51,209,1,1,54,209,1,4,56,209,1,3,53,210,1,2,57,210,1,2,19,225,1,1]],[-3,[69,188,3,2,73,188,2,4,81,188,3,1,65,189,1,1,67,189,2,1,72,189,1,5,75,189,2,1,78,189,1,3,81,189,1,1,66,190,1,2,68,190,1,1,77,190,1,3,79,190,1,1,64,191,1,3,67,191,1,2,69,191,3,1,76,191,1,4,81,191,1,1,63,192,1,6,65,192,1,3,71,192,1,1,73,192,1,2,75,192,1,1,66,193,1,4,78,193,1,2,82,193,1,1,69,194,2,1,77,194,1,1,81,194,1,3,64,195,1,4,67,195,3,1,72,195,1,1,80,195,1,1,82,195,1,2,62,196,1,3,65,196,1,4,68,196,2,1,71,196,1,2,74,196,1,1,83,196,1,1,66,198,1,2,68,198,1,1,63,199,1,7,62,200,1,1,64,200,1,3,61,202,2,1,61,203,1,2,62,204,1,1,46,205,1,1,39,206,1,1,41,206,1,1,47,206,1,1,49,206,3,1,53,206,1,1,58,206,1,1,37,207,2,1,42,207,1,1,50,207,1,1,52,207,1,1,54,207,1,1,56,207,1,1,35,208,1,2,55,208,1,1,57,208,1,1,33,209,1,1,51,209,1,1,31,210,1,2,53,210,1,1,55,210,1,1,29,212,1,1,28,213,1,1,27,216,1,1,26,220,1,1,23,224,1,1,22,225,1,1]],[-4,[74,193,1,1,73,194,1,1,75,194,1,1,74,195,1,3,76,195,2,1,72,196,2,1,75,196,1,3,77,196,1,2,79,196,1,1,72,197,1,2,76,197,1,1,80,197,1,1,82,197,1,1,73,198,1,1,81,198,1,1,67,199,1,2,71,199,1,1,66,200,1,1,65,201,1,1,66,202,1,2,64,203,2,1,64,204,1,1,61,207,2,1,61,208,1,1,36,209,2,1,51,209,1,1,55,209,3,1,36,210,1,1,53,210,1,1,55,210,2,1,32,211,2,1,27,220,1,1,27,222,1,1]]],"zkus":[[24,[28,214,1,1]],[23,[28,214,1,1,70,221,1,1]],[22,[27,214,2,1,70,221,1,1]],[21,[28,213,1,3,27,214,1,1,29,214,1,1,69,220,2,2,48,221,7,1,71,221,1,1,70,222,1,1]],[20,[27,213,3,3,68,219,5,5,45,221,13,1,48,222,7,1]],[19,[27,212,3,5,26,213,1,3,30,213,1,3,69,220,3,3,42,221,19,2,44,223,15,1]],[18,[27,211,3,7,26,212,1,5,30,212,1,5,25,213,1,3,31,213,1,3,69,220,3,3,43,221,17,4,42,224,1,1,60,224,1,1]],[17,[77,189,2,17,26,211,5,7,25,212,1,5,31,212,1,5,39,214,1,1,68,217,5,1,67,218,1,1,73,218,1,1,66,219,1,5,74,219,1,5,69,220,3,3,43,221,17,3,67,224,1,1,73,224,1,1,68,225,5,1]],[16,[76,189,3,17,27,211,3,1,26,212,1,1,30,212,1,1,39,212,1,5,25,213,1,3,31,213,1,3,26,216,1,1,30,216,1,1,27,217,3,1,68,217,5,9,67,218,1,7,73,218,1,7,66,219,1,5,74,219,1,5,43,221,17,3]],[15,[77,189,2,17,19,210,2,1,25,210,1,1,30,210,1,1,35,210,1,1,39,210,1,9,27,211,3,1,26,212,1,1,30,212,1,1,25,213,1,3,31,213,1,3,19,214,1,1,28,214,1,1,26,216,1,1,30,216,1,1,27,217,3,1,68,217,5,2,19,218,2,1,25,218,1,1,30,218,1,1,35,218,1,1,67,218,1,7,73,218,1,7,66,219,1,5,68,219,1,1,72,219,1,1,74,219,1,5,43,221,17,3,72,221,1,1,68,223,1,3,72,223,1,3,69,224,3,2]],[14,[77,189,2,17,39,209,1,11,19,210,20,1,19,211,1,8,27,211,3,8,26,212,1,5,30,212,1,5,25,213,1,3,31,213,1,3,70,217,1,2,20,218,7,1,30,218,9,1,67,218,1,1,69,218,1,1,71,218,1,1,73,218,1,1,68,219,1,1,72,219,1,1,67,220,1,3,73,220,1,3,43,221,1,3,49,221,5,3,59,221,1,3,66,221,1,1,72,221,1,1,74,221,1,1,44,222,5,2,54,222,5,2,68,223,1,1,72,223,1,1,44,224,1,1,58,224,1,1,67,224,1,1,69,224,3,1,73,224,1,1,70,225,1,1]],[13,[43,177,2,10,18,181,1,1,42,181,1,1,77,189,2,17,20,207,1,15,27,207,1,15,34,207,1,15,39,207,1,15,19,210,1,9,21,210,6,9,28,210,6,9,35,210,4,9,69,218,3,1,68,219,1,1,72,219,1,1,67,220,1,3,73,220,1,3,43,221,1,3,47,221,2,3,54,221,2,3,59,221,1,3,72,221,1,1,44,222,3,2,49,222,5,2,56,222,3,2,68,223,1,1,72,223,1,1,44,224,1,1,58,224,1,1,69,224,3,1]],[12,[43,177,1,9,18,181,6,1,37,181,6,1,77,189,2,17,20,206,1,17,27,206,1,17,34,206,1,17,19,207,1,15,21,207,1,15,26,207,1,15,28,207,1,15,33,207,1,15,35,207,1,15,39,207,1,15,18,209,1,11,22,209,4,11,29,209,4,11,36,209,3,11,69,218,3,1,68,219,1,1,72,219,1,1,67,220,1,3,73,220,1,3,43,221,1,3,46,221,2,3,55,221,2,3,59,221,1,3,72,221,1,1,44,222,2,2,48,222,7,2,57,222,2,2,68,223,1,1,72,223,1,1,44,224,1,1,58,224,1,1,69,224,3,1]],[11,[43,177,1,9,18,181,1,1,23,181,15,1,42,181,1,1,33,189,2,17,77,189,2,17,20,206,1,4,27,206,1,4,34,206,1,4,39,206,2,17,19,207,1,3,21,207,1,3,26,207,1,3,28,207,1,3,33,207,1,3,35,207,1,3,17,208,2,13,22,208,4,2,29,208,4,2,36,208,3,2,69,218,3,1,19,219,20,2,68,219,2,1,72,219,1,1,67,220,1,3,73,220,1,3,19,221,3,1,26,221,3,1,33,221,3,1,43,221,1,3,46,221,1,3,56,221,1,3,59,221,1,3,72,221,1,1,20,222,1,1,27,222,1,1,34,222,1,1,44,222,2,2,47,222,9,2,57,222,2,2,68,223,1,1,72,223,1,1,44,224,1,1,58,224,1,1,69,224,3,1]],[10,[43,177,1,9,66,177,19,1,18,181,1,1,23,181,1,1,27,181,1,1,33,181,1,1,37,181,1,1,42,181,1,1,32,189,4,17,39,189,1,34,77,189,3,1,77,190,2,16,79,193,1,1,79,197,1,1,79,201,1,1,75,202,2,2,79,205,1,1,20,206,1,4,27,206,1,4,34,206,1,4,16,207,4,2,21,207,6,2,28,207,6,2,35,207,4,2,40,207,1,15,16,209,2,13,19,209,1,1,21,209,2,1,26,209,1,1,28,209,1,1,32,209,2,1,35,209,1,1,37,209,1,1,22,214,1,1,27,214,1,1,32,214,1,1,37,214,1,1,69,218,3,1,19,219,4,3,26,219,3,3,32,219,4,3,37,219,1,3,68,219,2,1,72,219,1,1,18,220,1,2,23,220,3,2,29,220,3,2,36,220,1,2,38,220,1,2,67,220,1,3,73,220,1,3,43,221,1,3,45,221,1,3,57,221,1,3,59,221,1,3,72,221,1,1,20,222,1,1,27,222,1,1,34,222,1,1,44,222,1,3,46,222,11,2,58,222,1,3,68,223,1,1,72,223,1,1,69,224,3,1]],[9,[43,177,1,9,66,177,19,1,18,181,1,1,42,181,1,1,30,189,8,1,77,189,3,1,30,190,2,18,36,190,2,18,39,190,1,34,77,190,2,16,79,193,1,1,34,194,1,1,28,196,1,1,79,197,1,1,34,200,1,1,79,201,1,1,75,202,2,2,14,205,16,3,32,205,4,3,38,205,1,3,79,205,1,1,40,207,1,15,14,208,3,16,69,218,3,1,68,219,1,1,72,219,1,1,67,220,1,3,73,220,1,3,17,221,22,3,43,221,1,3,45,221,1,3,57,221,1,3,59,221,1,3,72,221,1,1,44,222,1,4,46,222,11,2,58,222,1,4,68,223,1,1,72,223,1,1,69,224,3,1]],[8,[66,177,19,1,18,181,1,1,20,181,1,1,40,181,1,1,42,181,1,1,43,182,1,3,27,189,12,1,77,189,3,1,27,190,3,33,38,190,2,33,77,190,2,16,79,193,1,1,34,194,1,1,79,197,1,1,34,200,1,1,73,200,1,2,74,201,1,3,79,201,1,1,75,202,2,2,15,205,1,19,19,205,1,19,23,205,1,19,30,205,8,18,79,205,1,1,14,206,1,1,16,206,3,17,20,206,3,17,24,206,3,17,40,207,1,15,14,210,1,1,14,217,1,1,69,218,3,1,68,219,1,1,72,219,1,1,67,220,1,3,73,220,1,3,43,221,1,3,45,221,1,3,57,221,1,3,59,221,1,3,72,221,1,1,14,222,1,1,44,222,1,4,46,222,11,2,58,222,1,4,27,223,1,1,31,223,1,1,35,223,1,1,39,223,1,1,68,223,1,1,72,223,1,1,69,224,3,1]],[7,[66,177,19,1,18,181,1,1,20,181,1,1,40,181,1,1,42,181,1,1,43,183,1,1,25,189,2,1,28,189,11,2,77,189,3,1,26,190,2,15,39,190,1,15,77,190,2,16,25,191,1,1,28,191,2,17,25,193,1,1,79,193,1,1,25,195,1,1,25,197,1,1,79,197,1,1,25,199,1,1,25,201,1,1,79,201,1,1,75,202,2,2,25,203,1,1,30,204,9,4,17,205,2,3,21,205,2,3,25,205,2,3,79,205,1,1,15,206,2,17,19,206,2,2,23,206,2,2,27,206,1,2,39,206,1,17,40,207,1,15,14,208,1,2,20,208,1,15,24,208,1,15,28,208,1,15,32,208,1,15,36,208,1,15,38,208,1,15,17,210,1,9,18,211,2,1,21,211,3,1,25,211,3,1,29,211,3,1,33,211,3,1,37,211,1,1,26,213,1,3,34,213,1,3,22,214,1,1,25,214,1,1,27,214,1,1,30,214,1,1,33,214,1,1,35,214,1,1,18,217,2,1,21,217,3,1,25,217,3,1,29,217,3,1,33,217,3,1,37,217,1,1,14,218,1,2,69,218,3,1,68,219,1,1,72,219,1,1,58,220,5,1,67,220,1,3,73,220,1,3,17,221,3,2,21,221,3,2,25,221,3,2,29,221,3,2,33,221,3,2,37,221,1,2,43,221,1,3,45,221,1,3,57,221,1,3,59,221,4,1,72,221,1,1,44,222,1,4,46,222,11,2,58,222,2,2,17,223,2,1,21,223,2,1,29,223,2,1,33,223,2,1,68,223,1,1,72,223,1,1,58,224,1,2,69,224,3,1]],[6,[18,177,1,5,42,177,1,5,66,177,19,1,62,178,1,5,61,179,1,3,63,179,1,3,60,180,1,1,19,181,2,1,40,181,2,1,26,183,9,2,38,183,1,1,43,183,1,1,35,184,2,1,38,185,2,4,20,186,3,2,30,186,3,3,40,186,1,3,37,187,1,2,41,187,1,1,20,188,2,1,29,188,1,1,31,189,1,2,77,189,4,1,27,190,4,1,32,190,8,1,77,190,2,16,27,191,2,14,39,191,1,14,29,193,1,9,79,193,2,1,79,197,2,1,79,201,2,1,75,202,2,2,29,204,10,1,17,205,2,3,21,205,2,3,61,205,1,3,79,205,2,1,15,206,2,17,19,206,2,2,23,206,17,2,60,206,1,1,62,206,1,1,40,207,1,1,14,208,1,2,20,208,1,1,24,208,1,1,28,208,1,1,32,208,1,1,36,208,1,1,38,208,2,15,17,210,1,9,40,210,3,9,14,212,1,4,61,212,1,3,26,213,1,3,34,213,1,3,60,213,1,1,62,213,1,1,25,214,1,1,27,214,1,1,33,214,1,1,35,214,1,1,79,214,1,1,14,218,1,2,69,218,3,1,68,219,1,1,72,219,1,1,20,220,1,3,24,220,1,3,28,220,1,3,32,220,1,3,36,220,1,3,58,220,5,1,67,220,1,3,73,220,1,3,17,221,3,2,21,221,3,2,25,221,3,2,29,221,3,2,33,221,3,2,37,221,1,2,40,221,1,1,43,221,1,3,45,221,2,3,56,221,2,3,59,221,4,1,72,221,1,1,44,222,1,4,47,222,9,2,58,222,2,2,17,223,2,1,21,223,2,1,29,223,2,1,33,223,2,1,68,223,1,1,72,223,1,1,58,224,1,2,69,224,3,1]],[5,[18,177,3,5,22,177,2,2,25,177,2,2,28,177,2,2,31,177,2,2,34,177,2,2,37,177,2,2,40,177,3,5,66,177,19,1,62,178,2,4,60,179,2,3,64,179,1,3,22,180,2,2,25,180,2,2,28,180,2,2,31,180,2,2,34,180,2,2,37,180,2,2,45,182,3,1,55,182,3,1,62,182,1,1,26,183,13,2,43,183,1,1,63,183,1,3,20,185,1,4,31,185,1,6,39,185,2,5,19,186,1,1,21,186,2,3,24,186,1,3,30,186,1,3,32,186,2,3,37,186,2,3,41,186,1,3,32,189,1,1,38,189,1,2,77,189,4,1,26,190,4,1,33,190,1,1,35,190,1,1,37,190,1,1,77,190,2,16,27,191,2,14,43,191,3,1,57,191,3,1,29,193,1,9,79,193,2,1,26,197,1,1,79,197,2,1,79,201,2,1,75,202,2,2,26,204,1,1,29,204,1,1,31,204,1,1,33,204,1,1,35,204,1,1,37,204,2,1,43,204,3,1,57,204,3,1,17,205,2,3,21,205,2,3,60,205,3,3,79,205,2,1,15,206,2,17,19,206,2,2,23,206,17,2,40,207,1,1,45,207,1,3,57,207,1,3,14,208,1,2,38,208,2,5,17,210,1,9,40,210,1,1,14,211,1,6,41,211,2,1,60,212,3,3,79,214,1,1,38,216,2,7,41,217,2,1,14,218,1,2,40,218,1,1,69,218,3,1,68,219,2,1,72,219,1,1,58,220,5,1,67,220,1,3,73,220,1,3,17,221,21,2,40,221,1,1,43,221,1,3,46,221,1,3,56,221,1,3,59,221,4,1,72,221,1,1,44,222,2,2,47,222,9,2,57,222,3,2,17,223,2,1,21,223,2,1,29,223,2,1,33,223,2,1,68,223,1,1,72,223,1,1,44,224,1,2,58,224,1,2,69,224,3,1]],[4,[18,177,1,5,20,177,1,5,40,177,1,5,42,177,1,5,66,177,19,1,61,179,3,3,60,180,1,2,19,181,1,1,41,181,1,1,35,182,4,1,45,182,3,1,55,182,3,1,61,182,2,1,26,183,10,2,38,183,1,6,43,183,1,1,63,183,1,3,36,184,2,1,21,185,1,4,20,186,1,3,22,186,1,2,24,186,1,3,31,186,1,3,39,186,1,3,19,187,1,1,30,187,1,1,32,187,1,1,40,187,1,2,77,189,4,1,26,190,3,1,33,190,1,1,38,190,1,1,77,190,2,16,27,191,2,14,43,191,3,1,57,191,3,1,26,193,1,1,29,193,1,9,79,193,2,1,26,197,1,1,79,197,2,1,26,201,1,1,79,201,2,1,74,202,3,2,26,204,1,1,33,204,1,1,38,204,1,1,43,204,3,1,57,204,3,1,17,205,2,3,21,205,2,3,60,205,3,3,79,205,2,1,15,206,2,17,19,206,2,2,23,206,17,2,40,207,1,1,45,207,1,3,57,207,1,3,14,208,1,2,38,208,2,4,17,210,1,9,40,210,1,1,14,211,1,6,41,211,1,1,60,212,3,3,78,214,2,1,38,217,2,6,41,217,1,1,14,218,1,2,40,218,1,1,69,218,3,1,68,219,2,1,72,219,1,1,58,220,5,1,67,220,1,3,73,220,1,3,17,221,21,2,40,221,1,1,43,221,1,3,47,221,1,3,55,221,1,3,59,221,4,1,72,221,1,1,44,222,3,2,48,222,7,2,56,222,4,2,17,223,2,1,21,223,2,1,29,223,2,1,33,223,2,1,68,223,1,1,72,223,1,1,44,224,1,3,58,224,1,3,69,224,3,1]],[3,[66,177,19,1,66,178,1,1,72,178,1,1,78,178,1,1,62,180,1,1,18,181,1,1,20,181,1,1,40,181,1,1,42,181,1,1,46,182,1,1,56,182,1,1,26,183,10,2,38,183,1,3,43,183,1,1,36,184,2,1,39,184,1,1,63,184,1,1,35,185,1,1,37,185,1,1,21,187,1,1,24,187,1,1,31,187,1,1,39,187,1,1,77,189,5,1,26,190,3,1,33,190,1,1,38,190,1,1,77,190,2,16,27,191,2,14,44,191,1,1,58,191,1,1,29,193,1,9,79,193,2,1,69,196,3,3,26,197,1,1,79,197,3,1,79,201,2,1,75,202,2,2,26,204,1,1,33,204,1,1,38,204,1,1,44,204,1,1,58,204,1,1,17,205,2,3,21,205,2,4,79,205,3,1,15,206,2,17,19,206,2,3,23,206,17,2,61,206,1,1,40,207,1,1,14,208,1,2,23,208,4,1,38,208,2,4,45,208,1,1,57,208,1,1,40,210,1,1,14,211,1,6,41,211,1,1,61,213,1,1,78,214,2,1,38,217,2,6,41,217,1,1,14,218,1,2,40,218,1,1,69,218,3,1,68,219,1,1,72,219,1,1,58,220,5,1,67,220,1,3,73,220,1,3,17,221,21,2,40,221,1,1,43,221,1,3,48,221,2,3,53,221,2,3,59,221,4,1,66,221,1,1,72,221,1,1,44,222,4,2,50,222,3,2,55,222,5,2,17,223,2,1,21,223,2,1,24,223,4,2,29,223,2,1,33,223,2,1,68,223,1,1,72,223,1,1,44,224,1,3,58,224,1,3,69,224,3,1]],[2,[66,177,19,1,66,178,1,1,72,178,1,1,78,178,1,1,62,180,1,1,18,181,1,1,20,181,1,1,40,181,1,1,42,181,1,1,46,182,1,1,56,182,1,1,20,183,16,1,38,183,3,1,43,183,1,1,26,184,14,1,63,184,1,1,26,185,1,1,30,185,1,1,34,185,5,1,35,186,2,1,38,186,1,1,21,187,1,1,24,187,1,1,31,187,1,1,39,187,1,1,68,188,1,1,72,188,1,1,76,188,1,2,80,188,1,2,77,189,3,1,81,189,1,1,26,190,3,1,33,190,1,1,38,190,1,1,64,190,1,1,77,190,2,16,82,190,1,1,27,191,3,13,44,191,1,1,58,191,1,1,66,191,1,1,79,193,2,1,82,194,1,1,79,195,1,1,69,196,3,3,26,197,1,1,79,197,3,1,82,198,1,1,79,199,1,1,79,201,2,1,75,202,2,2,82,202,1,1,66,203,1,1,73,203,2,1,26,204,3,1,33,204,1,1,38,204,1,1,44,204,1,1,58,204,1,1,64,204,1,1,76,205,1,1,79,205,3,1,15,206,25,2,61,206,1,1,66,206,1,1,70,206,1,1,74,206,1,1,78,206,1,1,82,206,1,1,40,207,1,1,15,208,2,15,19,208,8,1,31,208,1,1,37,208,3,1,45,208,1,1,57,208,1,1,38,209,2,3,40,210,1,1,59,210,1,1,41,211,1,1,17,212,1,1,20,212,1,1,40,212,1,1,61,213,1,1,63,213,1,1,78,214,2,1,69,215,1,1,17,216,1,1,20,216,1,1,43,216,1,1,59,216,1,1,30,217,1,1,34,217,1,1,38,217,2,6,41,217,1,1,63,217,1,1,23,218,3,1,40,218,1,1,69,218,3,1,68,219,1,1,72,219,1,1,43,220,1,4,58,220,5,1,66,220,2,1,73,220,1,3,76,220,1,1,17,221,21,2,40,221,1,1,46,221,11,3,59,221,4,1,67,221,1,2,72,221,1,1,44,222,2,2,57,222,3,2,23,223,1,1,28,223,1,1,68,223,1,1,72,223,1,1,44,224,1,3,58,224,1,3,64,224,1,1,69,224,3,1,63,225,1,1,13,227,1,1,17,227,1,1,21,227,1,1,25,227,1,1,29,227,1,1,33,227,1,1,37,227,1,1,69,227,1,1,44,228,1,1,48,228,1,1,52,228,1,1,56,228,1,1,60,228,1,1]],[1,[14,177,1,1,16,177,1,1,18,177,3,2,40,177,3,2,66,177,19,1,17,178,1,1,45,178,3,1,55,178,2,4,60,178,1,1,66,178,1,1,72,178,1,1,78,178,1,1,15,179,2,1,46,179,2,3,59,179,1,1,68,179,1,1,62,180,1,1,15,181,1,1,17,181,2,1,20,181,1,1,40,181,1,1,42,181,1,2,16,182,1,2,45,182,2,1,56,182,1,1,14,183,1,1,17,183,19,1,37,183,4,1,43,183,1,1,26,184,14,1,46,184,2,4,55,184,2,4,58,184,1,1,63,184,1,1,26,185,1,1,30,185,3,1,34,185,5,2,45,185,1,2,16,186,1,1,31,186,1,2,33,186,1,2,42,186,1,1,59,186,1,3,21,187,1,1,24,187,1,1,30,187,1,2,35,187,1,1,39,187,3,1,43,187,1,1,58,187,1,1,28,188,1,1,37,188,1,1,39,188,1,1,57,188,1,1,65,188,18,1,23,189,1,1,27,189,1,19,31,189,1,2,34,189,1,1,38,189,1,2,76,189,7,1,26,190,1,1,28,190,3,1,32,190,2,1,64,190,1,15,77,190,2,17,82,190,1,17,25,191,1,1,28,191,2,14,40,191,1,1,44,191,1,1,58,191,1,1,66,191,1,1,79,191,1,1,45,192,1,1,79,193,2,1,50,194,3,1,58,194,1,1,26,195,1,1,49,195,1,1,51,195,1,1,53,195,1,1,79,195,1,1,48,196,1,3,50,196,1,1,54,196,1,3,69,196,3,3,25,197,2,1,79,197,3,1,25,198,1,3,49,199,1,1,52,199,2,1,79,199,1,1,50,200,3,1,79,201,2,1,57,202,5,1,75,202,2,2,42,203,1,1,66,203,2,1,73,203,2,1,79,203,1,1,26,204,1,1,30,204,4,1,38,204,1,1,44,204,1,1,58,204,1,1,15,205,1,19,19,205,1,4,23,205,1,4,28,205,1,3,31,205,1,4,35,205,1,3,37,205,1,5,39,205,2,1,61,205,1,3,76,205,1,2,79,205,3,2,14,206,1,1,16,206,3,2,20,206,3,3,24,206,3,3,29,206,2,2,32,206,3,2,36,206,1,2,38,206,2,6,60,206,1,2,62,206,1,1,64,206,12,1,40,207,1,4,57,207,3,1,63,207,1,1,16,208,2,2,45,208,1,1,57,208,1,1,64,208,1,1,33,209,1,1,14,210,1,1,16,210,1,13,59,210,1,1,17,211,4,1,37,211,1,1,41,211,1,1,17,212,1,6,20,212,1,6,40,212,1,1,61,212,1,3,64,212,1,1,57,213,4,1,62,213,2,1,63,214,1,4,76,214,4,1,68,215,5,1,39,216,1,8,43,216,17,1,67,216,1,1,73,216,1,1,14,217,1,1,18,217,2,1,30,217,1,1,34,217,1,1,37,217,2,1,41,217,1,1,66,217,1,1,74,217,1,1,23,218,3,1,31,218,3,1,38,218,1,5,40,218,1,4,64,218,2,1,69,218,3,1,75,218,1,1,17,219,1,4,68,219,2,1,72,219,1,1,76,219,1,5,18,220,2,3,28,220,2,3,35,220,3,3,43,220,1,4,46,220,11,4,58,220,5,1,66,220,2,1,73,220,1,3,20,221,8,2,30,221,5,2,59,221,1,3,62,221,1,1,67,221,1,2,72,221,1,1,14,222,1,1,41,222,1,1,44,222,2,2,57,222,2,2,19,223,1,1,23,223,1,1,27,223,2,1,31,223,1,1,35,223,1,1,40,223,1,1,68,223,1,1,72,223,1,1,44,224,1,3,58,224,1,3,64,224,2,1,69,224,3,1,75,224,1,1,63,225,1,4,66,225,1,1,74,225,1,1,67,226,1,1,73,226,1,1,12,227,29,1,68,227,5,1,41,228,22,1]],[0,[14,177,71,1,14,178,70,1,14,179,60,1,76,179,2,1,14,180,50,7,13,182,1,3,64,182,1,3,15,187,49,2,64,188,19,19,16,189,48,1,25,190,39,15,83,197,1,1,26,205,38,1,15,206,25,1,41,206,23,23,12,207,27,21,40,208,1,2,64,208,2,1,64,209,1,4,39,212,2,5,65,212,1,1,76,214,4,1,68,215,5,13,67,216,1,11,73,216,1,11,66,217,1,9,74,217,1,9,64,218,2,7,75,218,1,7,39,219,2,1,76,219,1,5,40,220,1,1,39,222,1,6,40,223,1,5,30,228,1,1,41,229,1,1,53,229,1,1,61,229,1,1]],[-1,[18,177,25,5,18,182,23,1,19,183,22,1,20,184,21,1,63,187,2,19,18,188,1,3,61,188,2,14,65,188,18,1,17,189,1,2,19,189,1,2,60,189,1,18,65,189,14,18,82,189,1,18,31,192,8,11,79,192,3,1,50,195,3,5,49,196,1,3,53,196,1,3,79,196,3,1,39,197,1,5,83,197,1,1,40,198,1,4,79,200,3,1,59,201,1,6,45,202,3,5,57,202,2,5,62,202,1,4,42,203,3,4,48,203,9,4,37,204,5,1,61,204,1,3,79,204,3,1,36,205,2,18,40,205,2,4,34,206,2,17,38,206,2,1,64,206,1,1,79,206,3,1,12,207,3,2,31,207,3,16,38,207,1,16,63,207,1,11,29,208,2,15,39,208,1,9,42,208,21,1,64,208,3,1,12,209,1,19,40,209,1,2,50,209,1,1,52,209,1,1,64,209,2,4,28,210,1,13,41,210,1,3,27,211,1,12,13,212,2,1,26,212,1,11,40,212,1,10,42,212,21,1,66,212,1,1,25,213,1,10,50,213,1,1,52,213,1,1,76,214,4,1,24,215,1,8,68,215,5,2,13,216,2,1,41,216,22,1,67,216,1,1,73,216,1,1,41,217,1,2,43,217,18,8,66,217,1,1,69,217,3,9,74,217,1,1,39,218,1,3,64,218,2,1,67,218,2,7,72,218,2,7,75,218,1,1,23,219,1,4,76,219,1,5,13,220,2,1,41,220,2,1,61,220,6,1,74,220,2,1,41,221,1,2,66,221,1,2,74,221,1,2,21,222,2,1,39,222,1,1,40,223,1,2,13,224,27,1,41,224,2,1,61,224,6,1,74,224,2,1,63,225,1,4,66,225,1,1,74,225,1,1,67,226,1,1,73,226,1,1,13,227,28,1,68,227,5,1,30,228,1,1,41,228,22,1,41,229,1,1,53,229,1,1,61,229,1,1]],[-2,[20,177,21,6,65,188,4,1,72,188,1,1,76,188,1,1,80,188,1,1,62,189,3,1,62,190,2,2,65,190,1,1,70,190,1,1,75,190,1,1,82,190,1,1,31,192,8,11,62,192,1,3,80,192,1,1,82,194,1,1,65,195,1,1,70,195,1,1,75,195,1,1,80,196,1,1,82,197,2,1,61,198,1,4,82,198,1,1,65,200,1,1,70,200,1,1,75,200,1,1,80,200,1,1,82,200,1,1,60,202,1,4,82,202,1,1,59,203,1,2,42,204,7,1,56,204,3,1,80,204,1,1,38,205,1,2,45,205,1,1,48,205,9,1,65,205,1,1,70,205,1,2,75,205,1,1,37,206,1,1,40,206,2,2,66,206,1,1,68,206,1,1,74,206,1,1,76,206,1,1,78,206,1,1,82,206,1,1,35,207,2,1,39,207,1,6,32,208,2,1,40,208,1,5,44,208,1,1,48,208,1,1,52,208,1,1,56,208,1,1,60,208,1,1,65,208,3,1,31,209,2,1,38,209,1,3,63,209,1,1,65,209,2,4,30,210,1,1,35,210,1,1,29,211,1,1,41,211,1,1,28,212,1,1,44,212,1,1,48,212,1,1,52,212,1,1,56,212,1,1,60,212,1,1,67,212,1,1,27,213,1,2,63,213,1,1,75,214,5,1,26,215,1,2,30,215,1,1,35,215,1,1,40,215,1,8,69,215,1,1,39,216,1,1,68,216,1,1,72,216,1,1,25,217,1,4,38,217,1,3,63,217,1,1,39,218,1,4,64,218,1,1,30,220,1,1,35,220,1,1,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,24,221,1,2,76,222,1,1,24,224,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,17,227,1,1,21,227,1,1,23,227,1,1,25,227,1,1,29,227,3,1,33,227,1,1,37,227,1,1,39,227,1,1,63,227,1,1,69,227,1,1,71,227,1,1,30,228,1,1,41,228,1,2,44,228,1,1,46,228,1,1,48,228,1,1,52,228,3,1,56,228,1,1,60,228,3,1,53,229,1,1,61,229,1,1]],[-3,[20,177,21,6,72,188,1,1,76,188,1,1,80,188,1,1,64,190,2,1,70,190,1,1,75,190,1,1,82,190,1,1,31,192,8,11,78,192,1,1,80,192,1,1,82,194,1,1,65,195,1,1,70,195,1,1,75,195,1,1,80,196,1,1,82,197,2,1,82,198,1,1,65,200,1,1,70,200,1,1,75,200,1,1,80,200,1,1,82,202,1,1,60,204,1,2,80,204,1,1,45,205,1,1,65,205,1,1,70,205,1,2,75,205,1,2,40,206,1,3,66,206,1,1,69,206,1,1,74,206,1,1,78,206,1,1,82,206,1,1,39,207,1,5,41,207,1,1,48,207,1,2,44,208,1,1,52,208,1,1,56,208,1,1,60,208,1,1,65,208,4,1,80,208,1,1,63,209,1,1,66,209,2,4,32,210,1,1,35,210,1,1,38,210,1,1,40,210,1,3,41,211,1,1,44,212,1,1,48,212,1,1,52,212,1,1,56,212,1,1,60,212,1,1,65,212,1,1,68,212,1,1,75,212,1,1,63,213,1,1,75,214,1,1,78,214,2,1,83,214,1,1,30,215,1,1,35,215,1,1,40,215,1,4,69,215,1,1,68,216,1,1,72,216,1,1,26,217,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,24,224,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,17,227,1,1,21,227,1,1,25,227,1,1,29,227,2,1,33,227,1,1,37,227,1,1,69,227,1,1,30,228,1,1,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,53,229,1,1,61,229,1,1]],[-4,[75,195,1,1,82,198,1,1,65,200,1,1,70,200,1,1,75,200,1,1,80,200,1,1,82,202,1,1,80,204,1,1,65,205,1,1,70,205,1,2,75,205,1,2,66,206,1,1,69,206,1,1,71,206,1,1,74,206,1,1,78,206,1,1,82,206,1,1,40,208,1,1,44,208,1,1,60,208,1,1,65,208,1,1,67,208,2,5,80,208,1,1,39,209,1,3,58,209,1,1,63,209,1,1,35,210,1,1,38,210,1,1,40,210,1,3,41,211,1,1,44,212,1,1,48,212,1,1,52,212,1,1,56,212,1,1,60,212,1,1,65,212,1,1,75,212,1,1,63,213,1,1,71,213,3,1,76,213,7,1,42,214,1,1,70,214,1,1,74,214,2,1,78,214,2,2,83,214,2,1,30,215,1,1,35,215,1,1,40,215,1,4,69,215,1,1,71,215,3,1,76,215,2,1,80,215,3,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,21,227,1,1,25,227,1,1,29,227,2,2,33,227,1,1,37,227,1,1,69,227,1,1,27,228,2,1,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,26,229,1,1,30,229,1,1,53,229,1,1,61,229,1,1,27,230,3,1]],[-5,[70,200,1,1,75,200,1,1,80,200,1,1,82,202,1,1,80,204,1,1,70,205,1,8,75,205,1,8,66,206,1,1,69,206,1,7,71,206,4,7,78,206,1,1,82,206,1,1,65,208,1,1,68,208,1,5,76,208,5,2,63,209,1,1,38,210,3,1,39,211,3,1,40,212,1,1,44,212,1,1,48,212,1,1,52,212,1,1,56,212,1,1,60,212,1,1,65,212,1,1,63,213,1,1,71,213,3,3,76,213,7,3,70,214,1,1,74,214,2,1,83,214,1,1,30,215,1,1,35,215,1,1,40,215,1,4,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,25,227,1,1,29,227,2,3,33,227,1,1,37,227,1,1,69,227,1,1,27,228,2,3,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,26,229,1,1,53,229,1,1,61,229,1,1,29,230,1,1]],[-6,[82,202,1,1,80,204,1,1,70,205,1,2,75,205,1,1,69,206,1,1,73,206,2,1,78,206,1,1,82,206,1,1,65,208,1,1,69,208,1,1,73,208,1,1,77,208,1,2,80,208,1,2,63,209,1,1,40,210,1,3,39,211,1,1,41,211,1,1,44,212,1,1,48,212,1,1,52,212,1,1,56,212,1,1,60,212,1,1,65,212,1,1,69,212,1,1,73,212,1,1,63,213,1,1,78,214,1,1,30,215,1,1,35,215,1,1,40,215,1,4,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,25,227,1,1,29,227,2,1,33,227,1,1,37,227,1,1,69,227,1,1,30,228,1,1,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,53,229,1,1,61,229,1,1]],[-7,[82,202,1,1,80,204,1,1,70,205,1,2,75,205,1,1,73,206,2,1,78,206,1,1,82,206,1,1,69,208,1,1,73,208,1,1,77,208,1,2,80,208,1,2,39,211,3,1,40,212,1,1,44,212,1,1,60,212,1,1,65,212,1,1,69,212,1,1,73,212,1,1,63,213,1,1,78,214,1,1,35,215,1,1,40,215,1,3,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,28,224,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,25,227,1,1,29,227,2,1,33,227,1,1,37,227,1,1,69,227,1,1,30,228,1,1,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,53,229,1,1,61,229,1,1]],[-8,[74,206,1,1,78,206,1,1,82,206,1,1,73,208,1,1,77,208,1,2,80,208,1,2,65,212,1,1,69,212,1,1,73,212,1,1,63,213,1,1,78,214,1,1,35,215,1,1,40,215,1,3,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,30,220,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,29,227,2,1,33,227,1,1,37,227,1,1,69,227,1,1,30,228,1,1,41,228,1,2,44,228,1,1,48,228,1,1,52,228,2,1,56,228,1,1,60,228,2,1,53,229,1,1,61,229,1,1]],[-9,[82,206,1,1,73,208,1,1,77,208,1,2,80,208,1,2,69,212,1,1,73,212,1,1,63,213,1,1,78,214,1,1,35,215,1,1,40,215,1,3,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,33,227,1,1,37,227,1,1,69,227,1,1,44,228,1,1,48,228,1,1,52,228,1,1,56,228,1,1,60,228,1,1]],[-10,[82,206,1,1,77,208,1,2,80,208,1,2,69,212,1,1,73,212,1,1,63,213,1,1,78,214,1,1,40,215,1,3,69,215,1,1,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,32,224,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,33,227,1,1,37,227,1,1,69,227,1,1,44,228,1,1,48,228,1,1,52,228,1,1,56,228,1,1,60,228,1,1]],[-11,[77,209,1,1,80,209,1,1,73,212,1,1,78,214,1,1,69,215,1,1,40,216,1,2,68,216,1,1,72,216,1,1,39,217,1,5,63,217,1,1,38,218,1,1,35,220,1,1,40,220,1,3,45,220,1,1,50,220,1,1,55,220,1,1,60,220,1,1,64,220,1,1,70,220,1,1,76,220,1,1,36,224,1,1,40,224,1,1,44,224,1,1,48,224,1,1,52,224,1,1,56,224,1,1,60,224,1,1,64,224,1,1,63,225,1,1,70,225,1,1,33,227,1,1,37,227,1,1,69,227,1,1,44,228,1,1,48,228,1,1,52,228,1,1,56,228,1,1,60,228,1,1]],[-12,[48,224,1,1,52,224,1,1,56,224,1,1,63,225,1,1,70,225,1,1,48,228,1,1,52,228,1,1,56,228,1,1,60,228,1,1]]],"obl":[8,153,92,230],"n":{"z":0,"o":0,"s":12,"b":79,"e":11},"sype":0}/*KONEC*/
const POUT_BRANA = [51, 1, 152, 0]          // sem se přesune, kdo by překážel
const POUT_BOX = [12, 157, 93, 231, -20, 62] // staveniště: x0, z0, x1, z1, výška od, do
const POUT_VAHA = 240, POUT_MS = 6, POUT_PRIKAZ = 8   // na jeden krok (každý druhý tik): bloků, nejvýš milisekund, cena příkazu v blocích
const POUT_FAZE = ['zazdit', 'kopat', 'dohled', 'oblozit', 'stare', 'stavba', 'dosyp', 'oprava', 'entity']
const POUT_FCE = { zazdit: 'z', oblozit: 'o', stare: 's', stavba: 'b', oprava: 'b', entity: 'e' }
const POUT_TEXT = { nacist: 'chystají se dělníci', kontrola: 'vyměřuje se místo', zazdit: 'zpevňuje se půda', kopat: 'kácí se stromy', dohled: 'uklízí se větve', oblozit: 'upravuje se břeh', stare: 'bourá se stará pouť', stavba: 'tesá se molo', dosyp: 'zametá se', oprava: 'dodělávají se drobnosti', entity: 'nastupuje obsluha' }
const POUT_PORADI = ['nacist', 'kontrola'].concat(POUT_FAZE)
let LOM = null, LOM_CHYBA = false, LOM_TED = false
MODULY.pout = MODULY.pout || []   // zavolá se po postavení nové pouti: f(server)
const poutQ = () => {
  let m = D.mesto.join(' '); if (!D.pout || D.pout.m !== m) D.pout = { m: m }   // město jinde = i pouť jinde
  return D.pout
}
const poutHotova = () => !!(D && D.pout && D.mesto && !LOM && D.pout.v === POUT.v && D.pout.e === POUT.e)
const poutStoji = () => !!(D && D.pout && D.mesto && D.pout.v === POUT.v)
const poutBezi = () => LOM !== null
const poutUzemi = (a, b, c, okraj) => !!(D.pout && D.pout.ok) && b >= -26 && b <= 60 && a >= 12 - okraj && a < 85 + okraj && c >= 177 - okraj && c < 231 + okraj
const poutSpravci = (server, t) => { console.info('bombovo_mesto: pouť: ' + (t.getString ? t.getString() : t)); server.players.forEach(p => { if (p.hasPermissions(2)) p.tell(t) }) }
const poutKusy = () => { let m = D.mesto, o = POUT.obl, k = []; for (let x = (m[0] + o[0]) >> 4; x <= (m[0] + o[2]) >> 4; x++) for (let z = (m[2] + o[1]) >> 4; z <= (m[2] + o[3]) >> 4; z++) k.push([x, z]); return k }
const poutDrz = (server, co, k) => vOW(server, 'forceload ' + co + ' ' + k[0] * 16 + ' ' + k[1] * 16)
const poutRozbal = a => { let v = []; a.forEach(r => { for (let i = 0; i < r[1].length; i += 4) v.push([r[1][i], r[0], r[1][i + 1], r[1][i] + r[1][i + 2] - 1, r[1][i + 1] + r[1][i + 3] - 1]) }); return v }   // [x0, y, z0, x1, z1]
let poutKop_ = null, poutZkus_ = null
const poutKop = () => poutKop_ || (poutKop_ = poutRozbal(POUT.kop)), poutZkus = () => poutZkus_ || (poutZkus_ = poutKop().concat(poutRozbal(POUT.zkus)))

// Co na místě vadí: 1 = zjevně postavil hráč, 2 = má obsah nebo je to stroj (truhla, postel…), 0 = příroda. Rozhodují štítky a vlastnosti bloku, ne seznam;
// seznam jsou jen bloky, které na místě opravdu rostly, a běžná vanilla příroda.
const POUT_PRIRODA = /*PR*/["aeroscapes:aerolite","autumnity:autumn_crocus","autumnity:maple_leaves","autumnity:maple_log","autumnity:orange_maple_leaf_pile","autumnity:orange_maple_leaves","autumnity:red_maple_leaf_pile","autumnity:red_maple_leaves","create:deepslate_zinc_ore","create:veridium","create:zinc_ore","create_mf:sulfur_ore","create_new_age:magnetite_block","create_new_age:thorium_ore","crittersandcompanions:silk_cocoon","farm_and_charm:wild_nettle","farm_and_charm:wild_potatoes","fossil:amber_ore","fossil:fossil_dripstone","fossil:fossil_stone","fruitsdelight:apple_leaves","luminousworld:buttercups","luminousworld:rocks","luminousworld:sunset_petunias","luminousworld:white_petunias","luminousworld:whiteoakleaves","luminousworld:whiteoaklog","luminousworld:yellow_grassflowers","mekanism:block_salt","mekanism:deepslate_tin_ore","mekanism:lead_ore","mekanism:osmium_ore","mekanism:tin_ore","minecraft:air","minecraft:allium","minecraft:amethyst_block","minecraft:amethyst_cluster","minecraft:andesite","minecraft:azalea","minecraft:azure_bluet","minecraft:bamboo","minecraft:basalt","minecraft:bedrock","minecraft:bee_nest","minecraft:big_dripleaf","minecraft:big_dripleaf_stem","minecraft:birch_leaves","minecraft:birch_log","minecraft:blackstone","minecraft:blue_ice","minecraft:blue_orchid","minecraft:brown_mushroom","minecraft:brown_mushroom_block","minecraft:brown_terracotta","minecraft:bubble_column","minecraft:budding_amethyst","minecraft:cactus","minecraft:calcite","minecraft:cave_air","minecraft:clay","minecraft:coal_ore","minecraft:coarse_dirt","minecraft:cocoa","minecraft:copper_ore","minecraft:cornflower","minecraft:dandelion","minecraft:dead_bush","minecraft:deepslate","minecraft:diamond_ore","minecraft:diorite","minecraft:dirt","minecraft:dripstone_block","minecraft:fern","minecraft:flowering_azalea","minecraft:glow_lichen","minecraft:gold_ore","minecraft:granite","minecraft:grass_block","minecraft:gravel","minecraft:hanging_roots","minecraft:ice","minecraft:infested_deepslate","minecraft:infested_stone","minecraft:iron_ore","minecraft:jungle_leaves","minecraft:jungle_log","minecraft:kelp","minecraft:kelp_plant","minecraft:large_amethyst_bud","minecraft:large_fern","minecraft:lava","minecraft:light_gray_terracotta","minecraft:lilac","minecraft:lily_of_the_valley","minecraft:lily_pad","minecraft:magma_block","minecraft:mangrove_roots","minecraft:medium_amethyst_bud","minecraft:melon","minecraft:moss_block","minecraft:moss_carpet","minecraft:mud","minecraft:muddy_mangrove_roots","minecraft:mushroom_stem","minecraft:mycelium","minecraft:oak_leaves","minecraft:oak_log","minecraft:obsidian","minecraft:orange_terracotta","minecraft:orange_tulip","minecraft:oxeye_daisy","minecraft:packed_ice","minecraft:peony","minecraft:pink_petals","minecraft:pink_tulip","minecraft:podzol","minecraft:pointed_dripstone","minecraft:poppy","minecraft:powder_snow","minecraft:pumpkin","minecraft:raw_copper_block","minecraft:raw_iron_block","minecraft:red_mushroom","minecraft:red_mushroom_block","minecraft:red_sand","minecraft:red_sandstone","minecraft:red_terracotta","minecraft:red_tulip","minecraft:redstone_ore","minecraft:rooted_dirt","minecraft:rose_bush","minecraft:sand","minecraft:sandstone","minecraft:sculk","minecraft:sculk_vein","minecraft:seagrass","minecraft:short_grass","minecraft:small_amethyst_bud","minecraft:small_dripleaf","minecraft:smooth_basalt","minecraft:snow","minecraft:snow_block","minecraft:spore_blossom","minecraft:stone","minecraft:sugar_cane","minecraft:sunflower","minecraft:sweet_berry_bush","minecraft:tall_grass","minecraft:tall_seagrass","minecraft:terracotta","minecraft:tuff","minecraft:vine","minecraft:void_air","minecraft:water","minecraft:white_terracotta","minecraft:white_tulip","minecraft:yellow_terracotta","pamhc2crops:shadedgarden","pamhc2trees:pamapricot","pamhc2trees:pamlychee","quark:hollow_birch_log","quark:hollow_oak_log","vinery:red_grape_bush","vinery:white_grape_bush"]/*KONEC*/
const POUT_STITKY = (() => {
  let q = a => a
  return {
    priroda: q(['minecraft:leaves', 'minecraft:saplings', 'minecraft:flowers', 'minecraft:replaceable', 'minecraft:dirt', 'minecraft:sand', 'minecraft:base_stone_overworld', 'minecraft:base_stone_nether', 'minecraft:overworld_carver_replaceables', 'minecraft:stone_ore_replaceables', 'minecraft:deepslate_ore_replaceables', 'minecraft:coral_blocks', 'minecraft:corals', 'minecraft:wall_corals', 'minecraft:coral_plants', 'minecraft:ice', 'minecraft:snow', 'minecraft:cave_vines', 'minecraft:crops', 'c:ores', 'c:stones', 'c:gravels', 'c:sands']),
    kmeny: q(['minecraft:logs']),
    hrac: q(['minecraft:planks', 'minecraft:wool', 'minecraft:wool_carpets', 'minecraft:stairs', 'minecraft:slabs', 'minecraft:fences', 'minecraft:fence_gates', 'minecraft:walls', 'minecraft:doors', 'minecraft:trapdoors', 'minecraft:beds', 'minecraft:buttons', 'minecraft:pressure_plates', 'minecraft:all_signs', 'minecraft:rails', 'minecraft:candles', 'minecraft:banners', 'minecraft:stone_bricks', 'minecraft:flower_pots', 'minecraft:anvil', 'minecraft:cauldrons', 'minecraft:campfires', 'c:glass_blocks', 'c:glass_panes', 'c:bookshelves', 'c:player_workstations/crafting_tables', 'c:chests', 'c:barrels', 'c:cobblestones/normal'])
  }
})()
const POUT_RUKA = /(^|_)(planks?|bricks?|tiles?|stairs?|slabs?|fence|gate|walls?|glass|panes?|concrete|wool|lanterns?|lamp|torch|rails?|tracks?|polished|cut|smooth|chiseled|stripped|cobbled|potted|sign|banner|(trap)?door|button|plate|lever|ladder|scaffolding|bed|chain|bars|framed|pillar|crate|barrel|chest|table|chair|bench|casing|machine|pipe|cable|shaft|cogwheel|hopper|repeater|comparator|piston|tnt|candle|campfire|beacon|anvil|cauldron|farmland|bookshelf)(_|$)|^cobblestone$|^redstone_wire$|^dirt_path$/
const POUT_ROSTE = /_ore$|(^|_)(leaves|sapling|grass|fern|vines?|flowers?|petals|mushroom|bush|crop|plant|weed|moss|coral|fan|lichen|roots?|berry|berries|reeds?|lily|tulip|nettle)(_|$)|leaf_pile|leaves$|_(log|stem)$|^cobweb$|^(?!.*(cobble|lode|grind|mill|whet))[a-z_]*stone$|^(crimsite|asurine|ochrum|scoria|scorchia|veridium|aerolite)$/
const POUT_ZNAM = {}
POUT_PRIRODA.concat(['minecraft:mossy_cobblestone']).forEach(x => { POUT_ZNAM[x] = 0 })   // omšelé balvany v lese
const poutDruh = (id, b) => {
  let v = POUT_ZNAM[id]; if (v !== undefined) return v
  let n = id.slice(id.indexOf(':') + 1), roste = (POUT_ROSTE.test(n) || /^pamhc2(trees|crops):|^fossil:.*(fossil|ore|amber)/.test(id)) && !POUT_RUKA.test(n)
  v = roste ? 0 : 1
  try {
    let s = b.blockState, ma = {}; s.getTags().toList().forEach(t => { ma[String(t.location())] = true }); let je = k => POUT_STITKY[k].some(t => ma[t])
    if (s.hasBlockEntity()) v = NEVADI.indexOf(id) >= 0 || roste || /suspicious_|cocoon|_nest$/.test(n) ? 0 : 2
    else if (/carpet$/.test(n)) v = /moss|leaf|leaves|pine|needle|petal|flower|mycelium/.test(n) ? 0 : 1
    else if (je('hrac')) v = 1
    else if (je('kmeny')) v = /stripped|wood$/.test(n) ? 1 : 0
    else if (/coral/.test(n)) v = 0
    else if (POUT_RUKA.test(n)) v = 1
    else if (roste || je('priroda')) v = 0
    else v = Number(s.getBlock().defaultDestroyTime()) <= 0.25 && Number(s.getBlock().defaultDestroyTime()) >= 0 ? 0 : 1   // co se utrhne rukou, je kytka
  } catch (e) { console.warn('bombovo_mesto: pouť: nepoznám ' + id + ': ' + e) }
  POUT_ZNAM[id] = v; return v
}
const poutVadi = (x, y, z, id, druh) => { if (druh === 2) LOM.obsah.push([x, y, z, id]); if (LOM.cizi.length < 8) LOM.cizi.push([x, y, z, id]); LOM.vadi++ }
// Projde bloky v kvádrech, kolik stihne za POUT_MS. f(x, y, z, id, číslo kvádru, blok) vrátí true, když se má na zbytek kvádru vykašlat.
const poutProjdi = (kv, f) => {
  let l = svet(LOM.server), m = D.mesto, zac = ted(), n = 0
  while (LOM.i < kv.length) {
    let q = kv[LOM.i], x = LOM.x === undefined ? q[0] : LOM.x, z = LOM.z === undefined ? q[2] : LOM.z
    let b = l.getBlock(m[0] + x, m[1] + q[1] - 1, m[2] + z)
    if (f(x, q[1], z, String(b.id), LOM.i, b)) { x = q[3]; z = q[4] }
    if (++x > q[3]) { x = q[0]; if (++z > q[4]) { LOM.i++; LOM.x = LOM.z = undefined; if (++n % 4 === 0 && ted() - zac >= POUT_MS) return false; continue } }
    LOM.x = x; LOM.z = z
    if (++n % 32 === 0 && ted() - zac >= POUT_MS) return false
  }
  return true
}
const poutPrazdno = id => id === 'minecraft:air' || id === 'minecraft:cave_air' || id === 'minecraft:void_air'
// Truhly a stroje, které se při vynucené stavbě nechávají stát: kvádr [x0, y0, z0, x1, y1, z1] se kolem nich rozdělí.
const poutObejdi = q => {
  let ch = D.pout.chran, fr = [q], v = []; if (!ch) return fr
  while (fr.length) {
    let k = fr.pop(), c = null; for (let i = 0; i < ch.length && !c; i++) { let h = ch[i]; if (h[0] >= k[0] && h[0] <= k[3] && h[1] >= k[1] && h[1] <= k[4] && h[2] >= k[2] && h[2] <= k[5]) c = h }
    if (!c) { v.push(k); continue }
    let z = k.slice()   // odřízne části před a za chráněným blokem v každé ose, zbude jen on sám
    for (let o = 0; o < 3; o++) {
      if (c[o] > z[o]) { let a = z.slice(); a[o + 3] = c[o] - 1; fr.push(a) }
      if (c[o] < z[o + 3]) { let a = z.slice(); a[o] = c[o] + 1; fr.push(a) }
      z[o] = z[o + 3] = c[o]
    }
  }
  return v
}
const poutChran = (x, y, z) => !!D.pout.chran && D.pout.chran.some(c => c[0] === x && c[1] === y && c[2] === z)
const poutFill = (server, q, blok) => { let m = D.mesto; poutObejdi(q).forEach(k => vOW(server, 'fill ' + (m[0] + k[0]) + ' ' + (m[1] + k[1] - 1) + ' ' + (m[2] + k[2]) + ' ' + (m[0] + k[3]) + ' ' + (m[1] + k[4] - 1) + ' ' + (m[2] + k[5]) + ' ' + blok)) }
const poutVykop = (server, q) => { poutFill(server, [q[0], q[1], q[2], q[3], q[1], q[4]], 'minecraft:air'); return (q[3] - q[0] + 1) * (q[4] - q[2] + 1) + POUT_PRIKAZ }
let poutPrikazy_ = null
const poutPrikazy = () => poutPrikazy_ || (poutPrikazy_ = JSON.parse(String(JsonIO.readString('kubejs/data/bombovo/pout/prikazy.json'))))
// Spustí jednu dávku stavby. Když by přepsala nechanou truhlu, položí se její příkazy po jednom a kolem truhly.
const poutDavka = (server, n) => {
  if (!D.pout.chran) { velFce(server, n); return }
  let l = poutPrikazy()[n].map(c => { let p = c.split(' '), k = p[0] === 'fill' ? 6 : 3, q = p.slice(1, 1 + k).map((v, i) => Math.floor(Number(v.slice(1) || 0)) + (i % 3 === 1 ? 1 : 0)); return [k === 6 ? q : q.concat(q), p.slice(1 + k).join(' ')] })
  if (!l.some(x => D.pout.chran.some(c => c[0] >= x[0][0] && c[0] <= x[0][3] && c[1] >= x[0][1] && c[1] <= x[0][4] && c[2] >= x[0][2] && c[2] <= x[0][5]))) { velFce(server, n); return }
  l.forEach(x => poutFill(server, x[0], x[1]))
}
const poutFazi = f => { LOM.f = f; LOM.i = 0; LOM.n = 0; LOM.x = LOM.z = undefined; if (f !== 'kontrola' && f !== 'entity') { let q = poutQ(); q.f = f; q.i = 0; uloz(LOM.server) } }
const poutUvolni = server => {   // jen co se samo načetlo; trofeje si svoje kusy zase přidrží
  let k = LOM.kusy; LOM = null; k.forEach(q => poutDrz(server, 'remove', q)); server.runCommandSilent('function stavby:trofeje_priprav')
}
const poutSvet = c => [D.mesto[0] + c[0], D.mesto[1] + c[1] - 1, D.mesto[2] + c[2], c[3]]
const poutRadky = (c, n) => c.slice(0, n).map(q => Text.gray(' • ' + q[0] + ' ' + q[1] + ' ' + q[2] + '  ' + q[3])).concat(c.length > n ? [Text.gray(' • a ještě ' + (c.length - n) + '×')] : [])
const poutOdmitni = server => {
  let q = poutQ(); q.cizi = LOM.cizi.slice(0, 5).map(poutSvet); q.vadi = LOM.vadi; q.cv = POUT.v; delete q.f; delete q.i; delete q.sila; uloz(server); poutUvolni(server)
  LOM_CHYBA = true; poutRekniCizi(server, null)
}
const poutVadiTed = () => { let q = poutQ(); return !!q.cizi && q.cv === POUT.v }   // co vadilo starší verzi, nové vadit nemusí
const poutRekniCizi = (server, komu) => {
  let q = poutQ(); if (!poutVadiTed()) return
  let r = [Text.red('Novou pouť zatím nestavím: na jejím místě je něco postavené (' + q.vadi + '×). Nic jsem nezboural.')].concat(poutRadky(q.cizi, 5), [Text.yellow('Postavit i tak: /mesto modul pout vynutit').append(Text.gray(' (truhly a stroje nechám stát)')), Text.gray('Nebo to odkliď a napiš: /mesto modul pout start')])
  r.forEach(t => komu ? komu.tell(t) : poutSpravci(server, t))
}
const poutZacni = (server, jen) => {
  let q = poutQ(); LOM = { server: server, f: 'nacist', i: 0, n: 0, kusy: poutKusy(), nk: 0, ceka: 0, prvni: true, cizi: [], obsah: [], vadi: 0, jen: !!jen, od: ted(), minule: 0, nej: 0, kdo: jen || null }
  if (!jen) { delete q.cizi; delete q.vadi; delete q.cv }
}
const poutCo = () => {   // čím začít, až jsou kusy světa načtené
  let q = poutQ()
  if (LOM.jen) return poutFazi('kontrola')
  if (q.v === POUT.v && !q.f) return poutFazi('entity')
  if (!q.ok) return poutFazi('kontrola')
  // Po pádu serveru mohl svět zůstat o kousek pozadu za daty. Zpevnění je hned, kácení pokračuje, kde skončilo, a dohled pak všechno přeměří.
  if (q.vv !== POUT.v) { q.vv = POUT.v; delete q.f }
  let f = q.f, i = q.i || 0
  poutFazi('zazdit'); LOM.pak = f === 'kopat' ? ['kopat', Math.min(i, poutKop().length)] : f && f !== 'zazdit' ? ['dohled', 0] : null
  if (f && f !== 'zazdit') { q.f = f === 'kopat' ? f : 'dohled'; q.i = f === 'kopat' ? i : 0; uloz(LOM.server) }
  LOM.server.runCommandSilent('kill @e[tag=bb_pout]')   // kdyby tu už nová pouť stála a jen se předělává
}
const poutDalsi = server => {
  let q = poutQ(), f = LOM.f
  if (f === 'zazdit' && LOM.pak) { let a = LOM.pak; LOM.pak = null; poutFazi(a[0]); LOM.i = q.i = a[1]; return }
  if (f === 'entity') { poutHotovo(server); return }
  if (f === 'oprava') { q.v = POUT.v; delete q.f; delete q.i; delete q.vv }
  poutFazi(POUT_FAZE[POUT_FAZE.indexOf(f) + 1])
}
const poutHotovo = server => {
  let q = poutQ(), t = Math.round((ted() - LOM.od) / 1000), nej = LOM.nej; q.e = POUT.e; q.v = POUT.v; uloz(server); poutUvolni(server)
  modulySpust('pout', server); server.scheduleInTicks(5, () => { if (zivy()) vsechnyTabule(server) })
  server.runCommandSilent('save-all')   // aby po pádu serveru data netvrdila něco jiného než svět
  server.tell(zlata('🎡 Nová pouť je otevřená! ').append(Text.gray('Vchod je tam, kde dřív, a za ním je teď molo u jezera.')))
  console.info('bombovo_mesto: pouť hotová za ' + t + ' s, nejdelší krok ' + nej + ' ms')
}
const poutUklidLidi = server => {   // kdo stojí na staveništi, toho postavíme k bráně
  let m = D.mesto, b = POUT_BOX
  server.players.forEach(p => {
    if (!jeOW(p.level) || p.isSpectator() || p.isCreative() || !p.isAlive()) return
    let x = p.x - m[0], y = p.y - m[1], z = p.z - m[2]
    if (x < b[0] || x >= b[2] || z < b[1] || z >= b[3] || y < b[4] || y > b[5]) return
    if (p.isPassenger()) p.stopRiding()
    presun(p, POUT_BRANA[0], POUT_BRANA[1], POUT_BRANA[2], POUT_BRANA[3]); p.fallDistance = 0; p.setStatusMessage(st('Tady se staví, počkej chvilku u brány.', 'yellow'))
  })
}
// Kolik která část zabere (zhruba v krocích), podle toho běží procenta.
const poutVahy = () => { let n = POUT.n, k = poutKop().length; return { nacist: 110, kontrola: 5 + poutZkus().length / 30, zazdit: n.z + 1, kopat: 1 + k / 12, dohled: 2 + k / 25, oblozit: n.o + 1, stare: n.s + 1, stavba: n.b + 1, dosyp: POUT.sype ? 32 + k / 24 : 1, oprava: n.b + 1, entity: n.e + 2 } }
const poutProc = () => {
  if (!LOM) return poutHotova() ? 100 : 0
  let f = LOM.f, w = poutVahy(), pred = 0, vse = 0, c = f === 'nacist' ? LOM.kusy.length * 3 : f === 'kontrola' ? poutZkus().length : f === 'kopat' || f === 'dohled' || f === 'dosyp' ? poutKop().length : POUT.n[POUT_FCE[f]]
  POUT_PORADI.forEach(k => { vse += w[k]; if (POUT_PORADI.indexOf(k) < POUT_PORADI.indexOf(f)) pred += w[k] })
  return Math.floor(100 * (pred + w[f] * Math.min(1, (f === 'nacist' ? LOM.nk : LOM.i) / Math.max(1, c))) / vse)
}
const poutLista = server => {
  let m = D.mesto, t = st('Pouť se přestavuje: ' + POUT_TEXT[LOM.f] + '   ', 'gold').append(st(poutProc() + ' %', 'yellow'))
  server.players.forEach(p => { if (jeOW(p.level) && Math.abs(p.x - m[0] - 51) < 75 && Math.abs(p.z - m[2] - 185) < 75 && !IN_HRA[String(p.uuid)]) p.setStatusMessage(t) })
}
const poutKlid = () => !D.stavi && !STAVIM2 && !NACITAM && D.postavy2 === POSTAVY2_VERZE && D.velV === VEL_VERZE && !S && !(A && A.stav !== 'cekani') && !Object.keys(IN_HRA).length   // během her se nestaví
const poutKrok = server => {
  let L = LOM, t = server.tickCount
  if (!poutKlid()) { L.pauza = true; return }
  if (L.pauza) { L.pauza = false; L.nk = 0; L.minule = 0 }   // kusy světa mezitím mohl uvolnit někdo jiný (aréna), proto je přidržíme znovu
  if (t % 20 === 0) { if (!L.jen) poutLista(server); if (L.f === 'kopat') { poutQ().i = L.i; if (t % 100 === 0) uloz(server) } }
  if (t % 10 === 0 && !L.jen && L.f !== 'nacist' && L.f !== 'kontrola' && poutQ().v !== POUT.v) poutUklidLidi(server)
  if (t % 2) return
  let zac = ted(), mezera = L.minule ? zac - L.minule : 0; L.minule = zac
  if (mezera > 160 && L.nk >= L.kusy.length && (L.vynech = (L.vynech || 0) + 1) % 4) return   // server nestíhá: jen každý čtvrtý krok
  if (L.nk < L.kusy.length) { poutDrz(server, 'add', L.kusy[L.nk++]); if (L.nk === L.kusy.length && L.prvni) { L.prvni = false; L.ceka = t + 160 } return }   // 8 s, ať se stihnou načíst i entity
  if (t < L.ceka) return
  if (L.f === 'nacist') { poutCo(); return }
  if (L.f === 'kontrola') {
    if (!poutProjdi(poutZkus(), (x, y, z, id, i, b) => { let v = poutDruh(id, b); if (v) poutVadi(x, y, z, id, v); return false })) return
    if (L.jen) { let kdo = L.kdo, v = L.vadi, c = L.cizi.map(poutSvet); poutUvolni(server); kdo.tell(v ? Text.red('Na místě je něco postavené (' + v + '×), sama se stavba nespustí:') : Text.green('Místo je volné, stavět se může.')); poutRadky(c, 8).forEach(t => kdo.tell(t)); return }
    let q = poutQ()
    if (L.vadi && !q.sila) { poutOdmitni(server); return }
    if (L.obsah.length > 200) { poutSpravci(server, Text.red('Na místě je ' + L.obsah.length + ' truhel a strojů, to už obejít neumím. Odnes je prosím.')); poutOdmitni(server); return }
    if (L.obsah.length) { poutPrikazy(); q.chran = L.obsah.map(c => c.slice(0, 3)); [Text.yellow('Tohle nechávám stát, protože v tom něco může být (' + L.obsah.length + '×):')].concat(poutRadky(L.obsah.map(poutSvet), 20)).forEach(t => poutSpravci(server, t)) }
    delete q.sila; LOM_TED = false; q.ok = 1; q.vv = POUT.v; console.info('bombovo_mesto: pouť: začínám, na místě vadilo ' + L.vadi); poutUklidLidi(server); poutFazi('zazdit'); return
  }
  if (L.f === 'kopat') {
    let k = poutKop(), v = 0
    while (L.i < k.length && v < POUT_VAHA && ted() - zac < POUT_MS) v += poutVykop(server, k[L.i++])
    if (L.i >= k.length) { L.kol = 0; poutDalsi(server) }
  } else if (L.f === 'dohled') {   // všude má být vzduch; kde není (něco spadlo, pád serveru), tam se kvádr uklidí znovu
    let k = poutKop(), v = 0
    let hot = poutProjdi(k, (x, y, z, id, i) => { if (poutPrazdno(id) || poutChran(x, y, z)) return false; L.n++; poutVykop(server, k[i]); return true })
    if (hot) { if (L.n && (L.kol = (L.kol || 0) + 1) < 4) { L.i = 0; L.n = 0 } else { L.kol = 0; poutDalsi(server) } }
  } else if (L.f === 'dosyp') {   // kde se nad staveništěm může sypat štěrk: spadlý pryč, a co rozbil, vrátí oprava
    if (!POUT.sype) { poutDalsi(server); return }
    let k = poutKop(), v = 0, m = D.mesto
    if (!L.sype) { L.sype = t + 60; return }
    if (t < L.sype) return
    if (L.i === 0 && !L.rov) { L.rov = 1; for (let y = 1; y <= 12; y++) vOW(server, 'fill ' + (m[0] + 12) + ' ' + (m[1] + y - 1) + ' ' + (m[2] + 157) + ' ' + (m[0] + 92) + ' ' + (m[1] + y - 1) + ' ' + (m[2] + 176) + ' minecraft:air replace minecraft:gravel'); return }
    while (L.i < k.length && v++ < 24 && ted() - zac < POUT_MS) { let q = k[L.i++], y = m[1] + q[1] - 1; vOW(server, 'fill ' + (m[0] + q[0]) + ' ' + y + ' ' + (m[2] + q[2]) + ' ' + (m[0] + q[3]) + ' ' + y + ' ' + (m[2] + q[4]) + ' minecraft:air replace minecraft:gravel') }
    if (L.i >= k.length) { L.sype = 0; L.rov = 0; poutDalsi(server) }
  } else {
    let z = POUT_FCE[L.f]
    if (L.f === 'entity' && L.i === 0) { server.runCommandSilent('kill @e[tag=bb_pout]'); server.runCommandSilent('kill @e[tag=bb_pout_cedule]') }
    if (L.i < POUT.n[z]) { let n = 'pout_' + z + '_' + L.i++; if (z === 'e') velFce(server, n); else poutDavka(server, n) } else poutDalsi(server)
  }
  let ms = ted() - zac; if (LOM ? ms > LOM.nej : false) LOM.nej = ms
}
const poutTik = server => {
  if (!D || !D.mesto || LOM_CHYBA && !LOM && !LOM_TED) return
  try {
    if (LOM) { poutKrok(server); return }
    if (!LOM_TED && server.tickCount % 40 !== 10) return
    let q = poutQ(); if (q.v === POUT.v && q.e === POUT.e && !q.f || q.stop || !server.players.length || !poutKlid() || ted() < STAVIM3) return
    LOM_TED = false; LOM_CHYBA = false; poutZacni(server)
  } catch (e) {   // po chybě se nic neopakuje dokola: práce počká na restart nebo na správce
    LOM_CHYBA = true; LOM_TED = false; console.error('bombovo_mesto: pouť: ' + e); let L = LOM; LOM = null
    if (L) L.kusy.forEach(k => poutDrz(server, 'remove', k)); poutSpravci(server, Text.red('Přestavba pouti se zastavila na chybě: ' + e + '. Pokračovat: /mesto modul pout start'))
  }
}
const poutPrestaveno = server => { let q = poutQ(); if (LOM) poutUvolni(server); delete q.v; delete q.e; delete q.f; delete q.i; LOM_CHYBA = false }   // město se postavilo znovu, na pouť dojde po něm
MODULY.prichod.push(p => {
  let u = String(p.uuid)
  p.server.scheduleInTicks(40, () => {
    let x = zivy() && D && D.mesto ? hrac(p.server, u) : null; if (!x) return
    if (!LOM && x.hasPermissions(2)) poutRekniCizi(x.server, x)
    let b = POUT_BOX, m = D.mesto   // odpojil se na staveništi a mezitím tam vyrostla zeď
    if (jeOW(x.level) && x.isAlive() && x.isInWall() && x.x - m[0] >= b[0] && x.x - m[0] < b[2] && x.z - m[2] >= b[1] && x.z - m[2] < b[3]) presun(x, POUT_BRANA[0], POUT_BRANA[1], POUT_BRANA[2], POUT_BRANA[3])
  })
})
// /mesto modul pout stav | kontrola | start | vynutit | zastav | znovu   (dřívější jméno lom platí taky)
MODULY.prikazy.pout = (p, text) => {
  let s = p.server, q = poutQ(), t = String(text || '').trim()
  if (t === 'kontrola') { if (LOM) { p.tell(Text.yellow('Zrovna se pracuje: ' + POUT_TEXT[LOM.f] + ', ' + poutProc() + ' %.')); return } if (!poutKlid()) { p.tell(Text.yellow('Teď ne, dohrává se hra nebo se staví něco jiného.')); return } if (q.ok) { p.tell(Text.gray('Místo už je prohlédnuté a naše.')); return } p.tell(Text.gray('Prohlížím místo, chvilku to potrvá...')); poutZacni(s, p); return }
  if (t === 'start') { delete q.stop; LOM_CHYBA = false; LOM_TED = true; uloz(s); p.tell(Text.green(poutHotova() ? 'Pouť už stojí. Znovu ji postaví: /mesto modul pout znovu' : LOM ? 'Už se pracuje.' : 'Dobře, začnu, jakmile bude klid (nikdo nehraje a nic jiného se nestaví).')); return }
  if (t === 'vynutit') {
    if (poutHotova()) { p.tell(Text.green('Pouť už stojí.')); return }
    if (LOM && LOM.f !== 'nacist' && LOM.f !== 'kontrola') { p.tell(Text.green('Už se staví: ' + poutProc() + ' %.')); return }
    q.sila = 1; delete q.stop; LOM_CHYBA = false; LOM_TED = true; uloz(s); p.tell(Text.green('Dobře, postavím to i tak. Co má obsah (truhly, stroje), nechám stát a vypíšu ti to.')); return
  }
  if (t === 'zastav') { q.stop = 1; if (LOM) { if (LOM.f === 'kopat') q.i = LOM.i; poutUvolni(s) } uloz(s); p.tell(Text.yellow('Zastaveno. Pokračovat: /mesto modul pout start')); return }
  if (t === 'znovu') { if (LOM) { p.tell(Text.yellow('Už se pracuje.')); return } delete q.v; delete q.f; delete q.i; delete q.stop; LOM_CHYBA = false; LOM_TED = true; uloz(s); p.tell(Text.green('Postavím pouť znovu.')); return }
  p.tell(zlata('Pouť: ').append(Text.white(LOM ? POUT_TEXT[LOM.f] + ', ' + poutProc() + ' %' + (LOM.pauza ? ' (čeká, až se dohraje)' : '') + ', nejdelší krok ' + LOM.nej + ' ms' : poutHotova() ? 'hotová' : q.stop ? 'zastavená' : poutVadiTed() ? 'nepostavená, místo není volné' : LOM_CHYBA ? 'zastavila se na chybě' : 'čeká na klid')))
  poutRekniCizi(s, p)
  p.tell(Text.gray('stav | kontrola | start | vynutit | zastav | znovu'))
}
MODULY.prikazy.lom = MODULY.prikazy.pout

// ---------- OKNA (klik na postavu) ----------
// Schválně ne player.openChestGUI: to hráči na dobu otevření vezme inventář do paměti a při pádu serveru by o něj přišel.
// Tady je dole vidět skutečný inventář jen pro čtení a nic se nikam nepřesouvá.
const otevri = (p, titul, radky, f) => {
  let data = new ChestMenuData(p, titul, radky)
  f(data)
  data.playerSlots = true
  let m = p.containerMenu
  if (m instanceof CustomChestMenu && m.data.rows === data.rows && m.data.title.getString() === titul.getString()) {
    data.capturedInventory = m.data.capturedInventory
    m.data = data; m.broadcastFullState(); return
  }
  p.openMenu(new SimpleMenuProvider((id, inv, pl) => { data.capturedInventory = inv; return new CustomChestMenu(id, data) }, titul))
}
const st = (t, b) => Text.of(t).color(b || 'white').italic(false)
const vec = (id, jm, barva, popis, n) => Item.of(id, Math.max(1, Math.min(64, n || 1))).withCustomName(typeof jm === 'string' ? st(jm, barva || 'gold') : jm).withLore((popis || []).map(x => typeof x === 'string' ? st(x, 'gray') : x))
const zvuk = (p, z) => p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + z + ' master @s ~ ~ ~ 0.6 1')
const tlac = (g, x, y, v, f) => g.slot(x, y, s => { v.set('minecraft:custom_data', { bb_okno: true }); s.item = v; if (f) s.leftClicked = e => { if (zivy()) f() } })
const ram = (g, radky) => { for (let x = 0; x < 9; x++) for (let y = 0; y < radky; y++) if (y === 0 || y === radky - 1) g.slot(x, y, s => { s.item = Item.of('minecraft:brown_stained_glass_pane').withCustomName(st(' ')) }) }
const zavri = (g, x, y, p) => tlac(g, x, y, vec('minecraft:barrier', 'Zavřít', 'red'), () => p.closeMenu())

const oknoStarosta = p => {
  let d = nacti(p.server), z = aktualni(d)
  otevri(p, Text.of('Zakázka města'), 4, g => {
    ram(g, 4)
    if (!z) {
      tlac(g, 4, 1, vec('minecraft:clock', 'Všechno je splněno!', 'green', ['Další zakázka přibude ' + doRana() + '.']))
    } else {
      let ids = Object.keys(z[1]), x0 = 4 - ids.length + 1
      tlac(g, 4, 0, vec('minecraft:writable_book', z[0], 'gold', ['Plní se společně, nikdo nic nemusí.', st('Odměna: ' + grosu(odmenaZak()) + ' každému hráči', 'yellow'), 'i když zrovna není online.']))
      ids.forEach((id, i) => {
        let m = d.zak.dodano[id] || 0, c = z[1][id], mas = 0
        for (let k = 0; k < 36; k++) { let q = p.inventory.getStackInSlot(k); if (String(q.id) === id) mas += q.count }
        tlac(g, x0 + i * 2, 1, vec(id, Text.of(nazev(id)).color(m >= c ? 'green' : 'white').italic(false), null, [st('Město má ' + m + ' z ' + c, m >= c ? 'green' : 'yellow'), 'Ty máš u sebe: ' + mas], c - m > 0 ? c - m : 1))
        tlac(g, x0 + i * 2, 2, m >= c ? vec('minecraft:lime_dye', 'Splněno', 'green') : vec('minecraft:gray_dye', 'Chybí ' + (c - m), 'yellow'))
      })
      tlac(g, 4, 3, vec('minecraft:barrel', 'Předat, co mám u sebe', 'green', ['Vezmou se jen věci, které město', 'potřebuje, a nikdy ne navíc.']), () => { predej(p); zvuk(p, 'minecraft:entity.villager.yes'); oknoStarosta(p) })
    }
    tlac(g, 0, 3, vec('minecraft:paper', 'Splněných zakázek: ' + d.zak.hotovo, 'gold', ['Každý den přibude jedna nová.', 'Až ' + ZAKAZEK_CEKA + ' nesplněné počkají.']))
    zavri(g, 8, 3, p)
  })
}

const oknoVolba = p => {
  let n = A.hraci[String(p.uuid)].nabidka, ma = A.hraci[String(p.uuid)].ma
  otevri(p, Text.of('Vyber si vylepšení'), 3, g => {
    ram(g, 3)
    n.forEach((k, i) => { let x = VYLEPSENI[k]; tlac(g, 2 + i * 2, 1, vec(x.ik, x.jm, 'gold', x.popis.concat([x.max > 1 && x.max < 9 ? st('Máš: ' + (ma[k] || 0) + ' z ' + x.max, 'aqua') : '', st('Platí do konce zápasu', 'dark_gray')]).filter(q => q !== '')), () => vyberVyl(p, i)) })
  })
}

const oknoArena = p => {
  let d = nacti(p.server), h = zapisHrace(p), ik = { panos: 'minecraft:iron_sword', rytir: 'minecraft:diamond_sword', sampion: 'minecraft:netherite_sword' }, moje = VYBRANE[String(p.uuid)] || (VYBRANE[String(p.uuid)] = {})
  let pr = denAreny(d)
  otevri(p, Text.of('Aréna'), 4, g => {
    ram(g, 4)
    tlac(g, 4, 0, vec('minecraft:clock', 'Pravidlo dne: ' + pr.jmeno, 'aqua', pr.popis.concat(['Mění se každý den a s ním', 'začínají znovu i dnešní rekordy.'])))
    HLAVNI.forEach((k, i) => {
      let o = OBTIZNOST[k], lep = r => { let a = r[k + '1'], b = r[k + 'T']; return !a ? b : !b ? a : a.cas <= b.cas ? a : b }, q = lep(d.rekDen), w = lep(d.rekordy), druhy = [], pop = [st('Odměna: až ' + grosu(o.odmena) + ' z tvého fondu', 'yellow'), o.vlny.length + (o.vlny.length < 5 ? ' vlny' : ' vln') + ', pokaždé jiná sestava:']
      o.vlny.forEach(v => v.forEach(x => x.forEach(m => { if (druhy.indexOf(m[0]) < 0) druhy.push(m[0]) })))
      for (let a = 0; a < druhy.length; a += 3) {
        let t = st(' ', 'gray')
        druhy.slice(a, a + 3).forEach((m, b) => { t = t.append(st(b ? ', ' : '', 'gray')).append(Text.translate('entity.' + m.replace(':', '.')).color('white').italic(false)) })
        pop.push(t)
      }
      pop.push(st(q ? 'Dnes: ' + cas(q.cas) + ' – ' + q.kdo : 'Dnes zatím nikdo', 'aqua'))
      if (w) pop.push(st('Všech dob: ' + cas(w.cas) + ' – ' + w.kdo, 'dark_aqua'))
      pop.push(st('Klikni a začni!', 'green'))
      tlac(g, i * 2, 1, vec(ik[k], o.jmeno, 'gold', pop), () => { p.closeMenu(); prihlas(p, k) })
    })
    let radek = (r, k, jm) => r[k] ? jm + ': vlna ' + r[k].vlna + ' – ' + r[k].kdo : null, np = ['Vlny pořád sílí. Kolik jich přežiješ?', 'Po každé druhé si vybereš', 'jedno ze tří vylepšení.', st('Groše: 2 za vlnu 4, 4 za vlnu 8, 6 za vlnu 12', 'yellow')]
    let rad = [radek(d.rekDen, 'neko1', 'Dnes sám'), radek(d.rekDen, 'nekoT', 'Dnes spolu')].filter(x => x), rv = [radek(d.rekordy, 'neko1', 'Všech dob sám'), radek(d.rekordy, 'nekoT', 'Všech dob spolu')].filter(x => x)
    np = np.concat(rad.length ? rad.map(x => st(x, 'aqua')) : [st('Dnes zatím nikdo', 'aqua')], rv.map(x => st(x, 'dark_aqua')), [st('Klikni a začni!', 'green')])
    let bd = bossDne(); tlac(g, 8, 1, vec(bd.ik, 'Boss dne: ' + bd.jm.split(',')[0], bd.barva, bd.popis.concat([st('Odměna: až ' + grosu(ODMENA_BOSS) + ' z fondu a plyšák', 'yellow'), st('Klikni a ukážu ti ho', 'green')])), () => oknoBoss(p))
    tlac(g, 6, 1, vec('minecraft:nether_star', 'Nekonečná', 'light_purple', np), () => { p.closeMenu(); prihlas(p, 'nekonecna') })
    let body = 0; KLETBY.forEach(x => { if (moje[x.k] && kletbaPlati(x.k, pr)) body += x.b })
    KLETBY.forEach((x, i) => {
      let plati = kletbaPlati(x.k, pr), on = moje[x.k] && plati
      tlac(g, 1 + i + (i > 2 ? 1 : 0), 2, vec(on ? x.ik : 'minecraft:light_gray_dye', 'Kletba: ' + x.jm, on ? 'light_purple' : 'gray', [x.popis, st('Bodů: ' + x.b, 'yellow'), st(!plati ? 'Dnes platí pro všechny' : on ? 'Zapnutá, kliknutím ji vypneš' : 'Kliknutím ji zapneš', on ? 'green' : 'dark_gray')]), () => { if (plati) { moje[x.k] = !moje[x.k]; oknoArena(p) } })
    })
    let ti = titulZa(h.skore), dal = TITULY.filter(x => x[0] > (h.skore || 0))[0]
    tlac(g, 4, 2, vec('minecraft:wither_rose', 'Kletby: ' + body + (body === 1 ? ' bod' : body > 1 && body < 5 ? ' body' : ' bodů'), 'light_purple', ['Dobrovolně si ztížíš Panoše, Rytíře', 'nebo Šampiona. Groše navíc nejsou,', 'jde o skóre a titul.', st('Rytíř přidá ke skóre 2, Šampion 4', 'yellow'), st('Tvoje nejlepší skóre: ' + (h.skore || 0), 'aqua')].concat(dal ? [st('Další titul od ' + dal[0] + ': ' + dal[1], 'gray')] : [])))
    tlac(g, 7, 3, vec('minecraft:name_tag', ti === null ? 'Zatím nemáš titul' : 'Titul: ' + TITULY[ti][1], ti === null ? 'gray' : TITULY[ti][2], ti === null ? ['Získáš ho za výhru s kletbami.'] : [h.nosi ? 'Nosíš ho u jména. Klikni a sundej.' : 'Klikni a ukáže se u tvého jména.']), () => { if (ti === null) return; h.nosi = !h.nosi; nosTitul(p, h); uloz(p.server); oknoArena(p) })
    let ceka = A && A.stav === 'cekani'
    if (ceka && A.hraci[String(p.uuid)]) tlac(g, 1, 3, vec('minecraft:lime_dye', 'Začít hned', 'green', ['Na nikoho dalšího se nečeká.', 'Přihlášeno: ' + Object.keys(A.hraci).length]), () => { p.closeMenu(); if (A && A.stav === 'cekani' && A.hraci[String(p.uuid)]) A.do = ted() })
    else tlac(g, 1, 3, vec(ceka ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 'Přidat se k zápasu', ceka ? 'green' : 'gray', [ceka ? 'Obtížnost: ' + A.o.jmeno + ', přihlášeno: ' + Object.keys(A.hraci).length : A ? 'V aréně se právě bojuje.' : 'Teď žádný zápas nečeká.']), () => { p.closeMenu(); prihlas(p, null) })
    tlac(g, 3, 3, vec('bombovo:gros', 'Tvůj fond: ' + grosu(Math.max(0, fond(h))), 'gold', ['Tolik si z arény teď můžeš vybojovat.', 'Každý den přibude ' + FOND_DNE + ', nic nepropadá.', 'S prázdným fondem se dá bojovat pro slávu.'], Math.max(1, fond(h))))
    tlac(g, 5, 3, vec('minecraft:totem_of_undying', 'Co když prohraju?', 'gold', ['Nic se nestane. Vyléčíš se a objevíš', 'na tribuně se všemi věcmi.', 'Kamarád tě může jednou zachránit:', 'stačí 4 s stát v modrém kruhu.', 'Když ostatní vyhrají, odměnu máš taky.']))
    zavri(g, 8, 3, p)
  })
}

// Rozcestník. Záložky: místa, obchody, zábava. [tag, jméno, ikona, co dělá, [x, y, z, natočení] kam hráče postavit]
const KDE = [["Kde nakoupit", "minecraft:emerald", [["smenarnik", "Směnárník", "bombovo:dukat", "Mění groše za dukáty a zpátky.", [30, 1, -17, 180]],
  ["potulny", "Potulný obchodník", "minecraft:nether_star", "Každý den jiné zboží a unikáty.", [-13, 1, 19, 0]],
  ["krejci", "Krejčí Evžen", "minecraft:leather_chestplate", "Kostýmy, doplňky, barva jména, rytiny.", [24, 1, 7, 0]],
  ["kloboucnik", "Kloboučník", "minecraft:carved_pumpkin", "Hlavy a pokrývky hlavy.", [31, 1, -6, 180]],
  ["hrackar", "Hračkář", "naturalist:plush_bear", "Hračky, glóbusy a plyšáci.", [40, 1, 6, 0]],
  ["bard", "Bard", "minecraft:music_disc_cat", "Hudební desky.", [40, 1, 16, 180]],
  ["zbrojir", "Zbrojíř", "minecraft:sentry_armor_trim_smithing_template", "Vzory na zbroj.", [40, 1, 16, 0]],
  ["starozitnik", "Starožitník", "minecraft:clock", "Starožitnosti a vzácnější vzory.", [-16, 1, -13, 180]],
  ["kamenik", "Kameník", "minecraft:chiseled_stone_bricks", "Ozdobné kameny.", [30, 1, -17, 0]],
  ["vlajkar", "Vlajkař", "minecraft:red_banner", "Vlajky a vzory na ně.", [16, 1, 13, 0]],
  ["ohnostrujce", "Ohňostrůjce", "minecraft:firework_rocket", "Ohňostroje.", [16, 1, -13, 180]],
  ["kvetinarka", "Květinářka", "minecraft:peony", "Květiny.", [31, 1, 21, 0]],
  ["semena", "Semenářka Lída", "minecraft:wheat_seeds", "Semínka, každý den jiná.", [36, 1, 27, -90]],
  ["lovec", "Lovec trofejí", "minecraft:skeleton_skull", "Trofeje na zeď.", [-16, 1, 13, 0]],
  ["plysarka", "Plyšářka Madlenka", "bombovo:plys_m_kapybara", "Plyšáci, každý den i jiní.", [-27, 1, 99, 180]],
  ["trh", "Tržiště hráčů", "minecraft:barrel", "Prodávejte si věci mezi sebou.", [34, 1, -2, 180]],
  ["portretista", "Portrétista", "minecraft:painting", "Tvoje vlastní hlava.", [24, 1, -8, 0]],
  ["svaca", "Stánkařka Jiřka", "extradelight:popcorn", "Svačiny u arény.", [12, 1, 98, 0]]]],
  ["Zábava a odměny", "minecraft:gold_ingot", [["starosta", "Starosta", "minecraft:writable_book", "Denní zakázka, groše pro každého.", [3, 1, -50, -153]],
  ["arena", "Správce arény", "minecraft:iron_sword", "Zápasy, nekonečná aréna, boss dne a tituly.", [5, 1, 101, 0]],
  ["strelec", "Lučištnice Anežka", "minecraft:bow", "Střelnice, minuta střelby na terče.", [19, 1, 101, 180]],
  ["poutnik", "Průvodce poutí", "minecraft:bell", "Zavede tě ke každé hře na pouti.", [9, 2, 75, 180]],
  ["sberatelka", "Sběratelka Vlasta", "bombovo:nalez_end", "Otevírá nálezy a doplňuje sbírku.", [50, 1, 101, 0]],
  ["kronikar", "Kronikář", "minecraft:book", "Poražení bossové, plyšáci a rekordy.", [61, 1, 108, -117]],
  ["stavitel", "Mistr stavitel Bohumil", "minecraft:iron_pickaxe", "Velké stavby, na které se skládáte.", [-57, 1, 103, 180]],
  ["vycep", "Výčepní Kuba", "brewinandchewin:beer", "Runda pro celou krčmu.", [-9, 2, -30, 90]]]]]
const zavedMe = (p, c, jm) => {
  p.closeMenu()
  if (vArene(String(p.uuid))) { p.tell(Text.yellow('Teď bojuješ, nejdřív dohraj zápas.')); return }
  let w = W([c[0] + 0.5, c[1], c[2] + 0.5])
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + w[0] + ' ' + w[1] + ' ' + w[2] + (c.length > 3 ? ' ' + c[3] + ' 0' : ''))
  p.tell(st('Jsme tu: ', 'gray').append(st(jm, 'gold'))); p.server.scheduleInTicks(2, () => zvuk(p, 'minecraft:entity.enderman.teleport'))
}
const oknoPruvodce = (p, e, zal) => {
  if (IN_HRA[String(p.uuid)]) { p.tell(Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return }
  zal = zal || 0
  otevri(p, Text.of('Kam to bude?'), 5, g => {
    for (let x = 0; x < 9; x++) { tlac(g, x, 0, vec('minecraft:brown_stained_glass_pane', ' ')); tlac(g, x, 4, vec('minecraft:brown_stained_glass_pane', ' ')) }
    let zalozky = [['Místa ve městě', 'minecraft:compass']].concat(KDE.map(k => [k[0], k[1]]), [['Hry a zábava', 'minecraft:target'], ['Velké stavby', 'minecraft:golden_pickaxe']])
    zalozky.forEach((z, i) => tlac(g, 1 + i, 0, vec(z[1], z[0], i === zal ? 'green' : 'gray', [i === zal ? 'Tady právě jsi' : 'Klikni a ukážu ti to']), () => oknoPruvodce(p, null, i)))
    let misto = (m, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(m[1], m[0], 'gold', ['Klikni a zavedu tě tam.']), () => zavedMe(p, [m[2], m[3], m[4]], m[0]))
    if (zal === 0) MISTA.concat([['Plyšárna', 'bombovo:plys_m_panda_cervena', -27, 1, 104]]).forEach(misto)
    else if (zal === KDE.length + 1) MODULY.mista.concat(MODULY.kde.map(k => [k[1], k[2], k[4][0], k[4][1], k[4][2]])).forEach(misto)
    else if (zal === KDE.length + 2) VELKE.filter(b => maVelkou(b.k)).map(b => [b.jm, b.ik].concat(b.kde.slice(0, 3))).concat([['Mistr stavitel', 'minecraft:iron_pickaxe', -57, 1, 103]]).forEach(misto)
    else KDE[zal - 1][2].forEach((k, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(k[2], k[1], 'gold', [k[3], st('Klikni a zavedu tě k němu.', 'green')]), () => zavedMe(p, k[4], k[1])))
    tlac(g, 4, 4, vec('bombovo:gros', 'Jak získat groše?', 'gold', ['• truhly ve strukturách na výpravách', '• denní zakázky u starosty', '• zápasy v aréně', 'Zapečetěné nálezy z truhel nos sběratelce.']))
    tlac(g, 1, 4, vec('minecraft:oak_sign', 'Rozcestník máš i po ruce', 'aqua', ['Kdekoliv ve městě napiš', st('/rozcestnik', 'yellow')]))
    zavri(g, 8, 4, p)
  })
}

const oknoKronikar = p => {
  let hp = zapisHrace(p).plys || {}, n = 0; BOSSOVE.forEach(b => { if (cislo(p.server, 'bb_trofeje', '#' + b[0]) > 0) n++ })
  otevri(p, Text.of('Kronika hrdinů'), 5, g => {
    ram(g, 5)
    BOSSOVE.forEach((b, i) => {
      let k = cislo(p.server, 'bb_trofeje', '#' + b[0])
      tlac(g, i % 9, 1 + Math.floor(i / 9), k > 0 ? vec(b[2], b[1], 'gold', [st('Poraženo ' + k + '×', 'green'), 'Trofej stojí na podstavci.', st(hp[b[0]] ? 'Plyšáka máš. Klikni a koupíš kopii za ' + grosu(CENA_KOPIE_PLYS) : 'Plyšáka dostaneš, když u toho příště budeš.', hp[b[0]] ? 'light_purple' : 'gray')]) : vec('minecraft:gray_dye', b[1], 'gray', ['Zatím neporaženo.', st('Kdo to dokáže první, získá trofej se jménem.', 'dark_gray'), st('Kdo je u toho, dostane plyšáka.', 'dark_gray')]), () => { if (hp[b[0]]) { kup(p, ['bombovo:plys_' + b[0], CENA_KOPIE_PLYS]); oknoKronikar(p) } })
    })
    tlac(g, 4, 0, vec('minecraft:book', 'Trofejí: ' + n + ' z ' + BOSSOVE.length + ', tvoji plyšáci: ' + Object.keys(hp).length, 'gold', ['Trofeje se vystavují samy, hned jak', 'bosse poprvé porazíte.']))
    zavri(g, 8, 4, p)
  })
}

// Platba: bere groše i dukáty a vrací drobné.
const penez = p => { let n = 0; for (let i = 0; i < 36; i++) { let s = p.inventory.getStackInSlot(i), id = String(s.id); if (id === 'bombovo:gros') n += s.count; else if (id === 'bombovo:dukat') n += 10 * s.count } return n }
const zaplatil = (p, cena) => {
  if (!p.isAlive()) return false
  let mam = penez(p)
  if (mam < cena) { p.tell(Text.red('Stojí to ' + grosu(cena) + ', máš u sebe ' + grosu(mam) + '.')); return false }
  let zbyva = cena
  let vezmi = (id, hod) => { for (let i = 0; i < 36 && zbyva > 0; i++) { let s = p.inventory.getStackInSlot(i); if (String(s.id) !== id) continue; let n = Math.min(s.count, Math.ceil(zbyva / hod)); s.shrink(n); zbyva -= n * hod } }
  vezmi('bombovo:gros', 1); vezmi('bombovo:dukat', 10)
  if (zbyva < 0) vyplat(p, -zbyva)
  p.sendInventoryUpdate()
  return true
}
const kupHlavu = p => {
  if (!zaplatil(p, CENA_HLAVY)) return
  p.server.runCommandSilent('give ' + p.username + ' minecraft:player_head[minecraft:profile="' + p.username + '"]')
  p.tell(Text.green('Tady je tvoje podobizna. Hezky ji někomu daruj.')); zvuk(p, 'minecraft:entity.villager.yes')
}

// ---------- OBCHODY, KTERÉ SE STŘÍDAJÍ ----------
// [předmět, cena, popis, počet kusů, vlastní název]
const obraz = (varianta, jm, cena) => ['minecraft:painting[minecraft:entity_data={id:"minecraft:painting",variant:"' + varianta + '"}]', cena, ['Motiv je jistý, žádná náhoda.', 'Pozor: když ho sundáš, motiv se ztratí.'], 1, 'Obraz: ' + jm]
const POTULNY = {
  vzacne: ['creeper', 'darcy', 'evan', 'jinx', 'kryppers', 'simi', 'starlotte', 'thunder', 'up', 'vector'].map(x => ['create:rare_' + x + '_package', 70, ['Vzácný balík z Create.', 'Při balení padne asi jednou ze 7500.', 'Na výstavu, neotvírej ho!']]),
  obrazy: [obraz('ad_astra:sun', 'Slunce', 60), obraz('lodestone:lefunny', 'Záhada', 60), obraz('ad_astra:saturn', 'Saturn', 40), obraz('handcrafted:the_cat_and_the_cup', 'Kočka a hrnek', 20), obraz('ad_astra:the_milky_way', 'Mléčná dráha', 40), obraz('naturalist:bear_necessities', 'Medvědi', 30), obraz('supplementaries:jar', 'Sklenice', 30), obraz('ad_astra:alpha_centauri', 'Alfa Centauri', 50), obraz('upgrade_aquatic:monument', 'Podmořský chrám', 25), obraz('netherexp:house', 'Dům', 25)],
  desky: ['aeroscapes:music_disc_view', 'create_connected:music_disc_elevator', 'naturalist:music_disc_wild_ones', 'adorablehamsterpets:music_disc_acorn', 'aeroscapes:music_disc_yaw', 'create_mf:music_disc_copper_revolution', 'unusualfishmod:music_disc_seafoam', 'create_connected:music_disc_interlude', 'naturalist:music_disc_death_by_hogs', 'adorablehamsterpets:music_disc_blue_cheese', 'supplementaries:music_disc_heave_ho', 'adorablehamsterpets:music_disc_parmesan'].map(x => [x, 30, ['Deska, kterou bard nevede.']]),
  drobnosti: [['minecolonies:santa_hat', 40, ['Čepice na hlavu.']], ['luminous_butterflies:ender_eyespot_jar', 15, ['Motýl ve sklenici.']], ['twilightforest:creeper_skull_candle', 20, ['Dá se postavit i nosit na hlavě.']], ['ad_astra:venus_globe', 15, ['Glóbus do sbírky.']], ['alexsmobs:sombrero', 30, ['Klobouk.']], ['luminous_butterflies:soul_monarch_jar', 15, ['Motýl ve sklenici.']], ['fossil:figurine_enderman_pristine', 25, ['Figurka jako nová.']], ['supplementaries:tater_in_a_jar', 40, ['Nikdo neví, co to je. Je to roztomilé.']],
    ['twilightforest:wither_skeleton_skull_candle', 30, ['Dá se postavit i nosit na hlavě.']], ['luminous_butterflies:chorus_morpho_jar', 15, ['Motýl ve sklenici.']], ['alexsmobs:fedora', 40, ['Klobouk.']], ['ad_astra:mercury_globe', 15, ['Glóbus do sbírky.']], ['fossil:figurine_skeleton_pristine', 25, ['Figurka jako nová.']], ['endermanoverhaul:tiny_skull', 10, ['Maličká lebka.']], ['luminous_butterflies:glowstone_morpho_jar', 15, ['Motýl ve sklenici.']], ['minecraft:axolotl_bucket[minecraft:bucket_entity_data={Variant:4}]', 60, ['Modrý axolotl!', 'V přírodě skoro neexistuje.'], 1, 'Modrý axolotl'],
    ['fossil:figurine_piglin_pristine', 25, ['Figurka jako nová.']], ['twilightforest:skeleton_skull_candle', 15, ['Dá se postavit i nosit na hlavě.']], ['ad_astra:glacio_globe', 15, ['Glóbus do sbírky.']], ['alexsmobs:novelty_hat', 30, ['Klobouk.']], ['luminous_butterflies:crimson_monarch_jar', 15, ['Motýl ve sklenici.']], ['fossil:figurine_steve_pristine', 25, ['Figurka jako nová.']], ['supplementaries:confetti_popper', 5, ['Na oslavy.'], 8], ['fossil:figurine_zombie_pristine', 25, ['Figurka jako nová.']]]
}
const SVACINY = [['extradelight:popcorn', 1], ['extradelight:ice_cream', 1], ['farmersdelight:hot_cocoa', 1], ['bakery:waffle', 1], ['extradelight:caramel_popcorn', 1], ['farmersdelight:melon_popsicle', 1], ['extradelight:candy_apple', 1], ['bakery:strawberry_cupcake', 1]]
const SVACIN_DNE = 2
const SEMENA = [['corn_delight:corn_seeds', 2, null, 4], ['vinery:red_grape_seeds', 2, null, 4], ['culturaldelights:eggplant_seeds', 2, null, 4], ['farm_and_charm:strawberry_seeds', 2, null, 4], ['expandeddelight:chili_pepper_seeds', 2, null, 4], ['minecraft:torchflower_seeds', 5, null, 1]]
const CENA_RUNDY = 4
// Vybere n věcí pro dnešek. Celý seznam se protočí dokola, takže se každá věc zase vrátí.
const denniVyber = (seznam, n, sul, zaDni) => {
  if (!seznam.length) return []
  let kol = Math.ceil(seznam.length / n), t = cisloDne() + (zaDni || 0), rnd = nahoda(Math.floor(t / kol) * 131 + sul), m = seznam.map((x, i) => i)
  for (let i = m.length - 1; i > 0; i--) { let k = Math.floor(rnd() * (i + 1)), q = m[i]; m[i] = m[k]; m[k] = q }
  let v = []; for (let i = 0; i < n; i++) v.push(seznam[m[(t % kol * n + i) % m.length]])
  return v
}
const zboziItem = z => { let i = Item.of(z[0]); if (z[3]) i.count = z[3]; return i }
const kup = (p, z) => {
  let i = zboziItem(z)
  if (i.isEmpty() || !zaplatil(p, z[1])) return false
  let jm = z[4] ? Text.of(z[4]) : i.hoverName
  p.give(i); p.tell(Text.green('Koupeno: ').append(jm)); zvuk(p, 'minecraft:entity.villager.yes'); return true
}
const vitrina = (p, g, x, y, z, popis, f, vyzva) => {
  let i = zboziItem(z), jm = z[4] ? st(z[4], 'gold') : Text.of(i.hoverName).color('gold').italic(false)
  let lore = (z[2] || []).map(q => st(q, 'gray')).concat(popis || [], [st('Cena: ' + grosu(z[1]), 'yellow'), st(vyzva || 'Klikni a kup', 'green')])
  tlac(g, x, y, i.withCustomName(jm).withLore(lore), f)
}
const penezenka = (p, g, x, y) => tlac(g, x, y, vec('bombovo:gros', 'Máš u sebe ' + grosu(penez(p)), 'gold', ['Beru groše i dukáty,', 'drobné ti vrátím.']))

const UNIKATY = ["u_diamant", "u_duha", "u_kral", "u_duch", "u_neon", "u_mramor", "u_rytir", "u_kostka"]
const CENA_UNIKATU = 120
// Vždy se prodává jen jeden. Po prodeji přijde další až druhý den.
const unikat = d => { if (!d.unik) d.unik = {}; if (d.unikOd !== undefined && cisloDne() < d.unikOd) return null; let v = UNIKATY.filter(k => !d.unik[k]); return v.length ? v[0] : null }
const oknoPotulny = p => {
  let d = nacti(p.server), uq = unikat(d), prodane = UNIKATY.filter(k => d.unik[k]).map(k => st(JMENA_PLYS[k] + ': ' + d.unik[k], 'aqua'))
  let v = denniVyber(POTULNY.vzacne, 1, 11).concat(denniVyber(POTULNY.obrazy, 1, 23), denniVyber(POTULNY.desky, 1, 37), denniVyber(POTULNY.drobnosti, 2, 51))
  otevri(p, Text.of('Potulný obchodník'), 4, g => {
    ram(g, 4)
    let popU = ['Na celém serveru je jen jeden kus.', 'Kdo dřív přijde, ten ho má.']
    tlac(g, 4, 2, uq ? vec('bombovo:plys_' + uq, 'UNIKÁT: ' + JMENA_PLYS[uq], 'light_purple', popU.concat([st('Cena: ' + grosu(CENA_UNIKATU), 'yellow'), st('Klikni a kup', 'green')], prodane.length ? [st('Už mají majitele:', 'gray')].concat(prodane) : [])) : vec('minecraft:gray_dye', Object.keys(d.unik).length >= UNIKATY.length ? 'Unikáty jsou rozebrané' : 'Další unikát přivezu zítra', 'gray', prodane), () => {
      let uz = unikat(nacti(p.server)); if (!uq || uz !== uq) { oknoPotulny(p); return }
      if (!zaplatil(p, CENA_UNIKATU)) { oknoPotulny(p); return }
      D.unik[uq] = String(p.username); D.unikOd = cisloDne() + 1
      p.give(Item.of('bombovo:plys_' + uq)); ulozHned(p.server, p); slavit(p.server)
      p.server.tell(Text.of('💎 ' + p.username + ' má unikát: ').color('light_purple').append(Text.gold(JMENA_PLYS[uq])).append(Text.gray('. Druhý na serveru není.')))
      oknoPotulny(p)
    })
    v.forEach((z, i) => vitrina(p, g, 2 + i, 1, z, null, () => { kup(p, z); oknoPotulny(p) }))
    tlac(g, 4, 0, vec('minecraft:clock', 'Dnešní nabídka', 'aqua', ['Zítra přivezu něco jiného.', 'Co ti uteče, to se zase vrátí.']))
    penezenka(p, g, 0, 3); zavri(g, 8, 3, p)
  })
}
const oknoSvaca = p => {
  let h = zapisHrace(p), t = cisloDne(); if (h.svacT !== t) { h.svacT = t; h.svacN = 0 }
  let v = denniVyber(SVACINY, 4, 67), zb = SVACIN_DNE - h.svacN
  otevri(p, Text.of('Stánek u arény'), 3, g => {
    ram(g, 3)
    v.forEach((z, i) => vitrina(p, g, 1 + i * 2, 1, z, null, () => {
      if (h.svacN >= SVACIN_DNE) { p.tell(Text.yellow('Dnes už jsi svoje snědl/a. Zítra zase něco bude.')); return }
      if (kup(p, z)) { h.svacN++; ulozHned(p.server, p) } oknoSvaca(p)
    }))
    tlac(g, 4, 0, vec('minecraft:paper', 'Dnes ještě ' + zb + (zb === 1 ? ' kus' : zb > 1 ? ' kusy' : ' kusů'), zb ? 'green' : 'red', ['Jen na ochutnání. Pořádné jídlo', 'si uvař, za pestrou stravu', 'máš srdíčka navíc.']))
    penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}
const oknoSemena = p => {
  let v = denniVyber(SEMENA, 3, 83)
  otevri(p, Text.of('Semenářka'), 3, g => {
    ram(g, 3)
    v.forEach((z, i) => vitrina(p, g, 2 + i * 2, 1, z, [st('Kusů: ' + (z[3] || 1), 'gray')], () => { kup(p, z); oknoSemena(p) }))
    tlac(g, 4, 0, vec('minecraft:wheat', 'Čerstvá semínka', 'green', ['Každý den jiné druhy.']))
    penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}
const oknoVycep = (p, e) => {
  let d = nacti(p.server), den = Math.floor((ted() + 3600000) / 86400000), bylo = d.runda === den
  otevri(p, Text.of('Výčep'), 3, g => {
    ram(g, 3)
    tlac(g, 4, 1, vec('brewinandchewin:beer', 'Runda pro všechny', 'gold', ['Každý v krčmě dostane pivo.', st('Cena: ' + grosu(CENA_RUNDY), 'yellow'), bylo ? st('Dnes už runda byla, zítra zase.', 'red') : st('Klikni a pozvi ostatní', 'green')]), () => {
      if (nacti(p.server).runda === den) { p.tell(Text.yellow('Dnes už runda byla, sud se plní. Zítra zase!')); return }
      if (!zaplatil(p, CENA_RUNDY)) return
      nacti(p.server).runda = den; ulozHned(p.server, p); p.closeMenu()
      p.server.players.forEach(x => {
        if (!jeOW(x.level) || !x.isAlive() || x.isSpectator() || Math.abs(x.x - e.x) > 14 || Math.abs(x.z - e.z) > 14 || Math.abs(x.y - e.y) > 8) return
        x.give(Item.of('brewinandchewin:beer')); x.tell(zlata('🍺 ' + p.username + ' platí rundu. Na zdraví!')); zvuk(x, 'minecraft:entity.villager.celebrate')
      })
    })
    penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}
const oknoPortret = p => otevri(p, Text.of('Portrétista'), 3, g => {
  ram(g, 3)
  tlac(g, 4, 1, vec('minecraft:player_head', 'Tvoje hlava za ' + grosu(CENA_HLAVY), 'gold', ['Dekorace s tvojí podobou.', 'Dá se postavit nebo darovat.', st('Klikni a kup', 'green')]), () => { p.closeMenu(); kupHlavu(p) })
  zavri(g, 8, 2, p)
})

// ---------- KREJČÍ ----------
// Kostýmy z modu Weaver's Cosmetics. Prodávají se bez brnění a nerozbitné, takže jsou opravdu jen na ozdobu.
// [název, cena, základ id, část, [[barva, přípona]]] - prázdná přípona = jen jedna barva
const BR = { cerna: 'black', modra: 'blue', hneda: 'brown', zelena: 'green', fialova: 'purple', cervena: 'red', bila: 'white', oranzova: 'orange', zluta: 'yellow', ruzova: 'pink', tyrkysova: 'cyan', purpurova: 'magenta' }
const BARVA_CZ = { cerna: 'černá', modra: 'modrá', hneda: 'hnědá', zelena: 'zelená', fialova: 'fialová', cervena: 'červená', bila: 'bílá', oranzova: 'oranžová', zluta: 'žlutá', ruzova: 'růžová', tyrkysova: 'tyrkysová', purpurova: 'purpurová', rubin: 'rubín', safir: 'safír', jade: 'jadeit', onyx: 'onyx', ametyst: 'ametyst', kremen: 'křemen' }
const DRACI = { rubin: 'ruby', safir: 'sapphire', jade: 'jade', onyx: 'onyx', ametyst: 'amethyst', kremen: 'quartz' }
const vsechny = (o, k) => (k || Object.keys(o)).map(x => [BARVA_CZ[x], o[x]])
const SEDM = ['cerna', 'modra', 'hneda', 'zelena', 'fialova', 'cervena', 'bila']
const KROJE = {
  hlavy: ['Na hlavu', 'minecraft:leather_helmet', [
    ['Párty čepička', 10, 'party_hat_*_helmet', vsechny(BR, ['modra', 'zelena', 'fialova', 'cervena', 'bila', 'zluta'])], ['Šnorchl', 10, 'swimming_set_*_helmet', vsechny(BR, ['modra', 'zelena', 'oranzova', 'ruzova', 'fialova', 'cervena', 'bila', 'zluta'])],
    ['Fez', 15, 'fez_helmet'], ['Zimní čepice', 15, 'winter_*_helmet', vsechny(BR, ['cerna', 'modra', 'zelena', 'oranzova', 'fialova', 'cervena'])], ['Kovbojský klobouk', 20, 'cattleman_*_helmet', vsechny(BR, ['cerna', 'modra', 'hneda', 'zelena', 'bila'])],
    ['Žabí čepice', 25, 'froggy_set_helmet'], ['Sluchátka', 25, 'headphones_*_helmet', vsechny(BR, ['tyrkysova', 'zelena', 'purpurova', 'oranzova', 'bila']).concat([['neonová', 'neon'], ['ocelová', 'steel']])], ['Sluchátka s oušky', 30, 'headphones_*_cat_helmet', vsechny(BR, ['tyrkysova', 'zelena', 'purpurova', 'oranzova', 'bila'])],
    ['Slaměný klobouk rónina', 30, 'ronin_*_helmet', vsechny(BR, SEDM)], ['Kouzelnický klobouk', 30, 'wizard_*_helmet', vsechny(BR, SEDM)], ['Klobouk šermíře', 30, 'swashbuckler_*_helmet', vsechny(BR, SEDM)], ['Zlodějská kapuce', 30, 'thieves_set_helmet'], ['Pavoučí kapuce', 35, 'spider_set_helmet'],
    ['Šílený cylindr', 40, 'mad_hatter_helmet'], ['Liščí helma', 40, 'fox_armour_helmet'], ['Vlčí helma', 40, 'wolf_armour_helmet'], ['Lesní koruna', 40, 'druid_summer_helmet'], ['Potápěčská helma', 40, 'prismarine_diver_helmet'], ['Legionářská přilba', 40, 'legionary_helmet'], ['Rytířská přilba', 40, 'knight_*_helmet', vsechny(BR, ['cerna', 'modra', 'tyrkysova', 'zelena', 'fialova', 'cervena'])], ['Samurajská přilba', 40, 'samurai_*_helmet', vsechny(BR, SEDM)],
    ['Včelí tykadla', 30, 'honeybee_helmet'], ['Ponurá helma', 50, 'grim_armour_helmet'], ['Svatozář', 50, 'angel_helmet'], ['Padlá svatozář', 50, 'angel_fallen_helmet'], ['Dračí helma', 60, 'dragon_*_helmet', vsechny(DRACI)], ['Královská koruna', 100, 'royalty_helmet']]],
  zada: ['Křídla a záda', 'minecraft:elytra', [
    ['Zimní šála', 15, 'winter_*_chestplate', vsechny(BR, ['cerna', 'modra', 'zelena', 'oranzova', 'fialova', 'cervena'])], ['Kachní kruh', 25, 'duck_floaty_chestplate'], ['Dinosauří kruh', 25, 'dino_floaty_chestplate'], ['Plameňákový kruh', 25, 'flamingo_floaty_chestplate'],
    ['Batoh s vrtulemi', 50, 'quadcopter_*_chestplate', vsechny(BR, ['cerna', 'modra', 'zelena', 'oranzova', 'fialova', 'cervena', 'bila'])], ['Včelí křídla', 60, 'honeybee_chestplate'], ['Křídla měsíční můry', 70, 'luna_moth_chestplate'], ['Andělská křídla', 100, 'angel_chestplate'], ['Padlá křídla', 100, 'angel_fallen_chestplate'], ['Dračí křídla', 120, 'dragon_*_chestplate', vsechny(DRACI)]]],
  kroje: ['Kostýmy', 'minecraft:leather_chestplate', [
    ['Ploutve', 10, 'swimming_set_*_boots', vsechny(BR, ['modra', 'zelena', 'oranzova', 'ruzova', 'fialova', 'cervena', 'bila', 'zluta'])], ['Kabát šermíře', 40, 'swashbuckler_*_chestplate', vsechny(BR, SEDM)], ['Kalhoty šermíře', 25, 'swashbuckler_*_leggings', vsechny(BR, SEDM)], ['Róninova zbroj s katanou', 45, 'ronin_*_chestplate', vsechny(BR, SEDM)], ['Samurajská zbroj s meči', 50, 'samurai_*_chestplate', vsechny(BR, SEDM)],
    ['Rytířský kyrys', 45, 'knight_red_chestplate'], ['Rytířská suknice', 25, 'knight_*_leggings', vsechny(BR, ['cerna', 'modra', 'tyrkysova', 'zelena', 'fialova', 'cervena'])], ['Rytířské boty', 20, 'knight_red_boots'], ['Slavnostní sako', 40, 'lunarset_chestplate'], ['Slavnostní kalhoty', 25, 'lunarset_leggings'], ['Slavnostní boty', 20, 'lunarset_boots']]]
}
const krojItem = (z, b) => {
  let id = z[2].replace('*', b ? b[1] : ''), cast = { helmet: 'head', chestplate: 'chest', leggings: 'legs', boots: 'feet' }[id.split('_').pop()], jm = z[0] + (b ? ' (' + b[0] + ')' : '')
  return ['weavers_cosmetics:' + id + '[minecraft:attribute_modifiers={modifiers:[{type:"minecraft:generic.armor",slot:"' + cast + '",id:"bombovo:nic",amount:0.0d,operation:"add_value"}],show_in_tooltip:false},minecraft:unbreakable={show_in_tooltip:false},minecraft:item_name=\'{"text":"' + jm + '"}\']', z[1], ['Jen na ozdobu, žádné brnění.'], 1, jm]
}
const oknoKrejci = (p, e, kat) => {
  if (kat === 'doplnky') { oknoDoplnky(p); return }
  if (!KROJE[kat]) kat = 'hlavy'
  otevri(p, Text.of('Krejčí'), 6, g => {
    for (let x = 0; x < 9; x++) tlac(g, x, 0, vec('minecraft:brown_stained_glass_pane', ' '))
    zalozkyKrejci(p, g, kat)
    tlac(g, 4, 5, vec('minecraft:book', 'Jak to nosit přes brnění?', 'aqua', ['V inventáři je u tvé postavy malé tlačítko.', 'Otevře druhou sadu míst na oblečení.', 'Co dáš tam, to je vidět, a chrání tě', 'dál tvoje opravdové brnění.']))
    KROJE[kat][2].forEach((z, i) => vitrina(p, g, i % 9, 1 + Math.floor(i / 9), krojItem(z, z[3] && z[3][0]).map((q, j) => j === 4 ? z[0] : q), z[3] ? [st('Barev: ' + z[3].length, 'aqua')] : null, () => { if (z[3]) oknoBarvy(p, z, kat); else { kup(p, krojItem(z)); oknoKrejci(p, null, kat) } }, z[3] ? 'Klikni a vyber barvu' : null))
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}
const zalozkyKrejci = (p, g, kat) => Object.keys(KROJE).map(k => [k, KROJE[k][1], KROJE[k][0]]).concat([['doplnky', 'bombovo:nos_plys_z_hnedy', 'Doplňky a jméno']])
  .forEach((k, i) => tlac(g, 1 + i * 2, 0, vec(k[1], k[2], k[0] === kat ? 'green' : 'gray', [k[0] === kat ? 'Tady právě jsi' : 'Klikni a ukážu ti to']), () => oknoKrejci(p, null, k[0])))
const oknoBarvy = (p, z, kat) => otevri(p, Text.of('Vyber barvu'), 3, g => {
  ram(g, 3)
  z[3].forEach((b, i) => vitrina(p, g, (z[3].length > 7 ? 0 : 1) + i, 1, krojItem(z, b), null, () => { if (kup(p, krojItem(z, b))) oknoKrejci(p, null, kat); else oknoBarvy(p, z, kat) }))
  tlac(g, 4, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoKrejci(p, null, kat))
  penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
})

// ---------- DOPLŇKY, JMÉNO, RYTINA ----------
// Věci na nošení registruje startup_scripts/bombovo_doplnky.js. Nosí se ve vlastních místech obrazovky doplňků (mod Accessories).
const CENA = { zada: 35, rameno: 50, aura: 60, barva: 40, hlaska: 25, rytina: 10, plysak: 40, poza: 15, podstavec: 20 }
const ZAKL_ZADA = [['z_hnedy', 'Hnědý medvěd'], ['z_ledni', 'Lední medvěd'], ['z_panda', 'Panda'], ['z_ruzovy', 'Růžová medvědice']]
const ZAKL_RAMENO = [['z_papousek', 'Papoušek'], ['z_kure', 'Kuřátko']]
const AURY = [['srdce', 'Aura srdíček'], ['noty', 'Aura hudby'], ['vlocky', 'Aura zimy'], ['hvezdy', 'Aura hvězd']]
const BARVY_JM = [['red', 'Červené'], ['gold', 'Oranžové'], ['yellow', 'Žluté'], ['green', 'Zelené'], ['dark_green', 'Tmavě zelené'], ['aqua', 'Tyrkysové'], ['blue', 'Modré'], ['light_purple', 'Růžové'], ['dark_purple', 'Fialové']]
const BARVIVO = { red: 'red', gold: 'orange', yellow: 'yellow', green: 'lime', dark_green: 'green', aqua: 'light_blue', blue: 'blue', light_purple: 'pink', dark_purple: 'purple' }
const HLASKA_KDY = {}
const DELKA_TEXTU = 40
const PlysHlava = () => Java.loadClass('net.syrupstudios.plushiefriends.util.PlushieNbtHelper')
// Text od hráče: žádné formátovací znaky ani řádky, jen obyčejná věta.
const cistyText = t => String(t).replace(/[\u0000-\u001f\u007f§]/g, '').replace(/\s+/g, ' ').trim()
const jmenoHrace = (server, h) => Text.of(h.jmeno).color(h.barva || 'white')
const potvrd = (p, titul, item, cena, popis, f, zpet) => otevri(p, Text.of(titul), 3, g => {
  ram(g, 3); tlac(g, 4, 1, item)
  tlac(g, 2, 1, vec('minecraft:lime_dye', 'Ano, koupit za ' + grosu(cena), 'green', popis), f)
  tlac(g, 6, 1, vec('minecraft:arrow', 'Zpět', 'gray'), zpet)
  penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
})
const napis = (p, prikaz, co) => { p.closeMenu(); p.tell(st('✎ Klikni sem a napiš ' + co + ' (nejvýš ' + DELKA_TEXTU + ' znaků).', 'aqua').clickSuggestCommand('/' + prikaz + ' ')) }
const veMeste = p => { if (nacti(p.server).mesto && jeOW(p.level) && vMeste(p.x, p.y, p.z)) return true; p.tell(Text.yellow('Tohle umí krejčí Evžen, přijď do města.')); return false }
const zkontrolujText = (p, t) => {
  t = cistyText(t)
  if (!t) { p.tell(Text.red('Napiš nějaký text.')); return null }
  if (t.length > DELKA_TEXTU) { p.tell(Text.red('Je to moc dlouhé: ' + t.length + ' znaků, vejde se ' + DELKA_TEXTU + '.')); return null }
  return t
}
const hlaska = (p, t) => {
  if (!veMeste(p) || (t = zkontrolujText(p, t)) === null) return
  let h = zapisHrace(p)
  potvrd(p, 'Hláška při připojení', vec('minecraft:goat_horn', '„' + t + '“', 'white', ['Takhle to uvidí všichni,', 'když se připojíš.']), CENA.hlaska, null, () => {
    if (!zaplatil(p, CENA.hlaska)) return
    h.hlaska = t; ulozHned(p.server, p); zvuk(p, 'minecraft:entity.villager.yes'); p.closeMenu(); p.tell(Text.green('Hotovo. Při dalším připojení: ').append(Text.white('„' + t + '“')))
  }, () => oknoDoplnky(p))
}
const jeNase = s => { let c = String(s.get('minecraft:custom_data') || ''); return c.indexOf('bb_okno') >= 0 || c.indexOf('bb_strelnice') >= 0 || c.indexOf('bb_odchod') >= 0 }
const RADEK_RYTINY = '✎ '
const rytina = (p, t) => {
  if (!veMeste(p) || (t = zkontrolujText(p, t)) === null) return
  let s = p.mainHandItem.copy()
  if (s.isEmpty() || s.count !== 1 || jeNase(s) || String(s.id) === 'bombovo:gros' || String(s.id) === 'bombovo:dukat') { p.tell(Text.red('Vezmi do ruky jednu věc, na kterou to mám vyrýt.')); return }
  let lore = s.get('minecraft:lore'), radky = []
  if (lore) lore.lines().forEach(r => radky.push(r))
  if (radky.filter(r => r.getString().indexOf(RADEK_RYTINY) === 0).length >= 2) { p.tell(Text.red('Víc než dvě rytiny se na věc nevejdou.')); return }
  radky.push(st(RADEK_RYTINY + t, 'gold').italic(true))
  let nova = s.copy().withLore(radky)
  potvrd(p, 'Rytina', nova.copy(), CENA.rytina, ['Rytina už nejde smazat.'], () => {
    let ted_ = p.mainHandItem
    if (ted_.count !== 1 || !Java.loadClass('net.minecraft.world.item.ItemStack').isSameItemSameComponents(ted_, s)) { p.closeMenu(); p.tell(Text.red('V ruce už máš něco jiného, zkus to znovu.')); return }
    if (!zaplatil(p, CENA.rytina)) return
    p.mainHandItem = nova; p.sendInventoryUpdate(); ulozHned(p.server, p); zvuk(p, 'minecraft:block.grindstone.use'); p.closeMenu(); p.tell(Text.green('Vyryto: ').append(Text.gold(t)))
  }, () => oknoDoplnky(p))
}
// Plyšák s podobou hráče (mod Plushie Friends): skin si nese v sobě, takže zůstane i po změně skinu.
const plysakHrace = p => {
  let i = Item.of('plushie_friends:plushie').withCustomName(st('Plyšový/á ' + p.username, 'gold')), tag = NBT.compoundTag()
  try { PlysHlava().writeOwnerToBlockEntityTag(tag, p.gameProfile) } catch (e) { tag.putString('PlushieOwner', String(p.username)) }
  i.set('minecraft:custom_data', tag)
  return i
}
// Vybírat jde ze základních kousků a ze všeho, co má hráč ve své sbírce.
const oknoNosit = (p, druh, strana) => {
  let h = zapisHrace(p), zada = druh === 'zada', pred = zada ? 'plys_' : 'figurka_', jm = zada ? JMENA_PLYS : JMENA_FIG, ma = (zada ? h.plys : h.fig) || {}
  let v = (zada ? ZAKL_ZADA : ZAKL_RAMENO).concat(Object.keys(jm).filter(k => ma[k] || kolikMa(p, 'bombovo:' + pred + k) || zada && nacti(p.server).unik && D.unik[k] === String(p.username)).map(k => [k, jm[k]]))
  let stran = Math.ceil(v.length / 27); strana = Math.max(0, Math.min(stran - 1, strana || 0))
  otevri(p, Text.of(zada ? 'Medvěd na záda' : 'Figurka na rameno'), 5, g => {
    ram(g, 5)
    v.slice(strana * 27, strana * 27 + 27).forEach((q, i) => vitrina(p, g, i % 9, 1 + Math.floor(i / 9), ['bombovo:nos_' + pred + q[0], CENA[druh], [zada ? 'Ponese se ti na zádech.' : 'Sedne si ti na rameno.'], 1, q[1]], null, () => { koupitNosici(p, 'bombovo:nos_' + pred + q[0], CENA[druh], q[1]); oknoNosit(p, druh, strana) }))
    tlac(g, 4, 0, vec('minecraft:book', 'Chceš jiného?', 'aqua', zada ? ['Každého medvěda, kterého získáš', 'do sbírky, ti ušiju i na záda.', 'Zvířátka na záda má Plyšárna.'] : ['Každou figurku ze své sbírky', 'můžeš mít i na rameni.']))
    if (strana > 0) tlac(g, 2, 4, vec('minecraft:arrow', 'Předchozí', 'gray'), () => oknoNosit(p, druh, strana - 1))
    if (strana < stran - 1) tlac(g, 6, 4, vec('minecraft:arrow', 'Další', 'gray'), () => oknoNosit(p, druh, strana + 1))
    tlac(g, 4, 4, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoDoplnky(p))
    penezenka(p, g, 0, 4); zavri(g, 8, 4, p)
  })
}
// Koupené se rovnou nasadí, když je na to volné místo; jinak přijde do inventáře.
const koupitNosici = (p, id, cena, jm) => {
  if (!zaplatil(p, cena)) return
  let i = Item.of(id), kam = null
  try { kam = Java.loadClass('io.wispforest.accessories.api.AccessoriesCapability').get(p).attemptToEquipAccessory(i.copy()) } catch (e) { console.error('bombovo_mesto: nasazení: ' + e) }
  let plno = !kam && p.inventory.getFreeSlot() < 0
  if (!kam) p.give(i)
  ulozHned(p.server, p); zvuk(p, 'minecraft:entity.villager.yes')
  p.tell(Text.green('Koupeno: ').append(Text.white(jm)).append(Text.gray(kam ? '. Už to máš na sobě.' : '. ' + (plno ? 'Inventář máš plný, leží u tebe na zemi.' : 'Máš to v inventáři, nasadíš pravým klikem.'))))
}
const sundatDoplnky = p => {
  let n = 0, volno = 0; for (let i = 0; i < 36; i++) if (p.inventory.getStackInSlot(i).isEmpty()) volno++
  try {
    let mista = Java.loadClass('io.wispforest.accessories.api.AccessoriesCapability').get(p).getContainers()
    ;['bombovo_zada', 'bombovo_rameno', 'bombovo_aura'].forEach(k => { let m = mista.get(k); if (!m) return; let a = m.getAccessories(), i = a.getItem(0); if (i.isEmpty()) return; let kus = i.copy(); a.setItem(0, Item.of('minecraft:air')); p.give(kus); n++ })
  } catch (e) { console.error('bombovo_mesto: sundání: ' + e) }
  p.tell(Text.gray(n > volno ? 'Hotovo. Co se nevešlo do inventáře, leží u tebe.' : n ? 'Máš je v inventáři.' : 'Žádné doplňky ode mě na sobě nemáš.'))
}
const oknoAury = p => otevri(p, Text.of('Aury'), 3, g => {
  ram(g, 3)
  AURY.forEach((a, i) => vitrina(p, g, 1 + i * 2, 1, ['bombovo:aura_' + a[0], CENA.aura, ['Vidí ji všichni okolo.', 'Kdykoliv ji můžeš sundat.'], 1, a[1]], null, () => { koupitNosici(p, 'bombovo:aura_' + a[0], CENA.aura, a[1]); oknoAury(p) }))
  tlac(g, 4, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoDoplnky(p)); penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
})
const oknoBarvaJmena = p => {
  let h = zapisHrace(p); if (!h.barvy) h.barvy = {}
  otevri(p, Text.of('Barva jména'), 3, g => {
    ram(g, 3)
    BARVY_JM.forEach((b, i) => {
      let mam = h.barvy[b[0]], on = h.barva === b[0]
      tlac(g, i, 1, vec('minecraft:' + BARVIVO[b[0]] + '_dye', b[1] + ' jméno', b[0], [st('Takhle: ', 'gray').append(st(p.username, b[0])), st(on ? 'Tuhle barvu teď máš' : mam ? 'Už ji máš koupenou' : 'Cena: ' + grosu(CENA.barva), on || mam ? 'aqua' : 'yellow'), st(on ? 'Klikni a jméno bude zase bílé' : mam ? 'Klikni a zapni ji' : 'Klikni a kup', 'green')]), () => {
        if (!on && !mam && !zaplatil(p, CENA.barva)) { oknoBarvaJmena(p); return }
        let stara = h.barva; h.barvy[b[0]] = 1; if (on) delete h.barva; else h.barva = b[0]
        if (!nosTitul(p, h)) { if (stara) h.barva = stara; else delete h.barva } else zvuk(p, 'minecraft:entity.experience_orb.pickup')
        ulozHned(p.server, p); oknoBarvaJmena(p)
      })
    })
    tlac(g, 4, 0, vec('minecraft:name_tag', 'Uvidí ji všichni', 'gold', ['V chatu, v seznamu hráčů', 'i nad hlavou.', 'Koupené barvy ti zůstanou.']))
    tlac(g, 4, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoDoplnky(p)); penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}
const oknoDoplnky = p => {
  let h = zapisHrace(p)
  otevri(p, Text.of('Krejčí'), 6, g => {
    for (let x = 0; x < 9; x++) tlac(g, x, 0, vec('minecraft:brown_stained_glass_pane', ' '))
    zalozkyKrejci(p, g, 'doplnky')
    let c = n => st('Cena: ' + grosu(n), 'yellow'), k = t => st(t, 'green')
    tlac(g, 1, 2, vec('bombovo:nos_plys_z_panda', 'Medvěd na záda', 'gold', ['Plyšák, který jezdí s tebou.', c(CENA.zada), k('Klikni a vyber si')]), () => oknoNosit(p, 'zada'))
    tlac(g, 3, 2, vec('bombovo:nos_figurka_z_papousek', 'Figurka na rameno', 'gold', ['Sedí ti na pravém rameni.', c(CENA.rameno), k('Klikni a vyber si')]), () => oknoNosit(p, 'rameno'))
    tlac(g, 5, 2, vec('bombovo:aura_hvezdy', 'Aura', 'gold', ['Srdíčka, noty, vločky nebo hvězdy', 'se vznášejí kolem tebe.', c(CENA.aura), k('Klikni a vyber si')]), () => oknoAury(p))
    tlac(g, 7, 2, plysakHrace(p).withCustomName(st('Tvůj plyšák', 'gold')).withLore([st('Plyšák s tvojí podobou.', 'gray'), st('Dá se postavit nebo darovat.', 'gray'), c(CENA.plysak), k('Klikni a kup')]), () => { if (zaplatil(p, CENA.plysak)) { p.give(plysakHrace(p)); ulozHned(p.server, p); zvuk(p, 'minecraft:entity.villager.yes'); p.tell(Text.green('Koupeno: tvůj plyšák')) } oknoDoplnky(p) })
    tlac(g, 2, 4, vec('minecraft:pink_dye', 'Barevné jméno', 'gold', ['V chatu, v seznamu hráčů', 'i nad hlavou.', c(CENA.barva), k('Klikni a vyber si')]), () => oknoBarvaJmena(p))
    tlac(g, 4, 4, vec('minecraft:goat_horn', 'Hláška při připojení', 'gold', (h.hlaska ? [st('Teď: „' + h.hlaska + '“', 'white')] : ['Vlastní věta, kterou všichni', 'uvidí, když se připojíš.']).concat([c(CENA.hlaska), k('Klikni a napiš ji')])), () => napis(p, 'hlaska', 'svoji hlášku'))
    tlac(g, 6, 4, vec('minecraft:feather', 'Rytina', 'gold', ['Vlastní text na tvoji věc.', 'Vezmi ji předtím do ruky.', c(CENA.rytina), k('Klikni a napiš text')]), () => napis(p, 'rytina', 'text rytiny'))
    tlac(g, 4, 5, vec('minecraft:shears', 'Sundat doplňky', 'aqua', ['Medvěda, figurku i auru ti vrátím', 'do inventáře. Jinde je sundáš', 'v inventáři přes tlačítko doplňků.', st('Klikni a sundám je', 'green')]), () => { sundatDoplnky(p); oknoDoplnky(p) })
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}

// ---------- SOCHY NA NÁMĚSTÍ ----------
// Čtyři podstavce na rozích náměstí. První socha je zdarma, mění se za groše. Stav: D.sochy[i] = { u, jm, slim, poza, pod, pozy, pody }.
const SOCHY_KDE = /*SO*/[[12, 12, 180], [-12, 12, 180], [12, -12, 0], [-12, -12, 0]]/*KONEC*/
const ruce = (r, l) => 'HandItems:[' + (r ? '{id:"' + r + '",count:1}' : '{}') + ',' + (l ? '{id:"' + l + '",count:1}' : '{}') + '],HandDropChances:[0f,0f]'
const POZY = {
  straz: ['Stráž', 'minecraft:shield', '', 'minecraft:iron_sword'], mava: ['Zdraví město', 'minecraft:bell', 'RightArm:[-2.7f,0f,0.35f]'], mec: ['Meč k nebi', 'minecraft:golden_sword', 'RightArm:[-2.75f,0f,0.1f]', 'minecraft:golden_sword'],
  vitez: ['Vítěz', 'minecraft:firework_rocket', 'RightArm:[-2.8f,0f,0.45f],LeftArm:[-2.8f,0f,-0.45f]'], objeti: ['Otevřená náruč', 'minecraft:poppy', 'RightArm:[-0.6f,0f,1f],LeftArm:[-0.6f,0f,-1f]'],
  luk: ['Lukostřelec', 'minecraft:bow', 'RightArm:[-1.57f,-0.15f,0f],LeftArm:[-1.45f,0.6f,0f],Head:[0f,-0.1f,0f]', 'minecraft:bow'], pochoden: ['Nosič světla', 'minecraft:torch', 'RightArm:[-1.9f,-0.2f,0f]', 'minecraft:torch'],
  tanec: ['Tanečník', 'minecraft:jukebox', 'RightArm:[-2.6f,0f,0.5f],LeftArm:[-0.4f,0f,-1.2f],RightLeg:[-0.5f,0f,0.2f],Head:[0f,0.3f,0.15f]'], hornik: ['Horník', 'minecraft:diamond_pickaxe', 'RightArm:[-2.2f,-0.4f,0f],LeftArm:[-1.9f,0.5f,0f]', 'minecraft:diamond_pickaxe']
}
const PODSTAVCE = {
  kamen: ['Kamenný', 'minecraft:stone_bricks', 'minecraft:stone_brick_slab', 'minecraft:chiseled_stone_bricks'], mech: ['Mechový', 'minecraft:mossy_stone_bricks', 'minecraft:mossy_stone_brick_slab', 'minecraft:mossy_cobblestone'],
  mramor: ['Mramorový', 'minecraft:quartz_bricks', 'minecraft:quartz_slab', 'minecraft:chiseled_quartz_block'], bridlice: ['Břidlicový', 'minecraft:deepslate_bricks', 'minecraft:deepslate_brick_slab', 'minecraft:chiseled_deepslate'],
  more: ['Mořský', 'minecraft:prismarine_bricks', 'minecraft:prismarine_brick_slab', 'minecraft:sea_lantern'], temny: ['Temný', 'minecraft:polished_blackstone_bricks', 'minecraft:polished_blackstone_brick_slab', 'minecraft:gilded_blackstone'],
  med: ['Měděný', 'minecraft:waxed_cut_copper', 'minecraft:waxed_cut_copper_slab', 'minecraft:waxed_chiseled_copper'], zlato: ['Zlatý', 'minecraft:gold_block', 'minecraft:smooth_quartz_slab', 'minecraft:gold_block']
}
const vMistoBloku = (x, y, z) => (D.mesto[0] + x) + ' ' + (D.mesto[1] + y - 1) + ' ' + (D.mesto[2] + z)
const vOW = (server, c) => server.runCommandSilent('execute in minecraft:overworld run ' + c)
const podstavec = (server, i) => {
  let k = SOCHY_KDE[i], q = D.sochy && D.sochy[i], b = PODSTAVCE[q && q.pod || 'kamen'], x = k[0], z = k[1]
  vOW(server, 'fill ' + vMistoBloku(x - 1, 1, z - 1) + ' ' + vMistoBloku(x + 1, 1, z + 1) + ' ' + b[2])
  vOW(server, 'setblock ' + vMistoBloku(x, 1, z) + ' ' + b[1]); vOW(server, 'setblock ' + vMistoBloku(x, 2, z) + ' ' + b[3])
}
const socha = (server, i) => {
  let k = SOCHY_KDE[i], q = D.sochy && D.sochy[i], m = D.mesto, na = y => (m[0] + k[0] + 0.5) + ' ' + (m[1] + y - 1) + ' ' + (m[2] + k[1] + 0.5)
  vOW(server, 'kill @e[tag=bb_socha' + i + ']')
  let tg = 'Tags:["bb_npc2","bb_socha' + i + '","bb_socha_' + i + '","bb_menu_socha"]'
  vOW(server, 'summon minecraft:interaction ' + na(1) + ' {width:1.7f,height:2.05f,response:1b,' + tg + '}')
  if (!q) {
    vOW(server, 'summon minecraft:text_display ' + na(3.5) + ' {' + tg + ',billboard:"center",alignment:"center",background:1610612736,view_range:0.5f,text:' + js([{ text: 'Volný podstavec\n', color: 'gold', bold: true }, { text: 'Klikni a bude tu tvoje socha', color: 'white' }]) + ',transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.7f,0.7f,0.7f]}}')
    return
  }
  let P = POZY[q.poza] || POZY.straz, uu = q.u.replace(/-/g, ''), c = [0, 8, 16, 24].map(o => parseInt(uu.substr(o, 8), 16) | 0)
  vOW(server, 'summon easy_npc:humanoid' + (q.slim ? '_slim' : '') + ' ' + na(3) + ' {' + tg.replace(']', ',"bb_npc"]') + ',NoAI:1b,Silent:1b,Invulnerable:1b,NoGravity:1b,PersistenceRequired:1b,EasyNPCVersion:3,Rotation:[' + k[2] + 'f,0f],CustomName:' + js({ text: q.jm, color: 'gold' }) + ',VariantType:"' + (q.slim ? 'ALEX' : 'STEVE') + '",SkinData:{Type:"PLAYER_SKIN",Name:"' + q.jm + '",UUID:[I;' + c.join(',') + ']},attributes:[{id:"minecraft:generic.scale",base:1.35d}],' + ruce(P[3]) + (P[2] ? ',ModelData:{Pose:"CUSTOM",Rotation:{' + P[2] + '}}' : '') + '}')
}
const tenkeRuce = p => { try { let v = false; p.gameProfile.getProperties().get('textures').forEach(t => { if (String(new (Java.loadClass('java.lang.String'))(Java.loadClass('java.util.Base64').getDecoder().decode(t.value()))).indexOf('"slim"') > 0) v = true }); return v } catch (e) { return false } }
const oknoSocha = (p, e) => {
  let i = -1; for (let n = 0; n < 4; n++) if (e.getTags().contains('bb_socha_' + n)) i = n
  if (i < 0) return
  oknoSochaN(p, i)
}
const oknoSochaN = (p, i) => {
  let d = nacti(p.server), u = String(p.uuid); if (!d.sochy) d.sochy = {}
  let q = d.sochy[i], moje = Object.keys(d.sochy).filter(n => d.sochy[n].u === u)[0]
  if (!q) {
    if (moje !== undefined) { p.tell(Text.yellow('Svoji sochu už na náměstí máš.')); return }
    otevri(p, Text.of('Volný podstavec'), 3, g => {
      ram(g, 3)
      tlac(g, 4, 1, vec('minecraft:player_head', 'Postavit tu moji sochu', 'gold', ['Zdarma, každý má jednu.', 'Pózu a podstavec si pak', 'můžeš vyměnit.', st('Klikni a postav ji', 'green')]), () => {
        p.closeMenu(); if (d.sochy[i] || Object.keys(d.sochy).some(n => d.sochy[n].u === u)) return
        d.sochy[i] = { u: u, jm: String(p.username), slim: tenkeRuce(p), poza: 'straz', pod: 'kamen', pozy: { straz: 1 }, pody: { kamen: 1 } }
        podstavec(p.server, i); socha(p.server, i); ulozHned(p.server, p)
        p.server.tell(zlata('Na náměstí přibyla socha: ').append(Text.white(p.username))); slavit(p.server)
      })
      zavri(g, 8, 2, p)
    })
    return
  }
  if (q.u !== u) { p.tell(st('Socha hráče ', 'gray').append(st(q.jm, 'gold')).append(st('. ' + (moje === undefined ? 'Volný podstavec poznáš podle nápisu.' : 'Upravovat můžeš jen svoji.'), 'gray'))); return }
  otevri(p, Text.of('Tvoje socha'), 5, g => {
    ram(g, 5)
    let nab = (o, druh, mam, cena, y, ik) => Object.keys(o).forEach((k, n) => {
      let on = q[druh] === k, koup = q[mam][k]
      tlac(g, n % 9, y, vec(ik(o[k]), o[k][0], on ? 'green' : 'gold', [st(on ? 'Takhle teď vypadá' : koup ? 'Už to máš koupené' : 'Cena: ' + grosu(cena), on || koup ? 'aqua' : 'yellow')].concat(on ? [] : [st(koup ? 'Klikni a změň' : 'Klikni a kup', 'green')])), () => {
        if (on || (!koup && !zaplatil(p, cena))) { oknoSochaN(p, i); return }
        q[mam][k] = 1; q[druh] = k; q.jm = String(p.username); q.slim = tenkeRuce(p)
        if (druh === 'pod') podstavec(p.server, i); else socha(p.server, i)
        ulozHned(p.server, p); zvuk(p, 'minecraft:block.anvil.use'); oknoSochaN(p, i)
      })
    })
    tlac(g, 4, 0, vec('minecraft:armor_stand', 'Póza', 'gold', ['Koupené ti zůstanou.']))
    nab(POZY, 'poza', 'pozy', CENA.poza, 1, z => z[1])
    tlac(g, 4, 2, vec('minecraft:stone_bricks', 'Podstavec', 'gold', ['Koupené ti zůstanou.']))
    nab(PODSTAVCE, 'pod', 'pody', CENA.podstavec, 3, z => z[1])
    tlac(g, 2, 4, vec('minecraft:painting', 'Obnovit podobu', 'aqua', ['Změnil/a sis skin?', 'Klikni a socha se přestaví.']), () => { q.slim = tenkeRuce(p); q.jm = String(p.username); socha(p.server, i); ulozHned(p.server, p); oknoSochaN(p, i) })
    penezenka(p, g, 0, 4); zavri(g, 8, 4, p)
  })
}

// ---------- STŘELNICE ----------
// Hraje se minutu, klidně víc lidí naráz. Terč (minecraft:target) po zásahu sám ukáže, jak blízko středu to bylo; ten se pak přesune.
const STR = /*STR*/{ "kde": [17, 1, 92], "box": [13, 89, 39, 96], "stena": [38, 1, 90, 5, 94], "kuly": [[25, 91], [25, 93], [30, 90], [30, 92], [30, 94]], "kolej": [35, 3, 90, 94] }/*KONEC*/
let S = null
const HRA_MS = 60000
const vratLuk = p => { let n = 0; for (let i = 0; i < p.inventory.getContainerSize(); i++) { let q = p.inventory.getItem(i); if (!q.isEmpty() && String(q.get('minecraft:custom_data') || '').indexOf('bb_strelnice') >= 0) { p.inventory.setItem(i, Item.of('minecraft:air')); n++ } } if (n) p.sendInventoryUpdate(); return n }
const naStrelnici = p => { let m = D.mesto; return jeOW(p.level) && p.x >= m[0] + 12 && p.x < m[0] + 20.5 && p.z >= m[2] + 88 && p.z < m[2] + 102.5 && Math.abs(p.y - m[1]) < 5 }
const terc = (server, c, on) => vOW(server, 'setblock ' + vMistoBloku(c.x, c.y, c.z) + ' ' + (on ? 'minecraft:target' : c.zpet))
const volnyTerc = () => {
  let v = []
  for (let y = STR.stena[1]; y <= STR.stena[3]; y++) for (let z = STR.stena[2]; z <= STR.stena[4]; z++) v.push({ x: STR.stena[0], y: y, z: z, b: 2, zpet: 'minecraft:hay_block[axis=x]' })
  STR.kuly.forEach(k => v.push({ x: k[0], y: 2, z: k[1], b: 1, zpet: 'minecraft:air' }))
  v = v.filter(q => !S.terce.some(t => t.x === q.x && t.y === q.y && t.z === q.z))
  if (Math.random() < 0.45) { let blizko = v.filter(q => q.b === 1); if (blizko.length) v = blizko }
  let t = v[Math.floor(Math.random() * v.length)]; t.do = ted() + 7000; return t
}
const pridejTerc = server => { let t = volnyTerc(); S.terce.push(t); terc(server, t, true) }
const uklidStrelnici = server => {
  let k = STR.stena, r = STR.kolej
  vOW(server, 'fill ' + vMistoBloku(k[0], k[1], k[2]) + ' ' + vMistoBloku(k[0], k[3], k[4]) + ' minecraft:hay_block[axis=x] replace minecraft:target')
  STR.kuly.forEach(q => vOW(server, 'fill ' + vMistoBloku(q[0], 2, q[1]) + ' ' + vMistoBloku(q[0], 2, q[1]) + ' minecraft:air replace minecraft:target'))
  vOW(server, 'fill ' + vMistoBloku(r[0], r[1], r[2]) + ' ' + vMistoBloku(r[0], r[1], r[3]) + ' minecraft:air replace minecraft:target')
  vOW(server, 'execute positioned ' + vMistoBloku(12, 0, 88) + ' run kill @e[type=minecraft:arrow,dx=28,dy=9,dz=9]')
}
const strRekord = d => { let t = cisloDne(); if (!d.strV) strPrevod(d); if (d.strDen !== t) { d.strDen = t; d.strR = {} } return d.strR }
// Trvalý žebříček střelnice. Dřív se přes noc mazal, tak se poprvé doplní z dneška, z rekordu a z výsledků dohledaných v záznamech.
const STR_DOHLEDANO = { d5689fb8: 147, d9e48310: 103, '79a8397c': 83 }
const strPrevod = d => {
  let v = d.strV = {}, dej = (u, jm, b) => { if (!v[u] || b > v[u].b) v[u] = { jm: jm, b: b } }
  for (let u in d.strR || {}) dej(u, d.strR[u].jm, d.strR[u].b)
  if (d.strMax) dej(uuidPodleJmena(d, d.strMax.jm), d.strMax.jm, d.strMax.b)
  for (let u in d.hraci) { let b = STR_DOHLEDANO[u.slice(0, 8)]; if (b && d.hraci[u].jmeno) dej(u, d.hraci[u].jmeno, b) }
}
const strelbaPrihlas = p => {
  let d = nacti(p.server), u = String(p.uuid)
  p.closeMenu()
  if (!d.mesto || !naStrelnici(p)) { p.tell(Text.yellow('Stoupni si ke střelnici.')); return }
  if (p.isCreative() || p.isSpectator()) { p.tell(Text.yellow('Střílí se jen v survivalu.')); return }
  if (A && A.hraci[u]) { p.tell(Text.yellow('Jsi přihlášený/á v aréně.')); return }
  if (IN_HRA[u]) { p.tell(Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return }
  if (S && (S.stav !== 'cekani' || S.hraci[u])) { p.tell(Text.gray(S.hraci[u] ? 'Už jsi přihlášený/á.' : 'Zrovna se střílí, za chvilku bude volno.')); return }
  let volno = 0; for (let i = 0; i < 36; i++) if (p.inventory.getStackInSlot(i).isEmpty()) volno++
  if (volno < 2) { p.tell(Text.red('Udělej si v inventáři dvě volná místa na luk a šípy.')); return }
  if (!S) { S = { stav: 'cekani', do: ted() + 6000, hraci: {}, terce: [] }; uklidStrelnici(p.server); p.server.tell(zlata('🏹 ' + p.username + ' jde na střelnici. ').append(Text.gray('Kdo je u ní, může se do pár vteřin přidat.'))) }
  S.hraci[u] = { jm: String(p.username), body: 0, zas: 0, serie: 0 }
  p.give(Item.of('minecraft:bow[minecraft:custom_data={bb_strelnice:1b},minecraft:unbreakable={show_in_tooltip:false},minecraft:enchantments={levels:{"minecraft:infinity":1},show_in_tooltip:false},minecraft:enchantment_glint_override=false,minecraft:item_name=\'{"text":"Půjčený luk"}\']'))
  p.give(Item.of('minecraft:arrow[minecraft:custom_data={bb_strelnice:1b},minecraft:item_name=\'{"text":"Půjčený šíp"}\']'))
  p.tell(Text.gray('Luk je v inventáři. Blíž ke středu je víc bodů, dál a na pohyblivý terč dvojnásob.'))
}
const strelciZde = server => { let v = []; server.players.forEach(p => { if (S.hraci[String(p.uuid)]) v.push(p) }); return v }
const zasah = (server, t, sila) => {
  // Komu to patří: šíp zabodnutý u terče, vystřelený z půjčeného luku.
  let m = D.mesto, sip = null, nej = 4, l = server.getLevel('minecraft:overworld')
  l.getEntitiesWithin(AABB.of(m[0] + t.x - 1.2, m[1] + t.y - 2.2, m[2] + t.z - 1.2, m[0] + t.x + 2.2, m[1] + t.y + 1.2, m[2] + t.z + 2.2)).forEach(e => {
    if (String(e.type) !== 'minecraft:arrow' || !e.owner) return
    let q = (e.x - m[0] - t.x - 0.5) * (e.x - m[0] - t.x - 0.5) + (e.y - m[1] - t.y + 0.5) * (e.y - m[1] - t.y + 0.5) + (e.z - m[2] - t.z - 0.5) * (e.z - m[2] - t.z - 0.5)
    if (q < nej) { nej = q; sip = e }
  })
  if (!sip) return
  let o = sip.owner, h = o && S.hraci[String(o.uuid)], zbran = sip.getWeaponItem()
  sip.discard()
  if (!h || !zbran || String(zbran.get('minecraft:custom_data') || '').indexOf('bb_strelnice') < 0) return
  let b = (sila >= 14 ? 5 : sila >= 9 ? 3 : 1) * t.b
  h.serie++; if (h.serie % 5 === 0) b += 5
  h.body += b; h.zas++
  o.setStatusMessage(st((sila >= 14 ? 'Střed! ' : 'Zásah ') + '+' + b, sila >= 14 ? 'gold' : 'green').append(st(h.serie % 5 === 0 ? '  (pátý zásah)' : '', 'aqua')).append(st('   celkem ' + h.body, 'white')))
  server.runCommandSilent('execute as ' + o.username + ' at @s run playsound ' + (sila >= 14 ? 'minecraft:block.note_block.bell' : 'minecraft:entity.arrow.hit_player') + ' master @s ~ ~ ~ 0.8 ' + (sila >= 14 ? '1.6' : '1'))
}
const strelniceTik = server => {
  let zb = Math.ceil((S.do - ted()) / 1000)
  if (server.tickCount % 20 === 0) strelciZde(server).forEach(p => { if (!p.isAlive() || !naStrelnici(p) || A && A.hraci[String(p.uuid)]) { delete S.hraci[String(p.uuid)]; vratLuk(p); p.tell(Text.gray('Odešel/odešla jsi ze střelnice.')) } })
  let strelci = strelciZde(server)
  if (!strelci.length) { uklidStrelnici(server); S = null; return }
  if (S.stav === 'cekani') {
    if (server.tickCount % 20 === 0) strelci.forEach(p => p.setStatusMessage(st('Začíná za ' + zb + ' s', 'yellow')))
    if (S.do > ted()) return
    S.stav = 'hra'; S.do = ted() + HRA_MS; for (let i = 0; i < 3 + Math.min(2, strelci.length - 1); i++) pridejTerc(server)
    S.jede = { x: STR.kolej[0], y: STR.kolej[1], z: STR.kolej[2], b: 2, zpet: 'minecraft:air', smer: 1 }; terc(server, S.jede, true)
    strelci.forEach(p => { p.tell(Text.green('Teď!')); zvuk(p, 'minecraft:block.note_block.pling') }); return
  }
  let l = server.getLevel('minecraft:overworld'), m = D.mesto
  let sila = t => { let b = l.getBlock(m[0] + t.x, m[1] + t.y - 1, m[2] + t.z); return String(b.id) === 'minecraft:target' ? Number(b.properties.power || b.properties.get && b.properties.get('power') || 0) : -1 }
  S.terce.slice().forEach(t => {
    let q = sila(t)
    if (q > 0) zasah(server, t, q); else if (q === 0 && ted() < t.do) return
    terc(server, t, false); S.terce.splice(S.terce.indexOf(t), 1); pridejTerc(server)
  })
  let j = S.jede, qj = sila(j)
  if (qj > 0) { zasah(server, j, qj); terc(server, j, false); j.z = j.smer > 0 ? STR.kolej[2] : STR.kolej[3]; terc(server, j, true) }
  else if (server.tickCount % 12 === 0) { terc(server, j, false); if (j.z + j.smer > STR.kolej[3] || j.z + j.smer < STR.kolej[2]) j.smer = -j.smer; j.z += j.smer; terc(server, j, true) }
  if (zb <= 5 && zb > 0 && server.tickCount % 20 === 0) strelci.forEach(p => zvuk(p, 'minecraft:block.note_block.hat'))
  if (S.do > ted()) return
  let d = nacti(server), R = strRekord(d), por = strelci.map(p => [S.hraci[String(p.uuid)], p]).sort((a, b) => b[0].body - a[0].body)
  let nejDnes = Object.keys(R).reduce((a, k) => Math.max(a, R[k].b), 0)
  por.forEach(q => {
    let h = q[0], p = q[1], u = String(p.uuid); vratLuk(p)
    naObraz(p, h.body + (h.body === 1 ? ' bod' : h.body > 1 && h.body < 5 ? ' body' : ' bodů'), 'Konec střelby, zásahů ' + h.zas)
    if (h.body && (!R[u] || h.body > R[u].b)) R[u] = { jm: h.jm, b: h.body }
    if (h.body) { let V = d.strV; delete V['jm:' + h.jm]; if (!V[u] || h.body > V[u].b) V[u] = { jm: h.jm, b: h.body } }
    if (h.body && (!d.strMax || h.body > d.strMax.b)) { d.strMax = { jm: h.jm, b: h.body }; server.tell(zlata('✦ ' + h.jm + ' má nový rekord střelnice: ' + h.body + ' bodů!')) }
    else if (h.body > nejDnes) server.tell(zlata('🏹 ' + h.jm + ' vede dnešní střelnici: ' + h.body + ' bodů.'))
  })
  if (por.length > 1) por.forEach(q => q[1].tell(Text.gray(por.map((x, i) => (i + 1) + '. ' + x[0].jm + ' ' + x[0].body).join('   '))))
  uklidStrelnici(server); S = null; ulozHned(server); strTabule(server)
}
const strTabule = server => {
  let d = nacti(server), R = strRekord(d), t = [], v = poradi(d.strV, false, 3), dn = poradi(R, false, 1)[0]
  v.forEach((q, i) => t.push({ text: (i ? '\n' : '') + (i + 1) + '. ' + q.jm + '  ' + q.b, color: 'white' }))
  if (dn) t.push({ text: '\nDnes: ' + dn.jm + '  ' + dn.b, color: 'aqua' })
  tabText(server, 'tag=bb_str_tab', t)
}
const oknoStrelnice = p => {
  let d = nacti(p.server), R = strRekord(d), v = poradi(d.strV, false, 6), dn = poradi(R, false, 3)
  otevri(p, Text.of('Střelnice'), 3, g => {
    ram(g, 3)
    tlac(g, 4, 1, vec('minecraft:bow', S && S.stav === 'cekani' ? 'Přidat se' : 'Začít střílet', 'gold', ['Minuta, zdarma. Luk ti půjčím.', 'Můžete střílet i společně.', st('Klikni a jdeme na to', 'green')]), () => strelbaPrihlas(p))
    tlac(g, 2, 1, vec('minecraft:target', 'Jak se počítá', 'aqua', ['Okraj 1, blíž středu 3, střed 5.', 'Zadní stěna a jezdící terč', 'dávají dvojnásob.', 'Každý pátý zásah: +5.', 'Terč po 7 vteřinách zmizí.'].concat(FER_VETA())))
    tlac(g, 6, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', (v.length ? v.map((q, i) => st((i + 1) + '. ' + q.jm + ': ' + q.b, i ? 'white' : 'gold')) : [st('Rekord čeká na tebe', 'gold')]).concat([st(dn.length ? 'Dnes: ' + dn.map(q => q.jm + ' ' + q.b).join(', ') : 'Dnes zatím nikdo', 'aqua')])))
    zavri(g, 8, 2, p)
  })
}
ItemEvents.dropped(event => {
  if (!jeNase(event.item)) return
  let p = event.player, kus = event.item.copy(), u = p ? String(p.uuid) : ''
  if (p && S && S.hraci[u]) p.server.scheduleInTicks(1, () => { if (zivy() && S && S.hraci[u] && p.isAlive()) p.give(kus) })
  if (event.itemEntity) event.itemEntity.discard()
  event.cancel()   // cancel ukončí celou funkci, proto až nakonec
})

// ---------- SBÍRKA NÁLEZŮ A PLYŠÁCI ----------
// Nálezy (bombovo:nalez_*) padají v truhlách podle dimenze, viz data/bombovo/loot_modifiers. Sběratelka z nich dělá figurky, nikdy ne dvakrát stejnou.
const SADY = /*SADY*/[["ruiny", "Ruiny", "minecraft:mossy_cobblestone", ["kostlivec", "duch", "mumie", "obr", "rytir"]], ["nether", "Nether", "minecraft:netherrack", ["ohnivec", "snek", "pes", "netopyr", "demon"]], ["end", "End", "minecraft:end_stone", ["kocour", "brouk", "dracek", "oko", "meduza"]], ["twilight", "Twilight Forest", "twilightforest:firefly_jar", ["jelen", "sova", "muchomur", "skritek", "jezek"]], ["aether", "Aether", "aether:cold_aercloud", ["beranek", "velryba", "gryf", "zajic", "slunicko"]], ["vesmir", "Vesmír", "ad_astra:moon_stone", ["ufon", "raketka", "robot", "kosmonaut", "cerv"]]]   // [klíč, název, ikona, figurky]
const JMENA_FIG = {"kostlivec": "Kostlivec", "duch": "Zámecký duch", "mumie": "Mumie", "obr": "Kamenný obr", "rytir": "Zapomenutý rytíř", "ohnivec": "Ohnivec", "snek": "Lávový šnek", "pes": "Pekelný pes", "netopyr": "Popelavý netopýr", "demon": "Rohatý strážce", "kocour": "Stínový kocour", "brouk": "Krystalový brouk", "dracek": "Dráček prázdnoty", "oko": "Bdělé oko", "meduza": "Hvězdná medúza", "jelen": "Bludný jelen", "sova": "Noční sova", "muchomur": "Pan Muchomůrka", "skritek": "Lesní skřítek", "jezek": "Ježek s jablkem", "beranek": "Nebeský beránek", "velryba": "Oblačná velryba", "gryf": "Zlatý gryf", "zajic": "Okřídlený zajíc", "slunicko": "Ranní sluníčko", "ufon": "Zvědavý mimozemšťan", "raketka": "Raketka", "robot": "Zapomenutý robot", "kosmonaut": "Malý kosmonaut", "cerv": "Měsíční červ"}
const JMENA_PLYS = {"drak": "Dračí medvěd", "wither": "Medvěd temnoty", "warden": "Medvěd, co všechno slyší", "naga": "Hadí medvěd", "lich": "Medvěd čaroděj", "minoshroom": "Houbový medvěd", "hydra": "Trojhlavý medvěd", "rytiri": "Medvěd fantom", "urghast": "Uplakaný medvěd", "alfayeti": "Medvěd z ledovce", "kralovna": "Ledová medvědice", "slider": "Kamenný medvěd", "valkyra": "Medvědí valkýra", "slunce": "Sluneční medvěd", "boure": "Bouřkový medvěd", "strazce": "Hlubinný medvěd", "jezdec": "Dýňový medvěd", "luxtructo": "Lávový medvěd", "kat": "Medvěd kat", "forsaken": "Netopýří medvěd", "anu": "Faraonův medvěd", "cerv": "Medvěd z prázdnoty", "golem": "Medvěd golem", "krab": "Krabí medvěd", "yeti": "Zimní medvěd", "fenix": "Medvěd fénix", "s_ruiny": "Medvěd archeolog", "s_nether": "Pekelný medvěd", "s_end": "Hvězdný mág", "s_twilight": "Medvěd lesní duch", "s_aether": "Andělský medvěd", "s_vesmir": "Medvěd kosmonaut", "zlaty": "Zlatý medvěd", "u_diamant": "Diamantový medvěd", "u_duha": "Duhový medvěd", "u_kral": "Medvědí král", "u_duch": "Medvěd duch", "u_neon": "Neonový medvěd", "u_mramor": "Mramorový medvěd", "u_rytir": "Černý rytíř", "u_kostka": "Medvěd šašek", "b_krupier": "Medvěd krupiér", "b_pirat": "Medvěd pirát", "b_punk": "Medvěd pankáč"}
BOSS_DNE.forEach(b => { JMENA_PLYS['a_' + b.k] = b.plys })
JMENA_PLYS.m_vez = 'Medvěd hodinář'; JMENA_PLYS.m_hvezd = 'Medvěd hvězdář'; JMENA_PLYS.m_lod = 'Medvěd vzduchoplavec'
const CENA_KOPIE_FIG = 10, CENA_KOPIE_PLYS = 25, CENA_PREBYTEK = 2
// Věc, kterou hráč dostane hned, nebo počká, až bude naživu a připojený.
const dejVeci = (h, p, id, t) => { if (p && p.isAlive()) { p.give(Item.of(id)); p.tell(t); return } (h.veci = h.veci || []).push([id, t.getString()]) }
const kolikMa = (p, id) => { let n = 0; for (let i = 0; i < 36; i++) { let q = p.inventory.getStackInSlot(i); if (String(q.id) === id) n += q.count } return n }
const vezmiJeden = (p, id) => { for (let i = 0; i < 36; i++) { let q = p.inventory.getStackInSlot(i); if (String(q.id) === id) { q.shrink(1); p.sendInventoryUpdate(); return true } } return false }
const slavit = server => server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.6 1')
const oknoSbirka = p => {
  let h = zapisHrace(p); if (!h.fig) h.fig = {}; if (!h.sady) h.sady = {}
  let celkem = Object.keys(h.fig).length, hotovo = Object.keys(h.sady).length
  otevri(p, Text.of('Sbírka nálezů'), 6, g => {
    for (let y = 0; y < 6; y++) { tlac(g, 1, y, vec('minecraft:brown_stained_glass_pane', ' ')); tlac(g, 7, y, vec('minecraft:brown_stained_glass_pane', ' ')) }
    SADY.forEach((sd, y) => {
      let ma = sd[3].filter(k => h.fig[k]), n = kolikMa(p, 'bombovo:nalez_' + sd[0]), plna = ma.length === sd[3].length
      tlac(g, 0, y, vec(n ? 'bombovo:nalez_' + sd[0] : sd[2], sd[1] + ': ' + ma.length + ' z ' + sd[3].length, plna ? 'green' : 'gold', n ? ['Máš u sebe nálezů: ' + n, st(plna ? 'Sada je plná, vykoupím ho za ' + grosu(CENA_PREBYTEK) : 'Klikni a otevřeme ho', 'green')] : ['Nálezy hledej v truhlách:', st(sd[0] === 'ruiny' ? 'stavby a dungeony v Overworldu' : sd[0] === 'vesmir' ? 'Měsíc, Mars a další planety' : sd[1], 'aqua')], n), () => {
        if (!vezmiJeden(p, 'bombovo:nalez_' + sd[0])) { oknoSbirka(p); return }
        if (plna) { vyplat(p, CENA_PREBYTEK); p.tell(Text.gray('Prodáno za ' + grosu(CENA_PREBYTEK) + '.')); ulozHned(p.server, p); oknoSbirka(p); return }
        let chybi = sd[3].filter(k => !h.fig[k]), k = chybi[Math.floor(Math.random() * chybi.length)]
        h.fig[k] = 1; p.give(Item.of('bombovo:figurka_' + k)); ulozHned(p.server, p)
        p.tell(zlata('Uvnitř je ').append(Text.white(JMENA_FIG[k])).append(Text.gray(' (' + (ma.length + 1) + ' z ' + sd[3].length + ', ' + sd[1] + ')')))
        zvuk(p, 'minecraft:block.amethyst_block.chime')
        if (chybi.length === 1) { p.server.tell(zlata('✦ ' + p.username + ' má kompletní sadu ' + sd[1] + '!')); slavit(p.server) }
        oknoSbirka(p)
      })
      sd[3].forEach((k, i) => tlac(g, 2 + i, y, h.fig[k] ? vec('bombovo:figurka_' + k, JMENA_FIG[k], 'gold', ['Máš ji.', st('Klikni a koupíš kopii za ' + grosu(CENA_KOPIE_FIG), 'dark_gray')]) : vec('minecraft:gray_dye', '???', 'dark_gray', ['Tuhle ještě nemáš.']), () => { if (h.fig[k]) { kup(p, ['bombovo:figurka_' + k, CENA_KOPIE_FIG]); oknoSbirka(p) } }))
      let od = 'plys_s_' + sd[0]
      tlac(g, 8, y, h.sady[sd[0]] ? vec('bombovo:' + od, JMENA_PLYS['s_' + sd[0]], 'light_purple', ['Odměna za sadu, už ji máš.', st('Klikni a koupíš kopii za ' + grosu(CENA_KOPIE_PLYS), 'dark_gray')]) : plna ? vec('minecraft:lime_dye', 'Vyzvednout odměnu!', 'green', ['Unikátní plyšák za celou sadu.']) : vec('minecraft:chest', 'Odměna za sadu', 'gray', ['Plyšák, který se jinak nedá získat.']), () => {
        if (h.sady[sd[0]]) { kup(p, ['bombovo:' + od, CENA_KOPIE_PLYS]); oknoSbirka(p); return }
        if (sd[3].some(k => !h.fig[k])) return
        h.sady[sd[0]] = 1; p.give(Item.of('bombovo:' + od)); p.tell(zlata('Tady je tvoje odměna: ' + JMENA_PLYS['s_' + sd[0]] + '!'))
        if (Object.keys(h.sady).length === SADY.length && !h.zlaty) { h.zlaty = 1; p.give(Item.of('bombovo:plys_zlaty')); p.server.tell(zlata('👑 ' + p.username + ' dokončil/a celou sbírku a získává Zlatého medvěda!')); slavit(p.server) }
        ulozHned(p.server, p); zvuk(p, 'minecraft:entity.player.levelup'); oknoSbirka(p)
      })
    })
    tlac(g, 7, 5, vec('minecraft:barrier', 'Zavřít', 'red'), () => p.closeMenu())
    tlac(g, 1, 0, vec('minecraft:book', 'Sbírka: ' + celkem + ' z 30, sady ' + hotovo + ' z 6', 'aqua', ['V každém nálezu je figurka,', 'kterou ještě nemáš.', 'Kdo dokončí všech 6 sad,', 'dostane Zlatého medvěda.']))
  })
}
// Boss padl: každý, kdo byl do 96 bloků, dostane jeho plyšáka (jednou za bosse).
// (Běžná událost PlayerEvents.advancement u skrytých pokroků nechodí, proto tahle.)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AdvancementEvent$AdvancementProgressEvent', event => {
  let id = String(event.getAdvancement().id())
  if (!id.startsWith('stavby:trofej/') || !D || String(event.getProgressType()) !== 'GRANT') return
  let b = id.substring(14), kdo = event.getEntity(), zmena = false
  if (!JMENA_PLYS[b]) return
  kdo.server.players.forEach(p => {
    if (String(p.level.dimension) !== String(kdo.level.dimension) || p.isSpectator() || p.distanceToSqr(kdo) > 96 * 96) return
    let h = zapisHrace(p); if (!h.plys) h.plys = {}
    if (h.plys[b]) return
    h.plys[b] = 1; zmena = true
    dejVeci(h, p, 'bombovo:plys_' + b, zlata('Za tenhle souboj ti patří: ' + JMENA_PLYS[b] + '!'))
  })
  if (zmena) { let s = kdo.server; s.scheduleInTicks(5, () => ulozHned(s)) }
})

// ---------- KASINO ----------
// Hraje se jen o herní groše. Dům má malou výhodu, takže se tu dlouhodobě vydělat nedá.
const JACKPOT_STROP = 200
const KASINO_JACKPOT = []   // kdo chce vědět o jackpotu, přidá si sem funkci (server) => {}
const kasinoZare = server => KASINO_JACKPOT.forEach(f => { try { f(server) } catch (e) { console.error('bombovo_mesto: jackpot: ' + e) } })
const JACKPOT_ZAKLAD = 20
// [symbol, váha, násobek při třech stejných, jméno, strany válce, na kterých je]. Návratnost automatu: 89,3 %, jackpot k tomu přidá nejvýš 3,9 % (když je plný), takže vždy pod 95 %.
const VALCE = [['minecraft:sweet_berries', 5, 6, 'Bobule', [0, 3]], ['minecraft:bell', 4, 12, 'Zvon', [1, 5]], ['minecraft:emerald', 3, 25, 'Smaragd', [2, 7]], ['minecraft:diamond', 2, 60, 'Diamant', [4]], ['minecraft:nether_star', 2, 20, 'Hvězda', [6]]]
const TOCI = {}, OKO = {}, SAZKA = {}, KAS_TIP = {}   // sázka i tip se pamatují pro každou hru zvlášť (klíč = hráč + hra)
const KAS_ANO = {}, KAS_TEST = {}, KAS_ZNOVU = {}, ODKUD = {}   // potvrzené velké sázky; vynucené výsledky; opakování Shiftem; kdo přišel z přehledu Kasino
const jackpot = d => Math.floor(Math.min(JACKPOT_STROP, d.jackpot === undefined ? JACKPOT_ZAKLAD : d.jackpot))
const doJackpotu = (d, n) => { d.jackpot = Math.min(JACKPOT_STROP, (d.jackpot === undefined ? JACKPOT_ZAKLAD : d.jackpot) + n) }
const maOkno = (p, t) => p.containerMenu instanceof CustomChestMenu && p.containerMenu.data.title.getString() === t
const vsad = (p, n) => { let h = zapisHrace(p); delete h.sazDen; delete h.sazeno; return penez(p) >= n && zaplatil(p, n) ? h : null }
// Výsledek je rozhodnutý a uložený hned při sázce, animace je jen na efekt.
const vyplatVyhru = (p, h) => { let n = h.vyhra || 0; h.vyhra = 0; if (n) zaplat(h, hrac(p.server, String(p.uuid)), n); ulozHned(p.server, p) }
const chlubSe = (p, n, cim) => { if (n >= 100) p.server.tell(zlata('🎰 ' + p.username + ' vyhrál/a v kasinu ' + grosu(n) + '! ').append(Text.gray(cim))) }
// Pouť se může zrovna přestavovat (hlásí jádro). Hry u stolků jedou dál, jen bez pohybu ve světě.
const kasPoutOk = () => !KAS_TEST.prest && (typeof poutHotova === 'function' ? !!poutHotova() : true)
const KAS_PRESTAVBA = 'Pouť se právě přestavuje, chvilku strpení.'

// Stolky v kasinu. saz = pevná místa 20-24, null = tahle sázka tu nejde; hl/vy/pr = hláška postavy na uvítanou, k výhře a k prohře.
const KAS_STOLY = {
  automat: { jm: 'Automat', ik: 'minecraft:bell', kdo: 'Opravář Zdeněk', hl: 'Klid, já ho jen promazal.', vy: 'A pak že je rozbitý.', pr: 'Zuby v kolečkách sedí. Bohužel.', popis: ['Tři stejné vyhrávají.'],
    saz: [1, 5, 10, null, null], nejde: 'Automat bere nejvýš 10 grošů.', bez100: true, jak: ['Zatočíš třemi válci.', 'Tři stejné symboly vyhrávají.', 'Tři hvězdy berou jackpot.'],
    sance: ['3× Bobule 6×, Zvon 12×, Smaragd 25×,', 'Diamant 60×, Hvězda 20× a jackpot.', '2× Bobule: sázka zpátky.', 'Jackpot: s 10 celý, s 5 půlka,', 's 1 desetina. Vrací se 89 až 93 %.'] },
  mince: { jm: 'Panna, nebo orel', ik: 'bombovo:gros', kdo: 'Mincmistr Šimon', hl: 'Dvě strany, žádná věda.', vy: 'Padla, jak měla.', pr: 'Příště ji zkus přemluvit.', popis: ['Trefa je dvojnásobek.'],
    saz: [1, 5, 10, 20, 50], jak: ['Vyber stranu a sázku.', 'Trefíš-li se, máš dvojnásobek.', 'Netrefíš-li se, sázka je pryč.'], sance: ['Trefíš se 48krát ze sta', 'a máš dvojnásobek.', 'V průměru se vrací 96 %.'] },
  oko: { jm: 'Oko bere', ik: 'minecraft:paper', kdo: 'Karbaník Vilém', hl: 'Dvacet jedna. Víc po tobě nechci.', vy: 'Dobře zahrané.', pr: 'Chtělo to nechat být.', popis: ['Kdo je blíž k 21, bere.'],
    saz: [2, null, 10, 20, 50], nejde: 'Tady se sází 2, 10, 20 nebo 50.', jak: ['Kdo je blíž k 21, bere.', 'Přes 21 je konec.', 'Vilém táhne, dokud nemá 17.'],   // jen sudé, výplata 3:2 pak vyjde na celé groše
    sance: ['Výhra 2×, 21 z prvních dvou karet 2,5×.', 'J, Q, K jsou za 10, eso za 11 nebo 1.', 'Kdo se odpojí uprostřed, prohrál.', 'S rozumem se vrací 98 až 99 %.'] },
  bedna: { jm: 'Bedna s překvapením', ik: 'minecraft:chest', kdo: 'Vetešnice Naďa', hl: 'Nevím, co v ní je. Čestně.', vy: 'Tak o tomhle jsem nevěděla!', pr: 'Někomu by se to hodilo.', popis: ['Ozdoba, plyšák, nebo rarita.'],
    saz: [], jak: ['Zaplatíš a pás se roztočí.', 'Co zůstane pod šipkou, je tvoje.', 'Groše se tu nevyhrávají.'], sance: ['Běžné 58 %, neobvyklé 28 %,', 'vzácné 12 %, legendární 2 %.', 'Seznam věcí je o dvě řady výš.'] }
}
const kasH = hra => KAS_HRY[hra] || KAS_STOLY[hra]
const kasKrestni = H => H.kdo.split(' ')[1]

// --- společná stavba oken: 5 řádků, sázky vždy 20-24 (100 na ostrově 25), hlavní tlačítko 31, dole peněženka, návod, šance, Zpět, Zavřít ---
const kasMista = (p, hra, t) => {
  let H = kasH(hra), v = H.saz.map(n => ({ n: n, proc: n === null ? H.nejde : null }))
  if (!H.bez100 && kasinoVip(p)) v.push({ n: 100, proc: null })
  if (t) v.forEach(q => { if (q.n && q.n * t[4] > KAS_STROP) q.proc = 'Na ' + (hra === 'kolo' && t[4] >= 14 ? '14× a 28×' : t[1]) + ' nejvýš ' + grosu(Math.max.apply(null, v.filter(x => x.n && x.n * t[4] <= KAS_STROP).map(x => x.n))) + '.' })
  return v
}
const kasSazby = (p, hra, t) => kasMista(p, hra, t).filter(q => !q.proc).map(q => q.n)
// Vybraná sázka. Když u tohohle tipu nejde, platí nejbližší nižší, ale vybraná zůstává v paměti.
const kasSazka = (p, hra, t) => { let v = kasSazby(p, hra, t), n = SAZKA[String(p.uuid) + hra], r = v[0]; if (n !== undefined) v.forEach(x => { if (x <= n) r = x }); return r }
const kasRada = (p, g, hra, t, zpet) => {
  let u = String(p.uuid), b_ = kasSazka(p, hra, t)
  kasMista(p, hra, t).forEach((q, i) => {
    if (q.proc) { tlac(g, 2 + i, 2, vec('minecraft:light_gray_stained_glass_pane', 'Tahle sázka tu nejde', 'dark_gray', [q.proc])); return }
    let on = q.n === b_
    tlac(g, 2 + i, 2, vec(on ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 'Sázka ' + q.n, on ? 'green' : 'gray', (q.n === 100 ? ['Jen na Létajícím ostrově.'] : []).concat([on ? 'Vybraná' : 'Klikni a vyber']), q.n), () => { if (TOCI[u]) return; SAZKA[u + hra] = q.n; zpet() })
  })
}
const kasHlavni = (p, g, cena, jm, popis, f) => {
  let chybi = cena - penez(p)
  if (chybi > 0) tlac(g, 4, 3, vec('minecraft:gray_dye', 'Chybí ti ' + grosu(chybi), 'gray', ['Groše jsou z truhel na výpravách,', 'z arény a od starosty.']))
  else tlac(g, 4, 3, vec('minecraft:emerald', jm, 'green', popis), f)
}
const kasDole = (p, g, hra) => {
  let H = kasH(hra), u = String(p.uuid)
  penezenka(p, g, 0, 4); tlac(g, 2, 4, vec('minecraft:book', 'Jak se hraje', 'aqua', H.jak)); tlac(g, 4, 4, vec('minecraft:writable_book', 'Šance a výhry', 'aqua', H.sance))
  if (ODKUD[u]) tlac(g, 6, 4, vec('minecraft:arrow', 'Zpět', 'gray'), () => { if (!TOCI[u]) oknoKasino(p) })
  zavri(g, 8, 4, p)
}
const kasCelo = (g, hra, dal) => { let H = kasH(hra); tlac(g, 4, 0, vec(H.ik, H.jm, 'gold', ['„' + H.hl + '“'].concat(dal || []))) }
// Výsledek u stolku do horního řádku: kolik je výhra i se sázkou, 0 = prohra.
const kasStul = (hra, n, b_, text) => { let H = KAS_STOLY[hra], v = n > b_, r = n > 0 && !v; return vec(v ? 'minecraft:lime_stained_glass_pane' : r ? 'minecraft:yellow_stained_glass_pane' : 'minecraft:red_stained_glass_pane', text || (v ? 'Vyhráváš ' + grosu(n) : r ? 'Sázka se ti vrací' : 'Tentokrát nic'), v ? 'green' : r ? 'yellow' : 'red', r ? [] : ['„' + (v ? H.vy : H.pr) + '“']) }
const kasTipy = (p, g, hra, tipy, xs, tip, zpet) => { let u = String(p.uuid); tipy.forEach((x, i) => tlac(g, xs[i], 1, vec(x[2], (x[0] === tip ? '▶ ' : '') + x[1], x[3], ['Výhra: ' + x[4] + '× sázka', 'Šance: ' + x[5], st(x[0] === tip ? 'Na tohle sázíš' : 'Klikni a vyber', x[0] === tip ? 'green' : 'gray')]), () => { if (TOCI[u]) return; KAS_TIP[u + hra] = x[0]; zpet() })) }
const kasTipDat = (p, hra) => { let v = kasH(hra).tipy, tip = KAS_TIP[String(p.uuid) + hra]; return v ? v.filter(x => x[0] === tip)[0] || v[0] : null }

const oknoKasino = p => {
  let d = nacti(p.server), vip = kasinoVip(p), u = String(p.uuid), ok = kasPoutOk(); ODKUD[u] = true
  otevri(p, Text.of('Kasino'), 5, g => {
    ram(g, 5)
    ;['automat', 'mince', 'oko', 'bedna'].forEach((q, i) => { let H = KAS_STOLY[q]; tlac(g, 1 + i * 2, 1, vec(H.ik, H.jm, q === 'bedna' ? 'light_purple' : 'gold', H.popis.concat([st(q === 'bedna' ? 'Klikni a podívej se' : 'Klikni a hraj', 'green')])), () => { if (TOCI[u]) return; ODKUD[u] = true; kasOtevri(p, q) }) })
    tlac(g, 4, 2, vec('minecraft:nether_star', 'Jackpot: ' + grosu(jackpot(d)), 'yellow', ['Bere ho, komu na automatu', 'padnou tři hvězdy.', d.jackpotKdo ? st('Naposledy: ' + d.jackpotKdo, 'aqua') : st('Zatím ho nikdo netrefil', 'aqua')]))
    ;['rak', 'most', 'dost', 'kolo', 'kost'].forEach((q, i) => {   // hry stojí venku na pouti; z Létajícího ostrova se na ně dá sázet na dálku
      let H = KAS_HRY[q], dal = vip && q !== 'most', kam = KAS_KDE.stul[q]
      tlac(g, 2 + i, 3, vec(H.ik, H.jm, 'gold', H.popis.concat([ok ? st(dal ? 'Klikni a vsaď se odsud' : 'Klikni a zavedu tě tam', 'green') : st(KAS_PRESTAVBA, 'yellow')])), () => { if (TOCI[u] || !kasPoutOk()) return; if (dal) { ODKUD[u] = true; oknoKas(p, q) } else zavedMe(p, kam, H.jm) })
    })
    penezenka(p, g, 0, 4)
    tlac(g, 2, 4, vec('minecraft:book', 'Jak začít', 'aqua', ['Vyber hru, sázku a klikni na smaragd.', 'Hrát jde i o jeden groš.', 'Kasino má vždycky trochu navrch.']))
    zavri(g, 8, 4, p)
  })
}
const kasOtevri = (p, hra) => { if (hra === 'automat') oknoAutomat(p, null); else if (hra === 'mince') oknoMince(p, null); else if (hra === 'oko') oknoOko(p); else if (hra === 'bedna') oknoBedna(p, null); else if (hra === 'most') oknoMost(p); else oknoKas(p, hra) }
// Od 50 grošů se kasino jednou za připojení zeptá, jestli to myslíš vážně.
const kasPotvrd = (p, b_, ano, zpet) => {
  let u = String(p.uuid); if (b_ < 50 || KAS_ANO[u]) { ano(); return }
  otevri(p, Text.of('Opravdu vsadit?'), 3, g => {
    ram(g, 3); tlac(g, 4, 1, vec('bombovo:dukat', 'Sázka ' + grosu(b_), 'gold', ['Když prohraješ, je pryč.', 'Znovu už se ptát nebudu.']))
    tlac(g, 2, 1, vec('minecraft:lime_dye', 'Ano, vsadit', 'green'), () => { KAS_ANO[u] = true; ano() })
    tlac(g, 6, 1, vec('minecraft:arrow', 'Radši ne', 'gray'), zpet); penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}

// --- AUTOMAT ---
const losValec = () => { let n = Math.random() * 16; for (let i = 0; i < VALCE.length; i++) { n -= VALCE[i][1]; if (n < 0) return i } return 0 }
const oknoAutomat = (p, v, hlaska) => {
  let d = nacti(p.server), toci = !!TOCI[String(p.uuid)], b_ = kasSazka(p, 'automat')
  otevri(p, Text.of('Automat'), 5, g => {
    ram(g, 5)
    if (hlaska) tlac(g, 4, 0, hlaska); else kasCelo(g, 'automat')
    for (let i = 0; i < 3; i++) tlac(g, 3 + i, 1, v ? vec(VALCE[v[i]][0], VALCE[v[i]][3], 'white') : vec('minecraft:light_gray_stained_glass_pane', '?', 'white'))
    tlac(g, 7, 1, vec('minecraft:nether_star', 'Jackpot: ' + grosu(jackpot(d)), 'yellow', ['Bere ho, komu padnou', 'tři hvězdy.', d.jackpotKdo ? st('Naposledy: ' + d.jackpotKdo, 'aqua') : st('Zatím ho nikdo netrefil', 'aqua')]))
    kasRada(p, g, 'automat', null, () => oknoAutomat(p, v))
    if (toci) tlac(g, 4, 3, vec('minecraft:gray_dye', 'Točí se…', 'gray')); else kasHlavni(p, g, b_, 'ZATOČIT za ' + grosu(b_), [], () => zatoc(p))
    kasDole(p, g, 'automat')
  })
}
// Celé losování automatu i s jackpotem. Podíl z jackpotu je podle sázky a nikdy víc, než v něm je; pak se začíná znovu od základu.
const losAutomat = (d, b, v) => {
  v = v || [losValec(), losValec(), losValec()]; let n = 0, jp = 0; doJackpotu(d, b * 0.03)
  if (v[0] === v[1] && v[1] === v[2]) { n = b * VALCE[v[0]][2]; if (v[0] === 4) { jp = Math.floor(jackpot(d) * Math.min(1, b / 10)); d.jackpot = Math.max(JACKPOT_ZAKLAD, d.jackpot - jp) } }
  else if (v.filter(x => x === 0).length === 2) n = b
  return { v: v, n: n, jp: jp }
}
const zatoc = p => {
  let u = String(p.uuid), b = kasSazka(p, 'automat'); if (TOCI[u]) return
  let h = vsad(p, b); if (!h) { oknoAutomat(p, null); return }
  let r = losAutomat(nacti(p.server), b, KAS_TEST.automat), v = r.v, n = r.n, jp = r.jp; delete KAS_TEST.automat
  if (jp) D.jackpotKdo = String(p.username) + ' (' + grosu(jp) + ')'
  h.vyhra = (h.vyhra || 0) + n + jp; TOCI[u] = true; ulozHned(p.server, p); kasUkaz('automat', p, { v: v, zisk: n + jp > b, m: kasStroj(p) })
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let hotovo = [krok >= 6, krok >= 9, krok >= 13], uk = v.map((x, i) => hotovo[i] ? x : losValec()), konec = krok >= 13
    if (konec) { delete TOCI[u]; vyplatVyhru(p, h) }
    try {
      if (maOkno(p, 'Automat')) oknoAutomat(p, uk, konec ? kasStul('automat', n + jp, b) : null)
      else if (konec) p.setStatusMessage(n + jp ? st(n + jp > b ? 'Vyhráváš ' + grosu(n + jp) : 'Sázka se ti vrací', 'green') : st('Tentokrát nic (−' + b + ')', 'red'))
      zvuk(p, konec ? (n + jp > b ? 'minecraft:entity.player.levelup' : n + jp ? 'minecraft:block.note_block.pling' : 'minecraft:block.note_block.bass') : 'minecraft:block.note_block.hat')
    } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) { p.server.scheduleInTicks(krok > 9 ? 5 : 3, tik); return }
    if (jp) { p.server.tell(zlata('💥 JACKPOT! ' + p.username + ' bere ' + grosu(n + jp) + '!')); p.server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.7 1'); kasinoZare(p.server) }
    else chlubSe(p, n, '3× ' + VALCE[v[0]][3])
    kasJackpotText(p.server)
  }
  tik()
}

// --- PANNA, NEBO OREL ---
KAS_STOLY.mince.tipy = [['panna', 'Panna', 'bombovo:gros', 'gold', 2, '48 %'], ['orel', 'Orel', 'minecraft:feather', 'gold', 2, '48 %']]
const oknoMince = (p, stav) => {
  let t = kasTipDat(p, 'mince'), b_ = kasSazka(p, 'mince', t), toci = !!TOCI[String(p.uuid)]
  otevri(p, Text.of('Panna, nebo orel'), 5, g => {
    ram(g, 5)
    if (stav && !stav.toci) tlac(g, 4, 0, kasStul('mince', stav.vyhra, stav.b)); else kasCelo(g, 'mince')
    tlac(g, 4, 1, !stav ? vec('minecraft:gold_nugget', 'Co padne?', 'yellow') : stav.toci ? vec(stav.krok % 2 ? 'bombovo:gros' : 'minecraft:gold_nugget', 'Točí se…', 'yellow') : vec(stav.padlo === 'panna' ? 'bombovo:gros' : 'minecraft:feather', stav.padlo === 'panna' ? 'Padla panna' : 'Padl orel', 'yellow'))
    kasTipy(p, g, 'mince', KAS_STOLY.mince.tipy, [3, 5], t[0], () => oknoMince(p, null))
    kasRada(p, g, 'mince', t, () => oknoMince(p, null))
    if (toci) tlac(g, 4, 3, vec('minecraft:gray_dye', 'Točí se…', 'gray'))
    else kasHlavni(p, g, b_, 'HODIT za ' + grosu(b_) + (t[0] === 'panna' ? ' na pannu' : ' na orla'), ['Můžeš dostat ' + grosu(2 * b_) + '.'], () => kasPotvrd(p, b_, () => hod(p, t[0], b_), () => oknoMince(p, null)))
    kasDole(p, g, 'mince')
  })
}
const hod = (p, tip, b) => {
  let u = String(p.uuid); if (TOCI[u] || kasSazby(p, 'mince', KAS_STOLY.mince.tipy[0]).indexOf(b) < 0) return
  let h = vsad(p, b); if (!h) { oknoMince(p, null); return }
  let trefa = KAS_TEST.mince ? KAS_TEST.mince === tip : Math.random() < 0.48, padlo = trefa ? tip : tip === 'panna' ? 'orel' : 'panna'; delete KAS_TEST.mince
  h.vyhra = (h.vyhra || 0) + (trefa ? 2 * b : 0); if (!trefa) doJackpotu(nacti(p.server), b * 0.03)
  TOCI[u] = true; ulozHned(p.server, p); kasUkaz('mince', p, { padlo: padlo, zisk: trefa })
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let konec = krok >= 7
    if (konec) { delete TOCI[u]; vyplatVyhru(p, h) }
    try {
      if (krok === 1 || maOkno(p, 'Panna, nebo orel')) oknoMince(p, konec ? { padlo: padlo, vyhra: trefa ? 2 * b : 0, b: b } : { toci: true, krok: krok })   // první krok okno otevře i po potvrzení velké sázky
      else if (konec) p.setStatusMessage(trefa ? st('Vyhráváš ' + grosu(2 * b), 'green') : st('Tentokrát nic (−' + b + ')', 'red'))
      zvuk(p, konec ? (trefa ? 'minecraft:entity.player.levelup' : 'minecraft:block.note_block.bass') : 'minecraft:block.note_block.hat')
    } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) { p.server.scheduleInTicks(4, tik); return }
    if (trefa) chlubSe(p, 2 * b, 'Panna, nebo orel'); kasJackpotText(p.server)
  }
  tik()
}

// --- OKO BERE --- karta = [hodnota, název, barva textu, předmět]
const KARTY = [['A', 11], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7], ['8', 8], ['9', 9], ['10', 10], ['J', 10], ['Q', 10], ['K', 10]]
const BARVY = [['♥', 'red', 'srdce'], ['♦', 'red', 'kary'], ['♠', 'dark_gray', 'piky'], ['♣', 'dark_gray', 'krize']]
const lizni = () => { let q = KAS_TEST.oko, k = q && q.length ? KARTY[q.shift()] : KARTY[Math.floor(Math.random() * 13)], b = BARVY[Math.floor(Math.random() * 4)]; return [k[1], b[0] + ' ' + k[0], b[1], 'bombovo:kas_karta_' + b[2] + '_' + k[0].toLowerCase()] }
const soucet = ruka => { let n = 0, es = 0; ruka.forEach(k => { n += k[0]; if (k[0] === 11) es++ }); while (n > 21 && es) { n -= 10; es-- } return n }
const kartaItem = k => vec(k[3], k[1], k[2] === 'red' ? 'red' : 'white', ['Hodnota: ' + (k[0] === 11 ? '11 nebo 1' : k[0])])
const oknoOko = p => {
  let u = String(p.uuid), o = OKO[u], b = kasSazka(p, 'oko')
  if (o) kasUkazOko(p, o)
  otevri(p, Text.of('Oko bere'), 5, g => {
    ram(g, 5)
    if (o && o.konec) tlac(g, 4, 0, kasStul('oko', o.vyhra, o.b, o.text)); else kasCelo(g, 'oko')
    if (o) {
      let odkryto = o.konec
      tlac(g, 0, 1, vec('minecraft:villager_spawn_egg', 'Vilém: ' + (odkryto ? soucet(o.on) : o.on[0][0] + ' + ?'), 'yellow'))
      o.on.slice(0, 8).forEach((k, i) => tlac(g, 1 + i, 1, !odkryto && i === 1 ? vec('bombovo:kas_karta_rub', 'Zakrytá karta', 'gray') : kartaItem(k)))
      tlac(g, 0, 2, vec('minecraft:player_head', 'Ty: ' + soucet(o.ja), 'green'))
      o.ja.slice(0, 8).forEach((k, i) => tlac(g, 1 + i, 2, kartaItem(k)))
    } else kasRada(p, g, 'oko', null, () => oknoOko(p))
    if (o && !o.konec) {
      tlac(g, 3, 3, vec('minecraft:lime_dye', 'Další kartu', 'green', ['Máš ' + soucet(o.ja) + '.']), () => { if (OKO[u] !== o || o.konec) return; o.ja.push(lizni()); zvuk(p, 'minecraft:item.book.page_turn'); if (soucet(o.ja) >= 21) okoKonec(p, o); else oknoOko(p) })
      tlac(g, 5, 3, vec('minecraft:red_dye', 'Stačí', 'red', ['Teď táhne Vilém do 17.']), () => { if (OKO[u] === o && !o.konec) okoKonec(p, o) })
      if (o.ja.length === 2) { if (penez(p) >= o.b) tlac(g, 7, 3, vec('minecraft:gold_ingot', 'Zdvojit', 'gold', ['Přidáš ' + grosu(o.b) + ', dostaneš', 'jednu kartu a hraje Vilém.']), () => okoZdvoj(p, o)); else tlac(g, 7, 3, vec('minecraft:gray_dye', 'Na zdvojení ti chybí ' + grosu(o.b - penez(p)), 'gray')) }
    } else {
      kasHlavni(p, g, b, 'ROZDAT za ' + grosu(b), ['Remíza vrací sázku.'], () => kasPotvrd(p, b, () => okoRozdej(p, b), () => oknoOko(p)))
      if (o) tlac(g, 6, 3, vec('minecraft:gold_nugget', 'Změnit sázku', 'gray'), () => { if (OKO[u] === o && o.konec) { delete OKO[u]; oknoOko(p) } })
    }
    kasDole(p, g, 'oko')
  })
}
const okoRozdej = (p, b) => {
  let u = String(p.uuid); if (TOCI[u] || OKO[u] && !OKO[u].konec || kasSazby(p, 'oko').indexOf(b) < 0) return
  let h = vsad(p, b); if (!h) { delete OKO[u]; oknoOko(p); return }
  h.vsazeno = b; ulozHned(p.server, p)
  let ja = [lizni(), lizni()], o = OKO[u] = { b: b, ja: ja, on: [lizni(), lizni()], konec: false }
  zvuk(p, 'minecraft:item.book.page_turn')
  if (soucet(o.ja) === 21 || soucet(o.on) === 21) okoKonec(p, o); else oknoOko(p)   // 21 z prvních dvou karet rozhoduje hned
}
const okoZdvoj = (p, o) => {
  if (OKO[String(p.uuid)] !== o || o.konec || o.ja.length !== 2) return
  if (penez(p) < o.b || !zaplatil(p, o.b)) { oknoOko(p); return }
  o.b *= 2; zapisHrace(p).vsazeno = o.b; ulozHned(p.server, p); o.ja.push(lizni()); okoKonec(p, o)
}
// Kdo kolik bere. Vrací [výhra, text]; krupiér si případně dobere karty.
const okoVysledek = o => {
  let ja = soucet(o.ja), n21 = ja === 21 && o.ja.length === 2, k21 = soucet(o.on) === 21 && o.on.length === 2
  if (n21 || k21) return n21 && k21 ? [o.b, 'Oba máte 21, sázka se ti vrací'] : n21 ? [o.b * 5 / 2, '21 z ruky! Vyhráváš ' + grosu(o.b * 5 / 2)] : [0, 'Vilém má 21 z ruky, bere']
  if (ja > 21) return [0, 'Máš ' + ja + ', to je přes']
  while (soucet(o.on) < 17) o.on.push(lizni())
  let on = soucet(o.on)
  return on > 21 || ja > on ? [2 * o.b, 'Vyhráváš ' + grosu(2 * o.b)] : ja === on ? [o.b, 'Sázka se ti vrací'] : [0, 'Vilém má ' + on + ', bere']
}
const okoKonec = (p, o) => {
  let h = zapisHrace(p), v = okoVysledek(o); o.vyhra = v[0]; o.text = v[1]
  o.konec = true; h.vsazeno = 0; h.vyhra = (h.vyhra || 0) + o.vyhra; if (!o.vyhra) doJackpotu(nacti(p.server), o.b * 0.02)
  vyplatVyhru(p, h); if (o.vyhra > o.b) chlubSe(p, o.vyhra, 'Oko bere'); zvuk(p, o.vyhra > o.b ? 'minecraft:entity.player.levelup' : o.vyhra ? 'minecraft:block.note_block.pling' : 'minecraft:block.note_block.bass')
  delete KAS_TEST.oko; oknoOko(p); if (!o.vyhra) kasJackpotText(p.server)
}

// --- BEDNA --- [předmět, popis, počet, název]
const CENA_BEDNY = 20
const BEDNA = [
  { jm: 'Běžné', barva: 'white', sance: 58, veci: [['luminous_butterflies:blue_monarch_jar'], ['luminous_butterflies:emerald_swallowtail_jar'], ['luminous_butterflies:rustypage_jar'], ['supplementaries:confetti_popper', 8], ['minecraft:globe_banner_pattern'], ['minecraft:spore_blossom', 2], ['minecraft:pitcher_plant', 2], ['minecraft:zombie_head'], ['supplementaries:spider_head'], ['handcrafted:fox_trophy'], ['handcrafted:goat_trophy'], ['extradelight:corn_husk_doll'], ['minecraft:heart_pottery_sherd', 2]] },
  { jm: 'Neobvyklé', barva: 'green', sance: 28, veci: [['kroj', 'hlavy', 'Žabí čepice'], ['kroj', 'zada', 'Kachní kruh'], ['naturalist:plush_bear'], ['unusualend:dragling_plush'], ['benssharks:shark_plush_block'], ['minecraft:music_disc_otherside'], ['minecraft:music_disc_relic'], ['quark:music_disc_endermosh'], ['ad_astra:mars_globe'], ['ad_astra:venus_globe'], ['luminous_butterflies:soul_monarch_jar'], ['twilightforest:creeper_skull_candle'], ['minecraft:piglin_head'], ['fossil:figurine_zombie_pristine']] },
  { jm: 'Vzácné', barva: 'aqua', sance: 12, veci: [['kroj', 'hlavy', 'Šílený cylindr'], ['kroj', 'zada', 'Křídla měsíční můry'], ['create:rare_creeper_package'], ['create:rare_simi_package'], ['create:rare_thunder_package'], ['minecraft:dragon_head'], ['supplementaries:tater_in_a_jar'], ['minecolonies:santa_hat'], ['minecraft:axolotl_bucket[minecraft:bucket_entity_data={Variant:4}]', 1, 'Modrý axolotl'], ['alexsmobs:fedora'], ['minecraft:sniffer_egg']] },
  { jm: 'Legendární', barva: 'gold', sance: 2, veci: [['bombovo:plys_b_krupier'], ['bombovo:plys_b_pirat'], ['bombovo:plys_b_punk'], ['alexsmobs:halo', 1, 'Svatozář'], ['alexscaves:dinosaur_train', 1, 'Dinosauří vlak']] }
]
const losBedna = () => { let n = Math.random() * 100, t = 0; while (t < 3 && (n -= BEDNA[t].sance) >= 0) t++; let v = BEDNA[t].veci; return [t, Math.floor(Math.random() * v.length)] }
const vecBedny = k => { let z = BEDNA[k[0]].veci[k[1]]
  if (z[0] === 'kroj') return Item.of(krojItem(KROJE[z[1]][2].filter(q => q[0] === z[2])[0])[0])
  let i = Item.of(z[0]); if (z[1]) i.count = z[1]; return i
}
const jmenoBedny = k => { let z = BEDNA[k[0]].veci[k[1]]; return z[2] ? Text.of(z[2]) : vecBedny(k).hoverName }
const ukazBedny = k => { let i = vecBedny(k); return i.withCustomName(Text.of(jmenoBedny(k)).color(BEDNA[k[0]].barva).italic(false)).withLore([st(BEDNA[k[0]].jm, BEDNA[k[0]].barva)]) }
const dejVec = (p, k) => {
  let i = vecBedny(k); p.give(i)
  p.setStatusMessage(Text.of('Z bedny: ').gray().append(Text.of(jmenoBedny(k)).color(BEDNA[k[0]].barva)))
  if (k[0] >= 2) p.server.tell(Text.of('📦 ' + p.username + ' vytáhl/a z bedny: ').color('light_purple').append(Text.of(jmenoBedny(k)).color(BEDNA[k[0]].barva)))
}
const oknoBedna = (p, pas, konec) => {
  let toci = !!TOCI[String(p.uuid)]
  otevri(p, Text.of('Bedna s překvapením'), 5, g => {
    ram(g, 5)
    if (pas) tlac(g, 4, 0, vec(konec ? 'minecraft:lime_stained_glass_pane' : 'minecraft:yellow_stained_glass_pane', konec ? 'Tohle je tvoje!' : '▼', konec ? 'green' : 'yellow', konec ? ['„' + KAS_STOLY.bedna.vy + '“'] : [])); else kasCelo(g, 'bedna')
    for (let i = 0; i < 9; i++) tlac(g, i, 1, pas ? ukazBedny(pas[i]) : vec('minecraft:purple_stained_glass_pane', '?', 'light_purple'))
    BEDNA.forEach((t, i) => tlac(g, 1 + i * 2, 2, vec(['minecraft:white_dye', 'minecraft:lime_dye', 'minecraft:light_blue_dye', 'minecraft:orange_dye'][i], t.jm + ': ' + t.sance + ' %', t.barva, t.veci.slice(0, 15).map((z, j) => Text.of(' ').append(Text.of(jmenoBedny([i, j])).color('gray').italic(false))))))
    if (toci) tlac(g, 4, 3, vec('minecraft:gray_dye', 'Otevírá se…', 'gray')); else kasHlavni(p, g, CENA_BEDNY, 'OTEVŘÍT za ' + grosu(CENA_BEDNY), ['Věc je hned tvoje.'], () => otevriBednu(p))
    kasDole(p, g, 'bedna')
  })
}
const otevriBednu = p => {
  let u = String(p.uuid); if (TOCI[u] || zapisHrace(p).vyhraVec) return
  if (penez(p) < CENA_BEDNY || !zaplatil(p, CENA_BEDNY)) { oknoBedna(p, null); return }
  let h = zapisHrace(p), k = KAS_TEST.bedna || losBedna(), pas = [], KROKU = 22; delete KAS_TEST.bedna
  for (let i = 0; i < KROKU + 10; i++) pas.push(losBedna())
  pas[KROKU + 4] = k; h.vyhraVec = k; TOCI[u] = true; ulozHned(p.server, p); kasUkaz('bedna', p, { otevri: 0 })
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let konec = krok >= KROKU
    if (konec) { delete TOCI[u]; let q = hrac(p.server, u); if (h.vyhraVec === k && q && q.isAlive()) { h.vyhraVec = null; dejVec(q, k); ulozHned(p.server, p) } kasBednaOtevri(u, k) }
    try { if (maOkno(p, 'Bedna s překvapením')) { oknoBedna(p, pas.slice(krok, krok + 9), konec); zvuk(p, konec ? (k[0] > 1 ? 'minecraft:ui.toast.challenge_complete' : 'minecraft:entity.player.levelup') : 'minecraft:block.note_block.hat') } } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) p.server.scheduleInTicks(krok < 12 ? 2 : krok < 18 ? 4 : 7, tik)
  }
  tik()
}

// ---------- KASINO: HRY NA POUTI ----------
// Každé kolo má číslo. Sázka je v h.kas[hra] = { c: číslo kola, s: vsazeno, v: výhra (je tam, až když je rozhodnuto) } a vyplácí se jen přes kasVyplat,
// které záznam zároveň smaže. Cokoliv kolo přeruší (reload, pád, chyba), zavolá kasVrat: rozhodnuté vyplatí, nerozhodnuté vrátí.
const KAS_KDE = /*KAS*/{"dost": [65, 86, 168], "most": [22, 174, 5], "ven": [36, 171], "kost": [34.9, 197], "rak": [70, 197], "kolo": [51, 7.6, 220.98], "stul": {"dost": [75, 1, 164, 0], "most": [32, 1, 169, 0], "kost": [40, 1, 197, 90], "rak": [61, 1, 197, -90], "kolo": [51, 1, 211, 0], "automat": [27, 1, 211, 180], "bedna": [34, 1, 211, 180], "mince": [24, 1, 216, 0], "oko": [32, 1, 216, 0], "pokladni": [22, 1, 214, 90]}, "karty": [32, 218, 180]}/*KONEC*/
const KAS_KLID = /*KLID*/{"bb_kas_kolo":{"pos":[51,7.6,220.98],"yaw":180,"t":[0,0,0],"l":[0,0,0,1],"s":[3.4,3.4,3.4],"r":[0,0,0,1],"item":"bombovo:kas_kolo"},"bb_kas_ukazatel":{"pos":[51,7.6,220.98],"yaw":180,"t":[0,5.95,0],"l":[0,0,0,1],"s":[3.4,3.4,3.4],"r":[0,0,0,1],"item":"bombovo:kas_kolo_ukazatel"},"bb_kas_kost0":{"pos":[34.9,0,197],"yaw":-90,"t":[-1.7,-1.2,-0.35],"l":[0.70324,0.07391,-0.07391,0.70324],"s":[1.6,1.6,1.6],"r":[0,0,0,1],"item":"bombovo:kas_kostka"},"bb_kas_kost1":{"pos":[34.9,0,197],"yaw":-90,"t":[1.7,-1.2,0.35],"l":[0.99144,0.0,0.13053,0.0],"s":[1.6,1.6,1.6],"r":[0,0,0,1],"item":"bombovo:kas_kostka"},"bb_kas_raketa":{"pos":[70,0,197],"yaw":90,"t":[0,3.75,0],"l":[0,0,0,1],"s":[2.5,2.5,2.5],"r":[0,0,0,1],"item":"bombovo:kas_raketa"},"bb_kas_plamen":{"pos":[70,0,197],"yaw":90,"t":[0,0.3125,0],"l":[0,0,0,1],"s":[0,0,0],"r":[0,0,0,1],"item":"bombovo:kas_raketa_plamen1"},"bb_kas_i0":{"pos":[65,0.65,168],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_krecek"},"bb_kas_i1":{"pos":[65,0.65,169],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_vydra"},"bb_kas_i2":{"pos":[65,0.65,170],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_tucnak"},"bb_kas_i3":{"pos":[65,0.65,171],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_kapybara"},"bb_kas_i4":{"pos":[65,0.65,172],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_myval"},"bb_kas_i5":{"pos":[65,0.65,173],"yaw":-115,"t":[0,0,0],"l":[0,0,0,1],"s":[1.3,1.3,1.3],"r":[0,0,0,1],"item":"bombovo:plys_m_kacenka"},"bb_kas_sklo_0_0":{"pos":[22.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_0_1":{"pos":[22.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_0_2":{"pos":[22.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_1_0":{"pos":[25.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_1_1":{"pos":[25.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_1_2":{"pos":[25.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_2_0":{"pos":[28.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_2_1":{"pos":[28.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_2_2":{"pos":[28.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_3_0":{"pos":[31.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_3_1":{"pos":[31.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_3_2":{"pos":[31.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_4_0":{"pos":[34.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_4_1":{"pos":[34.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_4_2":{"pos":[34.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_5_0":{"pos":[37.5,5,174.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_5_1":{"pos":[37.5,5,177.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_sklo_5_2":{"pos":[37.5,5,180.5],"yaw":90,"t":[0,-0.12,0],"l":[0,0,0,1],"s":[1,1,1],"r":[0,0,0,1],"item":"bombovo:kas_sklo"},"bb_kas_valec0":{"pos":[26,0,208.25],"yaw":0,"t":[-0.4035,1.7812,-0.0188],"l":[0.0,0.0,0.0,1.0],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec1":{"pos":[26,0,208.25],"yaw":0,"t":[0.0,1.7812,-0.0188],"l":[1.0,0.0,0.0,0.0],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec2":{"pos":[26,0,208.25],"yaw":0,"t":[0.4035,1.7812,-0.0188],"l":[0.70711,0.0,0.0,-0.70711],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_paka":{"pos":[26,0,208.25],"yaw":0,"t":[0.8438,1.125,0],"l":[0,0,0,1],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_paka"},"bb_kas_valec0_24":{"pos":[24,0,208.25],"yaw":0,"t":[-0.4035,1.7812,-0.0188],"l":[0.38268,0.0,0.0,0.92388],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec1_24":{"pos":[24,0,208.25],"yaw":0,"t":[0.0,1.7812,-0.0188],"l":[0.92388,0.0,0.0,-0.38268],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec2_24":{"pos":[24,0,208.25],"yaw":0,"t":[0.4035,1.7812,-0.0188],"l":[0.70711,0.0,0.0,0.70711],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_paka_24":{"pos":[24,0,208.25],"yaw":0,"t":[0.8438,1.125,0],"l":[0,0,0,1],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_paka"},"bb_kas_valec0_22":{"pos":[22,0,208.25],"yaw":0,"t":[-0.4035,1.7812,-0.0188],"l":[0.92388,0.0,0.0,0.38268],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec1_22":{"pos":[22,0,208.25],"yaw":0,"t":[0.0,1.7812,-0.0188],"l":[0.0,0.0,0.0,1.0],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec2_22":{"pos":[22,0,208.25],"yaw":0,"t":[0.4035,1.7812,-0.0188],"l":[0.70711,0.0,0.0,-0.70711],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_paka_22":{"pos":[22,0,208.25],"yaw":0,"t":[0.8438,1.125,0],"l":[0,0,0,1],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_paka"},"bb_kas_valec0_20":{"pos":[20,0,208.25],"yaw":0,"t":[-0.4035,1.7812,-0.0188],"l":[0.38268,0.0,0.0,-0.92388],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec1_20":{"pos":[20,0,208.25],"yaw":0,"t":[0.0,1.7812,-0.0188],"l":[0.70711,0.0,0.0,0.70711],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_valec2_20":{"pos":[20,0,208.25],"yaw":0,"t":[0.4035,1.7812,-0.0188],"l":[1.0,0.0,0.0,0.0],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_valec"},"bb_kas_paka_20":{"pos":[20,0,208.25],"yaw":0,"t":[0.8438,1.125,0],"l":[0,0,0,1],"s":[1.5,1.5,1.5],"r":[0,0,0,1],"item":"bombovo:kas_automat_paka"},"bb_kas_mince":{"pos":[24,1.06,218],"yaw":180,"t":[0,0.2,0],"l":[-0.60182,0.0,0.0,0.79864],"s":[1.05,1.05,1.05],"r":[0,0,0,1],"item":"bombovo:kas_mince"},"bb_kas_bedna":{"pos":[33,0.06,209.1],"yaw":0,"t":[0,0.7,0],"l":[0,0,0,1],"s":[1.4,1.4,1.4],"r":[0,0,0,1],"item":"bombovo:kas_bedna"}}/*KONEC*/   // klidové polohy modelů, vkládá build.py z moduly/klid.json: { značka: { pos, yaw, t, l, s, r, item } }
const KAS_STROP = 650   // nejvyšší výhra v jedné hře
const KAS_BLIZKO = 12   // odkud se dá vsadit, komu se píše „přidej se" a kdo se počítá, když se rozhoduje, jestli čekat
const KAS_DILY = [28, 4, 2, 7, 2, 4, 2, 14, 2, 4, 2, 7, 2, 4, 2, 0, 2, 4, 2, 7, 2, 14, 2, 4, 2, 7, 2, 4, 2, 0]   // 30 dílů po směru hodin, 0 = bere dům
const KAS_ZAVOD = [['krecek', 'Křeček', 31, 3, 'yellow'], ['vydra', 'Vydra', 23.5, 4, 'gold'], ['tucnak', 'Tučňák', 18.8, 5, 'aqua'], ['kapybara', 'Kapybara', 11.7, 8, 'green'], ['myval', 'Mýval', 7.8, 12, 'light_purple'], ['kacenka', 'Kačenka', 7.2, 13, 'red']]
const KAS_MOST_NAS = [1.4, 2.2, 3.2, 4.8, 7.2, 10.8]
const KH = {}
let MO = null, MO_FRONTA = [], KAS_D = null
const kasX = (n) => String(Math.round(n * 10) / 10).replace('.', ',') + '×'

// Losování. Každé je zvlášť a bez okolí, ať se dá spočítat, jestli šance sedí s tím, co je v pravidlech.
const kasLosKolo = () => Math.floor(Math.random() * 30)
const kasLosDostihy = () => { let n = Math.random() * 100; for (let i = 0; i < 6; i++) { n -= KAS_ZAVOD[i][2]; if (n < 0) return i } return 0 }
const kasLosRaketa = () => { let n = 0.96 / Math.max(1e-9, Math.random()); return n >= 20 ? 95 : Math.max(0, Math.floor((n - 1) * 5 + 1e-9)) }   // kolik kroků po 0,2 vydrží; šance dosáhnout násobku m je 0,96 / m
const kasLosMost = () => [0, 0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * 3))
const kostka = () => 1 + Math.floor(Math.random() * 6)
const kasLosKostky = nuceno => {
  let hody = [], hod2 = () => { let q = nuceno && nuceno.length ? nuceno.shift() : [kostka(), kostka()]; hody.push(q); return q[0] + q[1] }
  let a = hod2(); if (a === 7 || a === 11) return { hody: hody, kdo: 'pro' }
  if (a === 2 || a === 3) return { hody: hody, kdo: 'proti' }
  if (a === 12) return { hody: hody, kdo: 'dvanact' }
  for (;;) { let b_ = hod2(); if (b_ === a) return { hody: hody, kdo: 'pro', bod: a }; if (b_ === 7) return { hody: hody, kdo: 'proti', bod: a } }
}
const kasNas = k => (10 + 2 * k) / 10   // násobek rakety po k krocích
const kasMaxK = b => Math.min(95, Math.floor((600 / b - 1) * 5 + 1e-9))

// kdo = postava, koho/uk = „klik na Radku" / „přidej se u Radky", ceka = řádek při čekání
const KAS_HRY = {
  rak: { jm: 'Raketa', ik: 'minecraft:firework_rocket', kdo: 'Odpalovač Arnošt', koho: 'Arnošta', uk: 'Arnošta', ceka: 'Raketa startuje', hl: 'Vystoupit včas umí každý. Zpětně.', vy: 'To byl pěkný odhad.', popis: ['Vystup, než bouchne.'],
    saz: [null, 5, 10, 20, 50], nejde: 'Raketa bere od 5 grošů.', jak: ['Raketa stoupá a násobek roste.', 'Shiftem vystoupíš a bereš výhru.', 'Kdo je uvnitř při výbuchu, prohrál.'],
    sance: ['Doletí na 2× s šancí 48 %,', 'na 5× 19 %, na 20× 5 %.', 'Každá pátá bouchne hned.', 'Nejvýš se vyplácí 600 grošů.', 'V průměru se vrací 96 %.'] },
  kolo: { jm: 'Kolo štěstí', ik: 'minecraft:clock', kdo: 'Kolářka Radka', koho: 'Radku', uk: 'Radky', ceka: 'Kolo se roztočí', hl: 'Točí se samo. Já ho jen roztočím.', vy: 'Vidíš, stačilo foukat.', popis: ['Vsaď na barvu.'], xs: [2, 3, 4, 5, 6],
    saz: [1, 5, 10, 20, 50], jak: ['Vyber barvu a sázku.', 'Zastaví-li se kolo na tvojí barvě,', 'dostaneš sázku krát její číslo.'],
    sance: ['14 modrých dílů 2×, 7 zelených 4×,', '4 oranžové 7×, 2 fialové 14×,', '1 zlatý 28×. Dva černé berou vše.', 'V průměru se vrací 93 %.'],
    tipy: [[2, '2×', 'chipped:light_blue_glazed_terracotta_smooth_tiles', 'aqua', 2, '14 dílů z 30'], [4, '4×', 'chipped:lime_glazed_terracotta_smooth_tiles', 'green', 4, '7 dílů z 30'], [7, '7×', 'chipped:orange_glazed_terracotta_smooth_tiles', 'gold', 7, '4 díly z 30'], [14, '14×', 'chipped:magenta_glazed_terracotta_smooth_tiles', 'light_purple', 14, '2 díly z 30'], [28, '28×', 'minecraft:gold_block', 'yellow', 28, '1 díl z 30']] },
  dost: { jm: 'Dostihy plyšáků', ik: 'bombovo:plys_m_krecek', kdo: 'Závodčí Čeněk', koho: 'Čeňka', uk: 'Čeňka', ceka: 'Dostihy začnou', hl: 'Jsou plyšoví, ale berou to vážně.', vy: 'Já ti říkal, že má formu.', popis: ['Šest plyšáků a jedna meta.'], xs: [1, 2, 3, 5, 6, 7],
    saz: [1, 5, 10, 20, 50], jak: ['Vyber plyšáka a sázku.', 'Když doběhne první, dostaneš', 'sázku krát jeho kurz.'],
    sance: ['Křeček 3×, Vydra 4×, Tučňák 5×,', 'Kapybara 8×, Mýval 12×,', 'Kačenka 13×.', 'V průměru se vrací 93 až 94 %.'],
    tipy: KAS_ZAVOD.map((z, i) => [i, z[1], 'bombovo:plys_m_' + z[0], z[4], z[3], String(z[2]).replace('.', ',') + ' %']) },
  kost: { jm: 'Kostky', ik: 'minecraft:quartz_block', kdo: 'Kostkář Prokop', koho: 'Prokopa', uk: 'Prokopa', ceka: 'Hází se', hl: 'Kostky nemají paměť. Já ano.', vy: 'Hezky ses trefil/a.', popis: ['Dvě kostky, PRO nebo PROTI.'], xs: [3, 5],
    saz: [1, 5, 10, 20, 50], jak: ['První součet se stane bodem.', 'Padne-li znovu dřív než 7, bere PRO.', 'Padne-li dřív 7, bere PROTI.'],
    sance: ['První hod 7 nebo 11: bere PRO.', 'První hod 2 nebo 3: bere PROTI.', '12: PRO prohrává, PROTI má zpět.', 'V průměru se vrací 98,6 %.'],
    tipy: [['pro', 'PRO', 'minecraft:lime_dye', 'green', 2, '49,3 %'], ['proti', 'PROTI', 'minecraft:red_dye', 'red', 2, '47,9 %, 2,8 % vrací sázku']] },
  most: { jm: 'Skleněný most', ik: 'minecraft:light_blue_stained_glass', kdo: 'Sklenář Ignác', koho: 'Ignáce', uk: 'Ignáce', hl: 'Všechna skla jsou stejná. Skoro.', vy: 'Tohle sklo jsem zasklíval já.', popis: ['Šest řad, v každé jedno praskne.'],
    saz: [null, 5, 10, 20, 50], nejde: 'Most bere od 5 grošů.', bez100: true, jak: ['V každé řadě skoč na jedno sklo.', 'Praskne-li, sázka je pryč.', 'Podržíš-li Shift, odejdeš s výhrou.'],
    sance: ['V každé řadě praskne 1 sklo ze 3.', 'Celý most přejde 9 lidí ze sta.', 'V průměru se vrací 93 až 98 %.'] }
}

// --- evidence sázek ---
const kasPocitadlo = () => { if (!D.kas) D.kas = { c: 0 }; D.kas.c++; return D.kas.c }
const kasZaznam = (u, hra, c) => { let h = D.hraci[u], e = h && h.kas && h.kas[hra]; return e && e.c === c ? e : null }
const kasZapis = (h, hra, c, b_) => { if (!h.kas) h.kas = {}; h.kas[hra] = { c: c, s: b_ } }
// Jediné místo, kde se z kola platí. Podruhé už záznam nenajde. pozdeji = nedávat do ruky (hráč se zrovna odpojuje).
const kasVyplat = (server, hra, c, u, n, pozdeji) => {
  if (!kasZaznam(u, hra, c)) return false
  let h = D.hraci[u]; delete h.kas[hra]; if (!Object.keys(h.kas).length) delete h.kas
  if (n > 0) { if (pozdeji) h.ceka += n; else zaplat(h, hrac(server, u), n) }
  return true
}
const kasVrat = server => {
  let zm = false
  for (let u in D.hraci) { let h = D.hraci[u]; if (!h.kas) continue; for (let k in h.kas) { let e = h.kas[k]; h.ceka += (e.v === undefined || e.v === null ? e.s : e.v) || 0 } delete h.kas; zm = true }
  if (zm) ulozHned(server)
}
// Nejvyšší dnešní výhra (i se sázkou) pro tabuli v klidu: D.kas.dnes[hra] = { den, jm, n }
const kasDnes = (hra, jm, n) => { if (!D.kas) D.kas = { c: 0 }; let v = D.kas.dnes || (D.kas.dnes = {}), q = v[hra], t = cisloDne(); if (!q || q.den !== t || n > q.n) v[hra] = { den: t, jm: jm, n: n } }

// --- pomůcky pro svět --- (souřadnice bloku ve městě; y je tady výška nad zemí)
const kasKde = (x, y, z) => (D.mesto[0] + 0.5 + x) + ' ' + (D.mesto[1] + y) + ' ' + (D.mesto[2] + 0.5 + z)
const kasZvuk = (server, z, x, y, zz, hl, v) => vOW(server, 'playsound ' + z + ' master @a ' + kasKde(x, y, zz) + ' ' + (hl || 1) + ' ' + (v || 1))
const kasCastice = (server, c, x, y, z, r, n, v) => svet(server).spawnParticles(c, true, D.mesto[0] + 0.5 + x, D.mesto[1] + y, D.mesto[2] + 0.5 + z, r, r, r, n, v || 0)
const kasF = v => (Math.round(v * 10000) / 10000) + 'f'
const kasL = v => '[' + v.map(kasF).join(',') + ']'
// Násobení a tvorba natočení [x, y, z, w]
const kvNas = (a, b_) => [a[3] * b_[0] + a[0] * b_[3] + a[1] * b_[2] - a[2] * b_[1], a[3] * b_[1] - a[0] * b_[2] + a[1] * b_[3] + a[2] * b_[0], a[3] * b_[2] + a[0] * b_[1] - a[1] * b_[0] + a[2] * b_[3], a[3] * b_[3] - a[0] * b_[0] - a[1] * b_[1] - a[2] * b_[2]]
const kvOsa = (x, y, z, st_) => { let a = st_ * Math.PI / 360, n = Math.sqrt(x * x + y * y + z * z), s = Math.sin(a) / n; return [x * s, y * s, z * s, Math.cos(a)] }
const KV_NIC = [0, 0, 0, 1]
// Modely stojí na pouti pořád. Drží se tu jako objekty; prohledá se jen okolí pouti, a to jen když některý chybí (kus světa se mezitím odnačetl), nejvýš jednou za 2 vteřiny.
let KAS_M = {}, KAS_M_TIK = -999
const kasHledej = server => {
  let m = D.mesto; KAS_M = {}; KAS_M_TIK = server.tickCount
  svet(server).getEntitiesWithin(AABB.of(m[0] + 10, m[1] - 6, m[2] + 155, m[0] + 96, m[1] + 60, m[2] + 232)).forEach(e => {
    let typ = String(e.type); if (typ !== 'minecraft:item_display' && typ !== 'minecraft:text_display') return   // postava kola má stejnou značku jako kolo
    e.getTags().forEach(t => { t = String(t); if (t.indexOf('bb_kas_') === 0) KAS_M[t] = e })
  })
}
const kasEnt = (server, tag) => {
  let e = KAS_M[tag]; if (e && !e.isRemoved()) return e
  if (server.tickCount - KAS_M_TIK < 40) return null
  kasHledej(server); return KAS_M[tag] || null
}
// Posune model vůči jeho klidové poloze. o = { T: posun, L: natočení, S: měřítko, za: za kolik tiků, vec: jiný předmět }. Vždy se posílá všechno naráz, jinak by sebou plynulý pohyb škubl.
const kasPohyb = (e, k, o) => {
  if (!e || !k) return
  let t = k.t || [0, 0, 0], T = o.T || [0, 0, 0]
  e.mergeNbt('{start_interpolation:0,interpolation_duration:' + (o.za || 0) + ',transformation:{left_rotation:' + kasL(o.L || k.l || KV_NIC) + ',right_rotation:' + kasL(k.r || KV_NIC) + ',translation:' + kasL([t[0] + T[0], t[1] + T[1], t[2] + T[2]]) + ',scale:' + kasL(o.S || k.s || [1, 1, 1]) + '}' + (o.vec ? ',item:{id:"' + o.vec + '",count:1}' : '') + '}')
}
const kasHyb = (server, tag, o) => kasPohyb(kasEnt(server, tag), KAS_KLID[tag], o)
const kasNaMisto = (server, tag) => { let k = KAS_KLID[tag]; if (k) kasHyb(server, tag, { vec: k.item }) }
// Bod ve světě o d bloků před modelem (podle toho, kam je otočený)
const kasPred = (tag, d) => { let k = KAS_KLID[tag], a; if (!k) return null; a = (k.yaw || 0) * Math.PI / 180; return [k.pos[0] - Math.sin(a) * d, k.pos[1] + (k.t ? k.t[1] : 0), k.pos[2] + Math.cos(a) * d] }

// --- tabule --- nikdy název hry; v klidu nejvyšší dnešní výhra, nebo úplně prázdná
const kasText = (server, hra, t) => { let e = kasEnt(server, 'bb_kas_tab_' + hra), n = t.length; if (e) e.mergeNbt('{background:' + (n ? 1879048192 : 0) + ',text:' + js(n ? [''].concat(t) : '') + '}') }
const kasKlid = (server, hra) => {
  if (hra === 'most' && MO_FRONTA.length) { kasText(server, hra, [{ text: 'Fronta:\n', color: 'yellow', bold: true }, { text: MO_FRONTA.slice(0, 3).map(q => q.jm).join('\n'), color: 'white' }]); return }
  let q = D.kas && D.kas.dnes && D.kas.dnes[hra]
  kasText(server, hra, q && q.den === cisloDne() ? [{ text: 'Dnes nejvíc:' + ((q.jm + q.n).length > 10 ? '\n' : ' '), color: 'gray' }, { text: q.jm + ' ' + q.n, color: 'gold', bold: true }] : [])
}
const kasRadky = (v, max, barva) => v.slice(0, v.length > max ? max - 1 : max).concat(v.length > max ? ['a další ' + (v.length - max + 1)] : []).map(x => ({ text: '\n' + x, color: barva, bold: false }))
let KAS_JP = null
const kasJackpotText = server => {
  let n = jackpot(D), e = KAS_JP === n ? null : kasEnt(server, 'bb_kas_jackpot'); if (!e) return
  KAS_JP = n; e.mergeNbt('{text:' + js({ text: grosu(n), color: 'yellow', bold: true }) + '}')
}
const kasUHry = (p, hra, r) => { let k = KAS_KDE.stul[hra], m = D.mesto; r = r || KAS_BLIZKO; return jeOW(p.level) && Math.abs(p.x - m[0] - 0.5 - k[0]) <= r && Math.abs(p.z - m[2] - 0.5 - k[2]) <= r && Math.abs(p.y - m[1]) < 30 }
// Nápis přes obrazovku
const kasNadpis = (p, t, pod, barva) => { let a = 'title ' + p.username + ' ', s = p.server; s.runCommandSilent(a + 'times 5 40 10'); s.runCommandSilent(a + 'subtitle ' + JSON.stringify(pod)); s.runCommandSilent(a + 'title ' + JSON.stringify({ text: t, color: barva || 'gold', bold: true })) }

// --- sázení ---
const kasinoVip = p => { let m = D && D.mesto; if (!m || !maVelkou('ostrov') || !jeOW(p.level)) return false; let x = p.x - m[0], z = p.z - m[2]; return p.y - m[1] > 40 && x >= 45 && x < 76 && z >= 35 && z < 66 }
// Kdo je u hry sám, čeká jen 3 vteřiny, jinak 8, ať se ostatní stihnou přidat.
const kasCekat = (p, hra) => { let u = String(p.uuid), n = 60; p.server.players.forEach(q => { if (String(q.uuid) !== u && !q.isSpectator() && kasUHry(q, hra)) n = 160 }); return n }
const kasRekni = (p, t) => p.setStatusMessage(Text.yellow(t))
const kasVsad = (p, hra, tip, b_) => {
  let u = String(p.uuid), server = p.server, K = KH[hra], H = KAS_HRY[hra], t = H.tipy ? H.tipy.filter(x => x[0] === tip)[0] : null
  if (!kasPoutOk()) { p.closeMenu(); kasRekni(p, KAS_PRESTAVBA); return }
  if (H.tipy && !t || kasSazby(p, hra, t).indexOf(b_) < 0) return
  if (!kasUHry(p, hra) && !kasinoVip(p)) { p.closeMenu(); kasRekni(p, 'Pojď blíž, odsud vsadit nejde.'); return }
  if (K && K.hraci[u]) return
  if (K && K.stav !== 'sazky') { kasRekni(p, 'Zrovna se hraje. Za chvilku můžeš vsadit.'); return }
  let h = zapisHrace(p); if (h.kas && h.kas[hra]) return
  if (penez(p) < b_ || !zaplatil(p, b_)) { oknoKas(p, hra); return }
  if (!K) { kasDodelej(server); K = KH[hra] = { c: kasPocitadlo(), stav: 'sazky', t: 0, ceka: kasCekat(p, hra), hraci: {} } }
  kasZapis(h, hra, K.c, b_); K.hraci[u] = { jm: String(p.username), b: b_, tip: tip, jmTip: t ? t[1] : '', out: null, shift: true }
  delete KAS_ZNOVU[u]; ulozHned(server, p); kasZvuk(server, 'minecraft:block.note_block.pling', KAS_KDE.stul[hra][0], 1, KAS_KDE.stul[hra][2], 0.7, 1.4)
  if (kasUHry(p, hra)) p.closeMenu(); else oknoKas(p, hra)   // u hry je okno pryč, ať je na ni vidět; z ostrova se kouká v okně
}
const kasTitul = hra => KAS_HRY[hra].jm
const kasZaS = K => Math.max(1, Math.ceil((K.ceka - K.t) / 20))
const kasZavrenaPout = (p, g) => tlac(g, 4, 3, vec('minecraft:clock', 'Pouť se právě přestavuje', 'yellow', ['Chvilku strpení.'].concat(typeof poutProc === 'function' ? ['Hotovo je ' + poutProc() + ' %.'] : [])))
const oknoKas = (p, hra) => {
  if (!nacti(p.server).mesto) return
  let u = String(p.uuid), H = KAS_HRY[hra], K = KH[hra], q = K && K.hraci[u], t = kasTipDat(p, hra), naTip = t ? ' na ' + t[1] : ''
  otevri(p, Text.of(kasTitul(hra)), 5, g => {
    ram(g, 5)
    kasCelo(g, hra, K ? Object.keys(K.hraci).map(k => st('• ' + K.hraci[k].jm + ': ' + grosu(K.hraci[k].b) + (K.hraci[k].jmTip ? ' na ' + K.hraci[k].jmTip : ''), 'aqua')) : [])
    if (t) kasTipy(p, g, hra, H.tipy, H.xs, t[0], () => oknoKas(p, hra))
    kasRada(p, g, hra, t, () => oknoKas(p, hra))
    if (!kasPoutOk()) kasZavrenaPout(p, g)
    else if (q && hra === 'rak' && K.stav === 'let' && q.out === null && K.k) tlac(g, 4, 3, vec('chipped:lime_glazed_terracotta_smooth_tiles', 'VYSTOUPIT  ' + kasX(kasNas(K.k)), 'green', ['Dostaneš ' + grosu(Math.round(q.b * kasNas(K.k))) + '.']), () => kasVystup(p))
    else if (q) tlac(g, 4, 3, vec('minecraft:clock', q.out ? 'Máš ' + grosu(q.out) : 'Máš vsazeno ' + grosu(q.b), 'yellow', [K.stav === 'sazky' ? 'Začíná za ' + kasZaS(K) + ' s.' : 'Zavři okno a dívej se.']))
    else if (K && K.stav !== 'sazky') tlac(g, 4, 3, vec('minecraft:clock', 'Zrovna se hraje', 'yellow', ['Za chvilku můžeš vsadit.']))
    else {
      let b_ = kasSazka(p, hra, t)
      kasHlavni(p, g, b_, 'VSADIT ' + grosu(b_) + naTip, [t ? 'Můžeš dostat ' + grosu(b_ * t[4]) + '.' : 'Nejvýš můžeš dostat ' + grosu(Math.round(b_ * kasNas(kasMaxK(b_)))) + '.', K ? 'Začíná za ' + kasZaS(K) + ' s.' : kasCekat(p, hra) > 60 ? 'Začíná za 8 s.' : 'Hned začínáme.'],
        () => kasPotvrd(p, b_, () => kasVsad(p, hra, t ? t[0] : undefined, b_), () => oknoKas(p, hra)))
    }
    kasDole(p, g, hra)
  })
}
const kasObnov = (server, hra) => server.players.forEach(p => { if (maOkno(p, kasTitul(hra))) oknoKas(p, hra) })

// --- průběh kola ---
const kasProKazdeho = (server, K, f) => { for (let u in K.hraci) f(hrac(server, u), K.hraci[u], u) }
const kasZavri = (server, hra, vyhraZ) => {   // sázky uzavřeny: výsledek se rozhodne a hned zapíše
  let K = KH[hra]; K.stav = 'hra'; K.t = 0; K.placeno = false
  kasProKazdeho(server, K, (p, q, u) => { q.vyhra = vyhraZ ? vyhraZ(q) : null; let e = kasZaznam(u, hra, K.c); if (e && q.vyhra !== null) e.v = q.vyhra })
  ulozHned(server); kasProKazdeho(server, K, p => { if (p && maOkno(p, kasTitul(hra)) && kasUHry(p, hra)) p.closeMenu() }); kasObnov(server, hra)
}
// Výsledek přes obrazovku. n = kolik dostal do ruky i se sázkou.
const kasOznam = (p, hra, b_, n) => {
  if (!p) return
  let H = KAS_HRY[hra], v = n > b_
  kasNadpis(p, v ? 'Vyhráváš ' + grosu(n) : '', v ? { text: kasKrestni(H) + ': ' + H.vy, color: 'white' } : n > 0 ? { text: 'Sázka se ti vrací', color: 'yellow' } : { text: 'Tentokrát nic (−' + b_ + ')', color: 'red' })
  zvuk(p, v ? 'minecraft:entity.player.levelup' : n > 0 ? 'minecraft:block.note_block.pling' : 'minecraft:block.note_block.bass')
}
// Po hře jde stejnou sázku zopakovat Shiftem a klikem na postavu; 4 vteřiny to stojí nad lištou.
const kasPoHre = (p, hra, q) => {
  if (!p || !kasUHry(p, hra)) return
  let u = String(p.uuid), z = KAS_ZNOVU[u] = { hra: hra, tip: q.tip, b: q.b, do: ted() + 30000 }, t = 'Shift + klik na ' + KAS_HRY[hra].koho + ': znovu ' + q.b + (q.jmTip ? ' na ' + q.jmTip : '')
  ;[1, 25, 45].forEach(n => p.server.scheduleInTicks(n, () => { if (!zivy() || KAS_ZNOVU[u] !== z) return; let x = hrac(p.server, u); if (x) x.setStatusMessage(st(t, 'aqua')) }))
}
const kasProplat = (server, hra) => {
  let K = KH[hra]; if (K.placeno) return
  K.placeno = true
  kasProKazdeho(server, K, (p, q, u) => { if (kasVyplat(server, hra, K.c, u, q.vyhra)) { if (q.vyhra > q.b) kasDnes(hra, q.jm, q.vyhra); kasOznam(p, hra, q.b, q.vyhra); kasPoHre(p, hra, q); if (p && q.vyhra > q.b) chlubSe(p, q.vyhra, kasTitul(hra)) } })
  ulozHned(server)
}
const kasKonec = (server, hra) => { delete KH[hra]; kasKlid(server, hra); kasObnov(server, hra) }
const kasTik = (server, hra) => {
  let K = KH[hra]; K.t++
  if (K.stav === 'sazky') {
    if (K.t % 20 === 1) {
      let zb = kasZaS(K), H = KAS_HRY[hra], v = Object.keys(K.hraci).map(u => K.hraci[u])
      kasText(server, hra, [{ text: 'Sázky do ' + zb + ' s', color: 'yellow', bold: true }].concat(kasRadky(v.map(q => q.jm + ' ' + q.b + (q.jmTip ? ' na ' + q.jmTip : '')), 3, 'white')))
      server.players.forEach(p => { let q = K.hraci[String(p.uuid)]; if (q || kasUHry(p, hra) && !IN_HRA[String(p.uuid)]) p.setStatusMessage(st(H.ceka + ' za ' + zb + ' s' + (q ? '' : ', přidej se u ' + H.uk), q ? 'yellow' : 'gold')) })
      kasObnov(server, hra)
    }
    if (K.t >= K.ceka || KAS_TEST.hned && K.t > 10) KAS_BEH[hra].start(server, K)
    return
  }
  KAS_BEH[hra].tik(server, K)
}
const KAS_BEH = {}
const kasVyherci = (K, max) => kasRadky(Object.keys(K.hraci).filter(u => K.hraci[u].vyhra > K.hraci[u].b).map(u => K.hraci[u].jm + ' ' + K.hraci[u].vyhra), max || 3, 'green')

// --- KOLO ŠTĚSTÍ --- jeden model. Úhel roste po směru hodin, díl i je nahoře při úhlu -12·i.
const kasKoloNa = (server, uhel, za) => kasHyb(server, 'bb_kas_kolo', { L: kvOsa(0, 0, 1, -uhel), za: za })
const kasKoloIndex = uhel => ((Math.round(-uhel / 12) % 30) + 30) % 30
const KOLO_T = 220
const kasKoloUhel = (K, t) => { let q = 1 - Math.min(1, t / KOLO_T); return K.od + (K.do - K.od) * (1 - q * q * q) }
KAS_BEH.kolo = {
  start: (server, K) => {
    let i = KAS_TEST.kolo !== undefined ? KAS_TEST.kolo : kasLosKolo(); delete KAS_TEST.kolo; K.dil = i; K.nas = KAS_DILY[i]
    kasZavri(server, 'kolo', q => q.tip === K.nas ? q.b * K.nas : 0)
    let cil = -12 * i + (Math.random() - 0.5) * 9; K.od = D.kas.uh || 0; while (cil < K.od + 720) cil += 360
    K.do = cil; D.kas.uh = Math.round(((cil % 360) + 360) % 360 * 10) / 10; K.ix = kasKoloIndex(K.od); K.cvak = false
    kasText(server, 'kolo', []); kasProKazdeho(server, K, (p, q) => { if (p) p.setStatusMessage(st('Držíš ' + q.jmTip + ' za ' + grosu(q.b), 'yellow')) })
  },
  tik: (server, K) => {
    let k = KAS_KDE.kolo, t = K.t
    if (t <= KOLO_T) {
      if (t % 5 === 1 || t === 1) kasKoloNa(server, kasKoloUhel(K, t + 4), 5)   // nejvýš 74° na krok, takže se točí pořád stejným směrem
      if (t % 5 === 3) {   // kolíky cvakají o ukazatel
        let ix = kasKoloIndex(kasKoloUhel(K, t)), cv = ix !== K.ix && !K.cvak
        if (ix !== K.ix) kasZvuk(server, 'minecraft:block.note_block.hat', k[0], 3, k[2], 0.8, 1.2)
        K.ix = ix; if (cv || K.cvak) kasHyb(server, 'bb_kas_ukazatel', { L: kvOsa(0, 0, 1, cv ? 12 : 0), za: 2 }); K.cvak = cv
      }
      if (t % 50 === 0) kasProKazdeho(server, K, (p, q) => { if (p) p.setStatusMessage(st('Držíš ' + q.jmTip + ' za ' + grosu(q.b), 'yellow')) })
      return
    }
    if (t === KOLO_T + 1) kasHyb(server, 'bb_kas_ukazatel', { za: 2 })
    if (t === KOLO_T + 6) {
      let jm = K.nas ? KAS_HRY.kolo.tipy.filter(x => x[0] === K.nas)[0] : null, c = kasPred('bb_kas_kolo', 0.6)
      kasText(server, 'kolo', [{ text: K.nas ? 'Padlo ' + K.nas + '×' : 'Černá bere vše', color: jm ? jm[3] : 'gray', bold: true }].concat(kasVyherci(K)))
      kasZvuk(server, K.nas >= 7 ? 'minecraft:ui.toast.challenge_complete' : 'minecraft:block.note_block.bell', k[0], 2, k[2], 1, 1)
      if (c && Object.keys(K.hraci).some(u => K.hraci[u].vyhra > 0)) kasCastice(server, BARVA_P.zlata, c[0], c[1], c[2], 2.4, 50)
      kasProplat(server, 'kolo')
    }
    if (t > KOLO_T + 90) kasKonec(server, 'kolo')
  }
}

// --- DOSTIHY --- vítěz je vylosovaný předem, dráhy se dopočítají tak, aby do cíle doběhl první, ale do poslední chvíle to nebylo jasné.
const ZAVOD_T = 390
const kasDrahy = vitez => {
  let zb = [0, 1, 2, 3, 4, 5].filter(i => i !== vitez), poradi = [vitez]
  while (zb.length) poradi.push(zb.splice(Math.floor(Math.random() * zb.length), 1)[0])
  let drahy = [], cas = ZAVOD_T
  poradi.forEach((i, n) => {
    if (n) cas += 5 + Math.floor(Math.random() * (n === 1 ? 7 : 16))
    let v = [0], s = 0; for (let k = 0; k < 16; k++) { s += 0.35 + Math.random() * 1.3; v.push(s) }
    drahy[i] = { cil: cas, v: v.map(x => x / s) }
  })
  return { poradi: poradi, drahy: drahy }
}
const kasPoloha = (dr, t) => { if (t >= dr.cil) return 1 + Math.min(0.045, (t - dr.cil) * 0.003); let q = t / dr.cil * 16, i = Math.floor(q); return dr.v[i] + (dr.v[i + 1] - dr.v[i]) * (q - i) }
const kasPostavPlys = (server, i, d, vys) => { let e = kasEnt(server, 'bb_kas_i' + i), q = KAS_KLID['bb_kas_i' + i], k = KAS_KDE.dost, m = D.mesto; if (e && q) e.setPosition(m[0] + 0.5 + q.pos[0] + (k[1] - k[0]) * d, m[1] + q.pos[1] + vys, m[2] + 0.5 + q.pos[2]) }
KAS_BEH.dost = {
  start: (server, K) => {
    let v = KAS_TEST.dost !== undefined ? KAS_TEST.dost : kasLosDostihy(); delete KAS_TEST.dost; K.vitez = v
    kasZavri(server, 'dost', q => q.tip === v ? q.b * KAS_ZAVOD[v][3] : 0)
    let z = kasDrahy(v); K.drahy = z.drahy; K.poradi = z.poradi
    kasText(server, 'dost', [{ text: 'Připravit…', color: 'yellow', bold: true }])
  },
  tik: (server, K) => {
    let k = KAS_KDE.dost, t = K.t - 40
    if (t < 0) { if (t >= -30 && t < -24) { let e = kasEnt(server, 'bb_kas_i' + (t + 30)); if (e) e.mergeNbt('{teleport_duration:3}') } if (t === -20) kasZvuk(server, 'minecraft:block.note_block.pling', k[0], 1, k[2] + 2, 1, 0.8); return }
    if (t === 0) { kasZvuk(server, 'minecraft:entity.firework_rocket.blast', k[0], 1, k[2] + 2, 1.5, 1.2); kasText(server, 'dost', [{ text: 'Běží!', color: 'green', bold: true }]) }
    let konec = K.drahy[K.poradi[5]].cil + 16
    if (t <= konec) for (let i = t % 3; i < 6; i += 3) { let d = kasPoloha(K.drahy[i], t); kasPostavPlys(server, i, d, d < 1.04 && (Math.floor(t / 3) + i) % 2 === 0 ? 0.3 : 0) }   // dva plyšáci za tik
    if (t % 20 === 10 && t < ZAVOD_T) {
      let pol = K.drahy.map(d => kasPoloha(d, t)), nej = 0; pol.forEach((x, i) => { if (x > pol[nej]) nej = i })
      kasText(server, 'dost', [{ text: 'Vede ' + KAS_ZAVOD[nej][1], color: KAS_ZAVOD[nej][4], bold: true }])
      kasProKazdeho(server, K, (p, q) => { if (p) { let m = 1 + pol.filter(x => x > pol[q.tip]).length; p.setStatusMessage(st(q.jmTip + (m === 1 ? ' vede!' : ' běží ' + m + '.'), m === 1 ? 'green' : 'white')) } })
    }
    if (t % 8 === 0 && t < ZAVOD_T) kasZvuk(server, 'minecraft:entity.rabbit.jump', k[0] + (k[1] - k[0]) * t / ZAVOD_T, 1, k[2] + 2.5, 0.8, 1)
    if (t === ZAVOD_T) {
      kasText(server, 'dost', [{ text: 'Vyhrává ' + KAS_ZAVOD[K.vitez][1], color: KAS_ZAVOD[K.vitez][4], bold: true }].concat(kasVyherci(K)))
      kasZvuk(server, 'minecraft:ui.toast.challenge_complete', k[1], 1, k[2] + 2, 1, 1); kasCastice(server, BARVA_P.zlata, k[1], 1.5, k[2] + K.vitez, 0.5, 40); kasProplat(server, 'dost')
    }
    if (t > konec + 80) { for (let i = 0; i < 6; i++) kasPostavPlys(server, i, 0, 0); kasKonec(server, 'dost') }
  }
}

// --- KOSTKY --- jeden model na kostku: 1 nahoru, 2 k hráči, 3 doprava; KOSTKA_NAHORU = jak ji otočit, aby byla dané číslo nahoře
const KOSTKA_V = 1.6   // hrana kostky
const KOSTKA_NAHORU = [null, [1, 0, 0, 0], [1, 0, 0, -90], [0, 0, 1, 90], [0, 0, 1, -90], [1, 0, 0, 90], [1, 0, 0, 180]]
const KOST_HOD = 36
const kasKostkaQ = (n, natoc, hod_, tocit) => { let o = KOSTKA_NAHORU[n], Q = kvNas(kvOsa(0, 1, 0, natoc), kvOsa(o[0], o[1], o[2], o[3])); return tocit ? kvNas(kvOsa(hod_ ? 1 : -1, 0.3, 0.8, tocit), Q) : Q }
const kasKostkaNa = (server, d, n, natoc, zb, za) => {   // zb 1 = právě hozená, 0 = leží; přikutálí se zboku, zpomalí a zastaví se vylosovanou stranou nahoru
  let q = zb * zb, skok = Math.abs(Math.sin(q * 9)) * 1.6 * zb
  kasHyb(server, 'bb_kas_kost' + d, { L: kasKostkaQ(n, natoc, d, 520 * q), T: [(d ? 1.2 : 0.7) * q, KOSTKA_V / 2 * 0.35 * Math.min(1, zb * 4) + skok, 0.9 * q], za: za })
}
KAS_BEH.kost = {
  start: (server, K) => {
    K.los = kasLosKostky(KAS_TEST.kost); delete KAS_TEST.kost; K.n = 0; K.od = 20
    kasZavri(server, 'kost', q => q.tip === K.los.kdo ? 2 * q.b : K.los.kdo === 'dvanact' && q.tip === 'proti' ? q.b : 0)
    kasText(server, 'kost', [{ text: 'Hází ' + K.hraci[Object.keys(K.hraci).slice(-1)[0]].jm, color: 'yellow', bold: true }])
  },
  tik: (server, K) => {
    let k = KAS_KDE.kost, t = K.t - K.od, rychle = K.n > 5
    if (K.placeno) { if (K.t > K.od + 90) kasKonec(server, 'kost'); return }
    if (t < 0) return
    if (t === 0) { kasZvuk(server, 'minecraft:block.wooden_button.click_on', k[0], 0, k[1], 1, 0.7); K.natoc = [Math.random() * 40 - 20, Math.random() * 40 - 20] }
    if (t < KOST_HOD) { if (t % 3 < 2) kasKostkaNa(server, t % 3, K.los.hody[K.n][t % 3], K.natoc[t % 3], 1 - Math.min(1, (t + 3) / KOST_HOD), 3); if (t % 9 === 6) kasZvuk(server, 'minecraft:block.bone_block.hit', k[0], 0, k[1], 1, 1.3); return }
    if (t < KOST_HOD + 4) return
    let a = K.los.hody[K.n], s = a[0] + a[1], konec = K.n === K.los.hody.length - 1, bod = K.los.bod
    if (t === KOST_HOD + 4) {
      let radek = { text: a[0] + ' + ' + a[1] + ' = ' + s, color: 'white', bold: true }
      if (!konec) {
        kasText(server, 'kost', [radek, { text: '\nBod ' + bod, color: 'gold', bold: true }])
        kasProKazdeho(server, K, (p, q) => { if (p) p.setStatusMessage(st('Padlo ' + s + '. ', 'white').append(st(q.tip === 'pro' ? 'Chceš ' + bod + ' dřív než 7.' : 'Chceš 7 dřív než ' + bod + '.', 'yellow'))) })
        kasZvuk(server, 'minecraft:block.note_block.pling', k[0], 0, k[1], 0.8, 1)
      } else {
        kasText(server, 'kost', [radek, { text: K.los.kdo === 'pro' ? '\nBere PRO' : K.los.kdo === 'proti' ? '\nBere PROTI' : '\nPROTI má zpět', color: K.los.kdo === 'pro' ? 'green' : 'red', bold: true }].concat(kasVyherci(K, 2)))
        kasProplat(server, 'kost'); K.od = K.t; return
      }
    }
    if (t > KOST_HOD + (rychle ? 14 : 34)) { K.n++; K.od = K.t + 1 }
  }
}

// --- RAKETA --- tělo a plamen, oba se jen posouvají nahoru vůči místu, kde stojí
const kasRakVys = k => 40 * Math.log(kasNas(k)) / Math.log(20)
const kasRakKrok = k => Math.max(3, 12 - Math.floor(k / 3))   // po kolika ticích roste násobek
const kasRakNa = (server, K, vys, za) => { K.let_ = { a: kasRakTed(K), b: vys, t: K.t, za: za }; kasHyb(server, 'bb_kas_raketa', { T: [0, vys, 0], za: za }) }
const kasRakTed = (K, o) => { let l = K.let_; return !l ? 0 : l.za ? l.a + (l.b - l.a) * Math.min(1, (K.t + (o || 0) - l.t) / l.za) : l.b }
const kasRakSchovej = server => { kasHyb(server, 'bb_kas_raketa', { S: [0, 0, 0], za: 0 }); kasHyb(server, 'bb_kas_plamen', { S: [0, 0, 0], za: 0 }) }
// Plamen se posílá každé 3 tiky přesně tam, kde za tu dobu bude raketa; přitom střídá podobu i délku.
const kasPlamen = (server, K, sila) => { let r = KAS_KLID.bb_kas_raketa, s = r && r.s ? r.s[0] : 2.5; K.pl = !K.pl; kasHyb(server, 'bb_kas_plamen', { T: [0, kasRakTed(K, 3), 0], S: [s, s * sila * (0.8 + Math.random() * 0.5), s], za: 3, vec: 'bombovo:kas_raketa_plamen' + (K.pl ? 1 : 2) }) }
const kasVystup = (p, pozdeji) => {
  let K = KH.rak, u = String(p.uuid), q = K && K.hraci[u]; if (!q || q.out !== null || K.stav !== 'let' || !K.k && !pozdeji) return
  kasVystupU(p.server, K, u, q, pozdeji); if (!pozdeji && maOkno(p, kasTitul('rak'))) oknoKas(p, 'rak')
}
const kasVystupU = (server, K, u, q, pozdeji) => {
  let n = Math.round(q.b * kasNas(K.k)), p = pozdeji ? null : hrac(server, u)
  q.out = n; q.vyhra = n; q.nas = kasNas(K.k)
  if (!kasVyplat(server, 'rak', K.c, u, n, pozdeji)) return
  if (n > q.b) kasDnes('rak', q.jm, n)
  ulozHned(server, p); if (p) { kasOznam(p, 'rak', q.b, n); kasPoHre(p, 'rak', q); chlubSe(p, n, 'Raketa ' + kasX(q.nas)) }
  kasRakTab(server, K)
}
const kasRakTab = (server, K) => {
  let r = kasNas(K.k), vz = Object.keys(K.hraci).filter(u => K.hraci[u].out !== null).map(u => K.hraci[u].jm + ' na ' + kasX(K.hraci[u].nas))
  kasText(server, 'rak', [{ text: kasX(r), color: r >= 10 ? 'light_purple' : r >= 5 ? 'gold' : r >= 2 ? 'yellow' : 'white', bold: true }].concat(kasRadky(vz, 3, 'green')))
}
KAS_BEH.rak = {
  start: (server, K) => {
    K.konecK = KAS_TEST.rak !== undefined ? KAS_TEST.rak : kasLosRaketa(); delete KAS_TEST.rak; K.k = 0; K.let_ = null
    D.kas.rak = { c: K.c, k: K.konecK }   // kam doletí, je zapsané hned; záznam sázky dostane výhru, až když někdo vystoupí
    kasZavri(server, 'rak', null); K.stav = 'start'
  },
  tik: (server, K) => {
    let k = KAS_KDE.rak
    if (K.stav === 'start') {
      if (K.t % 20 === 1 && K.t < 60) { kasText(server, 'rak', [{ text: String(3 - Math.floor(K.t / 20)), color: 'red', bold: true }]); kasZvuk(server, 'minecraft:block.note_block.pling', k[0], 1, k[1], 1, 1) }
      if (K.t % 4 === 0) kasCastice(server, Castice.CAMPFIRE_COSY_SMOKE, k[0], 0.3, k[1], 0.7, 4, 0.01)
      if (K.t >= 42 && K.t % 3 === 0) kasPlamen(server, K, 0.4)
      if (K.t >= 60) { K.stav = 'let'; K.dalsi = K.t + kasRakKrok(0); kasZvuk(server, 'minecraft:entity.firework_rocket.launch', k[0], 1, k[1], 2, 0.6); kasRakNa(server, K, 0.6, 4); kasProKazdeho(server, K, p => { if (p) p.setStatusMessage(st('Start! Shift = vystoupit', 'yellow')) }) }
      return
    }
    if (K.stav === 'let') {
      kasProKazdeho(server, K, (p, q) => { if (!p || q.out !== null) return; let s = p.isCrouching(); if (s && !q.shift) kasVystup(p); q.shift = s })
      if (K.t % 4 === 0) kasCastice(server, Castice.CLOUD, k[0], kasRakTed(K) - 0.5, k[1], 0.4, 4, 0.02)
      if (K.t >= K.dalsi) {
        if (K.k >= K.konecK && K.konecK < 95) { kasVybuch(server, K); return }
        K.k++; K.dalsi = K.t + kasRakKrok(K.k); kasRakNa(server, K, kasRakVys(K.k) + 0.6, kasRakKrok(K.k))
        let n = kasNas(K.k)
        kasProKazdeho(server, K, (p, q, u) => {
          if (q.out !== null) return
          if (!p || K.k >= kasMaxK(q.b)) { kasVystupU(server, K, u, q, !p); return }   // kdo se odpojil, vystoupí hned na prvním násobku
          p.setStatusMessage(st(kasX(n) + ' = ' + grosu(Math.round(q.b * n)), n >= 5 ? 'gold' : 'green').append(st('   Shift = vystoupit', 'gray')))
        })
        kasRakTab(server, K); kasObnov(server, 'rak')
        if (K.k % 2 === 0) kasZvuk(server, 'minecraft:block.note_block.hat', KAS_KDE.stul.rak[0], 1, KAS_KDE.stul.rak[2], 0.7, Math.min(2, 0.6 + K.k / 40))
        if (K.k >= 95) { K.stav = 'konec'; K.t = 0; K.let_ = { a: kasRakVys(95), b: kasRakVys(95), t: 0, za: 0 }; kasRakNa(server, K, 75, 20); kasHyb(server, 'bb_kas_plamen', { T: [0, 75, 0], S: [2.5, 3, 2.5], za: 20 }); kasText(server, 'rak', [{ text: 'Doletěla ke hvězdám', color: 'light_purple', bold: true }]); return }
      }
      if (K.t % 3 === 0) kasPlamen(server, K, 1)
      return
    }
    if (K.t === 58) kasRakSchovej(server)
    if (K.t === 62) kasHyb(server, 'bb_kas_raketa', { T: [0, -12, 0], za: 0 })
    if (K.t === 70) kasHyb(server, 'bb_kas_raketa', { za: 50 })   // nová raketa vyjede zpod rampy
    if (K.t > 125) kasKonec(server, 'rak')
  }
}
const kasVybuch = (server, K) => {
  let k = KAS_KDE.rak, y = kasRakTed(K) + 3
  kasRakSchovej(server); kasCastice(server, Castice.EXPLOSION, k[0], y, k[1], 1.2, 8); kasCastice(server, Castice.FLAME, k[0], y, k[1], 0.6, 60, 0.25); kasCastice(server, Castice.LARGE_SMOKE, k[0], y, k[1], 1, 30, 0.08)
  kasZvuk(server, 'minecraft:entity.generic.explode', k[0], Math.min(y, 14), k[1], 2, 0.9)
  K.stav = 'konec'; K.t = 0
  kasProKazdeho(server, K, (p, q, u) => { if (q.out !== null) return; q.vyhra = 0; if (kasVyplat(server, 'rak', K.c, u, 0)) { kasOznam(p, 'rak', q.b, 0); kasPoHre(p, 'rak', q) } })
  ulozHned(server); kasText(server, 'rak', [{ text: 'Bouchla na ' + kasX(kasNas(K.k)), color: 'red', bold: true }].concat(kasVyherci(K))); kasObnov(server, 'rak')
}

// --- SKLENĚNÝ MOST --- hraje vždy jeden, ostatní koukají a řadí se. MO.r = poslední zdolaná řada (-1 = plošina). Sklo je model, stojí se na bariéře pod ním.
const mostBlok = (server, r, s, blok) => { let k = KAS_KDE.most, x = k[0] + 3 * r, z = k[1] + 3 * s; vOW(server, 'fill ' + vMistoBloku(x, k[2], z) + ' ' + vMistoBloku(x + 1, k[2], z + 1) + ' ' + blok) }
const mostTag = (r, s) => 'bb_kas_sklo_' + r + '_' + s
const mostSpravit = (server, r, s) => { mostBlok(server, r, s, 'minecraft:barrier'); kasNaMisto(server, mostTag(r, s)) }
const mostNa = (p, x, z, r) => { let k = KAS_KDE.most; presun(p, x, k[2] + 1, z, r); if (MO) { strazPresun(MO); MO.klid = 4 } }
const mostVen = p => presun(p, KAS_KDE.ven[0], 1, KAS_KDE.ven[1], 0)
const mostZpet = (p, M, t) => { let k = KAS_KDE.most; mostNa(p, M.r < 0 ? k[0] - 3 : k[0] + 3 * M.r + 0.5, M.r < 0 ? k[1] + 3 : k[1] + 3 * M.s + 0.5, -90); kasRekni(p, t) }
const mostCena = () => MO.r < 0 ? MO.b : Math.round(MO.b * KAS_MOST_NAS[MO.r])
// Hráč končí a bere, co má. Bez zdolané řady se sázka vrací.
const mostKonec = (server, proc, odpojen) => {
  let M = MO; if (!M || M.hotovo) return
  M.hotovo = true; let n = mostCena(), p = odpojen ? null : hrac(server, M.u); pustHrace(M.u)
  if (kasVyplat(server, 'most', M.c, M.u, n, odpojen)) {
    if (M.r >= 0) kasDnes('most', M.jm, n)
    if (p) { kasOznam(p, 'most', M.b, n); if (proc) kasRekni(p, proc); if (M.r >= 0) chlubSe(p, n, 'Skleněný most') }
  }
  ulozHned(server, p); if (p && p.isAlive() && mostUvnitr(p)) mostVen(p)
  kasText(server, 'most', [{ text: M.jm + '\n', color: 'white', bold: false }, { text: M.r < 0 ? 'si to rozmyslel/a' : 'odchází s ' + n, color: M.r < 0 ? 'gray' : 'green', bold: true }]); M.konec = 60
}
const mostUvnitr = p => { let k = KAS_KDE.most, m = D.mesto, x = p.x - m[0], z = p.z - m[2], y = p.y - m[1]; return jeOW(p.level) && x >= k[0] - 5 && x < k[0] + 22 && z >= k[1] - 1 && z < k[1] + 9 && y > -4 && y < k[2] + 9 }
const mostStart = (p, b_) => {
  let u = String(p.uuid), server = p.server, k = KAS_KDE.most
  if (!kasPoutOk()) { p.closeMenu(); kasRekni(p, KAS_PRESTAVBA); return }
  if (kasSazby(p, 'most').indexOf(b_) < 0) return
  if (MO || MO_FRONTA.length && MO_FRONTA[0].u !== u) { oknoMost(p); return }
  let duvod = strazStart(p); if (duvod) { p.closeMenu(); kasRekni(p, duvod); return }
  let h = zapisHrace(p); if (h.kas && h.kas.most) return
  if (penez(p) < b_ || !zaplatil(p, b_)) { oknoMost(p); return }
  kasDodelej(server); let c = kasPocitadlo(); kasZapis(h, 'most', c, b_); MO_FRONTA = MO_FRONTA.filter(q => q.u !== u)
  MO = { c: c, u: u, jm: String(p.username), b: b_, r: -1, s: 1, praska: KAS_TEST.most || kasLosMost(), zmeny: [], cas: 500, klid: 4, shift: 0, konec: 0, hotovo: false }
  delete KAS_TEST.most; D.kas.most = { c: c, p: MO.praska.slice() }; ulozHned(server, p); zaberHrace(p, 'most')
  p.closeMenu(); mostNa(p, k[0] - 3, k[1] + 3, -90)
  kasNadpis(p, 'Vyber si sklo', { text: 'V každé řadě jedno praskne. Shift = odejít', color: 'yellow' }, 'aqua')
  kasText(server, 'most', [{ text: MO.jm + '\n', color: 'gold', bold: true }, { text: 'v sázce ' + grosu(b_), color: 'white', bold: false }])
}
HRY_ODCHOD.most = p => { if (MO && MO.u === String(p.uuid) && !MO.pad) mostKonec(p.server, '') }
const mostTik = server => {
  let M = MO, k = KAS_KDE.most
  if (M.hotovo) { if (--M.konec <= 0) { M.zmeny.forEach(q => mostSpravit(server, q[0], q[1])); MO = null; mostDalsi(server) } return }
  let p = hrac(server, M.u)
  if (p) p.resetFallDistance()
  if (M.pad) {
    if (++M.pad === 7) { let x = k[0] + 3 * M.pr + 0.5, z = k[1] + 3 * M.ps + 0.5; mostBlok(server, M.pr, M.ps, 'minecraft:air'); kasHyb(server, mostTag(M.pr, M.ps), { T: [0, -4, 0], L: kvOsa(1, 0, 0.6, 70), za: 14, vec: 'bombovo:kas_sklo_praskle' }); kasZvuk(server, 'minecraft:block.glass.break', x, k[2], z, 1.6, 0.8); kasCastice(server, Castice.CLOUD, x, k[2], z, 0.7, 25, 0.05); kasCastice(server, BARVA_P.modra, x, k[2], z, 0.8, 30) }
    if (M.pad === 21) kasHyb(server, mostTag(M.pr, M.ps), { S: [0, 0, 0], za: 0 })
    if (M.pad > 48 || !p || !p.isAlive()) { M.hotovo = true; M.konec = 15; pustHrace(M.u); if (p && p.isAlive() && mostUvnitr(p)) mostVen(p) }
    return
  }
  if (!p) { mostKonec(server, '', true); return }
  if (!p.isAlive()) { mostKonec(server, ''); return }
  if (!mostUvnitr(p)) { mostKonec(server, 'Odešel/odešla jsi z mostu.'); return }
  let duv = strazTik(p, M, { skok: 3 }); if (duv) { mostKonec(server, duv); return }
  if (M.klid > 0) { M.klid--; return }
  if (--M.cas <= 0) { mostKonec(server, 'Čas vypršel.'); return }
  let m = D.mesto, x = p.x - m[0], y = p.y - m[1], z = p.z - m[2]
  if (y < k[2] - 1.2) { mostZpet(p, M, 'Vedle! Zkus to znovu.'); return }   // propadl mezerou, sklo se nedotkl
  if (p.onGround() && Math.abs(y - k[2]) < 0.15) {
    let r = -1, s = -1
    for (let i = 0; i < 6; i++) if (x > k[0] + 3 * i - 0.35 && x < k[0] + 3 * i + 2.35) r = i
    for (let i = 0; i < 3; i++) if (z > k[1] + 3 * i - 0.35 && z < k[1] + 3 * i + 2.35) s = i
    if (r > M.r + 1) { mostZpet(p, M, 'Řadu nejde přeskočit.'); return }
    if (r === M.r + 1 && s >= 0) { mostDopad(server, p, r, s); return }
  }
  // odchod: Shift a stát na místě
  if (p.isCrouching() && Math.abs(x - (M.lx || 0)) + Math.abs(z - (M.lz || 0)) < 0.01) M.shift++; else M.shift = 0
  M.lx = x; M.lz = z
  if (M.shift >= 30) { mostKonec(server, ''); return }
  if (M.cas % 10 === 0) p.setStatusMessage(M.shift > 2 ? st('Odcházíš' + '.'.repeat(Math.ceil(M.shift / 10)) + ' s ' + grosu(mostCena()), 'yellow') : st('Máš ' + grosu(mostCena()), 'green').append(st('   další řada ' + grosu(Math.round(M.b * KAS_MOST_NAS[M.r + 1])) + '   ', 'gold')).append(st('Shift = odejít   ' + Math.ceil(M.cas / 20) + ' s', M.cas < 120 ? 'red' : 'gray')))
}
const mostDopad = (server, p, r, s) => {
  let M = MO, k = KAS_KDE.most, x = k[0] + 3 * r + 0.5, z = k[1] + 3 * s + 0.5; M.zmeny.push([r, s])
  if (s === M.praska[r]) {   // o penězích je rozhodnuto hned, sklo praskne a za chvilku povolí
    M.pad = 1; M.pr = r; M.ps = s; let e = kasVyplat(server, 'most', M.c, M.u, 0); ulozHned(server, p)
    kasHyb(server, mostTag(r, s), { vec: 'bombovo:kas_sklo_praskle' }); kasZvuk(server, 'minecraft:block.glass.hit', x, k[2], z, 1.6, 0.6)
    if (e) kasOznam(p, 'most', M.b, 0)
    kasText(server, 'most', [{ text: M.jm + '\n', color: 'white', bold: false }, { text: 'padá v ' + (r + 1) + '. řadě', color: 'red', bold: true }]); return
  }
  M.r = r; M.s = s; M.cas = 500; M.shift = 0; let e = kasZaznam(M.u, 'most', M.c); if (e) e.v = mostCena(); ulozHned(server, p)
  kasHyb(server, mostTag(r, s), { vec: 'bombovo:kas_sklo_bezpecne' }); kasZvuk(server, 'minecraft:block.amethyst_block.chime', x, k[2], z, 2, 0.8 + r * 0.15)
  if (r === 5) { kasCastice(server, BARVA_P.zlata, x, k[2] + 1, z, 1, 60); kasZvuk(server, 'minecraft:ui.toast.challenge_complete', x, k[2], z, 1, 1); mostKonec(server, 'Celý most!'); return }
  kasText(server, 'most', [{ text: M.jm + '\n', color: 'gold', bold: true }, { text: 'Řada ' + (r + 1) + ' ze 6: ' + mostCena(), color: 'green', bold: false }])
}
const mostDalsi = server => {   // první z fronty má 15 vteřin na to, aby nastoupil
  while (MO_FRONTA.length && !hrac(server, MO_FRONTA[0].u)) MO_FRONTA.shift()
  kasKlid(server, 'most'); kasMostObnov(server); if (!MO_FRONTA.length) return
  let q = MO_FRONTA[0]; q.do = ted() + 15000; let p = hrac(server, q.u); p.setStatusMessage(st('Jsi na řadě! Klikni na Ignáce.', 'green')); zvuk(p, 'minecraft:block.note_block.pling')
}
const kasMostObnov = server => server.players.forEach(p => { if (maOkno(p, KAS_HRY.most.jm)) oknoMost(p) })
const oknoMost = p => {
  if (!nacti(p.server).mesto) return
  let u = String(p.uuid), H = KAS_HRY.most, b_ = kasSazka(p, 'most'), rada = MO_FRONTA.map(q => q.u).indexOf(u), muzu = !MO && (!MO_FRONTA.length || rada === 0)
  otevri(p, Text.of(H.jm), 5, g => {
    ram(g, 5)
    kasCelo(g, 'most', MO && !MO.hotovo ? [st('• ' + MO.jm + ': ' + grosu(MO.b), 'aqua')] : [])
    KAS_MOST_NAS.forEach((n, i) => tlac(g, 1 + i + (i > 2 ? 1 : 0), 1, vec('minecraft:light_blue_stained_glass_pane', (i + 1) + '. řada: ' + kasX(n), 'aqua', ['Dostaneš ' + grosu(Math.round(b_ * n)) + '.', 'Dojde sem ' + Math.round(100 * Math.pow(2 / 3, i + 1)) + ' lidí ze sta.'], i + 1)))
    kasRada(p, g, 'most', null, () => oknoMost(p))
    if (!kasPoutOk()) kasZavrenaPout(p, g)
    else if (muzu) kasHlavni(p, g, b_, 'VSADIT ' + grosu(b_) + ' a jít', ['Přenesu tě na začátek mostu.'], () => kasPotvrd(p, b_, () => mostStart(p, b_), () => oknoMost(p)))
    else tlac(g, 4, 3, vec('minecraft:clock', MO ? 'Na mostě je ' + MO.jm : 'Na řadě je ' + MO_FRONTA[0].jm, 'yellow', [rada < 0 ? 'Klikni a zařadím tě do fronty.' : 'Jsi ' + (rada + 1) + '. na řadě. Klikni a odejdeš.']), () => {
      if (MO && MO.u === u) return
      if (MO_FRONTA.some(q => q.u === u)) MO_FRONTA = MO_FRONTA.filter(q => q.u !== u); else if (MO || MO_FRONTA.length) MO_FRONTA.push({ u: u, jm: String(p.username), do: ted() + 15000 })
      if (!MO) kasKlid(p.server, 'most'); oknoMost(p)
    })
    kasDole(p, g, 'most')
  })
}

// ---------- KASINO: POHYB U STOLKŮ ----------
// Jen na pohled, aby hru viděli i ostatní; peníze jsou rozhodnuté a zapsané dřív a chyba tady je nesmí ohrozit. Ukazuje se vždy jen hra toho, kdo u stolku opravdu stojí.
const KAS_SV = {}, KAS_SVT = {}   // co se zrovna hýbe; jak
const KAS_UH = {}   // na jakém úhlu stojí válce automatů, klíč je číslo válce + automat
const kasStroj = p => { let x = p.x - D.mesto[0] - 0.5, m = '', nej = 2.5; [[26, ''], [24, '_24'], [22, '_22'], [20, '_20']].forEach(q => { let d = Math.abs(x - q[0]); if (d < nej) { nej = d; m = q[1] } }); return m }   // u kterého automatu hráč stojí
const kasUkaz = (hra, p, o) => {
  try {
    if (!D.mesto || !kasPoutOk() || !kasUHry(p, hra)) return
    let u = String(p.uuid), S = KAS_SV[hra]; if (S && S.u !== u) return   // ukazuje se ten, kdo začal první
    if (S && S.pryc) S.pryc()
    kasDodelej(p.server); o.u = u; o.t = -1; KAS_SV[hra] = o
  } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
}
const kasSvTik = server => {
  for (let h in KAS_SV) try { let S = KAS_SV[h]; S.t++; if (KAS_SVT[h](server, S)) { if (S.pryc) S.pryc(); delete KAS_SV[h] } } catch (e) { console.error('bombovo_mesto kasino: ' + e); delete KAS_SV[h] }
}
const kasUhel = k => k && k.l ? 2 * Math.atan2(k.l[0], k.l[3]) * 180 / Math.PI : 0
const VALEC_STOP = [15, 24, 42]   // kdy se který válec zastaví, stejně jako v okně
KAS_SVT.automat = (server, S) => {
  let t = S.t
  if (t === 0) {
    S.val = [0, 1, 2].map(i => { let od = KAS_UH[i + S.m] === undefined ? kasUhel(KAS_KLID['bb_kas_valec' + i + S.m]) : KAS_UH[i + S.m], str = VALCE[S.v[i]][4], cil = 45 * str[Math.floor(Math.random() * str.length)]; while (cil < od + 20 * VALEC_STOP[i]) cil += 360; return { od: od, cil: cil } })
    kasHyb(server, 'bb_kas_paka' + S.m, { L: kvOsa(1, 0, 0, 70), za: 4 }); let c = kasPred('bb_kas_paka' + S.m, 0.5); if (c) { kasZvuk(server, 'minecraft:block.lever.click', c[0], 1, c[2], 0.8, 0.7) }
  }
  if (t === 6) kasHyb(server, 'bb_kas_paka' + S.m, { za: 8 })
  let i = t % 3, v = S.val[i], T = VALEC_STOP[i]
  if (t < T) kasHyb(server, 'bb_kas_valec' + i + S.m, { L: kvOsa(1, 0, 0, v.od + (v.cil - v.od) * Math.min(1, (t + 3) / T)), za: Math.min(3, T - t) })   // do 135° na krok
  if (t < 43) return false
  S.val.forEach((q, j) => { KAS_UH[j + S.m] = q.cil % 360 })
  if (S.zisk) { let c = kasPred('bb_kas_valec1' + S.m, 0.8); if (c) kasCastice(server, BARVA_P.zlata, c[0], c[1] + 0.8, c[2], 0.6, 25) }
  return true
}
const kasMinceQ = padlo => { let k = KAS_KLID.bb_kas_mince; return kvNas(k && k.l || KV_NIC, padlo === 'orel' ? [0, 1, 0, 0] : KV_NIC) }
KAS_SVT.mince = (server, S) => {
  let t = S.t, k = KAS_KLID.bb_kas_mince
  if (!k) return true
  if (t < 24 && t % 3 === 0) { let q = (t + 3) / 24; kasHyb(server, 'bb_kas_mince', { L: kvNas(kvNas(k.l || KV_NIC, kvOsa(1, 0, 0, -1080 * (1 - q))), S.padlo === 'orel' ? [0, 1, 0, 0] : KV_NIC), T: [0, 6 * q * (1 - q), 0], za: 3 }) }   // tři otočky po 135°, končí vylosovanou stranou k hráči
  if (t < 25) return false
  let c = kasPred('bb_kas_mince', 0.5); kasZvuk(server, 'minecraft:block.chain.place', c[0], 1, c[2], 0.7, 1.4); if (S.zisk) kasCastice(server, BARVA_P.zlata, c[0], c[1] + 0.3, c[2], 0.4, 15)
  return true
}
// Bedna sebou škube, dokud se točí pás, pak se otevře a věc z ní na chvíli vyletí.
const kasBednaOtevri = (u, k) => { let S = KAS_SV.bedna; if (S && S.u === u && !S.otevri) { S.otevri = S.t + 1; S.k = k } }
KAS_SVT.bedna = (server, S) => {
  let t = S.t
  if (!S.pryc) S.pryc = () => { if (S.e) S.e.discard(); S.e = null; kasNaMisto(server, 'bb_kas_bedna') }
  if (!S.otevri) { if (t % 6 === 0) kasHyb(server, 'bb_kas_bedna', { L: kvNas(kvOsa(0, 0, 1, t % 12 ? 3 : -3), (KAS_KLID.bb_kas_bedna || {}).l || KV_NIC), za: 3 }); return t > 400 }
  let q = t - S.otevri, b_ = KAS_KLID.bb_kas_bedna; if (!b_) return true
  if (q === 0) {
    kasHyb(server, 'bb_kas_bedna', { vec: 'bombovo:kas_bedna_otevrena' }); kasZvuk(server, 'minecraft:block.chest.open', b_.pos[0], 1, b_.pos[2], 0.8, 1)
    kasCastice(server, S.k[0] > 1 ? BARVA_P.fialova : BARVA_P.zlata, b_.pos[0], 1.8, b_.pos[2], 0.5, 15 + 20 * S.k[0])
    S.e = kasDocasna(server, b_.pos, b_.yaw, String(vecBedny(S.k).id), [0, 1, 0], KV_NIC, 0.05)
  }
  if (q === 2 && S.e) kasDocPohyb(S.e, [0, 2.1, 0], KV_NIC, 0.8, 12)
  if (q > 14 && q % 20 === 0 && S.e) kasDocPohyb(S.e, [0, 2.1, 0], kvOsa(0, 1, 0, q * 4.5), 0.8, 20)   // 90° za vteřinu
  return q > 90
}
// Dočasný předmět ve světě. Po pádu serveru ho smaže úklid podle značky.
const kasDocNbt = (T, L, s, za) => 'start_interpolation:0,interpolation_duration:' + za + ',transformation:{left_rotation:' + kasL(L) + ',right_rotation:[0f,0f,0f,1f],translation:' + kasL(T) + ',scale:' + kasL([s, s, s]) + '}'
const kasDocasna = (server, pos, yaw, id, T, L, s) => {
  let e = svet(server).createEntity('minecraft:item_display'), m = D.mesto; if (!e) return null
  e.mergeNbt('{Tags:["bb_docasne_kas"],Rotation:[' + (yaw || 0) + 'f,0f],item:{id:"' + id + '",count:1},item_display:"none",brightness:{sky:15,block:15},' + kasDocNbt(T, L, s, 0) + '}')
  e.setPosition(m[0] + 0.5 + pos[0], m[1] + pos[1], m[2] + 0.5 + pos[2]); e.spawn(); return e
}
const kasDocPohyb = (e, T, L, s, za, id) => { if (e && !e.isRemoved()) e.mergeNbt('{' + kasDocNbt(T, L, s, za) + (id ? ',item:{id:"' + id + '",count:1}' : '') + '}') }

// Karty na stole: rozdávají se jedna po druhé z krabičky u krupiéra, zakrytá je opravdu rub (nejde nakouknout) a na konci se otočí.
const KARTA_LIC = kvOsa(1, 0, 0, -90), KARTA_S = 0.42
const kasUkazOko = (p, o) => {
  try {
    let S = KAS_SV.oko; if (!S || S.o !== o) { if (S && S.u !== String(p.uuid)) return; kasUkaz('oko', p, { o: o, karty: [], rada: [], ceka: 0, ja: 0, on: 0 }); S = KAS_SV.oko; if (!S || S.o !== o) return }
    if (!S.pryc) S.pryc = () => { S.karty.forEach(e => { if (e) e.discard() }); S.karty = []; S.rada = [] }
    let dej = kdo => { let i = S[kdo]++, k = o[kdo][i]; if (i < 8) S.rada.push([kdo, i, kdo === 'on' && i === 1 ? 'bombovo:kas_karta_rub' : k[3]]) }
    while (S.ja < Math.min(2, o.ja.length)) { dej('ja'); dej('on') }
    while (S.ja < o.ja.length) dej('ja')
    if (o.konec && !S.otoceno) { S.otoceno = true; S.rada.push(['otoc', 0, o.on[1][3]]) }
    if (o.konec) while (S.on < o.on.length) dej('on')
  } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
}
const kasKartaT = (kdo, i) => [kdo === 'ja' ? -0.5 + i * 0.17 : -0.35 + i * 0.17, 0.914 + i * 0.012, kdo === 'ja' ? 0.44 : -0.22]
KAS_SVT.oko = (server, S) => {
  let k = KAS_KDE.karty
  if (S.t % 40 === 39) { let p = hrac(server, S.u); if (!p || !kasUHry(p, 'oko', 14)) return true }
  if (S.o.konec) { S.dohrano = (S.dohrano || 0) + 1; if (S.dohrano > 240) return true }
  if (S.ceka > 0) { S.ceka--; return false }
  if (S.dal) { let f = S.dal; S.dal = null; f(); return false }
  let q = S.rada.shift(); if (!q) return false
  if (q[0] === 'otoc') {   // rub -> karta rubem nahoru -> na hranu -> lícem nahoru; po 90°, ať je směr otáčení jasný
    let e = S.rub, T = kasKartaT('on', 1), H = [T[0], T[1] + 0.15, T[2]], oto = u => kvNas(kvOsa(0, 0, 1, u), KARTA_LIC)
    kasDocPohyb(e, T, oto(180), KARTA_S, 0, q[2]); S.ceka = 1
    S.dal = () => { kasDocPohyb(e, H, oto(90), KARTA_S, 3); S.ceka = 2; S.dal = () => { kasDocPohyb(e, T, oto(0), KARTA_S, 3); S.ceka = 3 } }
    return false
  }
  let e = kasDocasna(server, [k[0], 0, k[1]], k[2], q[2], [-0.9, 1.05, -0.5], KARTA_LIC, KARTA_S), T = kasKartaT(q[0], q[1]); S.karty.push(e); if (q[0] === 'on' && q[1] === 1) S.rub = e
  S.ceka = 1; S.dal = () => { kasDocPohyb(e, T, KARTA_LIC, KARTA_S, 4); S.ceka = 3; if (S.t % 2) kasZvuk(server, 'minecraft:item.book.page_turn', k[0], 1, k[1], 0.4, 1.2) }
  return false
}

// ---------- KASINO: ZAPOJENÍ ----------
// Klik na postavu. Kdo u ní právě dohrál, Shiftem a klikem zopakuje stejnou sázku i tip.
const kasZnovu = (p, hra) => {
  let u = String(p.uuid), z = KAS_ZNOVU[u]; if (!p.isShiftKeyDown() || !z || z.hra !== hra || ted() > z.do) return false
  if (z.b >= 50 && !KAS_ANO[u] || penez(p) < z.b) return false
  kasVsad(p, hra, z.tip, z.b); return true
}
;['kolo', 'dost', 'kost', 'rak'].forEach(k => { MODULY.okna['bb_menu_kas_' + k] = p => {
  let u = String(p.uuid), K = KH[k], q = K && K.hraci[u]; delete ODKUD[u]
  if (k === 'rak' && q && q.out === null && K.stav === 'let' && K.k) kasVystup(p); else if (!kasZnovu(p, k)) oknoKas(p, k)
} })
MODULY.okna.bb_menu_kas_most = p => { delete ODKUD[String(p.uuid)]; if (!MO || MO.u !== String(p.uuid)) oknoMost(p) }
;['automat', 'mince', 'oko', 'bedna'].forEach(k => { MODULY.okna['bb_menu_kas_' + k] = p => { let u = String(p.uuid); if (TOCI[u]) return; delete ODKUD[u]; kasOtevri(p, k) } })
MODULY.okna.bb_menu_kas_pokladni = p => oknoKasino(p)

// Úklid světa po kouskách (nejvýš 6 věcí za tik). Kdo začne hrát dřív, dodělá zbytek hned.
let KAS_PRACE = []
const kasDodelej = server => { let v = KAS_PRACE; KAS_PRACE = []; v.forEach(f => f()) }
const kasUklidSvet = server => {
  if (!D || !D.mesto || !kasPoutOk()) return
  KAS_M = {}; KAS_M_TIK = -999; KAS_JP = null; Object.keys(KAS_UH).forEach(k => { delete KAS_UH[k] })
  vOW(server, 'kill @e[type=minecraft:item_display,tag=bb_docasne_kas]')
  let v = []
  Object.keys(KAS_KLID).forEach(tag => { if (tag.indexOf('bb_kas_sklo_') && tag !== 'bb_kas_kolo') v.push(() => kasNaMisto(server, tag)) })
  v.push(() => kasKoloNa(server, D.kas && D.kas.uh || 0, 0))
  ;[0, 1, 2, 3, 4, 5].forEach(i => { v.push(() => kasPostavPlys(server, i, 0, 0)); [0, 1, 2].forEach(s => v.push(() => mostSpravit(server, i, s))) })
  Object.keys(KAS_HRY).forEach(h => v.push(() => kasKlid(server, h)))
  v.push(() => kasJackpotText(server)); KAS_PRACE = v
}
let KAS_UKLIDIT = 1   // po startu serveru není pouť načtená; uklidí se, až k ní někdo přijde a chvíli tam je
let KAS_HOTOVA = true, KAS_DEN = 0
const kasUklid = server => {
  if (!D) return
  let byl = MO && !MO.hotovo ? MO.u : null
  for (let k in KH) delete KH[k]
  for (let k in KAS_SV) { let S = KAS_SV[k]; try { if (S.pryc) S.pryc() } catch (e) {} delete KAS_SV[k] }
  if (byl) { pustHrace(byl); let p = hrac(server, byl); if (p && D.mesto && mostUvnitr(p)) mostVen(p) }
  MO = null; MO_FRONTA = []; KAS_PRACE = []; KAS_UKLIDIT = 1
  kasVrat(server); kasUklidSvet(server)
}
MODULY.uklid.push(kasUklid)
MODULY.tik.push(server => {
  if (KAS_D !== D) {   // první tik po startu nebo reloadu: co zůstalo rozehrané, vrátit
    kasUklid(server); KAS_D = D
    if (D && D.mesto && kasPoutOk()) server.players.forEach(p => { if (!p.isCreative() && !p.isSpectator() && mostUvnitr(p) && p.y > D.mesto[1] + 3) mostVen(p) })
  }
  if (!D || !D.mesto) return
  if (server.tickCount % 10 === 3) {
    let ok = kasPoutOk(); if (ok !== KAS_HOTOVA) { KAS_HOTOVA = ok; if (ok) KAS_UKLIDIT = 1; else kasUklid(server) }   // začala přestavba: sázky vrátit
  }
  if (server.tickCount % 1200 === 77 && cisloDne() !== KAS_DEN) { KAS_DEN = cisloDne(); KAS_UKLIDIT = KAS_UKLIDIT || 1 }   // nový den, včerejší výhra z tabulí pryč
  if (KAS_UKLIDIT && KAS_HOTOVA && server.tickCount % 40 === 9 && !MO && !Object.keys(KH).length && !Object.keys(KAS_SV).length) {
    let je = false; server.players.forEach(p => { if (kasUHry(p, 'kolo', 55)) je = true })
    if (!je) KAS_UKLIDIT = 1; else if (++KAS_UKLIDIT > 3) { KAS_UKLIDIT = 0; kasUklidSvet(server) }
  }
  if (KAS_PRACE.length) KAS_PRACE.splice(0, 6).forEach(f => f())
  for (let k in KH) kasTik(server, k)
  kasSvTik(server)
  if (MO) {
    mostTik(server)
    if (MO && server.tickCount % 20 === 7) server.players.forEach(p => { if (String(p.uuid) !== MO.u && !p.isCreative() && !p.isSpectator() && mostUvnitr(p) && p.y > D.mesto[1] + 3) { mostVen(p); kasRekni(p, 'Na most smí jen ten, kdo hraje.') } })
  } else if (MO_FRONTA.length && server.tickCount % 20 === 7 && ted() > MO_FRONTA[0].do) { MO_FRONTA.shift(); mostDalsi(server) }
})
if (!MODULY.pout) MODULY.pout = []
MODULY.pout.push(server => {   // jádro právě znovu vyvolalo modely a postavy: staré odkazy zahodit a všechno srovnat
  KAS_M = {}; KAS_M_TIK = -999; KAS_JP = null
  if (!MO && !Object.keys(KH).length && !Object.keys(KAS_SV).length) kasUklidSvet(server); else KAS_UKLIDIT = 1
})
MODULY.odchod.push(p => {
  let u = String(p.uuid); delete KAS_ANO[u]; delete KAS_ZNOVU[u]; delete ODKUD[u]
  kasVystup(p, true); if (MO && MO.u === u && !MO.pad) mostKonec(p.server, '', true)
  if (MO_FRONTA.some(q => q.u === u)) { MO_FRONTA = MO_FRONTA.filter(q => q.u !== u); if (!MO && D && D.mesto) mostDalsi(p.server) }
})
MODULY.smrt.push(p => { if (MO && MO.u === String(p.uuid) && !MO.pad) mostKonec(p.server, '') })
;['rak', 'most', 'dost', 'kolo', 'kost', 'automat', 'mince', 'oko', 'bedna'].forEach(k => { let H = kasH(k); MODULY.kde.push(['kas_' + k, H.jm, H.ik, H.popis[0] + ' Obsluhuje ' + H.kdo + '.', KAS_KDE.stul[k]]) })
MODULY.mista.push(['Kasino a pouť', 'minecraft:nether_star', 51, 1, 160])

// Zkoušení: /mesto modul kasino <co> [výsledek]. Výsledek platí pro příští hru; „ukaz" jen pohne modely, o nic se nehraje.
const kasUkazPrikaz = (p, a, rekni) => {
  let server = p.server, co = a[1], n = a.slice(2).map(Number); kasDodelej(server)
  if (co === 'kolo' && KAS_DILY.indexOf(n[0]) >= 0) { let i = KAS_DILY.indexOf(n[0]); if (!D.kas) D.kas = { c: 0 }; D.kas.uh = (360 - 12 * i) % 360; kasKoloNa(server, D.kas.uh, 20); rekni('pod ukazatelem má být ' + (n[0] || 'černá')) }
  else if (co === 'kostky' && KOSTKA_NAHORU[n[0]] && KOSTKA_NAHORU[n[1]]) { [0, 1].forEach(d => kasKostkaNa(server, d, n[d], 0, 0, 10)); rekni('nahoře má být ' + n[0] + ' a ' + n[1]) }
  else if (co === 'automat' && n.length === 3 && n.every(x => VALCE[x - 1])) { n.forEach((x, i) => { KAS_UH[i] = 45 * VALCE[x - 1][4][0]; kasHyb(server, 'bb_kas_valec' + i, { L: kvOsa(1, 0, 0, KAS_UH[i]), za: 5 }) }); rekni('válce mají ukazovat ' + n.map(x => VALCE[x - 1][3]).join(', ')) }
  else if (co === 'mince') { let x = a[2] === 'orel' ? 'orel' : 'panna'; kasHyb(server, 'bb_kas_mince', { L: kasMinceQ(x), za: 5 }); rekni('k hráči má mířit ' + x) }
  else if (co === 'raketa' && n[0] >= 1) { let k = Math.min(95, Math.round((n[0] - 1) * 5)); kasHyb(server, 'bb_kas_raketa', { T: [0, kasRakVys(k), 0], za: 20 }); kasHyb(server, 'bb_kas_plamen', { T: [0, kasRakVys(k), 0], S: n[0] > 1 ? [2.5, 2.5, 2.5] : [0, 0, 0], za: 20 }); rekni('raketa je ve výšce jako při ' + kasX(kasNas(k)) + ', zpátky: ukaz raketa 1') }
  else if (co === 'sklo') { kasHyb(server, mostTag(0, 0), { vec: 'bombovo:kas_sklo_praskle' }); kasHyb(server, mostTag(0, 1), { vec: 'bombovo:kas_sklo_bezpecne' }); rekni('první řada: prasklé, bezpečné, neutrální') }
  else if (co === 'bedna') { kasHyb(server, 'bb_kas_bedna', { vec: 'bombovo:kas_bedna_otevrena' }); rekni('bedna je otevřená') }
  else if (co === 'tabule') { Object.keys(KAS_HRY).forEach(h => kasText(server, h, [{ text: 'Sázky do 8 s', color: 'yellow', bold: true }].concat(kasRadky(['NejdelsiJmeno123 50', 'Filip 10 na Kapybara', 'Pepa 5 na 28×'], 3, 'white')))); rekni('na všech tabulích jsou čtyři řádky, nejdelší jaké být můžou') }
  else if (co === 'konec') { kasUklidSvet(server); rekni('všechno zpátky na místo') }
  else rekni('ukaz kolo 14 | kostky 3 5 | automat 5 5 5 | mince orel | raketa 5 | sklo | bedna | tabule | konec')
}
MODULY.prikazy.kasino = (p, text) => {
  let a = String(text).trim().split(/\s+/), n = a.slice(1).map(x => Number(x.replace(',', '.'))), rekni = t => p.tell(Text.green('Kasino: ' + t)), i, KJ = KARTY.map(k => k[0]), server = p.server
  if (a[0] === 'kolo' && (i = KAS_DILY.indexOf(n[0])) >= 0) { KAS_TEST.kolo = i; rekni('na kole padne ' + (n[0] || 'černá')) }
  else if (a[0] === 'raketa' && n[0] >= 1) { KAS_TEST.rak = Math.max(0, Math.min(95, Math.round((n[0] - 1) * 5))); rekni('raketa doletí na ' + kasX(kasNas(KAS_TEST.rak))) }
  else if (a[0] === 'dostihy' && KAS_ZAVOD[n[0] - 1]) { KAS_TEST.dost = n[0] - 1; rekni('vyhraje ' + KAS_ZAVOD[n[0] - 1][1]) }
  else if (a[0] === 'kostky' && n.length > 1 && n.length % 2 === 0 && n.every(x => x >= 1 && x <= 6 && x % 1 === 0)) { KAS_TEST.kost = []; for (i = 0; i < n.length; i += 2) KAS_TEST.kost.push([n[i], n[i + 1]]); rekni('hody ' + KAS_TEST.kost.map(x => x.join('+')).join(', ')) }
  else if (a[0] === 'most' && n.length === 6 && n.every(x => x >= 1 && x <= 3)) { KAS_TEST.most = n.map(x => x - 1); rekni('praskne ' + n.join(' ')) }
  else if (a[0] === 'automat' && n.length === 3 && n.every(x => VALCE[x - 1])) { KAS_TEST.automat = n.map(x => x - 1); rekni('automat ukáže ' + KAS_TEST.automat.map(x => VALCE[x][3]).join(', ')) }
  else if (a[0] === 'mince' && (a[1] === 'panna' || a[1] === 'orel')) { KAS_TEST.mince = a[1]; rekni('padne ' + a[1]) }
  else if (a[0] === 'oko' && a.length > 4 && a.slice(1).every(x => KJ.indexOf(x.toUpperCase()) >= 0)) { KAS_TEST.oko = a.slice(1).map(x => KJ.indexOf(x.toUpperCase())); rekni('ty ' + a[1] + ' ' + a[2] + ', Vilém ' + a[3] + ' ' + a[4] + (a.length > 5 ? ', pak ' + a.slice(5).join(' ') : '')) }
  else if (a[0] === 'bedna' && BEDNA[n[0] - 1]) { KAS_TEST.bedna = [n[0] - 1, Math.max(0, Math.min(BEDNA[n[0] - 1].veci.length, n[1] || 1) - 1)]; rekni('z bedny bude ' + Text.of(jmenoBedny(KAS_TEST.bedna)).getString()) }
  else if (a[0] === 'jackpot' && n[0] >= 0) { D.jackpot = Math.min(JACKPOT_STROP, n[0]); uloz(server); kasJackpotText(server); rekni('jackpot je ' + jackpot(D)) }
  else if (a[0] === 'ukaz') kasUkazPrikaz(p, a, rekni)
  else if (a[0] === 'modely') { kasHledej(server); let chce = Object.keys(KAS_KLID).concat(Object.keys(KAS_HRY).map(h => 'bb_kas_tab_' + h), ['bb_kas_jackpot']), ne = chce.filter(t => !KAS_M[t]); rekni('modelů ' + (chce.length - ne.length) + ' z ' + chce.length + (ne.length ? ', chybí ' + ne.join(', ') : ', nic nechybí')) }
  else if (a[0] === 'prestavba') { KAS_TEST.prest = !KAS_TEST.prest; rekni(KAS_TEST.prest ? 'hraju si na přestavbu, na pouti se nehraje' : 'pouť zase jede') }
  else if (a[0] === 'dnes') { if (D.kas) delete D.kas.dnes; uloz(server); Object.keys(KAS_HRY).forEach(h => { if (!KH[h]) kasKlid(server, h) }); rekni('dnešní nejvyšší výhry smazané') }
  else if (a[0] === 'zare') { kasinoZare(server); rekni('posluchačů jackpotu: ' + KASINO_JACKPOT.length) }
  else if (a[0] === 'hned') { KAS_TEST.hned = !KAS_TEST.hned; rekni(KAS_TEST.hned ? 'na hráče se nečeká' : 'na hráče se zase čeká') }
  else if (a[0] === 'uklid') { kasUklid(server); rekni('uklizeno, sázky vráceny') }
  else if (a[0] === 'stav') { let v = []; for (let u in D.hraci) if (D.hraci[u].kas) v.push(D.hraci[u].jmeno + ' ' + JSON.stringify(D.hraci[u].kas)); rekni('běží: ' + (Object.keys(KH).map(k => k + '/' + KH[k].stav).join(', ') || 'nic') + (MO ? ', most ' + MO.jm : '') + '. Stolky: ' + (Object.keys(KAS_SV).join(', ') || 'nic') + '. Sázky: ' + (v.join('; ') || 'žádné')) }
  else p.tell(Text.yellow('kolo 0|2|4|7|14|28, raketa 3.4, dostihy 1-6, kostky 3 4 [2 5…], most 1 2 3 1 2 3, automat 5 5 5, mince orel, oko A K 9 7 [5…] (ty, ty, Vilém, Vilém, dál), bedna 4 1, jackpot 150, ukaz …, modely, hned, stav, dnes, prestavba, zare, uklid'))
}

// ---------- PLYŠÁRNA ----------
// Plyšáci se nedají vyrobit, jen koupit tady. Vlastní zvířátka (bombovo:plys_m_*) jsou z modů packu, ostatní z modu Plushie Buddies.
const CENA_PLYS = 20, CENA_PLYS_DNES = 15
const PLYS_NAS = [['krecek', 'Křeček'], ['kapybara', 'Kapybara'], ['vydra', 'Vydra'], ['panda_cervena', 'Červená panda'], ['myval', 'Mýval'], ['tucnak', 'Tučňák'], ['ptacek', 'Sněžný ptáček'], ['chobotnicka', 'Chobotnička'], ['phyg', 'Okřídlené prasátko'], ['tulen', 'Tuleňátko'], ['kacenka', 'Kačenka'], ['veverka', 'Veverka']].map(x => ['plys_m_' + x[0], x[1]])
const PLYS_STALE = ['cat', 'fox', 'axolotl', 'panda', 'wolf', 'rabbit']   // z Minecraftu, v nabídce pořád
const PLYS_ZVIRATKA = ['allay', 'armadillo', 'bat', 'bee', 'camel', 'chicken', 'cow', 'dolphin', 'donkey', 'frog', 'glow_squid', 'goat', 'horse', 'llama', 'mooshroom', 'mule', 'parrot', 'pig', 'polar_bear', 'pufferfish', 'sheep', 'sniffer', 'squid', 'strider', 'trader_lama', 'turtle']   // každý den 5 zvířátek a 4 ostatní
const plysDnes = zaDni => { let z = k => PLYS_ZVIRATKA.indexOf(k) >= 0, pb = PLYS_PB().filter(x => PLYS_STALE.indexOf(x[0]) < 0); return denniVyber(pb.filter(x => z(x[0])), 5, 97, zaDni).concat(denniVyber(pb.filter(x => !z(x[0])), 4, 113, zaDni)) }
const plysId = k => k.startsWith('plys_') ? 'bombovo:' + k : 'plushie_buddies:plushie_' + k
const plysNos = k => 'bombovo:nos_' + (k.startsWith('plys_') ? k : 'pb_' + k)
const PLYS_PB = () => global.bbPlysPB || []   // [klíč, jméno, zvětšení] ze startup_scripts/bombovo_doplnky.js
const oknoPlysarka = (p, e, zada) => {
  zada = zada === true
  let pb = PLYS_PB(), jm = {}; pb.forEach(x => { jm[x[0]] = x[1] })
  let stale = PLYS_NAS.concat(PLYS_STALE.filter(k => jm[k]).map(k => [k, jm[k]])), dnes = plysDnes(0)
  let dej = (g, x, y, k, j, cena) => vitrina(p, g, x, y, zada ? [plysNos(k), CENA.zada, ['Ponese se ti na zádech.'], 1, j + ' na záda'] : [plysId(k), cena, ['Plyšák na postavení.'], 1, j + ' (plyšák)'], null, () => {
    if (zada) koupitNosici(p, plysNos(k), CENA.zada, j + ' na záda'); else if (kup(p, [plysId(k), cena, null, 1, j + ' (plyšák)'])) ulozHned(p.server, p)
    oknoPlysarka(p, null, zada)
  })
  otevri(p, Text.of('Plyšárna'), 6, g => {
    ram(g, 6)
    stale.forEach((q, i) => dej(g, i % 9, 1 + Math.floor(i / 9), q[0], q[1], CENA_PLYS))
    for (let x = 0; x < 9; x++) tlac(g, x, 3, vec('minecraft:pink_stained_glass_pane', 'Dnešní nabídka', 'light_purple', ['Zítra budou jiní.', 'Kdo ti uteče, ten se zase vrátí.']))
    dnes.forEach((q, i) => dej(g, i, 4, q[0], q[1], CENA_PLYS_DNES))
    tlac(g, 4, 0, vec('minecraft:pink_wool', 'Plyšáci', 'light_purple', ['Nahoře jsou stálí, dole dnešní.', 'Vyrobit se nedají, jen koupit.']))
    tlac(g, 4, 5, vec(zada ? 'bombovo:plys_m_krecek' : 'bombovo:nos_plys_m_krecek', zada ? 'Zpátky na plyšáky domů' : 'Chci ho nosit na zádech', 'aqua', zada ? ['Na postavení doma.'] : ['Ukážu ti stejné plyšáky,', 'které ti pojedou na zádech.', st('Cena: ' + grosu(CENA.zada), 'yellow')]), () => oknoPlysarka(p, null, !zada))
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}

// ---------- TRŽIŠTĚ HRÁČŮ ----------
// Nabídky jsou v uložených datech serveru přímo jako předměty (bombovo_trh), ne v textu D: ten má omezenou délku.
const TRH_MAX = 12, TRH_STRANA = 36
const Stack = Java.loadClass('net.minecraft.world.item.ItemStack')
const trh = server => { let t = server.persistentData; if (!t.contains('bombovo_trh')) t.put('bombovo_trh', NBT.compoundTag()); return t.getCompound('bombovo_trh') }
const trhKlice = server => { let v = []; trh(server).getAllKeys().forEach(k => { v.push(String(k)) }); return v.sort((a, b) => Number(b.slice(1)) - Number(a.slice(1))) }
const trhVec = (server, o) => { try { return Stack.parseOptional(server.registryAccess(), o.getCompound('i')) } catch (e) { return Stack.EMPTY } }
const puvodniLore = i => { let v = []; try { let l = i.get('minecraft:lore'); if (l) l.lines().forEach(x => { v.push(x) }) } catch (e) {} return v }
const ukazka = (i, radky) => { let k = i.copy(); return k.withLore(puvodniLore(i).concat(radky)) }
const volneMisto = p => p.inventory.getFreeSlot() >= 0
const oknoTrh = (p, e, strana) => {
  let server = p.server, ja = String(p.uuid), T = trh(server), v = trhKlice(server), stran = Math.max(1, Math.ceil(v.length / TRH_STRANA))
  strana = Math.max(0, Math.min(stran - 1, Number(strana) || 0))
  let mych = v.filter(k => T.getCompound(k).getString('u') === ja).length
  otevri(p, Text.of('Tržiště hráčů'), 6, g => {
    ram(g, 6)
    v.slice(strana * TRH_STRANA, strana * TRH_STRANA + TRH_STRANA).forEach((k, i) => {
      let o = T.getCompound(k), z = trhVec(server, o), cena = o.getInt('c'), moje = o.getString('u') === ja
      let radky = [st('Prodává: ' + o.getString('j'), 'gray'), st('Cena: ' + grosu(cena) + (z.count > 1 ? ' za ' + z.count + ' kusů' : ''), 'yellow'), st(moje ? 'Tvoje nabídka. Klikni a vezmeš si ji zpátky' : 'Klikni a kup', moje ? 'aqua' : 'green')]
      tlac(g, i % 9, 1 + Math.floor(i / 9), z.isEmpty() ? vec('minecraft:barrier', 'Neznámá věc', 'red', radky) : ukazka(z, radky), () => {
        if (z.isEmpty()) { p.tell(Text.yellow('Tahle věc ve hře chybí, nejde vydat.')); return }
        if (moje) { trhZpet(p, k); oknoTrh(p, null, strana) } else trhPotvrd(p, k, strana)
      })
    })
    tlac(g, 4, 0, vec('minecraft:book', v.length ? 'Nabídek: ' + v.length : 'Zatím tu nic není', 'gold', ['Tady si prodáváte věci mezi sebou.', 'Peníze dostaneš, i když zrovna', 'nejsi připojený/á.']))
    let d = p.getMainHandItem()
    tlac(g, 4, 5, vec('minecraft:lime_dye', 'Prodat věc, kterou držím', 'green', [d.isEmpty() ? st('Vezmi věc do ruky a otevři okno znovu.', 'white') : st('V ruce: ' + d.count + '× ', 'white').append(d.hoverName), 'Cenu si určíš sám/sama.', 'Tvoje nabídky: ' + mych + ' z ' + TRH_MAX]), () => trhProdej(p, strana))
    if (strana > 0) tlac(g, 2, 5, vec('minecraft:arrow', 'Předchozí', 'gray'), () => oknoTrh(p, null, strana - 1))
    if (strana < stran - 1) tlac(g, 6, 5, vec('minecraft:arrow', 'Další', 'gray'), () => oknoTrh(p, null, strana + 1))
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}
const trhPotvrd = (p, k, strana) => {
  let T = trh(p.server); if (!T.contains(k)) { p.tell(Text.yellow('Tohle už je pryč.')); oknoTrh(p, null, strana); return }
  let o = T.getCompound(k), z = trhVec(p.server, o), cena = o.getInt('c')
  potvrd(p, 'Koupit?', ukazka(z, [st('Prodává: ' + o.getString('j'), 'gray')]), cena, ['Prodává: ' + o.getString('j')], () => { trhKup(p, k, cena); oknoTrh(p, null, strana) }, () => oknoTrh(p, null, strana))
}
// Zpráva pro nepřipojeného: text, nebo [text, klíč jména věci, text], aby si název věci přeložila hra příjemce.
const zpravaText = x => typeof x === 'string' ? zlata(x) : zlata(x[0]).append(Text.translate(x[1])).append(x[2])
const trhKup = (p, k, cena) => {
  let server = p.server, T = trh(server)
  if (!T.contains(k)) { p.tell(Text.yellow('Tohle už je pryč.')); return }
  let o = T.getCompound(k), z = trhVec(server, o)
  if (z.isEmpty() || o.getInt('c') !== cena) return
  if (!volneMisto(p)) { p.tell(Text.yellow('Nemáš volné místo v inventáři.')); return }
  if (!zaplatil(p, cena)) return
  T.remove(k)
  let jm = () => st(z.count + '× ', 'white').append(z.hoverName), klic = z.get('minecraft:custom_name') ? z.hoverName.getString() : String(z.descriptionId), cast = ['🛒 ' + p.username + ' koupil/a tvoje ' + z.count + '× ', klic, ' za ' + grosu(cena) + '.'], u = o.getString('u'), h = D.hraci[u], q = hrac(server, u)
  p.give(z); p.tell(Text.green('Koupeno: ').append(jm())); zvuk(p, 'minecraft:entity.villager.yes')
  if (h) {
    if (zaplat(h, q, cena)) { q.tell(zpravaText(cast)); zvuk(q, 'minecraft:entity.experience_orb.pickup') }
    else { h.zpravy = (h.zpravy || []).slice(-19); h.zpravy.push(cast) }
  }
  ulozHned(server)
}
const trhZpet = (p, k) => {
  let T = trh(p.server); if (!T.contains(k)) return
  let o = T.getCompound(k), z = trhVec(p.server, o); if (z.isEmpty() || o.getString('u') !== String(p.uuid)) return
  if (!volneMisto(p)) { p.tell(Text.yellow('Nemáš volné místo v inventáři.')); return }
  T.remove(k); p.give(z); p.tell(Text.gray('Vzal/a sis zpátky: ' + z.count + '× ').append(z.hoverName)); ulozHned(p.server, p)
}
const trhProdej = (p, strana) => {
  let d = p.getMainHandItem(), ja = String(p.uuid), T = trh(p.server), id = String(d.id)
  if (d.isEmpty()) { p.tell(Text.yellow('Nejdřív vezmi do ruky věc, kterou chceš prodat.')); return }
  if (jeNase(d) || id === 'bombovo:gros' || id === 'bombovo:dukat') { p.tell(Text.yellow('Tohle prodat nejde.')); return }
  if (trhKlice(p.server).filter(k => T.getCompound(k).getString('u') === ja).length >= TRH_MAX) { p.tell(Text.yellow('Víc než ' + TRH_MAX + ' nabídek naráz mít nejde.')); return }
  oknoCena(p, d.copy(), 10, strana)
}
const oknoCena = (p, z, cena, strana) => otevri(p, Text.of('Za kolik?'), 3, g => {
  ram(g, 3)
  ;[[-50, 'red'], [-10, 'red'], [-1, 'red']].concat([[1, 'lime'], [10, 'lime'], [50, 'lime']]).forEach((q, i) => tlac(g, i < 3 ? 1 + i : 2 + i, 1, vec('minecraft:' + q[1] + '_stained_glass_pane', (q[0] > 0 ? '+' : '−') + grosu(Math.abs(q[0])), q[0] > 0 ? 'green' : 'red'), () => oknoCena(p, z, Math.max(1, Math.min(999, cena === 1 && q[0] >= 10 ? q[0] : cena + q[0])), strana)))
  tlac(g, 4, 1, ukazka(z, [st('Cena: ' + grosu(cena) + (z.count > 1 ? ' za všech ' + z.count + ' kusů' : ''), 'yellow')]))
  tlac(g, 3, 2, vec('minecraft:lime_dye', 'Vystavit za ' + grosu(cena), 'green', ['Kdykoliv si to můžeš vzít zpátky.']), () => {
    let d = p.getMainHandItem(), T = trh(p.server)
    if (!p.isAlive() || !Stack.matches(d, z)) { p.tell(Text.yellow('Tu věc už nemáš v ruce, zkus to znovu.')); oknoTrh(p, null, strana); return }
    let t; try { t = z.save(p.server.registryAccess()) } catch (e) { p.tell(Text.yellow('Tohle prodat nejde.')); return }
    if (String(t).length > 60000) { p.tell(Text.yellow('Tahle věc je na tržiště moc plná. Nejdřív ji vysyp.')); return }
    let n = (nacti(p.server).trhN || 0) + 1, o = NBT.compoundTag(); D.trhN = n
    o.put('i', t); o.putInt('c', cena); o.putString('u', String(p.uuid)); o.putString('j', String(p.username)); T.put('n' + n, o)
    d.setCount(0); p.sendInventoryUpdate(); zapisHrace(p); ulozHned(p.server, p); zvuk(p, 'minecraft:entity.villager.yes')
    p.server.tell(Text.gray('🛒 ' + p.username + ' prodává na tržišti ').append(st(z.count + '× ', 'white')).append(z.getDisplayName()).append(Text.gray(' za ' + grosu(cena) + '.')))
    oknoTrh(p, null, 0)
  })
  tlac(g, 5, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoTrh(p, null, strana)); zavri(g, 8, 2, p)
})

// ---------- VELKÉ STAVBY ----------
// Společně se nosí materiál a budova ve městě roste po dvaceti krocích (funkce velke_<k>_1 až 20). D.vel = { i: kolikátá, d: dodáno, st: postavené kroky (-1 = ani základy), p: podíly }.
const VELKE = [
  { k: 'vez', jm: 'Hodinová věž', kde: [-43, 1, 106, 180], ik: 'minecraft:clock', popis: ['Skoro 60 bloků vysoká, s opravdovými', 'ručičkami a ochozem nahoře.'], dar: ['Denní zakázka pak dává každému', 'o groš víc.'], plys: ['m_vez', 'Medvěd hodinář'],
    mat: { 'minecraft:stone_bricks': 6144, 'minecraft:polished_andesite': 2048, 'minecraft:deepslate_bricks': 2048, 'minecraft:spruce_log': 2048, 'minecraft:dark_oak_log': 1024, 'minecraft:copper_ingot': 2048, 'minecraft:iron_ingot': 1536, 'minecraft:gold_ingot': 768, 'minecraft:glass': 1024, 'minecraft:quartz': 1024, 'minecraft:redstone': 1024, 'create:andesite_alloy': 768, 'create:cogwheel': 256, 'minecraft:clock': 32 } },
  { k: 'hvezdarna', jm: 'Hvězdárna', kde: [-62, 1, 99, 90], ik: 'minecraft:spyglass', popis: ['Kulatá budova s měděnou kopulí', 'a obřím dalekohledem.'], dar: ['Hvězdář ti řekne, co bude zítra,', 'a jednou denně posune hvězdy:', 'změní dnešní pravidlo i bosse arény.'], plys: ['m_hvezd', 'Medvěd hvězdář'],
    mat: { 'minecraft:white_concrete': 4096, 'minecraft:smooth_stone': 4096, 'minecraft:copper_ingot': 6144, 'minecraft:glass': 3072, 'minecraft:dark_oak_log': 2048, 'minecraft:lapis_lazuli': 2048, 'minecraft:quartz': 3072, 'minecraft:amethyst_shard': 1024, 'minecraft:glowstone_dust': 2048, 'minecraft:book': 512, 'minecraft:gold_ingot': 1024, 'minecraft:obsidian': 512, 'minecraft:ender_pearl': 256, 'minecraft:diamond': 128 } },
  { k: 'lod', jm: 'Vzducholoď', kde: [-62, 1, 126, 90], ik: 'minecraft:red_wool', popis: ['Kotví 30 bloků nad zemí', 'a uvidíš ji z celého města.'], dar: ['Z paluby tě kapitánka odveze', 'domů k posteli, nebo ti půjčí padák.'], plys: ['m_lod', 'Medvěd vzduchoplavec'],
    mat: { 'minecraft:white_wool': 6144, 'minecraft:red_dye': 3072, 'minecraft:string': 6144, 'minecraft:leather': 2048, 'minecraft:spruce_log': 6144, 'minecraft:iron_ingot': 6144, 'minecraft:copper_ingot': 4096, 'create:brass_ingot': 2048, 'create:propeller': 64, 'minecraft:coal': 4096, 'minecraft:gunpowder': 1024, 'minecraft:paper': 2048, 'minecraft:honeycomb': 512, 'minecraft:phantom_membrane': 64 } }
]
const hromad = n => n + (n === 1 ? ' hromádka' : n < 5 ? ' hromádky' : ' hromádek')
const VEL_KROKU = 20, VEL_GROSU = 150
const VEL_VERZE = /*V4*/153772418/*KONEC*/
const VEL_KDE = /*VK*/{"vez": [-50, 89, -36, 103], "hvezdarna": [-86, 89, -63, 109], "lod": [-96, 118, -50, 134], "draha": [-82, -69, -63, -38], "kolo": [58, 123, 85, 132], "strom": [-91, 56, -63, 84], "obr": [-44, 17, -34, 27], "drak": [78, 21, 92, 62], "akvarium": [23, -85, 42, -70], "ostrov": [45, 35, 75, 65]}/*KONEC*/
const VEL_KANCL = [-57, 1, 99]
const velka = d => { if (!d.vel) d.vel = { i: 0, d: {}, st: -1, p: {} }; return VELKE[d.vel.i] || null }
const maVelkou = k => { let d = D; if (!d || !d.vel) return false; for (let i = 0; i < d.vel.i; i++) if (VELKE[i] && VELKE[i].k === k) return true; return false }
const velPodil = d => { let v = velka(d); if (!v) return 1; let n = 0, s = 0; for (let id in v.mat) { n++; s += Math.min(1, (d.vel.d[id] || 0) / v.mat[id]) } return s / n }
const velHotovo = d => { let v = velka(d); if (!v) return false; for (let id in v.mat) if ((d.vel.d[id] || 0) < v.mat[id]) return false; return true }
const velCil = d => velHotovo(d) ? VEL_KROKU : Math.min(VEL_KROKU - 1, Math.floor(velPodil(d) * VEL_KROKU + 0.0001))
const procent = d => Math.min(velHotovo(d) ? 100 : 99, Math.floor(velPodil(d) * 100 + 0.0001))
// Obsah batohů (Sophisticated Backpacks) a shulkerů v inventáři; jiné věci se neotvírají.
let SchopnostVeci = null
const obsah = s => {
  let id = String(s.id); if (id.indexOf('shulker_box') < 0 && id.indexOf('backpack') < 0) return null
  try { if (!SchopnostVeci) SchopnostVeci = Java.loadClass('net.neoforged.neoforge.capabilities.Capabilities$ItemHandler').ITEM; return s.getCapability(SchopnostVeci) || null } catch (e) { console.error('bombovo_mesto: batoh: ' + e); return null }
}
const velSpocti = p => {   // kolik čeho hráč nese, i v batozích
  let v = {}, pr = s => { if (!s.isEmpty()) { let id = String(s.id); v[id] = (v[id] || 0) + s.count } }
  for (let i = 0; i < 36; i++) { let s = p.inventory.getStackInSlot(i); if (s.isEmpty()) continue; pr(s); let o = obsah(s); if (o) for (let j = 0; j < o.getSlots(); j++) pr(o.getStackInSlot(j)) }
  return v
}
const velVezmi = (p, id, kolik) => {
  let vzato = 0
  for (let i = 0; i < 36 && vzato < kolik; i++) {
    let s = p.inventory.getStackInSlot(i); if (s.isEmpty()) continue
    if (String(s.id) === id) { let n = Math.min(s.count, kolik - vzato); s.shrink(n); vzato += n; continue }
    let o = obsah(s); if (!o) continue
    for (let j = 0; j < o.getSlots() && vzato < kolik; j++) {
      for (let k = 0; k < 4096 && vzato < kolik; k++) {   // po hromádkách, dokud něco vychází
        let q = o.getStackInSlot(j); if (q.isEmpty() || String(q.id) !== id) break
        let ven = o.extractItem(j, Math.min(64, kolik - vzato), false); if (ven.isEmpty()) break
        vzato += ven.count
      }
    }
  }
  return vzato
}
const velPredej = (p, jen) => {
  let d = nacti(p.server), v = velka(d); if (!v || !p.isAlive()) return
  let u = String(p.uuid), pred = procent(d), dal = [], druhu = Object.keys(v.mat).length; zapisHrace(p)
  for (let id in v.mat) {
    if (jen && id !== jen) continue
    let chybi = v.mat[id] - (d.vel.d[id] || 0); if (chybi <= 0) continue
    let n = velVezmi(p, id, chybi); if (!n) continue
    d.vel.d[id] = (d.vel.d[id] || 0) + n; d.vel.p[u] = (d.vel.p[u] || 0) + n / v.mat[id] / druhu; dal.push([id, n])
  }
  if (!dal.length) { p.tell(Text.yellow(jen ? 'Tohle u sebe nemáš, nebo už toho je dost.' : 'Nemáš u sebe nic, co stavba potřebuje.')); return }
  p.sendInventoryUpdate(); ulozHned(p.server, p); zvuk(p, 'minecraft:block.stone.place')
  let t = Text.gray('Předáno: '); dal.forEach((x, i) => { t.append(Text.of((i ? ', ' : '') + x[1] + '× ').yellow()).append(nazev(x[0])) }); p.tell(t)
  let po = procent(d); if (Math.floor(po / 10) > Math.floor(pred / 10) && po < 100) p.server.tell(zlata('🏗 ' + v.jm + ' je hotová z ' + po + ' %! ').append(Text.gray('Naposledy přispěl/a ' + p.username + '.')))
  velTabule(p.server)
}
const velTabule = server => {
  if (!D || !D.mesto) return
  let v = velka(D), t = v ? ['', { text: v.jm.toUpperCase() + '\n', color: 'gold', bold: true }, { text: procent(D) + ' %', color: 'green' }, { text: '\nMateriál předáš mistrovi', color: 'gray' }] : ['', { text: 'VŠECHNO STOJÍ!\n', color: 'gold', bold: true }, { text: 'Díky všem stavitelům', color: 'gray' }]
  server.runCommandSilent('execute as @e[type=text_display,tag=bb_tab_velka] run data merge entity @s {text:' + js(t) + '}')
}
const jmenaPodilu = d => Object.keys(d.vel.p).filter(u => d.hraci[u]).sort((a, b) => d.vel.p[b] - d.vel.p[a]).map(u => [d.hraci[u].jmeno, d.vel.p[u]])
const oknoStavitel = p => {
  let d = nacti(p.server), v = velka(d)
  otevri(p, Text.of('Velké stavby'), 6, g => {
    ram(g, 6)
    let od = Math.max(0, Math.min(VELKE.length - 7, d.vel.i - 3))   // vejde se jich sedm: tři poslední hotové, současná a co přijde
    VELKE.slice(od, od + 7).forEach((b, k) => { let i = od + k, on = i === d.vel.i, h = i < d.vel.i; tlac(g, 1 + k, 0, vec(b.ik, b.jm, h ? 'green' : on ? 'gold' : 'gray', b.popis.concat(b.dar.map(x => st(x, 'aqua')), [st(h ? 'Hotovo!' : on ? 'Právě se staví: ' + procent(d) + ' %' : 'Přijde na řadu potom', h ? 'green' : on ? 'yellow' : 'dark_gray')]))) })
    if (!v) { tlac(g, 4, 2, vec('minecraft:golden_helmet', 'Všechno stojí!', 'gold', ['Víc staveb zatím v plánu nemám.', 'Díky, bez vás by to nešlo.'])); zavri(g, 8, 5, p); return }
    let nese = velSpocti(p)
    Object.keys(v.mat).forEach((id, i) => {
      let m = d.vel.d[id] || 0, c = v.mat[id], hot = m >= c, mas = nese[id] || 0
      tlac(g, 1 + i % 7, 1 + Math.floor(i / 7), vec(hot ? 'minecraft:lime_dye' : id, Text.of(nazev(id)).color(hot ? 'green' : 'white').italic(false), null, [st('Dodáno ' + m + ' z ' + c, hot ? 'green' : 'yellow')].concat(hot ? [] : [st('Chybí ' + (c - m) + ' (' + hromad(Math.ceil((c - m) / 64)) + ')', 'gray'), st('Neseš: ' + mas, mas ? 'white' : 'dark_gray')], mas && !hot ? [st('Klikni a předáš je', 'green')] : [])), hot || !mas ? null : () => { velPredej(p, id); oknoStavitel(p) })
    })
    for (let x = 0; x < 9; x++) { let on = x < Math.round(velPodil(d) * 9); tlac(g, x, 3, vec('minecraft:' + (on ? 'lime' : 'gray') + '_stained_glass_pane', v.jm + ': ' + procent(d) + ' %', on ? 'green' : 'gray')) }
    let pod = jmenaPodilu(d).slice(0, 8).map((x, i) => st((i + 1) + '. ' + x[0] + ': ' + (x[1] * 100).toFixed(1) + ' %', i ? 'gray' : 'gold'))
    tlac(g, 2, 4, vec('minecraft:player_head', 'Kdo stavěl', 'gold', pod.length ? pod : ['Zatím nikdo. Buď první!']))
    tlac(g, 4, 4, vec('minecraft:chest', 'Předat všechno, co se hodí', 'green', ['Vezmu si to i z batohů a shulkerů,', 'které máš v inventáři.', 'Nikdy nevezmu nic navíc.']), () => { velPredej(p); oknoStavitel(p) })
    tlac(g, 6, 4, vec('bombovo:plys_' + v.plys[0], 'Odměna za stavbu', 'light_purple', ['Kdo přispěl, dostane tohohle medvěda.', 'K tomu si rozdělíte ' + VEL_GROSU + ' grošů', 'podle toho, kdo kolik přinesl.']))
    zavri(g, 8, 5, p)
  })
}
const velDrz = (server, k, co) => { let q = VEL_KDE[k], m = D.mesto; if (q) for (let x = (m[0] + q[0]) >> 4; x <= (m[0] + q[2]) >> 4; x++) for (let z = (m[2] + q[1]) >> 4; z <= (m[2] + q[3]) >> 4; z++) vOW(server, 'forceload ' + co + ' ' + x * 16 + ' ' + z * 16) }
const velFce = (server, f) => vOW(server, 'execute positioned ' + (D.mesto[0] + 0.5) + ' ' + D.mesto[1] + ' ' + (D.mesto[2] + 0.5) + ' run function bombovo:' + f)
// Pomocné postavy, ručičky a popisky u hotových staveb. Volá se, když jsou chunky i s entitami načtené.
const velPostavy = (server, k) => { server.runCommandSilent('kill @e[tag=bb_vel_' + k + ']'); velFce(server, 'velke_' + k + '_postavy') }
let STAVIM3 = 0
// Staví po jednom kroku, dokud stavba nedožene předaný materiál. Co se nestihlo (restart), dostaví se samo.
const velTik = server => {
  let d = D; if (!d.mesto || d.stavi || STAVIM2 || ted() < STAVIM3 || d.postavy2 !== POSTAVY2_VERZE || S || A && A.stav !== 'cekani' || Object.keys(IN_HRA).length || poutBezi()) return   // během her se nestaví
  if (d.velV !== VEL_VERZE) { velObnov(server); return }
  let v = velka(d); if (v && d.vel.st >= VEL_KROKU) { STAVIM3 = ted() + 20000; velDrz(server, v.k, 'add'); server.scheduleInTicks(60, () => { if (zivy() && velka(D) === v && D.vel.st >= VEL_KROKU) velDokonci(server, v) }); return }   // server spadl těsně před oslavou
  if (!v || d.vel.st >= velCil(d)) return
  let krok = d.vel.st + 1; STAVIM3 = ted() + 15000; velDrz(server, v.k, 'add')
  server.scheduleInTicks(krok === VEL_KROKU ? 160 : 40, () => {
    if (!zivy() || velka(D) !== v || D.vel.st !== krok - 1) return
    velFce(server, 'velke_' + v.k + '_' + krok); D.vel.st = krok
    server.players.forEach(p => { if (jeOW(p.level) && p.isInWall() && vMeste(p.x, p.y, p.z)) presun(p, v.kde[0], v.kde[1], v.kde[2], v.kde[3]) })   // koho by stavba zazdila, toho postaví před ni
    let q = VEL_KDE[v.k], sx = (q[0] + q[2]) / 2, sz = (q[1] + q[3]) / 2, m = D.mesto
    if (krok) { vOW(server, 'particle minecraft:cloud ' + (m[0] + sx) + ' ' + (m[1] + 3 + krok * 2) + ' ' + (m[2] + sz) + ' 5 2 5 0.02 120 force'); vOW(server, 'playsound minecraft:block.anvil.use master @a ' + (m[0] + sx) + ' ' + (m[1] + 5) + ' ' + (m[2] + sz) + ' 2 0.8') }
    if (krok === VEL_KROKU) velDokonci(server, v)
    uloz(server)   // blok i data se zapisují při stejném ukládání; kdyby server spadl mezi tím, krok se prostě postaví znovu
    STAVIM3 = ted() + (krok === VEL_KROKU ? 12000 : 2500); server.scheduleInTicks(krok === VEL_KROKU ? 200 : 20, () => velDrz(server, v.k, 'remove'))
  })
}
// Pro jistotu se celá stavba postaví ještě jednou, po jednom kroku za tik; oslava je až po ní.
const velRada = (server, fce, pak) => { fce.forEach((f, i) => server.scheduleInTicks(1 + i * 2, () => { if (zivy()) velFce(server, f) })); server.scheduleInTicks(4 + fce.length * 2, () => { if (zivy()) pak() }) }
const velDokonci = (server, v) => { let f = []; for (let i = 0; i <= VEL_KROKU; i++) f.push('velke_' + v.k + '_' + i); velRada(server, f, () => { if (velka(D) === v && D.vel.st >= VEL_KROKU) velOslava(server, v) }) }
const velOslava = (server, v) => {
  let p = D.vel.p, soucet = 0; for (let u in p) soucet += p[u]
  let jm = jmenaPodilu(D).map(x => x[0]).join(', ')
  D.vel.kdo = D.vel.kdo || {}; D.vel.kdo[v.k] = jm
  for (let u in p) {
    let h = D.hraci[u]; if (!h) continue
    let n = Math.max(5, Math.round(VEL_GROSU * p[u] / (soucet || 1))), q = hrac(server, u)
    if (!h.plys) h.plys = {}; h.plys[v.plys[0]] = 1
    dejVeci(h, q, 'bombovo:plys_' + v.plys[0], zlata('Za stavbu máš: ' + v.plys[1] + '!')); zaplat(h, q, n)
    if (q) q.tell(zlata('A k tomu ' + grosu(n) + '.')); else { h.zpravy = (h.zpravy || []).slice(-19); h.zpravy.push(v.jm + ': stavba je hotová! Dostáváš medvěda a ' + grosu(n) + '.') }
  }
  D.vel.i++; D.vel.d = {}; D.vel.p = {}; D.vel.st = -1
  velPostavy(server, v.k); velTabule(server); slavit(server)
  server.tell(zlata('🏗 ' + v.jm + ' stojí! ').append(Text.gray('Na stavbu nosili: ' + jm + '.')))
  server.runCommandSilent('title @a times 10 70 20'); server.runCommandSilent('title @a subtitle ' + JSON.stringify({ text: 'Díky všem, kdo nosili materiál', color: 'yellow' })); server.runCommandSilent('title @a title ' + JSON.stringify({ text: v.jm + ' stojí!', color: 'gold' }))
  let q = VEL_KDE[v.k]; for (let i = 0; i < 8; i++) vOW(server, 'summon minecraft:firework_rocket ' + (D.mesto[0] + q[0] - 2 + (q[2] - q[0] + 4) * (i % 4) / 3) + ' ' + (D.mesto[1] + 4) + ' ' + (D.mesto[2] + (i < 4 ? q[1] - 3 : q[3] + 3)) + ' {LifeTime:' + (24 + i * 3) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2b,explosions:[{shape:"' + (i % 2 ? 'star' : 'large_ball') + '",colors:[I;16755200,16777215],has_trail:1b}]}}}}')
  ulozHned(server)
}
// Po přestavbě města nebo změně plánů se znovu postaví všechno, co už stálo.
const velObnov = server => {
  velka(D); STAVIM3 = ted() + 30000
  let co = VELKE.filter((b, i) => i < D.vel.i || i === D.vel.i && D.vel.st >= 0); co.forEach(b => velDrz(server, b.k, 'add'))
  server.scheduleInTicks(160, () => {
    if (!zivy()) return
    let f = []; VELKE.forEach((b, i) => { let n = i < D.vel.i ? VEL_KROKU : i === D.vel.i ? D.vel.st : -1; for (let j = 0; j <= n; j++) f.push('velke_' + b.k + '_' + j) })
    STAVIM3 = ted() + 30000 + f.length * 100
    velRada(server, f, () => {
      VELKE.forEach((b, i) => { if (i < D.vel.i) velPostavy(server, b.k) }); velTabule(server); D.velV = VEL_VERZE; uloz(server); STAVIM3 = ted() + 3000
      server.scheduleInTicks(20, () => co.forEach(b => velDrz(server, b.k, 'remove')))
    })
  })
}
// Hodiny na věži ukazují čas ve hře. Hýbou se jen když je někdo poblíž.
const rucka = (uhel, w, l, t) => { let r = v => Math.round(v * 10000) / 10000, c = Math.cos(uhel), s = Math.sin(uhel); return '{start_interpolation:0,interpolation_duration:40,transformation:{left_rotation:[0f,0f,' + r(-Math.sin(uhel / 2)) + 'f,' + r(Math.cos(uhel / 2)) + 'f],right_rotation:[0f,0f,0f,1f],translation:[' + r(-(c * w / 2 + s * t)) + 'f,' + r(-(-s * w / 2 + c * t)) + 'f,0f],scale:[' + w + 'f,' + l + 'f,0.08f]}}' }
let ODBILO = -1
const hodinyTik = server => {
  if (!maVelkou('vez')) return
  let x = D.mesto[0] - 43, z = D.mesto[2] + 96, blizko_ = false
  server.players.forEach(p => { if (jeOW(p.level) && Math.abs(p.x - x) < 140 && Math.abs(p.z - z) < 140) blizko_ = true })
  if (!blizko_) { ODBILO = -1; return }
  let t = Number(svet(server).getDayTime()) % 24000
  server.runCommandSilent('execute as @e[type=minecraft:block_display,tag=bb_ruc_h] run data merge entity @s ' + rucka((t + 6000) % 12000 / 12000 * 2 * Math.PI, 0.6, 2.9, 0.5))
  server.runCommandSilent('execute as @e[type=minecraft:block_display,tag=bb_ruc_m] run data merge entity @s ' + rucka(t % 1000 / 1000 * 2 * Math.PI, 0.36, 4.3, 0.6))
  let pul = Math.floor(t / 12000); if (ODBILO >= 0 && pul !== ODBILO) for (let i = 0; i < 3; i++) server.scheduleInTicks(1 + i * 30, () => vOW(server, 'playsound minecraft:block.bell.use block @a ' + x + ' ' + (D.mesto[1] + 41) + ' ' + z + ' 4 0.7'))
  ODBILO = pul
}
const presun = (p, x, y, z, yaw) => { p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + vMistoBloku(x, y, z).split(' ').map((v, i) => i === 1 ? v : Number(v) + 0.5).join(' ') + ' ' + yaw + ' 0'); p.server.scheduleInTicks(2, () => zvuk(p, 'minecraft:entity.enderman.teleport')) }
const klikVez = p => { if (p.y > D.mesto[1] + 25) presun(p, -43, 2, 98, 0); else presun(p, -43, 38, 101, 0) }
const klikLod = p => presun(p, -70, 31, 126, -90)
const oknoHvezdar = p => {
  let d = nacti(p.server), t = cisloDne() + (d.posun || 0) + 1, pr = PRAVIDLA[t % PRAVIDLA.length], b = BOSS_DNE[t % BOSS_DNE.length], uz = d.hvezdDen === cisloDne()
  let zitra = [].concat(denniVyber(POTULNY.vzacne, 1, 11, 1), denniVyber(POTULNY.obrazy, 1, 23, 1), denniVyber(POTULNY.desky, 1, 37, 1), denniVyber(POTULNY.drobnosti, 2, 51, 1)), pl = plysDnes(1)
  otevri(p, Text.of('Hvězdárna'), 3, g => {
    ram(g, 3)
    tlac(g, 4, 0, vec('minecraft:spyglass', 'Co ukazují hvězdy na zítřek', 'aqua'))
    tlac(g, 0, 1, vec('minecraft:iron_sword', 'Zítra v aréně: ' + pr.jmeno, 'gold', pr.popis))
    tlac(g, 1, 1, vec(b.ik, 'Zítřejší boss: ' + b.jm, b.barva, b.popis))
    tlac(g, 3, 1, vec('minecraft:nether_star', 'Potulný obchodník přiveze', 'gold', zitra.map(z => st('• ', 'gray').append(z[4] ? Text.of(z[4]) : zboziItem(z).hoverName))))
    tlac(g, 5, 1, vec('bombovo:plys_m_krecek', 'V plyšárně budou', 'light_purple', pl.map(x => '• ' + x[1])))
    tlac(g, 7, 1, vec(uz ? 'minecraft:gray_dye' : 'minecraft:amethyst_shard', uz ? 'Hvězdy už se dnes posunuly' : 'Posunout hvězdy', uz ? 'gray' : 'light_purple', uz ? ['Zítra to půjde zas.'] : ['Dnešní pravidlo a boss arény', 'se změní na ty zítřejší.', 'Jde to jednou denně pro všechny', 'a dnešní rekordy začnou znovu.', st('Klikni a posunu je', 'green')]), uz ? null : () => {
      if (D.hvezdDen === cisloDne()) { oknoHvezdar(p); return }
      if (A) { p.tell(Text.yellow('Teď se v aréně bojuje, počkej na konec zápasu.')); return }
      D.hvezdDen = cisloDne(); D.posun = (D.posun || 0) + 1; let n = denAreny(D); ulozHned(p.server); tabule(p.server); zvuk(p, 'minecraft:block.amethyst_block.chime')
      p.server.tell(Text.of('✨ ' + p.username + ' nechal/a posunout hvězdy. ').color('light_purple').append(Text.gray('Dnes v aréně platí: ' + n.jmeno + ', boss dne je ' + bossDne().jm + '.'))); oknoHvezdar(p)
    })
    zavri(g, 8, 2, p)
  })
}
const oknoKapitanka = p => otevri(p, Text.of('Vzducholoď'), 3, g => {
  ram(g, 3)
  tlac(g, 2, 1, vec('minecraft:red_bed', 'Odvézt domů', 'gold', ['Vysadím tě u tvojí postele.', st('Klikni a letíme', 'green')]), () => {
    p.closeMenu(); let ok = false
    try { let tr = p.findRespawnPositionAndUseSpawnBlock(true, Java.loadClass('net.minecraft.world.level.portal.DimensionTransition').DO_NOTHING); if (p.getRespawnPosition() && !tr.missingRespawnBlock()) { p.changeDimension(tr); ok = true } } catch (e) { console.error('bombovo_mesto: odvoz: ' + e) }
    if (ok) { p.tell(st('Jsme doma!', 'gold')); p.server.scheduleInTicks(2, () => zvuk(p, 'minecraft:entity.phantom.flap')) } else p.tell(Text.yellow('Nevím, kde bydlíš. Nejdřív se doma vyspi v posteli.'))
  })
  tlac(g, 4, 1, vec('minecraft:phantom_membrane', 'Půjčit padák', 'gold', ['Na půl minuty budeš padat pomalu.', 'Skočit musíš sám/sama!', st('Klikni a půjčím ti ho', 'green')]), () => { p.potionEffects.add('minecraft:slow_falling', 700, 0, false, true); p.closeMenu(); zvuk(p, 'minecraft:item.armor.equip_elytra'); p.tell(st('Padák máš na 35 sekund. Hop!', 'gold')) })
  tlac(g, 6, 1, vec('minecraft:ladder', 'Dolů na zem', 'gold', [st('Klikni a svezu tě dolů', 'green')]), () => { p.closeMenu(); presun(p, -66, 1, 126, -90) })
  zavri(g, 8, 2, p)
})

// ---------- HRY NA HŘIŠTI (krtci, podlaha, stavba z hlavy, zeď s dírou, parkour) ----------
// Bloky hřiště staví gen_hry.py, souřadnice tady s ním musí sedět. Relativní výška: 0 = hráč stojí na trávě.
const HRY_CEKANI = 6000, HRY_MAX = 4
const HRY_TR = /*HRY_TR*/[[[-46,1,163,"pink_wool"],[-47,2,165,"white_wool"],[-47,2,166,"white_wool"],[-46,2,165,"white_wool"],[-46,2,166,"white_wool"],[-48,3,168,"chipped:cubed_red_wool"],[-48,3,169,"chipped:cubed_red_wool"],[-47,3,168,"chipped:cubed_red_wool"],[-47,3,169,"chipped:cubed_red_wool"],[-48,4,166,"pearlescent_froglight"],[-46,5,168,"pink_wool"],[-45,5,168,"pink_wool"],[-45,5,171,"white_wool"],[-57,6,171,"chipped:cubed_red_wool"],[-57,6,172,"chipped:cubed_red_wool"],[-56,6,171,"chipped:cubed_red_wool"],[-56,6,172,"chipped:cubed_red_wool"],[-54,6,169,"pearlescent_froglight"],[-57,6,166,"pink_wool"],[-57,6,167,"pink_wool"],[-54,7,167,"white_wool"],[-55,8,164,"chipped:cubed_red_wool"],[-56,9,162,"pearlescent_froglight"],[-46,10,161,"pink_wool"],[-46,11,164,"white_wool"],[-46,11,165,"white_wool"],[-45,11,164,"white_wool"],[-45,11,165,"white_wool"],[-48,12,165,"chipped:cubed_red_wool"],[-48,13,168,"pearlescent_froglight"],[-48,13,169,"pearlescent_froglight"],[-45,14,168,"pink_wool"],[-45,14,169,"pink_wool"],[-47,15,172,"white_wool"],[-57,14,170,"chipped:cubed_red_wool"],[-57,14,171,"chipped:cubed_red_wool"],[-54,15,170,"pearlescent_froglight"],[-55,16,167,"pink_wool"],[-57,17,165,"white_wool"],[-54,18,166,"chipped:cubed_red_wool"],[-57,19,164,"pearlescent_froglight"],[-56,19,164,"pearlescent_froglight"],[-45,20,164,"pink_wool"],[-48,20,164,"white_wool"],[-45,21,166,"chipped:cubed_red_wool"],[-45,21,167,"chipped:cubed_red_wool"],[-48,22,168,"pearlescent_froglight"],[-46,23,169,"pink_wool"],[-45,23,169,"pink_wool"],[-48,24,170,"white_wool"],[-46,25,172,"chipped:cubed_red_wool"],[-45,25,172,"chipped:cubed_red_wool"]],[[-56,1,161,"moss_block"],[-55,2,163,"stripped_spruce_wood"],[-55,2,164,"stripped_spruce_wood"],[-54,2,163,"stripped_spruce_wood"],[-54,2,164,"stripped_spruce_wood"],[-57,3,167,"mossy_cobblestone"],[-57,3,168,"mossy_cobblestone"],[-56,3,167,"mossy_cobblestone"],[-56,3,168,"mossy_cobblestone"],[-54,3,167,"shroomlight"],[-54,3,168,"shroomlight"],[-57,4,169,"moss_block"],[-57,4,170,"moss_block"],[-54,5,171,"stripped_spruce_wood"],[-57,5,172,"mossy_cobblestone"],[-57,5,173,"mossy_cobblestone"],[-46,6,171,"shroomlight"],[-45,6,171,"shroomlight"],[-46,6,168,"moss_block"],[-45,6,168,"moss_block"],[-48,7,166,"stripped_spruce_wood"],[-48,7,167,"stripped_spruce_wood"],[-45,8,166,"mossy_cobblestone"],[-45,8,167,"mossy_cobblestone"],[-48,9,164,"shroomlight"],[-48,9,165,"shroomlight"],[-46,10,164,"moss_block"],[-45,10,164,"moss_block"],[-56,11,164,"stripped_spruce_wood"],[-57,11,166,"mossy_cobblestone"],[-55,12,166,"shroomlight"],[-54,12,166,"shroomlight"],[-57,13,168,"moss_block"],[-57,13,169,"moss_block"],[-54,14,170,"stripped_spruce_wood"],[-54,14,171,"stripped_spruce_wood"],[-57,15,171,"mossy_cobblestone"],[-46,16,171,"shroomlight"],[-46,16,172,"shroomlight"],[-45,16,171,"shroomlight"],[-45,16,172,"shroomlight"],[-46,16,168,"moss_block"],[-48,17,168,"stripped_spruce_wood"],[-45,17,167,"mossy_cobblestone"],[-48,18,165,"shroomlight"],[-48,18,166,"shroomlight"],[-46,19,162,"moss_block"],[-46,19,163,"moss_block"],[-45,19,162,"moss_block"],[-45,19,163,"moss_block"],[-57,20,161,"stripped_spruce_wood"],[-54,21,163,"mossy_cobblestone"],[-56,20,167,"shroomlight"],[-56,20,168,"shroomlight"],[-54,21,166,"moss_block"],[-54,22,168,"stripped_spruce_wood"],[-56,23,170,"mossy_cobblestone"],[-57,24,172,"shroomlight"],[-57,24,173,"shroomlight"],[-56,24,172,"shroomlight"],[-56,24,173,"shroomlight"]],[[-46,1,162,"waxed_copper_block"],[-46,1,163,"waxed_copper_block"],[-48,2,166,"waxed_cut_copper"],[-48,2,167,"waxed_cut_copper"],[-47,2,166,"waxed_cut_copper"],[-47,2,167,"waxed_cut_copper"],[-45,3,166,"waxed_weathered_cut_copper"],[-46,4,169,"ochre_froglight"],[-46,4,170,"ochre_froglight"],[-48,5,170,"waxed_copper_block"],[-48,5,171,"waxed_copper_block"],[-46,5,171,"waxed_cut_copper"],[-45,5,171,"waxed_cut_copper"],[-56,5,170,"waxed_weathered_cut_copper"],[-54,6,169,"ochre_froglight"],[-57,6,167,"waxed_copper_block"],[-54,7,167,"waxed_cut_copper"],[-54,7,168,"waxed_cut_copper"],[-57,7,165,"waxed_weathered_cut_copper"],[-57,7,166,"waxed_weathered_cut_copper"],[-54,8,165,"ochre_froglight"],[-54,8,166,"ochre_froglight"],[-56,9,163,"waxed_copper_block"],[-56,9,164,"waxed_copper_block"],[-46,10,161,"waxed_cut_copper"],[-46,10,162,"waxed_cut_copper"],[-45,10,161,"waxed_cut_copper"],[-45,10,162,"waxed_cut_copper"],[-45,11,164,"waxed_weathered_cut_copper"],[-47,12,167,"ochre_froglight"],[-45,13,169,"waxed_copper_block"],[-48,14,169,"waxed_cut_copper"],[-45,15,170,"waxed_weathered_cut_copper"],[-57,15,172,"ochre_froglight"],[-54,16,170,"waxed_copper_block"],[-54,17,167,"waxed_cut_copper"],[-57,18,168,"waxed_weathered_cut_copper"],[-57,18,169,"waxed_weathered_cut_copper"],[-56,18,168,"waxed_weathered_cut_copper"],[-56,18,169,"waxed_weathered_cut_copper"],[-56,19,165,"ochre_froglight"],[-54,19,163,"waxed_copper_block"],[-54,19,164,"waxed_copper_block"],[-57,20,164,"waxed_cut_copper"],[-46,20,163,"waxed_weathered_cut_copper"],[-45,20,163,"waxed_weathered_cut_copper"],[-46,21,166,"ochre_froglight"],[-46,21,167,"ochre_froglight"],[-48,22,164,"waxed_copper_block"],[-48,22,165,"waxed_copper_block"],[-47,23,167,"waxed_cut_copper"],[-47,23,168,"waxed_cut_copper"],[-45,24,168,"waxed_weathered_cut_copper"],[-48,25,170,"ochre_froglight"],[-45,25,171,"waxed_copper_block"]]]/*KONEC*/
let HRY_B = {}            // rozehrané hry: klíč -> { stav: 'cekani' | 'hra', do, hraci: { uuid: h } }
let HRY_FRONTA = []       // změny bloků čekající na položení, po troškách každý tik
let HRY_CISTO = false     // po restartu se hřiště jednou uklidí, až u něj někdo je
let HRY_NUCENA = -1       // trasa parkouru vynucená příkazem
const HRY = {}
// Obtížnosti. Každá má svůj žebříček (klíč hry + přípona), střední drží výsledky z doby, kdy byla jen jedna.
const HRY_OBT = [
  { k: '_l', jm: 'Lehká', mala: 'lehká', c: 'green', ik: 'minecraft:lime_dye' },
  { k: '', jm: 'Střední', mala: 'střední', c: 'yellow', ik: 'minecraft:yellow_dye' },
  { k: '_t', jm: 'Těžká', mala: 'těžká', c: 'red', ik: 'minecraft:orange_dye' }
]
const hryKlic = (k, o) => k + HRY_OBT[o].k
const HRY_VEN = { krtci: [-84, 1, 161, 0], hlava: [-87, 1, 147, 0], podlaha: [-81, 1, 163, 180], zed: [-64, 1, 163, 0], parkour: [-51, 1, 160, 0] }

// ----- společné -----
const hryR = p => { let m = D.mesto; return { x: p.x - m[0], y: p.y - m[1], z: p.z - m[2] } }
const hryNah = a => a[Math.floor(Math.random() * a.length)]
const hryMichej = a => { for (let i = a.length - 1; i > 0; i--) { let j = Math.floor(Math.random() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q } return a }
const hryDej = (cmd, vaha) => { HRY_FRONTA.push([cmd, vaha || 1]) }
const hryId = b => b.indexOf(':') < 0 ? 'minecraft:' + b : b   // bloky hřiště jsou i z modů
const hryBlok = (x, y, z, b) => hryDej('setblock ' + vMistoBloku(x, y, z) + ' ' + hryId(b), 1)
const hryStav = server => { let n = 0; while (HRY_FRONTA.length && (n === 0 || n + HRY_FRONTA[0][1] <= 63)) { let q = HRY_FRONTA.shift(); n += q[1]; vOW(server, q[0]) } }
const hryZvuk = (p, z, v) => p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:' + z + ' master @s ~ ~ ~ 0.7 ' + (v || 1))
const hryTitul = (p, a, barva, b, ticku) => {
  let s = p.server, j = p.username
  s.runCommandSilent('title ' + j + ' times 0 ' + (ticku || 30) + ' 6')
  s.runCommandSilent('title ' + j + ' subtitle ' + JSON.stringify({ text: b || '', color: 'white' }))
  s.runCommandSilent('title ' + j + ' title ' + JSON.stringify({ text: a || '', color: barva || 'gold', bold: true }))
}
const hryRekni = (h, t, barva, ms) => { h.zpr = st(t, barva); h.zprDo = ted() + (ms || 900) }   // zpráva na chvilku místo běžného řádku
const hryTp = (p, h, x, y, z, yaw, sklon) => {   // přesun na přesné místo; hlídač přesunů o něm nesmí nic vyvodit
  let m = D.mesto
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + (m[0] + x) + ' ' + (m[1] + y) + ' ' + (m[2] + z) + (yaw === undefined || yaw === null ? '' : ' ' + yaw + ' ' + (sklon || 0)))
  p.fallDistance = 0; if (h) { h.z = {}; h.klid = ted() + 700 }
}
const hryVen = (p, k) => { let v = HRY_VEN[k]; hryTp(p, null, v[0] + 0.5, v[1] - 1, v[2] + 0.5, v[3]) }
const hryUklidEnt = server => server.runCommandSilent('kill @e[tag=bb_docasne_hry]')
const hryEnt = (server, typ, x, y, z, nbt) => {
  let m = D.mesto, e = svet(server).createEntity('minecraft:' + typ)
  e.mergeNbt('{Tags:["bb_docasne_hry"' + (typ === 'interaction' ? ',"bb_uder"' : '') + '],' + nbt + '}')
  e.setPosition(m[0] + x, m[1] + y, m[2] + z); e.spawn(); return e
}
const hryPryc = e => { try { if (e) e.discard() } catch (x) {} }
const hryF = v => (Math.round(v * 1000) / 1000) + 'f'
const hryTr = (t, s, rot) => 'transformation:{left_rotation:' + (rot || '[0f,0f,0f,1f]') + ',right_rotation:[0f,0f,0f,1f],translation:[' + t.map(hryF).join(',') + '],scale:[' + s.map(hryF).join(',') + ']}'
const hryPosun = (e, ticku, tr) => { e.mergeNbt('{start_interpolation:0,interpolation_duration:' + ticku + ',' + tr + '}') }
const hrySek = ms => (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',')
const hryB = n => n === 1 ? '1 bod' : n > 1 && n < 5 ? n + ' body' : n + ' bodů'
const hryV = (r, q) => r.x >= q[0] && r.x < q[2] && r.z >= q[1] && r.z < q[3] && r.y > q[4] && r.y < q[5]
const HRY_OKOLI = [-103, 126, -38, 190, -6, 45]
const hryPridej = (h, n) => { h.body = Math.max(0, h.body + n) }
const hrySerie = (h, po, bonus) => { h.serie++; if (h.serie % po) return 0; h.body += bonus; return bonus }

const hryPrihlas = (p, k, hned, o) => {
  if (HRY_OBT[o] === undefined) o = 1
  let d = nacti(p.server), u = String(p.uuid), H = HRY[k], B = HRY_B[k]
  p.closeMenu()
  if (!d.mesto || !jeOW(p.level) || !p.isAlive() || !hryV(hryR(p), HRY_OKOLI)) { pokyn(p, Text.yellow('Přijď nejdřív na hřiště.')); return false }
  if (H.volna && B && B.hraci[u]) { B.hraci[u].obt = o; H.znovu(p, B.hraci[u]); return false }
  if (B && B.stav === 'cekani' && B.hraci[u] && B.obt !== o && Object.keys(B.hraci).length === 1) { B.obt = o; B.do = Math.max(B.do, ted() + 3000); pokyn(p, Text.yellow('Změněno, obtížnost: ' + HRY_OBT[o].mala + '.')); return false }
  if (B && B.hraci[u] && !B.hraci[u].hotovo) { pokyn(p, Text.gray('Už jsi přihlášený/á.')); return false }
  if (B && !H.volna && B.stav !== 'cekani') { pokyn(p, Text.gray('Zrovna se hraje, za chvilku bude volno.')); return false }
  if (B && !H.volna && B.obt !== o) { pokyn(p, Text.yellow('Teď se přihlašuje ' + HRY_OBT[B.obt].mala + ' obtížnost. Přidej se k ní, nebo chvilku počkej.')); return false }
  if (B && !H.volna && Object.keys(B.hraci).length >= HRY_MAX) { pokyn(p, Text.gray('Už jste tu čtyři, počkej na další kolo.')); return false }
  let duvod = strazStart(p); if (duvod) { pokyn(p, Text.yellow(String(duvod))); return false }
  zaberHrace(p, k)
  if (!B) {
    B = HRY_B[k] = { stav: H.volna ? 'hra' : 'cekani', do: ted() + (hned ? 0 : HRY_CEKANI), od: ted(), hraci: {}, lidi: [], delka: H.ms || 0, obt: o }
    if (!HRY_CISTO) hryVycisti(p.server)
    if (!H.volna && !hned) p.server.tell(zlata(H.znak + ' ' + p.username + ' jde hrát: ' + H.jm + ', ' + HRY_OBT[o].mala + ' obtížnost. ').append(Text.gray('Kdo je na hřišti, může se do pár vteřin přidat.')))
  }
  let h = B.hraci[u] = { jm: String(p.username), body: 0, serie: 0, z: {}, klid: 0, obt: o }
  if (H.volna) H.vstup(p, h); else hryZvuk(p, 'block.note_block.pling')
  return true
}
// Odchod ze hry bez výsledku.
const hryVyrad = (server, k, u, p, proc) => {
  let B = HRY_B[k]; if (!B || !B.hraci[u]) return
  let hot = B.hraci[u].hotovo; delete B.hraci[u]; if (hot) return
  pustHrace(u)
  if (p && proc) { p.server.runCommandSilent('title ' + p.username + ' clear'); pokyn(p, proc) }
}
const hryVysledek = (p, h, k, B) => {   // zapíše výsledek jednoho hráče a pustí ho
  let H = HRY[k]; h.hotovo = true; pustHrace(h.u)
  let o = H.volna ? h.obt : B.obt; hraVysledek(p, hryKlic(k, o), h.body, { jm: H.jm + ' (' + HRY_OBT[o].mala + ')', mensi: !!H.mensi, jed: H.jed })
}
const hryKonec = (server, k) => {
  let B = HRY_B[k], H = HRY[k]; if (!B) return
  delete HRY_B[k]; try { if (H.uklid) H.uklid(server, B) } catch (e) { console.error('bombovo_mesto: úklid ' + k + ': ' + e) }
  let por = Object.keys(B.hraci).map(u => B.hraci[u]).sort((a, b) => b.body - a.body)
  B.lidi.forEach(q => { if (!q.h.hotovo) { try { hryVysledek(q.p, q.h, k, B) } catch (e) { console.error('bombovo_mesto: výsledek ' + k + ': ' + e) } pustHrace(q.u); if (H.nahore) hryVen(q.p, k) } })
  if (!por.length) return
  let radek = por.map((x, i) => (i + 1) + '. ' + x.jm + ' ' + x.body).join('   ')
  por.forEach(h => {
    let p = hrac(server, h.u); if (!p || IN_HRA[h.u] || !hryV(hryR(p), HRY_OKOLI)) return
    let i = por.filter(x => !!(x.body > h.body)).length
    hryTitul(p, hryB(h.body), i === 0 && h.body ? 'gold' : 'aqua', por.length > 1 ? (i + 1) + '. místo z ' + por.length : 'Konec hry', 60)
    hryZvuk(p, 'entity.player.levelup', i === 0 ? 1.2 : 0.9)
    if (por.length > 1) p.tell(Text.gray(H.jm + ', ' + HRY_OBT[B.obt].mala + ':   ' + radek))
  })
}
const hryKrok = (server, k) => {
  let B = HRY_B[k], H = HRY[k], t = ted(), lidi = []
  server.players.forEach(p => {
    let u = String(p.uuid), h = B.hraci[u]; if (!h || h.hotovo) return
    h.u = u
    if (!p.isAlive() || !jeOW(p.level) || !hryV(hryR(p), B.stav === 'hra' ? H.zona : HRY_OKOLI)) { hryVyrad(server, k, u, p, 'Odešel/odešla jsi z hřiště, tentokrát se to nepočítá.'); return }
    if (B.stav === 'hra') {
      p.fallDistance = 0
      if (t > h.klid) { let duvod = strazTik(p, h.z, { skok: 3, vozidlo: true }); if (duvod) { hryVyrad(server, k, u, p, String(duvod)); hryVen(p, k); return } }
    }
    lidi.push({ p: p, h: h, u: u })
  })
  B.lidi = lidi
  if (server.tickCount % 20 === 0) Object.keys(B.hraci).forEach(u => { if (!B.hraci[u].hotovo && !lidi.some(q => q.u === u)) hryVyrad(server, k, u) })
  if (!lidi.length) { hryKonec(server, k); return }
  if (B.stav === 'cekani') {
    let zb = Math.ceil((B.do - t) / 1000)
    if (server.tickCount % 10 === 0) lidi.forEach(q => q.p.setStatusMessage(st(H.jm + ', ' + HRY_OBT[B.obt].mala + ' obtížnost, začíná za ' + Math.max(0, zb) + ' s', 'yellow').append(st('   hráčů: ' + lidi.length, 'gray'))))
    if (t < B.do) return
    // Na startu se všichni zkontrolují ještě jednou, za tu chvíli si mohl někdo něco vzít na sebe.
    B.lidi = lidi.filter(q => { pustHrace(q.u); let duvod = strazStart(q.p); if (duvod) { pokyn(q.p, String(duvod)); delete B.hraci[q.u]; return false } zaberHrace(q.p, k); return true })
    if (!B.lidi.length) { hryKonec(server, k); return }
    B.stav = 'hra'; B.od = t; B.do = t + B.delka; H.zacni(server, B, t); return
  }
  if (H.krok(server, B, t)) { hryKonec(server, k); return }
  if (server.tickCount % 4 === 0) B.lidi.forEach(q => { let h = q.h; if (!h.hotovo) q.p.setStatusMessage(h.zpr && t < h.zprDo ? h.zpr : H.radek(B, h, t)) })
  if (H.ms) { let zb = Math.ceil((B.do - t) / 1000); if (zb <= 5 && zb > 0 && zb !== B.tikalo) { B.tikalo = zb; B.lidi.forEach(q => hryZvuk(q.p, 'block.note_block.hat')) } }
}
const hryRadek = (B, h, t) => st('Zbývá ' + Math.max(0, Math.ceil((B.do - t) / 1000)) + ' s', 'yellow').append(st('   ' + hryB(h.body), 'white')).append(st(h.serie > 1 ? '   v řadě ' + h.serie : '', 'aqua'))

// ----- 1. KRTCI -----
const HRY_DIRY = []; for (let x = -93; x <= -85; x += 2) for (let z = 151; z <= 159; z += 2) HRY_DIRY.push([x, z])
const HRY_DRUH = {
  krtek: { plys: 'plys_m_krecek', b: 1, zare: 0 },
  zlaty: { plys: 'plys_m_krecek', b: 3, zare: 16766720, cap: 'gold_block', s: 0.36 },
  helma: { plys: 'plys_m_myval', b: -2, zare: 16719904, cap: 'cauldron', s: 0.74 }
}
const HRY_JAS = 'brightness:{sky:15,block:15},'
const hryKrtekTr = dole => hryTr([0, (dole ? -1.2 : 0.1), 0], [1.15, 1.15, 1.15])
const hryCapTr = (c, dole) => { let s = c.s, y = (c.cap === 'cauldron' ? 0.12 + s : 0.34) - (dole ? 1.5 : 0); return c.cap === 'cauldron' ? hryTr([-s / 2, y, s / 2], [s, s, s], '[1f,0f,0f,0f]') : hryTr([-s / 2, y, -s / 2], [s, s, s]) }
const HRY_KRT = [{ v: 1.35, c: 1.25, h: 0.08, hr: 0, n: 5 }, { v: 1, c: 1, h: 0.16, hr: 0.1, n: 6 }, { v: 0.76, c: 0.72, h: 0.24, hr: 0.1, n: 8 }]   // jak dlouho kouká, jak často leze, podíl kotlíků a jeho růst, kolik naráz
const hryKrtekNovy = (server, B, t) => {
  let vol = HRY_DIRY.filter(d => !B.krtci.some(k => k.x === d[0] && k.z === d[1])); if (!vol.length) return
  let d = hryNah(vol), cas = Math.min(1, (t - B.od) / Math.max(1, B.delka)), n = Math.random(), O = HRY_KRT[B.obt]
  let druh = n < 0.08 ? 'zlaty' : n < 0.08 + O.h + cas * O.hr ? 'helma' : 'krtek', c = HRY_DRUH[druh], m = D.mesto
  let k = { x: d[0], z: d[1], druh: druh, faze: 0, t0: t, vydrz: ((druh === 'zlaty' ? 1150 : 1700) - cas * 650) * (druh === 'zlaty' && B.obt === 2 ? 1 : O.v) }
  let nej = null, nd = 1e9; B.lidi.forEach(q => { let dx = q.p.x - m[0] - k.x - 0.5, dz = q.p.z - m[2] - k.z - 0.5, v = dx * dx + dz * dz; if (v < nd) { nd = v; nej = [dx, dz] } })
  let yaw = nej ? Math.atan2(-nej[0], nej[1]) * 180 / Math.PI : 0, spol = HRY_JAS + 'interpolation_duration:0,Rotation:[' + hryF(yaw) + ',0f],' + (c.zare ? 'Glowing:1b,glow_color_override:' + c.zare + ',' : '')
  k.telo = hryEnt(server, 'item_display', k.x + 0.5, 0.5, k.z + 0.5, spol + 'item:{id:"bombovo:' + c.plys + '",count:1},' + hryKrtekTr(true))
  if (c.cap) k.cap = hryEnt(server, 'block_display', k.x + 0.5, 0.5, k.z + 0.5, spol + 'block_state:{Name:"minecraft:' + c.cap + '"},' + hryCapTr(c, true))
  B.krtci.push(k)
}
const hryKrtekDolu = (k, t) => { let c = HRY_DRUH[k.druh]; k.faze = 2; k.do = t + 260; hryPosun(k.telo, 3, hryKrtekTr(true)); if (k.cap) hryPosun(k.cap, 3, hryCapTr(c, true)); hryPryc(k.klik); k.klik = null }
HRY.krtci = {
  jm: 'Krtci', znak: '⚒', ik: 'bombovo:plys_m_krecek', jed: ' b.', ms: 60000, zona: [-97, 146, -80, 165, -2, 7],
  pravidla: ['Bouchni krtka levým, než zaleze.', 'Krtek 1, zlatý 3, kotlík −2.', 'Každý pátý v řadě přidá 3.'],
  zacni: (server, B, t) => { B.krtci = []; B.dalsi = t + 600; B.lidi.forEach(q => { if (!hryV(hryR(q.p), [-96, 149, -82, 162, -2, 7])) hryTp(q.p, q.h, -83.5, 0, 155.5, 90); hryTitul(q.p, 'Teď!', 'green', 'Bouchej do krtků', 20); hryZvuk(q.p, 'block.note_block.pling', 1.5) }) },
  krok: (server, B, t) => {
    B.krtci.slice().forEach(k => {
      if (k.faze === 0 && t - k.t0 >= 100) { let c = HRY_DRUH[k.druh]; k.faze = 1; k.do = t + k.vydrz; hryPosun(k.telo, 4, hryKrtekTr(false)); if (k.cap) hryPosun(k.cap, 4, hryCapTr(c, false)); k.klik = hryEnt(server, 'interaction', k.x + 0.5, 0, k.z + 0.5, 'width:1.05f,height:1.15f,response:1b'); k.id = String(k.klik.uuid) }
      else if (k.faze === 1 && t > k.do) hryKrtekDolu(k, t)
      else if (k.faze === 2 && t > k.do) { hryPryc(k.telo); hryPryc(k.cap); B.krtci.splice(B.krtci.indexOf(k), 1) }
    })
    if (t >= B.do) return true
    if (t >= B.dalsi && B.krtci.length < HRY_KRT[B.obt].n && t < B.do - 700) {
      hryKrtekNovy(server, B, t); let cas = (t - B.od) / Math.max(1, B.delka)
      B.dalsi = t + HRY_KRT[B.obt].c * (900 - cas * 480) / (1 + 0.3 * (B.lidi.length - 1)) * (0.8 + Math.random() * 0.4)
    }
    return false
  },
  uklid: (server, B) => { (B.krtci || []).forEach(k => { hryPryc(k.telo); hryPryc(k.cap); hryPryc(k.klik) }); B.krtci = [] },
  radek: hryRadek
}
MODULY.udery.push((p, e) => {
  if (!e.getTags().contains('bb_docasne_hry')) return false
  let B = HRY_B.krtci, h = B && B.stav === 'hra' && B.hraci[String(p.uuid)], id = String(e.uuid); if (!h || h.hotovo) return true
  let k = B.krtci.filter(x => !!(x.faze === 1 && x.id === id))[0]; if (!k) return true
  let c = HRY_DRUH[k.druh], t = ted(), m = D.mesto; hryKrtekDolu(k, t)
  if (c.b < 0) { hryPridej(h, c.b); h.serie = 0; hryRekni(h, 'Au, kotlík! −2', 'red'); hryZvuk(p, 'block.anvil.land', 1.6) } else {
    if (h.posl && t - h.posl > 4000) h.serie = 0
    h.posl = t; h.body += c.b; let bonus = hrySerie(h, 5, 3)
    hryRekni(h, (k.druh === 'zlaty' ? 'Zlatý! ' : 'Bum! ') + '+' + c.b + (bonus ? '   pátý v řadě +' + bonus : ''), k.druh === 'zlaty' || bonus ? 'gold' : 'green')
    hryZvuk(p, k.druh === 'zlaty' ? 'block.note_block.bell' : 'entity.slime.squish', bonus ? 1.6 : 1.2)
  }
  svet(p.server).spawnParticles(c.b < 0 ? Castice.CRIT : Castice.HAPPY_VILLAGER, true, m[0] + k.x + 0.5, m[1] + 0.8, m[2] + k.z + 0.5, 0.3, 0.2, 0.3, 8, 0.1)
  return true
})

// ----- 2. BAREVNÁ PODLAHA (pole 5x5 po 3x3 blocích, výška 4, x -90..-76, z 166..180) -----
const HRY_BARVY = [['red', 'ČERVENÁ', '#FF4040'], ['blue', 'MODRÁ', '#5C7CFF'], ['yellow', 'ŽLUTÁ', '#FFE040'], ['lime', 'ZELENÁ', '#6CE030'], ['white', 'BÍLÁ', '#FFFFFF']]
const hryPole = (n, b) => { let i = Math.floor(n / 5), j = n % 5, x = -90 + i * 3, z = 166 + j * 3; hryDej('fill ' + vMistoBloku(x, 4, z) + ' ' + vMistoBloku(x + 2, 4, z + 2) + ' ' + hryId(b), 9) }
const hryDlazdice = barva => 'chipped:' + barva + '_glazed_terracotta_smooth_tiles'
const hryPodlahaKlid = () => { for (let n = 0; n < 25; n++) hryPole(n, hryDlazdice(HRY_BARVY[(Math.floor(n / 5) * 2 + n % 5) % 5][0])) }
const hryNaPole = (p, h, n, yaw) => hryTp(p, h, -90 + Math.floor(n / 5) * 3 + 1.1 + Math.random() * 0.8, 4, 166 + (n % 5) * 3 + 1.1 + Math.random() * 0.8, yaw)
const hryNovePole = B => {
  let a = []; for (let n = 0; n < 25; n++) a.push(n % 5); B.pole = hryMichej(a); B.kolo++
  B.barva = Math.floor(Math.random() * 5)
  B.pamet = B.obt === 0 ? false : B.obt === 1 ? B.kolo > 6 && B.kolo % 3 === 1 : B.kolo > 3 && B.kolo % 2 === 0
  B.cas = B.obt === 0 ? Math.max(2600, 5200 - B.kolo * 130) : B.obt === 1 ? Math.max(1500, 4300 - B.kolo * 180) : Math.max(1400, 3300 - B.kolo * 170)
  B.klam = B.obt === 2 && B.kolo > 2 && !B.pamet ? (B.barva + 1 + Math.floor(Math.random() * 4)) % 5 : B.barva   // těžká: nápis má jinou barvu, než říká
  B.pole.forEach((c, n) => hryPole(n, hryDlazdice(HRY_BARVY[c][0])))
}
// Stojí hráč aspoň kouskem na poli správné barvy? Měděný okraj kolem podlahy se nepočítá.
const hryNaBarve = (B, r) => B.pole.some((c, n) => { let x = -90 + Math.floor(n / 5) * 3, z = 166 + n % 5 * 3; return c === B.barva && r.x + 0.3 > x && r.x - 0.3 < x + 3 && r.z + 0.3 > z && r.z - 0.3 < z + 3 })
// Kolik času je potřeba, aby na správnou barvu doběhl i ten, kdo to má nejdál (běh 5,6 bloku za vteřinu a chvilka na rozmyšlenou).
const hryDobeh = B => { let nej = 0; B.lidi.forEach(q => { let r = hryR(q.p), d = 99; B.pole.forEach((c, n) => { if (c !== B.barva) return; let x = -90 + Math.floor(n / 5) * 3, z = 166 + n % 5 * 3, a = Math.max(x - r.x, 0, r.x - x - 3), b = Math.max(z - r.z, 0, r.z - z - 3); d = Math.min(d, Math.sqrt(a * a + b * b)) }); if (d < 99) nej = Math.max(nej, d) }); return 950 + nej / 5.6 * 1000 }
const hryVyhlas = (B, t) => { let c = HRY_BARVY[B.barva]; if (B.obt === 2) B.cas = Math.max(B.cas, hryDobeh(B)); B.faze = 'hledej'; B.fazeDo = t + B.cas + (B.pamet ? 500 : 0); B.lidi.forEach(q => { hryTitul(q.p, c[1], HRY_BARVY[B.klam][2], B.pamet ? 'Kde byla?' : '', Math.round((B.fazeDo - t) / 50)); hryZvuk(q.p, 'block.note_block.bit', 0.8 + B.barva * 0.2) }) }
HRY.podlaha = {
  jm: 'Barevná podlaha', znak: '■', ik: 'chipped:light_blue_glazed_terracotta_smooth_tiles', jed: ' b.', ms: 90000, nahore: true, zona: [-91.5, 164.5, -73.5, 182.5, -2, 12],
  pravidla: ['Stoupni si na barvu z obrazovky.', 'Ostatní zmizí. Přežití je za 1 až 3.', 'Každé páté v řadě přidá 3.'],
  zacni: (server, B, t) => {
    B.kolo = B.odKola || 0; hryNovePole(B); B.faze = 'priprav'; B.fazeDo = t + 2500
    B.lidi.forEach((q, i) => { hryNaPole(q.p, q.h, [6, 18, 8, 16][i % 4], 0); hryTitul(q.p, 'Připrav se', 'gold', 'Za chvilku uvidíš barvu', 40) })
  },
  krok: (server, B, t) => {
    B.lidi.forEach(q => {
      let r = hryR(q.p); if (r.y > 3.2 || t < q.h.klid - 500) return
      if (B.faze === 'propad') { q.h.spadl = true; q.h.serie = 0; hryRekni(q.h, 'Dolů! Série je pryč, jede se dál', 'red', 1500); hryZvuk(q.p, 'entity.slime.squish', 0.8) }
      let kam = []; B.pole.forEach((c, n) => { if (B.faze !== 'propad' || c === B.barva) kam.push(n) }); hryNaPole(q.p, q.h, hryNah(kam))
    })
    if (t < B.fazeDo) return false
    if (B.faze === 'priprav') {
      if (t >= B.do) return true
      if (B.pamet) { B.faze = 'ukaz'; B.fazeDo = t + Math.max(2000, 3400 - B.kolo * 60); B.lidi.forEach(q => { hryTitul(q.p, 'Pamatuj si barvy!', 'light_purple', 'Podlaha za chvilku zešedne', 35); hryZvuk(q.p, 'block.amethyst_block.chime') }) } else hryVyhlas(B, t)
    } else if (B.faze === 'ukaz') { for (let n = 0; n < 25; n++) hryPole(n, hryDlazdice('gray')); hryVyhlas(B, t) } else if (B.faze === 'hledej') {
      B.faze = 'propad'; B.fazeDo = t + 1700; B.lidi.forEach(q => { q.h.spadl = false; q.p.server.runCommandSilent('title ' + q.p.username + ' clear'); hryZvuk(q.p, 'entity.item.break', 0.7) })
      B.pole.forEach((c, n) => { if (c !== B.barva) hryPole(n, 'air') })
    } else {
      let b = (B.kolo < 6 ? 1 : B.kolo < 12 ? 2 : 3)
      B.lidi.forEach(q => {
        if (q.h.spadl) return
        if (!hryNaBarve(B, hryR(q.p))) { q.h.serie = 0; hryRekni(q.h, 'Okraj se nepočítá, stoupni si na barvu', 'red', 1500); hryZvuk(q.p, 'entity.slime.squish', 0.8); return }
        q.h.body += b; let bonus = hrySerie(q.h, 5, 3)
        hryRekni(q.h, 'Přežito! +' + b + (bonus ? '   pětka v řadě +' + bonus : ''), bonus ? 'gold' : 'green', 1100); hryZvuk(q.p, 'block.note_block.pling', bonus ? 1.8 : 1.3)
      })
      if (t >= B.do) return true
      hryNovePole(B); B.faze = 'priprav'; B.fazeDo = t + 900
    }
    return false
  },
  uklid: () => hryPodlahaKlid(),
  radek: (B, h, t) => { let c = HRY_BARVY[B.barva]; return B.faze === 'hledej' ? st('▶ ' + c[1] + '  ' + hrySek(B.fazeDo - t) + ' s', HRY_BARVY[B.klam][2]).append(st('   ' + hryB(h.body), 'white')) : t > B.do - 1500 ? st('Poslední kolo', 'gold').append(st('   ' + hryB(h.body), 'white')) : hryRadek(B, h, t) }
}

// ----- 3. STAVBA Z HLAVY (čtyři stěny 5x5; z=142 z jihu, z=141 ze severu) -----
const HRY_CIHLY = ['white', 'red', 'blue', 'yellow', 'lime', 'orange', 'purple']
const hryCihla = k => 'chipped:cubed_' + (k ? HRY_CIHLY[k] : 'light_gray') + '_wool'   // prázdné pole má viditelný okraj, ať je znát mřížka
const HRY_STENY = [[-94, 142], [-88, 142], [-94, 141], [-88, 141]]
const HRY_KLID = [0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0]   // srdíčko, odspodu
const hryDilek = (s, i) => { let q = HRY_STENY[s], c = i % 5; return [q[0] + (q[1] === 142 ? c : 4 - c), 1 + Math.floor(i / 5), q[1]] }   // sloupec 0 je vždycky vlevo z pohledu hráče
const hryStena = (h, cil) => { for (let i = 0; i < 25; i++) if (!h || h.deska[i] !== cil[i]) { if (h) { let b = hryDilek(h.misto, i); hryBlok(b[0], b[1], b[2], hryCihla(cil[i])); h.deska[i] = cil[i] } } }
const hryStenyKlid = () => { for (let s = 0; s < 4; s++) for (let i = 0; i < 25; i++) { let b = hryDilek(s, i); hryBlok(b[0], b[1], b[2], hryCihla(HRY_KLID[i])) } }
const hryVzor = (kolo, o) => {   // souvislý tvar, každý druhý souměrný
  let v = [], poli = o === 0 ? Math.min(9, 3 + kolo) : o === 1 ? Math.min(15, 4 + kolo * 2) : Math.min(16, 8 + kolo * 2), barev = o === 0 ? Math.min(3, 2 + Math.floor(kolo / 3)) : o === 1 ? Math.min(5, 2 + Math.floor(kolo / 2)) : Math.min(5, 4 + Math.floor(kolo / 2)), soum = kolo % 2 === 1, n = 0, pokus = 0
  for (let i = 0; i < 25; i++) v.push(0)
  let sada = hryMichej([1, 2, 3, 4, 5, 6]).slice(0, barev), kam = 12
  while (n < poli && pokus++ < 400) {
    if (!v[kam]) { let b = sada[n % barev]; v[kam] = b; n++; let z = kam - kam % 5 + 4 - kam % 5; if (soum && !v[z]) { v[z] = b; n++ } }
    let x = kam % 5, y = Math.floor(kam / 5), s = Math.floor(Math.random() * 4)
    x = Math.max(0, Math.min(4, x + [1, -1, 0, 0][s])); y = Math.max(0, Math.min(4, y + [0, 0, 1, -1][s])); kam = y * 5 + x
  }
  sada.sort((a, b) => a - b); return { v: v, sada: sada, poli: n }
}
const hryHodnot = (deska, vzor) => { let b = 0, chyb = 0; for (let i = 0; i < 25; i++) { if (deska[i] === vzor[i]) { if (vzor[i]) b++ } else { chyb++; if (deska[i]) b-- } } return { b: Math.max(0, b), chyb: chyb } }
const hryHlavaKolo = (B, t) => {
  B.vzor = hryVzor(B.kolo, B.obt); B.kolo++; B.faze = 'ukaz'; B.fazeDo = t + (B.kolo > 4 ? 4000 : 5000) + [2000, 0, B.kolo > 4 ? 0 : -1000][B.obt]
  B.lidi.forEach(q => { q.h.odevzdal = false; q.h.zisk = 0; hryStena(q.h, B.vzor.v); hryTitul(q.p, 'Pamatuj si!', 'light_purple', B.kolo + '. obrazec', 25); hryZvuk(q.p, 'block.amethyst_block.chime') })
}
const hryOdevzdej = (q, B) => {
  let o = hryHodnot(q.h.deska, B.vzor.v), cisty = o.chyb === 0; q.h.odevzdal = true; q.h.zisk = o.b + (cisty ? 5 : 0); q.h.body += q.h.zisk; q.h.serie = cisty ? q.h.serie + 1 : 0
  hryRekni(q.h, cisty ? 'Bez chyby! +' + q.h.zisk : '+' + q.h.zisk + ', chyb: ' + o.chyb, cisty ? 'gold' : 'yellow', 3000); hryZvuk(q.p, cisty ? 'entity.player.levelup' : 'block.note_block.bass', cisty ? 1.4 : 1)
}
HRY.hlava = {
  jm: 'Stavba z hlavy', znak: '✎', ik: 'minecraft:painting', jed: ' b.', ms: 90000, zona: [-97, 134, -80, 151, -2, 7],
  pravidla: ['Zapamatuj si obrazec a postav ho.', 'Pravým měníš barvu, Shiftem zpátky.', 'Správně +1, špatně −1, celé +5.'],
  zacni: (server, B, t) => {
    B.kolo = B.odKola || 0
    B.lidi.forEach((q, i) => { let s = HRY_STENY[i]; q.h.misto = i; q.h.deska = []; for (let j = 0; j < 25; j++) q.h.deska.push(-1); hryTp(q.p, q.h, s[0] + 2.5, 0, s[1] === 142 ? 145.2 : 138.8, s[1] === 142 ? 180 : 0, -14) })
    hryHlavaKolo(B, t)
  },
  krok: (server, B, t) => {
    if (B.faze === 'stav' && (t >= B.fazeDo || B.lidi.every(q => !!q.h.odevzdal))) {
      B.lidi.forEach(q => { if (!q.h.odevzdal) hryOdevzdej(q, B); hryStena(q.h, B.vzor.v) }); B.faze = 'vysl'; B.fazeDo = t + 2300
    } else if (t < B.fazeDo) return false
    else if (B.faze === 'ukaz') {
      let nic = []; for (let i = 0; i < 25; i++) nic.push(0)
      B.faze = 'stav'; B.fazeDo = t + [9000, 7000, 5000][B.obt] + B.vzor.poli * [1400, 1100, 900][B.obt]   // rozdělaný obrazec se vždycky dá dodělat
      B.lidi.forEach(q => { hryStena(q.h, nic); hryTitul(q.p, 'Stav!', 'green', 'Pravým měníš barvu', 20); hryZvuk(q.p, 'block.note_block.pling', 1.5) })
    } else { if (B.do - t < 13000 && B.kolo > (B.odKola || 0)) return true; hryHlavaKolo(B, t) }
    return false
  },
  uklid: () => hryStenyKlid(),
  radek: (B, h, t) => B.faze === 'stav' ? st(h.odevzdal ? 'Hotovo, čeká se na ostatní' : 'Na stavbu ' + Math.max(0, Math.ceil((B.fazeDo - t) / 1000)) + ' s', 'yellow').append(st('   ' + hryB(h.body), 'white')) : B.faze === 'ukaz' ? st('Pamatuj si… ' + Math.max(0, Math.ceil((B.fazeDo - t) / 1000)), 'light_purple').append(st('   ' + hryB(h.body), 'white')) : hryRadek(B, h, t)
}
MODULY.bloky.push((p, x, y, z) => {
  if (z !== 141 && z !== 142 || y < 1 || y > 5 || x < -94 || x > -84 || x === -89) return false
  let B = HRY_B.hlava, u = String(p.uuid), h = B && B.stav === 'hra' && B.hraci[u]; if (!h || h.hotovo) return false
  let q = HRY_STENY[h.misto], c = q[1] === 142 ? x - q[0] : 4 - (x - q[0]), t = ted()
  if (z !== q[1] || c < 0 || c > 4) { hryRekni(h, 'Tohle není tvoje stěna', 'gray'); return true }
  if (B.faze !== 'stav' || h.odevzdal || h.klik && t - h.klik < 90) return true
  h.klik = t
  let i = (y - 1) * 5 + c, rada = [0].concat(B.vzor.sada), n = rada.length, k = rada.indexOf(h.deska[i]); k = (k + (p.isShiftKeyDown() ? n - 1 : 1)) % n
  h.deska[i] = rada[k]; hryBlok(x, y, z, hryCihla(rada[k])); hryZvuk(p, 'block.wool.place', 1 + k * 0.1)
  if (hryHodnot(h.deska, B.vzor.v).chyb === 0) hryOdevzdej({ p: p, h: h, u: u }, B)
  return true
})

// ----- 4. ZEĎ S DÍROU (plošina x -69..-63, z 173..179, výška 4; zdi jedou od z=166 k z=181) -----
// Zeď se posílá jedním příkazem a klouže sama u hráče v počítači, tady se její poloha jen dopočítává podle hodin.
// o kolik kol je těžká napřed (užší díry, dřív skákání a krčení), rychlost zdí [začátek, přírůstek, strop], rozestup [začátek, přírůstek, nejmíň], kolik nárazů
const HRY_ZOBT = [{ n: k => k * 0.4, v: [2.4, 0.07, 4], r: [4300, 70, 2700], z: 5 }, { n: k => k, v: [3, 0.13, 6.2], r: [3700, 110, 1700], z: 3 }, { n: k => k + 7, v: [4, 0.14, 6.8], r: [3000, 90, 1450], z: 3 }]
const HRY_ZOD = 166.3, HRY_ZDRAHA = 14.9, HRY_ZVYSKA = 3.6, HRY_ZTL = 0.4
const HRY_ZBARVY = ['red', 'orange', 'yellow', 'lime', 'light_blue', 'magenta', 'pink'].map(b => 'chipped:decorated_' + b + '_glazed_terracotta')
const hryZedDiry = (n, lidi) => {   // díry [x0, x1, y0, y1] na šířce 0..7
  let vic = lidi > 2 ? 0.6 : 0, w = (n < 5 ? 3 : n < 12 ? 2.2 : n < 22 ? 1.7 : 1.4) + vic, q = Math.random(), kde = w_ => Math.min(7 - w_, Math.round(Math.random() * (7 - w_) * 2) / 2)
  if (n > 3 && q < 0.22) { let s = n < 12 ? 7 : 3 + vic, x = kde(s); return { typ: 'skok', d: [[x, x + s, 0.7, HRY_ZVYSKA]] } }
  if (n > 5 && q < 0.44) { let s = (n < 12 ? 4 : 2.4) + vic, x = kde(s); return { typ: 'drep', d: [[x, x + s, 0, 1.68]] } }
  if (n > 8 && q < 0.62) { let s = 1.4 + vic / 2, a = Math.round(Math.random() * 3) / 2, b = 7 - s - Math.round(Math.random() * 3) / 2; return { typ: 'dve', d: [[a, a + s, 0, 2.6], [b, b + s, 0, 2.6]] } }
  let x = kde(w); return { typ: 'okno', d: [[x, x + w, 0, 2.6]] }
}
const hryZedKusy = d => {   // plné obdélníky kolem děr [x, y, šířka, výška]
  let k = [], x = 0
  d.forEach(q => { if (q[0] > x) k.push([x, 0, q[0] - x, HRY_ZVYSKA]); if (q[2] > 0) k.push([q[0], 0, q[1] - q[0], q[2]]); if (q[3] < HRY_ZVYSKA) k.push([q[0], q[3], q[1] - q[0], HRY_ZVYSKA - q[3]]); x = q[1] })
  if (x < 7) k.push([x, 0, 7 - x, HRY_ZVYSKA])
  let v = []   // po dlaždicích zhruba 1 x 1, ať se vzorek nenatahuje
  k.forEach(q => { let a = Math.max(1, Math.round(q[2])), b = Math.max(1, Math.round(q[3])), w = q[2] / a, h = q[3] / b; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) v.push([q[0] + i * w, q[1] + j * h, w, h]) })
  return v
}
const hryZedRam = d => {   // zlatý rámeček kolem děr, je v plné části zdi a říká přesně, kudy se vejdeš
  let k = [], T = 0.12
  d.forEach(q => {
    let l = q[0] > 0.01, p = q[1] < 6.99, x = q[0] - (l ? T : 0), w = q[1] - q[0] + (l ? T : 0) + (p ? T : 0)
    if (l) k.push([q[0] - T, q[2], T, q[3] - q[2]]); if (p) k.push([q[1], q[2], T, q[3] - q[2]])
    if (q[3] < HRY_ZVYSKA) k.push([x, q[3], w, T]); if (q[2] > 0) k.push([x, q[2] - T, w, T])
  })
  return k
}
// Je hráč (střed x na šířce 0..7, nohy y) tělem v plné části? Odpouští se 15 cm do stran, 20 cm nohám a 6 cm hlavě. Krajní díra sahá až za okraj plošiny.
const hryZedPlno = (d, x, y, vyska) => !d.some(q => x - 0.3 >= (q[0] < 0.01 ? -0.65 : q[0] - 0.15) && x + 0.3 <= (q[1] > 6.99 ? 7.65 : q[1] + 0.15) && y >= q[2] - 0.2 && y + vyska <= q[3] + 0.06)
const hryZedZ = (w, t) => w.t0 ? HRY_ZOD + HRY_ZTL / 2 + Math.max(0, Math.min(HRY_ZDRAHA, w.v * (t - w.t0) / 1000)) : HRY_ZOD
const HRY_ZPUL = 0.3   // na jakou vzdálenost středů zeď prochází tělem
// Jeden tik jedné zdi a jednoho hráče. dz = zeď minus hráč, plno = byl by teď v plné části, x = kde stojí, pohyb = zeď na skok nebo skrčení. Vrací 'naraz', 'proslo', 'nic', nebo undefined (ještě se neví).
const hryZedSoud = (o, dz, plno, t, x, pohyb) => {
  if (o.dz === undefined && dz > -0.45) return 'nic'   // zeď už je u něj nebo za ním, tahle se ho netýká
  let pred = o.plno, pauza = t - o.t > 300 && (pohyb || Math.abs(x - o.x) > 0.35); o.dz = dz; o.plno = plno; o.t = t; o.x = x
  if (dz < -HRY_ZPUL) return undefined
  if (dz <= HRY_ZPUL) { o.n = (o.n || 0) + 1; if (plno) o.zle = (o.zle || 0) + 1; return o.zle >= 2 ? 'naraz' : undefined }
  if (o.n) return (o.zle || 0) * 2 > o.n ? 'naraz' : 'proslo'
  return pred && plno && !pauza ? 'naraz' : 'proslo'   // hráč a zeď proletěli proti sobě během jednoho tiku; když se ale zasekl server a hráč mezitím uhýbal, dostane přednost
}
// Co hráč vidí, je proti serveru pozadu: cesta tam a zpátky a chvilka na vykreslení. O tolik se poloha zdi vrátí, ať platí to, co má na obrazovce.
const hryZpozdeni = p => { let l = 0; try { l = Number(p.connection.latency()) } catch (e) {} return 80 + Math.max(0, Math.min(400, l || 0)) }
const hryZedNova = (server, B) => {
  B.kolo++; let O = HRY_ZOBT[B.obt], q = hryZedDiry(O.n(B.kolo), B.lidi.length), barva = HRY_ZBARVY[B.kolo % 7], w = { d: q.d, typ: q.typ, v: Math.min(O.v[2], O.v[0] + B.kolo * O.v[1]), u: {}, e: [], vznik: ted() }
  let kus = (k, blok, z, tl) => w.e.push({ k: k, z: z, tl: tl, e: hryEnt(server, 'block_display', -69, 4, HRY_ZOD, HRY_JAS + 'interpolation_duration:0,block_state:{Name:"' + blok + '"},' + hryTr([k[0], k[1], z], [k[2], k[3], tl])) })
  hryZedKusy(q.d).forEach(k => kus(k, barva, 0, HRY_ZTL)); hryZedRam(q.d).forEach(k => kus(k, 'minecraft:gold_block', -0.05, HRY_ZTL + 0.1))
  B.zdi.push(w)
}
const hryNaraz = (q, B, t, strcit) => {
  let h = q.h, p = q.p; h.narazy++; h.serie = 0; h.mimo = true; h.vratit = t + (strcit ? 1500 : 500)
  hryRekni(h, h.narazy >= HRY_ZOBT[B.obt].z ? 'Poslední náraz, konec!' : 'Náraz, zbývá ti ' + '♥'.repeat(HRY_ZOBT[B.obt].z - h.narazy), 'red', 1600); hryZvuk(p, 'entity.slime.squish', 0.7)
  if (strcit) { h.klid = t + 2600; h.z = {}; p.setDeltaMovement(new Vektor(0, 0.45, 0.95)); p.hurtMarked = true }
}
HRY.zed = {
  jm: 'Zeď s dírou', znak: '▤', ik: 'minecraft:bricks', jed: ' b.', ms: 90000, nahore: true, zona: [-73.9, 164.5, -58, 184, -2, 14],
  pravidla: ['Projdi dírou v jedoucí zdi.', 'Zeď je za 2, každá pátá přidá 3.', 'Každý náraz bere srdíčko.'],
  zacni: (server, B, t) => {
    B.zdi = []; B.kolo = B.odKola || 0; B.dalsi = t + 2000
    B.lidi.forEach((q, i) => { q.h.narazy = 0; hryTp(q.p, q.h, -65.5 + [0, 1.4, -1.4, 0][i], 4, 176.5 + (i === 3 ? 1.4 : 0), 180); hryTitul(q.p, 'Připrav se', 'gold', 'Najdi díru a stoupni si proti ní', 35); hryZvuk(q.p, 'block.note_block.pling') })
  },
  krok: (server, B, t) => {
    B.zdi.slice().forEach(w => {
      if (!w.t0) { if (t - w.vznik >= 100) { let ticku = Math.round(HRY_ZDRAHA / w.v * 20); w.v = HRY_ZDRAHA / ticku * 20; w.e.forEach(x => hryPosun(x.e, ticku, hryTr([x.k[0], x.k[1], x.z + HRY_ZDRAHA], [x.k[2], x.k[3], x.tl]))); w.t0 = ted(); w.konec = w.t0 + ticku * 50 + 550 } return }
      if (t >= w.konec) { w.e.forEach(x => hryPryc(x.e)); B.zdi.splice(B.zdi.indexOf(w), 1) }
    })
    if (t >= B.dalsi && t < B.do - 4000) { hryZedNova(server, B); B.dalsi = t + Math.max(HRY_ZOBT[B.obt].r[2], HRY_ZOBT[B.obt].r[0] - B.kolo * HRY_ZOBT[B.obt].r[1]); let w = B.zdi[B.zdi.length - 1]; if (w.typ === 'drep' || w.typ === 'skok') B.lidi.forEach(q => { if (!q.h.mimo) hryRekni(q.h, w.typ === 'drep' ? '▼ Skrč se!' : '▲ Vyskoč!', 'aqua', 1500) }) }
    B.lidi.forEach(q => {
      let h = q.h, p = q.p, r = hryR(p)
      if (h.mimo) {
        if (t < h.vratit) return
        if (h.narazy >= HRY_ZOBT[B.obt].z) { hryTp(p, h, -72.5, 4, 176.5, -90); hryVysledek(p, h, 'zed', B); hryTitul(p, hryB(h.body), 'aqua', 'Srdíčka došla, můžeš fandit', 50); return }
        h.mimo = false; hryTp(p, h, -65.5, 4, 176.8, 180)
        // Po návratu neplatí jen zeď, která už je skoro u něj (míň než vteřina). Všechny ostatní ano.
        B.zdi.forEach(w => { if (w.t0 && hryZedZ(w, t) > 176.8 - w.v) w.u[q.u] = 'nic'; else delete w.u[q.u] }); return
      }
      if (r.y < 3) { hryNaraz(q, B, t, false); return }
      let zp = hryZpozdeni(p)
      for (let i = 0; i < B.zdi.length; i++) {
        let w = B.zdi[i]; if (!w.t0 || w.u[q.u] === 'nic') continue
        let v = hryZedSoud(w.u[q.u] || (w.u[q.u] = {}), hryZedZ(w, t - zp) - r.z, hryZedPlno(w.d, r.x + 69, r.y - 4, Number(p.getBbHeight())), t, r.x, w.typ === 'drep' || w.typ === 'skok')
        if (!v) continue
        w.u[q.u] = 'nic'; if (v === 'nic') continue
        if (v === 'naraz') { hryNaraz(q, B, t, true); break }
        h.body += 2; let bonus = hrySerie(h, 5, 3)
        hryRekni(h, 'Prošlo to! +2' + (bonus ? '   pátá v řadě +' + bonus : ''), bonus ? 'gold' : 'green', 800); hryZvuk(p, 'block.note_block.pling', bonus ? 1.8 : 1.3)
      }
    })
    return t >= B.do
  },
  uklid: (server, B) => { (B.zdi || []).forEach(w => w.e.forEach(x => hryPryc(x.e))); B.zdi = [] },
  radek: (B, h, t) => hryRadek(B, h, t).append(st('   ' + '♥'.repeat(Math.max(0, HRY_ZOBT[B.obt].z - h.narazy)), 'red'))
}

// ----- 5. PARKOUR VĚŽ (střed -51, 167; ochozy po pěti blocích, sudé na severu, liché na jihu; 5. je cíl) -----
const HRY_TRNAZEV = ['Cukrová', 'Lesní', 'Měděná'], HRY_TRIK = ['minecraft:pink_wool', 'minecraft:moss_block', 'minecraft:waxed_copper_block']
const hryTrasa = () => HRY_NUCENA >= 0 ? HRY_NUCENA : cisloDne() % 3
const HRY_VEZZONA = [-61, 156.5, -41, 177.5, -2, 45]
const hryNaOchozu = (r, i) => { let z = i % 2 ? 170 : 162; return r.x >= -53.3 && r.x <= -47.7 && r.z >= z - 0.3 && r.z <= z + 3.3 && r.y >= i * 5 - 0.02 && r.y < i * 5 + 1.6 }
const hryNaBod = (p, h) => { let i = h.bod, e = (i + hryTrasa()) % 2 === 0; hryTp(p, h, -50.5, i * 5, i % 2 ? 171.5 : 163.5, e ? -90 : 90) }   // koukáš tam, kudy trasa pokračuje
const hryTrasaStav = server => {   // jiné trasy pryč, dnešní postavit
  let ted_ = hryTrasa(); HRY_TR.forEach((t, i) => { if (i !== ted_) t.forEach(b => hryBlok(b[0], b[1], b[2], 'air')) })
  HRY_TR[ted_].forEach(b => hryBlok(b[0], b[1], b[2], b[3])); D.hryTrasa = ted_
}
const hryTrasaStoji = server => {
  let t = HRY_TR[hryTrasa()], m = D.mesto, l = svet(server); if (!t.length) return true
  return D.hryTrasa === hryTrasa() && [0, Math.floor(t.length / 2), t.length - 1].every(i => String(l.getBlock(m[0] + t[i][0], m[1] + t[i][1] - 1, m[2] + t[i][2]).id) === hryId(t[i][3]))
}
HRY.parkour = {
  jm: 'Parkour věž', znak: '⛰', ik: 'minecraft:rabbit_foot', jed: ' s', mensi: true, volna: true, zona: HRY_VEZZONA,
  pravidla: ['Vyskákej nahoru, čas běží od startu.', 'Po pádu se vrátíš podle obtížnosti.', 'Každý den je jiná trasa.'],
  vstup: (p, h) => {
    if (Object.keys(HRY_B.parkour.hraci).length === 1 && !hryTrasaStoji(p.server)) hryTrasaStav(p.server)
    h.vstup = ted(); h.bod = 0; h.od = 0; h.zem = 0; h.misto = null; hryNaBod(p, h); hryTitul(p, 'Až budeš chtít', 'green', 'Čas se spustí, jak opustíš start', 40); hryZvuk(p, 'block.note_block.pling', 1.5)
  },
  znovu: (p, h) => { h.misto = null; h.bod = 0; h.od = 0; h.zem = 0; h.vstup = ted(); hryNaBod(p, h); hryRekni(h, 'Znovu od začátku', 'green') },
  krok: (server, B, t) => {
    B.lidi.forEach(q => {
      let h = q.h, p = q.p, r = hryR(p)
      if (t - h.vstup > 900000) { hryVyrad(server, 'parkour', q.u, p, 'Čtvrthodina je pryč, zkus to znovu od začátku.'); h.hotovo = true; hryVen(p, 'parkour'); return }
      if (t < h.klid - 400) return
      if (!h.od) { if (!hryNaOchozu(r, 0)) { h.od = t; hryZvuk(p, 'block.note_block.hat', 1.4) } return }
      if (h.obt === 0) {   // lehká: po pádu zpátky na poslední místo, kde stál
        if (h.misto && r.y < h.misto[1] - 2.2) { let m_ = h.misto; hryTp(p, h, m_[0], m_[1], m_[2]); hryRekni(h, 'Nevadí, zkus to znovu', 'yellow', 1200); hryZvuk(p, 'entity.enderman.teleport', 1.3); return }
        if (p.onGround() && r.y > 0.4 && !p.isShiftKeyDown()) h.misto = [r.x, r.y + 0.02, r.z]
      }
      if (h.bod === 0) { h.zem = r.y < 0.4 ? h.zem + 1 : 0; if (h.zem > 5) { h.od = 0; h.zem = 0; hryNaBod(p, h); hryRekni(h, 'Znovu od startu, čas se vynuloval', 'yellow', 1500); return } }
      if (hryNaOchozu(r, h.bod + 1)) {
        h.bod++
        if (h.bod < 5) { hryRekni(h, 'Bod ' + h.bod + ' ze 4   ' + hrySek(t - h.od) + ' s', 'gold', 1500); hryZvuk(p, 'block.note_block.bell', 1 + h.bod * 0.15); return }
        h.body = Math.round((t - h.od) / 10) / 100; hryVysledek(p, h, 'parkour', B); delete B.hraci[q.u]
        hryTitul(p, h.body.toFixed(2).replace('.', ',') + ' s', 'gold', 'Jsi nahoře!', 60); hryZvuk(p, 'ui.toast.challenge_complete')
        svet(server).spawnParticles(Castice.FIREWORK, true, p.x, p.y + 1, p.z, 0.6, 0.8, 0.6, 40, 0.1)
        let u = q.u; server.scheduleInTicks(80, () => { if (!zivy()) return; let x = hrac(server, u); if (x && jeOW(x.level) && !(HRY_B.parkour && HRY_B.parkour.hraci[u]) && hryV(hryR(x), HRY_VEZZONA) && hryR(x).y > 20) hryVen(x, 'parkour') })
        return
      }
      if (h.obt === 2 && h.bod > 0 && r.y < h.bod * 5 - 1.6) { h.bod = 0; h.od = 0; h.zem = 0; h.vstup = t; hryNaBod(p, h); hryRekni(h, 'Pád! Těžká se leze na jeden zátah', 'red', 2000); hryZvuk(p, 'entity.enderman.teleport', 0.8); return }
      if (h.bod > 0 && r.y < h.bod * 5 - 1.6) { hryNaBod(p, h); hryRekni(h, 'Zpátky na bod ' + h.bod, 'yellow', 1200); hryZvuk(p, 'entity.enderman.teleport', 1.3) }
    })
    return false
  },
  radek: (B, h, t) => h.od ? st(hrySek(t - h.od) + ' s', 'gold').append(st('   bod ' + h.bod + ' ze 4', 'white')) : st('Trasa: ' + HRY_TRNAZEV[hryTrasa()] + ', ' + HRY_OBT[h.obt].mala, 'aqua').append(st('   vyskoč ze startu a čas běží', 'gray'))
}
MODULY.okna.bb_menu_parkour_dolu = p => { if (!IN_HRA[String(p.uuid)]) hryVen(p, 'parkour') }

// ----- okna -----
const HRY_POPIS = {   // čím se obtížnosti liší, dva krátké řádky
  krtci: [['Krtci koukají déle', 'a kotlíků je málo.'], ['Postupně to zrychluje.'], ['Krtci hned mizí', 'a kotlíků je hodně.']],
  podlaha: [['Víc času na hledání.'], ['Postupně to zrychluje, pak', 'si barvy musíš pamatovat.'], ['Rychle a nápis klame:', 'platí slovo, ne jeho barva.']],
  hlava: [['Malé obrazce', 'a víc času.'], ['Obrazce postupně rostou.'], ['Velké obrazce, víc barev', 'a málo času.']],
  zed: [['Pomalé zdi, velké díry', 'a pět srdíček.'], ['Postupně to zrychluje,', 'máš tři srdíčka.'], ['Rychlé zdi, úzké díry', 'a tři srdíčka.']],
  parkour: [['Po pádu se vrátíš tam,', 'kde jsi naposledy stál/a.'], ['Po pádu se vrátíš', 'na poslední bod.'], ['Pád = znovu od začátku.']]
}
const hryOkno = (p, k) => {
  let H = HRY[k], B = HRY_B[k], u = String(p.uuid), ja = B && B.hraci[u] && !B.hraci[u].hotovo, bezi = B && B.stav === 'hra' && !H.volna, ceka = B && B.stav === 'cekani'; nacti(p.server)
  otevri(p, Text.of(H.jm), 3, g => {
    ram(g, 3)
    HRY_OBT.forEach((O, o) => {
      let moje = B && (H.volna ? ja && B.hraci[u].obt === o : B.obt === o), sam = ja && Object.keys(B.hraci).length === 1, jde = !bezi && (!ceka || moje && !ja || !moje && sam)
      let dole = bezi ? st('Bude volno nejdéle za ' + Math.max(1, Math.ceil((B.do - ted()) / 1000)) + ' s', 'gray') : ceka && moje ? st(ja ? 'Už jsi přihlášený/á' : 'Klikni a přidáš se', 'green') : ceka && !sam ? st('Teď se přihlašuje ' + HRY_OBT[B.obt].mala, 'gray') : st(H.volna && ja ? 'Klikni a začneš od začátku' : ceka ? 'Klikni a změníš obtížnost' : 'Klikni a jdeme na to', 'green')
      let v = vec(O.ik, O.jm, jde || moje ? O.c : 'gray', HRY_POPIS[k][o].concat(ceka && moje ? [st('Přihlášení: ' + Object.keys(B.hraci).map(x => B.hraci[x].jm).join(', '), 'aqua')] : []).concat([st(' ')]).concat(hraPoradi(hryKlic(k, o), 3)).concat([st(' '), dole]))
      if (moje) v.set('minecraft:enchantment_glint_override', true)
      tlac(g, 3 + o, 1, v, () => hryPrihlas(p, k, false, o))
    })
    tlac(g, 1, 1, vec('minecraft:book', 'Jak se hraje', 'aqua', H.pravidla.concat(H.volna ? ['Dnes: trasa ' + HRY_TRNAZEV[hryTrasa()] + '.'] : [(H.ms === 60000 ? 'Minuta' : 'Minuta a půl') + ', zdarma, až čtyři hráči.']).concat(FER_VETA())))
    let mistri = []; HRY_OBT.forEach((O, o) => { let q = poradi(hryDen(D).vse[hryKlic(k, o)], hraMensi(k), 1)[0]; mistri.push(st(O.jm + ': ', O.c).append(st(q ? q.jm + ' ' + hraBody(k, q.b) : 'zatím nikdo', 'white'))) })
    tlac(g, 7, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', mistri.concat(['Pořadí je u každé obtížnosti.'])))
    if (ja) tlac(g, 0, 2, vec('minecraft:oak_door', 'Odejít ze hry', 'red', ['Výsledek se nezapíše.']), () => { p.closeMenu(); hryOdejdi(p, k) })
    zavri(g, 8, 2, p)
  })
}
const hryOdejdi = (p, k) => { let u = String(p.uuid), b = HRY_B[k], byl = b && b.stav === 'hra'; hryVyrad(p.server, k, u, p, 'Tak zase příště.'); if (IN_HRA[u] === k) pustHrace(u); if (byl) hryVen(p, k) }
Object.keys(HRY).forEach(k => { HRY_OBT.forEach((O, o) => { HRY_INFO[hryKlic(k, o)] = { jm: HRY[k].jm + ' (' + O.mala + ')', mensi: !!HRY[k].mensi, jed: HRY[k].jed, zakl: k } }); HRY_INFO[k].obt = HRY_OBT.map(O => [O.k, O.jm, O.c]); HRY_ODCHOD[k] = p => hryOdejdi(p, k); MODULY.okna['bb_menu_' + k] = p => hryOkno(p, k) })

// ----- napojení na jádro -----
const hryVycisti = server => {   // po pádu serveru mohlo zůstat hřiště rozehrané
  HRY_CISTO = true; hryUklidEnt(server)
  if (!HRY_B.podlaha) hryPodlahaKlid(); if (!HRY_B.hlava) hryStenyKlid()
}
const hryUHriste = server => { let v = false; server.players.forEach(p => { if (jeOW(p.level)) { let r = hryR(p); if (Math.abs(r.x + 68) < 60 && Math.abs(r.z - 160) < 60) v = true } }); return v }
MODULY.tik.push(server => {
  if (!D || !D.mesto) return
  if (HRY_FRONTA.length) hryStav(server)
  for (let k in HRY_B) {
    let B = HRY_B[k]
    try { hryKrok(server, k); B.chyb = 0 } catch (e) { if (!B.chyb) console.error('bombovo_mesto: hra ' + k + ': ' + e); B.chyb = (B.chyb || 0) + 1 }
    if (HRY_B[k] === B && (B.chyb > 40 || !HRY[k].volna && B.stav === 'hra' && ted() > B.do + 45000)) { console.error('bombovo_mesto: hra ' + k + ' uvízla, končím ji'); delete HRY_B[k]; hryPrerus(server, k, B) }
  }
  if (server.tickCount % 100 !== 50 || !hryUHriste(server)) return
  if (server.tickCount % 200 === 50) { HRA_STRIDA++; for (let k in HRY) hraTabule(server, k) }   // tabule po deseti vteřinách ukáže další obtížnost
  if (!HRY_CISTO) hryVycisti(server)
  if (HRY_FRONTA.length || HRY_B.parkour || hryTrasaStoji(server)) return
  let leze = false; server.players.forEach(p => { if (jeOW(p.level)) { let r = hryR(p); if (r.y > 0.5 && hryV(r, HRY_VEZZONA)) leze = true } })
  if (!leze) hryTrasaStav(server)
})
const hryPrerus = (server, k, B) => {
  try { if (HRY[k].uklid) HRY[k].uklid(server, B) } catch (e) { console.error('bombovo_mesto: hry: ' + e) }
  Object.keys(B.hraci).forEach(u => { if (B.hraci[u].hotovo) return; pustHrace(u); let p = hrac(server, u); if (p) { pokyn(p, Text.yellow('Hra se přerušila, zkus to za chvilku znovu.')); if (B.stav === 'hra' && p.isAlive() && jeOW(p.level)) hryVen(p, k) } })
}
const hryUklid = server => {
  let b = HRY_B; HRY_B = {}; HRY_FRONTA = []; HRY_CISTO = false
  if (!D || !D.mesto) return
  for (let k in b) hryPrerus(server, k, b[k])
  hryUklidEnt(server)
}
MODULY.uklid.push(hryUklid)
const hryPryc_ = p => { let u = String(p.uuid); for (let k in HRY_B) if (HRY_B[k].hraci[u]) hryVyrad(p.server, k, u) }
MODULY.odchod.push(hryPryc_)
MODULY.smrt.push(hryPryc_)
MODULY.prichod.push(p => {   // kdo se odpojil nahoře, ten se po návratu ocitne bezpečně dole
  let u = String(p.uuid)
  p.server.scheduleInTicks(20, () => {
    let x = zivy() && D && D.mesto ? hrac(p.server, u) : null; if (!x || !x.isAlive() || !jeOW(x.level) || IN_HRA[u] || x.isCreative()) return
    let r = hryR(x), kde = null; if (r.y > 45 || r.y < -2) return
    if (hryV(r, [-91, 165, -74, 182, -2, 6])) kde = 'podlaha'; else if (hryV(r, [-71, 167, -60, 182, -2, 9])) kde = 'zed'; else if (r.y > 2 && hryV(r, HRY_VEZZONA)) kde = 'parkour'
    if (kde) hryVen(x, kde)
  })
})
MODULY.kde.push(['krtci', 'Krtci', 'bombovo:plys_m_krecek', 'Minuta bouchání. Obsluhuje Krtkař Toník.', [-87, 1, 161, 116]])
MODULY.kde.push(['hlava', 'Stavba z hlavy', 'minecraft:painting', 'Zapamatuj si obrazec. Obsluhuje Kantorka Julie.', [-89, 1, 147, 180]])
MODULY.kde.push(['podlaha', 'Barevná podlaha', 'chipped:light_blue_glazed_terracotta_smooth_tiles', 'Stůj na správné barvě. Obsluhuje Malíř Oldřich.', [-83, 1, 162, 0]])
MODULY.kde.push(['zed', 'Zeď s dírou', 'minecraft:bricks', 'Projdi otvorem. Obsluhuje Zedník Matouš.', [-66, 1, 163, 0]])
MODULY.kde.push(['parkour', 'Parkour věž', 'minecraft:rabbit_foot', 'Na čas, každý den jiná trasa. Obsluhuje Lezec Ota.', [-55, 1, 158, 0]])
MODULY.mista.push(['Hřiště', 'bombovo:plys_m_krecek', -49, 1, 158])
// Zkoušení: /mesto modul hry <krtci|podlaha|hlava|zed|parkour> [vteřin] [od kolikátého kola] | konec | uklid | trasa <1-3|0>
MODULY.prikazy.hry = (p, text) => {
  let a = String(text || '').trim().split(/\s+/), k = a[0], n = Number(a[1])
  if (HRY[k]) {
    if (HRY_B[k] && HRY_B[k].stav === 'cekani') { HRY_B[k].do = 0; return }
    if (!hryPrihlas(p, k, true, Number(a[3] || 2) - 1)) return
    if (n > 0 && HRY[k].ms) HRY_B[k].delka = n * 1000
    if (Number(a[2]) > 0) HRY_B[k].odKola = Number(a[2]); return
  }
  if (k === 'konec') { for (let q in HRY_B) if (HRY[q].volna) Object.keys(HRY_B[q].hraci).forEach(u => hryVyrad(p.server, q, u, hrac(p.server, u), 'Ukončeno.')); else hryKonec(p.server, q); p.tell(Text.green('Rozehrané hry skončily.')); return }
  if (k === 'uklid') { hryUklid(p.server); hryVycisti(p.server); hryTrasaStav(p.server); p.tell(Text.green('Hřiště je uklizené.')); return }
  if (k === 'trasa') { HRY_NUCENA = n >= 1 && n <= 3 ? n - 1 : -1; hryTrasaStav(p.server); p.tell(Text.green('Trasa: ' + HRY_TRNAZEV[hryTrasa()])); return }
  p.tell(Text.yellow('/mesto modul hry krtci | podlaha | hlava | zed | parkour [vteřin] [kolo] [obtížnost 1-3], konec, uklid, trasa 1-3'))
}

// ---------- STAVBY1: DŮLNÍ DRÁHA, RUSKÉ KOLO, PRASTROM ----------
// Bloky a výpočty dodává /tmp/v4/gen_stavby1.py (tam je i ověření trati). Souřadnice jsou vůči městu; "výška" = vzdálenost od trávy, blok y má výšku y-1 až y.
const S1 = /*S1*/{"trat":[[-72,2,-40],[-73,2,-40],[-74,2,-40],[-75,2,-40],[-76,2,-40],[-77,2,-40],[-78,2,-40],[-79,2,-40],[-80,2,-40],[-80,2,-41],[-80,2,-42],[-80,3,-43],[-80,4,-44],[-80,5,-45],[-80,6,-46],[-80,7,-47],[-80,8,-48],[-80,9,-49],[-80,10,-50],[-80,11,-51],[-80,12,-52],[-80,13,-53],[-80,14,-54],[-80,15,-55],[-80,16,-56],[-80,16,-57],[-80,16,-58],[-80,15,-59],[-80,14,-60],[-80,14,-61],[-80,14,-62],[-80,14,-63],[-80,14,-64],[-80,14,-65],[-80,14,-66],[-80,14,-67],[-79,14,-67],[-78,14,-67],[-77,14,-67],[-76,14,-67],[-75,14,-67],[-74,13,-67],[-73,12,-67],[-72,12,-67],[-71,13,-67],[-70,14,-67],[-69,14,-67],[-68,14,-67],[-67,14,-67],[-66,14,-67],[-65,14,-67],[-65,14,-66],[-65,14,-65],[-65,14,-64],[-65,13,-63],[-65,12,-62],[-65,11,-61],[-65,10,-60],[-65,9,-59],[-65,8,-58],[-65,7,-57],[-65,6,-56],[-65,5,-55],[-65,4,-54],[-65,3,-53],[-65,3,-52],[-65,4,-51],[-65,5,-50],[-65,6,-49],[-65,7,-48],[-65,8,-47],[-65,9,-46],[-65,10,-45],[-65,10,-44],[-66,10,-44],[-67,10,-44],[-68,10,-44],[-69,10,-44],[-70,9,-44],[-71,8,-44],[-72,8,-44],[-73,9,-44],[-74,10,-44],[-75,10,-44],[-76,10,-44],[-77,10,-44],[-77,10,-45],[-77,10,-46],[-77,9,-47],[-77,8,-48],[-77,7,-49],[-77,6,-50],[-77,5,-51],[-77,5,-52],[-77,5,-53],[-77,6,-54],[-77,7,-55],[-77,8,-56],[-77,9,-57],[-77,9,-58],[-77,9,-59],[-77,9,-60],[-77,9,-61],[-77,9,-62],[-77,9,-63],[-77,9,-64],[-76,9,-64],[-75,9,-64],[-74,9,-64],[-73,9,-64],[-72,9,-64],[-71,9,-64],[-70,9,-64],[-69,9,-64],[-68,9,-64],[-68,9,-63],[-68,9,-62],[-68,9,-61],[-68,8,-60],[-68,7,-59],[-68,6,-58],[-68,6,-57],[-68,6,-56],[-68,6,-55],[-68,6,-54],[-68,6,-53],[-68,6,-52],[-68,6,-51],[-68,6,-50],[-68,6,-49],[-68,6,-48],[-68,6,-47],[-69,6,-47],[-70,6,-47],[-71,6,-47],[-72,6,-47],[-73,6,-47],[-74,6,-47],[-74,6,-48],[-74,6,-49],[-74,6,-50],[-74,5,-51],[-74,4,-52],[-74,3,-53],[-74,2,-54],[-74,2,-55],[-74,2,-56],[-74,2,-57],[-74,2,-58],[-74,2,-59],[-74,2,-60],[-73,2,-60],[-72,2,-60],[-71,2,-60],[-71,2,-59],[-71,2,-58],[-71,2,-57],[-71,2,-56],[-71,2,-55],[-71,2,-54],[-71,2,-53],[-71,2,-52],[-71,2,-51],[-71,2,-50],[-71,2,-49],[-71,2,-48],[-71,2,-47],[-71,2,-46],[-71,2,-45],[-71,2,-44],[-71,2,-43],[-71,2,-42],[-71,2,-41],[-71,2,-40]],"tvar":"111111119022222222222222000330000006111115544111117000222222222223333333081111445511190033333022220000000611111111700022200000000008111119000333300000611700000000000000000008","nap":[0,1,2,5,11,13,15,17,19,21,23,25,30,40,43,45,65,67,69,71,75,81,95,97,100,110,115,125,130,135,140,145,155,160,165,170],"terce":[[-70,5,-55,2],[-78,14,-55,1],[-68,11,-56,1],[-70,5,-50,2],[-74,6,-57,2],[-73,14,-58,2],[-74,9,-46,1],[-71,6,-60,2],[-79,10,-43,1],[-77,12,-65,1],[-68,10,-50,1],[-78,13,-60,1],[-72,16,-53,2],[-72,18,-57,2],[-67,8,-45,1],[-78,8,-52,1],[-70,11,-66,1],[-74,9,-60,1],[-73,13,-47,1],[-66,12,-65,1],[-80,8,-58,1],[-76,12,-51,1],[-74,11,-68,1],[-70,5,-43,1]],"dily":[["waxed_oxidized_copper",11.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",33.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",56.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",78.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",101.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",123.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",146.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",168.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",191.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",213.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",236.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",258.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",281.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",303.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_oxidized_copper",326.25,12.2,4.941,0.44,0.34,-1.45,8],["white_wool",348.75,12.2,4.941,0.44,0.34,-1.45,8],["waxed_cut_copper",22.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",67.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",112.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",157.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",202.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",247.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",292.5,5.4,4.598,0.3,0.24,-1.45,8],["waxed_cut_copper",337.5,5.4,4.598,0.3,0.24,-1.45,8],["iron_block",0.0,0,0.17,24.4,0.17,-1.45,8],["iron_block",22.5,0,0.17,24.4,0.17,-1.45,8],["iron_block",45.0,0,0.17,24.4,0.17,-1.45,8],["iron_block",67.5,0,0.17,24.4,0.17,-1.45,8],["iron_block",90.0,0,0.17,24.4,0.17,-1.45,8],["iron_block",112.5,0,0.17,24.4,0.17,-1.45,8],["iron_block",135.0,0,0.17,24.4,0.17,-1.45,8],["iron_block",157.5,0,0.17,24.4,0.17,-1.45,8],["waxed_oxidized_copper",11.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",33.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",56.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",78.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",101.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",123.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",146.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",168.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",191.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",213.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",236.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",258.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",281.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",303.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_oxidized_copper",326.25,12.2,4.941,0.44,0.34,1.45,8],["white_wool",348.75,12.2,4.941,0.44,0.34,1.45,8],["waxed_cut_copper",22.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",67.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",112.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",157.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",202.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",247.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",292.5,5.4,4.598,0.3,0.24,1.45,8],["waxed_cut_copper",337.5,5.4,4.598,0.3,0.24,1.45,8],["iron_block",0.0,0,0.17,24.4,0.17,1.45,8],["iron_block",22.5,0,0.17,24.4,0.17,1.45,8],["iron_block",45.0,0,0.17,24.4,0.17,1.45,8],["iron_block",67.5,0,0.17,24.4,0.17,1.45,8],["iron_block",90.0,0,0.17,24.4,0.17,1.45,8],["iron_block",112.5,0,0.17,24.4,0.17,1.45,8],["iron_block",135.0,0,0.17,24.4,0.17,1.45,8],["iron_block",157.5,0,0.17,24.4,0.17,1.45,8],["ochre_froglight",0.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",22.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",45.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",67.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",90.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",112.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",135.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",157.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",180.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",202.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",225.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",247.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",270.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",292.5,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",315.0,12.25,0.5,0.5,3.5,0,15],["ochre_froglight",337.5,12.25,0.5,0.5,3.5,0,15],["waxed_copper_block",0,0,3.1,3.1,3.3,0,8],["waxed_copper_block",45,0,3.1,3.1,3.28,0,8]],"kab":[[["dark_oak_planks",-1.15,-0.45,-1.05,2.3,0.12,2.1],["@_wool",-1.15,-0.35,-1.05,2.3,0.8,0.1],["@_wool",-1.15,-0.35,0.95,2.3,0.8,0.1],["@_wool",-1.15,-0.35,-0.95,0.1,0.8,1.9000000000000001],["@_wool",1.05,-0.35,-0.95,0.1,0.8,1.9000000000000001],["smooth_quartz",-1.275,1.45,-1.15,2.55,0.14,2.3000000000000003],["@_wool",-0.75,1.59,-0.7,1.5,0.2,1.4],["waxed_copper_block",-0.06,0.45,-1.05,0.12,1.02,0.12],["waxed_copper_block",-0.06,0.45,0.93,0.12,1.02,0.12],["iron_block",-0.1,1.7,-0.1,0.2,0.45,0.2],["spruce_planks",-1.025,-0.33,-0.3,2.05,0.33,0.6]]],"barvy":["pink","cyan","yellow","white","pink","cyan","lime","orange"],"osa":[71.5,15.0,127.5,12.2,2.0],"sachta":[-77,70],"patra":[35,29,23,17,11,5],"druhy":["flowering_azalea_leaves[persistent=true]","mangrove_roots","brown_mushroom_block","moss_block","honeycomb_block","azalea_leaves[persistent=true]"],"diry":[[[2,1],[-1,2],[-2,-1],[-1,1],[1,2],[2,-1]],[[0,-2],[2,0],[0,2],[2,0],[1,-2],[-2,-1]],[[-2,1],[1,2],[2,-1],[1,2],[-2,1],[-1,-2]]],"kruhy":[[[2,35.5,1],[0.5,32.2,1.5],[-1,29.5,2],[-2,23.5,-1],[-1.5,20.2,0.0],[-1,17.5,1],[1,11.5,2],[1.5,8.2,0.5],[2,5.5,-1]],[[0,35.5,-2],[1.0,32.2,-1.0],[2,29.5,0],[0,23.5,2],[1.0,20.2,1.0],[2,17.5,0],[1,11.5,-2],[-0.5,8.2,-1.5],[-2,5.5,-1]],[[-2,35.5,1],[-0.5,32.2,1.5],[1,29.5,2],[2,23.5,-1],[1.5,20.2,0.5],[1,17.5,2],[-2,11.5,1],[-1.5,8.2,-0.5],[-1,5.5,-2]]]}/*KONEC*/
const KOLO_JIZDA = true          // false: kabinky se točí naprázdno a nahoru na plošinu jezdí jen výtah
const KOLO_OTACKA = 1800         // tiků na otočku (90 s)
const S1Nbt = Java.loadClass('net.minecraft.nbt.TagParser')
const S1_TAGY = ['bb_docasne_draha', 'bb_docasne_kolo', 'bb_docasne_strom']
let S1_TVORIM = false            // jen když je true, smějí dočasné entity vzniknout (jinak jde o zbytek po pádu serveru a hned zmizí)
let S1_TEST = false              // /mesto modul draha test: chovej se, jako by stavby byly hotové
const s1Stoji = k => !!(D && D.mesto) && (S1_TEST || maVelkou(k))

VELKE.push(
  { k: 'draha', jm: 'Důlní dráha', kde: [-64, 1, -39, 90], ik: 'minecraft:powered_rail', popis: ['Dřevěná horská dráha přes horu', 'a starý důl, dvě kola na jízdu.'], dar: ['Z vozíku se střílí na terče.', 'Luk půjčíme, rekord je na den i navždy.'], plys: ['m_draha', 'Medvěd horník'],
    mat: { 'minecraft:birch_log': 8192, 'minecraft:cobblestone': 8192, 'minecraft:rail': 4096, 'minecraft:scaffolding': 4096, 'minecraft:terracotta': 4096, 'minecraft:packed_mud': 2048, 'minecraft:powered_rail': 1024, 'minecraft:hay_block': 1024, 'create:metal_girder': 1024, 'minecraft:target': 512 } },
  { k: 'kolo', jm: 'Ruské kolo', kde: [57, 1, 128, -90], ik: 'minecraft:pink_dye', popis: ['Točí se, svítí a z kabinky', 'je vidět celé město.'], dar: ['Svézt se může kdokoliv a kdykoliv.', 'Nahoře si pustíš ohňostroj.'], plys: ['m_kolo', 'Medvěd pouťák'],
    mat: { 'mekanism:ingot_steel': 4096, 'create:iron_sheet': 4096, 'create:shaft': 4096, 'create:zinc_ingot': 4096, 'minecraft:white_terracotta': 4096, 'create:white_sail': 2048, 'minecraft:slime_ball': 2048, 'minecraft:pink_dye': 2048, 'minecraft:cyan_dye': 2048, 'minecraft:redstone_lamp': 1024 } },
  { k: 'strom', jm: 'Prastrom', kde: [-67, 1, 70, 90], ik: 'minecraft:flowering_azalea', popis: ['Obří strom s domkem v koruně', 'a dutým kmenem až do jezírka.'], dar: ['Lesník dá každému jednou denně', 'sazenici nebo květinu.', 'Kmenem se dá skákat o rekord.'], plys: ['m_strom', 'Medvěd lesník'],
    mat: { 'minecraft:oak_log': 8192, 'minecraft:moss_block': 8192, 'minecraft:bone_meal': 8192, 'minecraft:jungle_log': 4096, 'minecraft:vine': 4096, 'farmersdelight:tree_bark': 4096, 'minecraft:glow_berries': 2048, 'minecraft:apple': 2048, 'farmersdelight:rope': 2048, 'minecraft:honey_bottle': 512 } }
)
HRY_INFO.draha = { jm: 'Důlní dráha', mensi: false, jed: ' b.' }
HRY_INFO.strom = { jm: 'Skok kmenem', mensi: false, jed: ' b.' }

// Entita z příkazové podoby NBT, místo je ve městě (jako summon): střed bloku x, výška nad trávou, střed bloku z.
const s1Entita = (server, typ, x, y, z, nbt, k) => {
  let e = svet(server).createEntity('minecraft:' + typ)
  e.mergeNbt(S1Nbt.parseTag('{Tags:["bb_docasne_' + k + '"' + (nbt.tagy || '') + ']' + (nbt.nbt ? ',' + nbt.nbt : '') + '}'))
  e.setPosition(D.mesto[0] + 0.5 + x, D.mesto[1] + y, D.mesto[2] + 0.5 + z)
  S1_TVORIM = true
  try { e.spawn() } finally { S1_TVORIM = false }
  return e
}
EntityEvents.spawned(event => {
  if (S1_TVORIM) return
  let t = event.entity.getTags(); if (t.isEmpty()) return
  if (t.contains(S1_TAGY[0]) || t.contains(S1_TAGY[1]) || t.contains(S1_TAGY[2])) event.cancel()
})
const s1Zahod = e => { if (e && !e.isRemoved()) e.discard() }
const s1Zvuk = (p, z, vyska) => p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + z + ' master @s ~ ~ ~ 0.8 ' + vyska)
// Vysadí hráče z vozítka a postaví ho na bezpečné místo.
const s1Domu = (p, kam) => { if (p.isPassenger()) p.stopRiding(); p.resetFallDistance(); if (p.isAlive()) presun(p, kam[0], kam[1], kam[2], kam[3]) }
const s1Pust = (p, k) => { p.removeTag('bb_s1_' + k); pustHrace(String(p.uuid)) }
const s1Zaber = (p, k) => { if (zaberHrace(p, k) === false) return false; p.addTag('bb_s1_' + k); return true }
const s1Muze = (p, k, jmeno) => {   // společné podmínky pro vstup
  let u = String(p.uuid)
  if (!s1Stoji(k)) { pokyn(p, Text.yellow(jmeno + ' ještě nestojí.')); return false }
  if (!p.isAlive() || IN_HRA[u]) { pokyn(p, Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return false }
  if (p.isPassenger()) { pokyn(p, Text.yellow('Nejdřív vystup.')); return false }
  return true
}

// ----- DŮLNÍ DRÁHA -----
const DRAHA_KOL = 2, DRAHA_STANICE = [-72, 2, -39, 180], DRAHA_LIDI = 4
const DRAHA_TVARY = ['north_south', 'east_west', 'ascending_north', 'ascending_south', 'ascending_east', 'ascending_west', 'south_east', 'south_west', 'north_west', 'north_east']
const DRAHA_POLE = {}, DRAHA_NAP = {}, DRAHA_TERC = {}
S1.trat.forEach((q, i) => { DRAHA_POLE[q.join(',')] = i })
S1.nap.forEach(i => { DRAHA_NAP[i] = true })
S1.terce.forEach((q, i) => { DRAHA_TERC[q[0] + ',' + q[1] + ',' + q[2]] = i })
let DR = null   // { stav: cekani | jizda, do, od, hraci: {u: {...}}, terce: {index: do kdy je zakrytý}, dnes: {index: true} }
// Terče se každý den přestaví: hraje se na 16 z 24, zbytek je zakrytý senem.
const drahaDnes = () => {
  let f = nahoda(cisloDne() * 131 + 17), v = S1.terce.map((q, i) => [f(), i]).sort((a, b) => a[0] - b[0]).slice(0, 16), o = {}
  v.forEach(q => { o[q[1]] = true }); return o
}
const drahaTerc = (server, i, on) => { let q = S1.terce[i]; vOW(server, 'setblock ' + vMistoBloku(q[0], q[1], q[2]) + ' ' + (on ? 'minecraft:target' : 'minecraft:hay_block[axis=y]')) }
// Zkontroluje celou trať a opraví, co nesedí (třeba kolej, které hra při stavbě přehodila tvar). Vrací počet oprav.
const drahaKoleje = server => {
  let l = svet(server), m = D.mesto, n = 0
  S1.trat.forEach((q, i) => {
    let b = l.getBlock(m[0] + q[0], m[1] + q[1] - 1, m[2] + q[2]), id = DRAHA_NAP[i] ? 'minecraft:powered_rail' : 'minecraft:rail', tvar = DRAHA_TVARY[Number(S1.tvar.charAt(i))]
    let je = String(b.id) === id ? String(b.properties.shape || b.properties.get && b.properties.get('shape')) : ''
    if (je === tvar) return
    n++; vOW(server, 'setblock ' + vMistoBloku(q[0], q[1], q[2]) + ' ' + id + '[shape=' + tvar + (DRAHA_NAP[i] ? ',powered=true' : '') + ']')
  })
  return n
}
const drahaZde = p => { let m = D.mesto, a = p.x - m[0], c = p.z - m[2]; return jeOW(p.level) && a > -84 && a < -58 && c > -46 && c < -34 && p.y - m[1] < 9 && p.y - m[1] > -2 }
const drahaLuk = p => {
  p.give(Item.of('minecraft:bow[minecraft:custom_data={bb_strelnice:1b},minecraft:unbreakable={show_in_tooltip:false},minecraft:enchantments={levels:{"minecraft:infinity":1},show_in_tooltip:false},minecraft:enchantment_glint_override=false,minecraft:item_name=\'{"text":"Půjčený luk"}\']'))
  p.give(Item.of('minecraft:arrow[minecraft:custom_data={bb_strelnice:1b},minecraft:item_name=\'{"text":"Půjčený šíp"}\']'))
}
const drahaMaLuk = p => {
  let luk = false, sip = false
  for (let i = 0; i < p.inventory.getContainerSize(); i++) { let q = p.inventory.getItem(i); if (!q.isEmpty() && String(q.get('minecraft:custom_data') || '').indexOf('bb_strelnice') >= 0) { if (String(q.id) === 'minecraft:bow') luk = true; else sip = true } }
  return luk && sip
}
const drahaPrihlas = p => {
  let u = String(p.uuid); p.closeMenu()
  if (!s1Muze(p, 'draha', 'Důlní dráha')) return
  if (!drahaZde(p)) { pokyn(p, Text.yellow('Stoupni si do stanice.')); return }
  if (DR && DR.stav !== 'cekani') { pokyn(p, Text.gray('Vozíky jsou na trati, za chvilku jsou zpátky.')); return }
  if (DR && Object.keys(DR.hraci).length >= DRAHA_LIDI) { pokyn(p, Text.gray('Tahle jízda je plná, počkej na další.')); return }
  let volno = 0; for (let i = 0; i < 36; i++) if (p.inventory.getStackInSlot(i).isEmpty()) volno++
  if (volno < 2) { pokyn(p, Text.red('Udělej si v inventáři dvě volná místa na luk a šípy.')); return }
  let proc = strazStart(p); if (proc) { pokyn(p, Text.yellow(proc)); return }
  if (!s1Zaber(p, 'draha')) return
  if (!DR) {
    DR = { stav: 'cekani', do: ted() + 7000, hraci: {}, terce: {}, dnes: drahaDnes() }
    let oprav = drahaKoleje(p.server); if (oprav) console.info('bombovo_mesto: důlní dráha: opraveno kolejí ' + oprav)
    S1.terce.forEach((q, i) => drahaTerc(p.server, i, !!DR.dnes[i]))
    p.server.tell(zlata('⛏ ' + p.username + ' jde na důlní dráhu. ').append(Text.gray('Kdo je ve stanici, může se přidat.')))
  }
  DR.hraci[u] = { jm: String(p.username), stav: 'ceka', body: 0, zas: 0, serie: 0, poradi: Object.keys(DR.hraci).length }
  drahaLuk(p)
  p.setStatusMessage(st('Luk máš v inventáři. Terče v dole a daleké dávají dvojnásob.', 'yellow'))
}
const drahaOdjezd = (server, p, h) => {
  let q = S1.trat[1]
  if (p.isPassenger()) p.stopRiding()
  h.v = s1Entita(server, 'minecart', q[0], q[1] - 1 + 0.0625, q[2], { nbt: 'Invulnerable:1b' }, 'draha')
  p.startRiding(h.v, true); h.v.setDeltaMovement(new Vektor(-0.4, 0, 0))
  h.stav = 'jede'; h.i = 1; h.ujeto = 0; h.hnul = ted(); h.od = ted(); h.strceno = 0; h.zprava = 0
  s1Zvuk(p, 'minecraft:block.bell.use', '1.4'); p.setStatusMessage(st('Jedeme! Střílej na terče. (Shift = vystoupit)', 'green'))
}
// duvod: null = dojel, jinak proč jízda skončila (body se nepočítají)
const drahaKonec = (server, p, h, duvod) => {
  let u = String(p.uuid); delete DR.hraci[u]
  p.closeMenu(); vratLuk(p); s1Domu(p, DRAHA_STANICE); s1Zahod(h.v); h.v = null
  if (duvod) pokyn(p, Text.yellow(duvod))
  else if (h.body > 0) { naObraz(p, hryB(h.body), 'Konec jízdy, zásahů ' + h.zas); s1Zvuk(p, 'minecraft:entity.player.levelup', '1'); hraVysledek(p, 'draha', h.body, HRY_INFO.draha); ulozHned(server, p) }
  else naObraz(p, '', 'Tentokrát bez zásahu')
  s1Pust(p, 'draha')
}
const drahaUklid = server => {
  if (DR) for (let i in DR.terce) drahaTerc(server, Number(i), !!DR.dnes[i])
  let m = D.mesto; vOW(server, 'execute positioned ' + (m[0] - 84) + ' ' + (m[1] - 1) + ' ' + (m[2] - 71) + ' run kill @e[type=minecraft:arrow,dx=24,dy=28,dz=36]')
  DR = null
}
// Zásah: šíp z půjčeného luku. Postavy, hráče ani nic jiného nezraní.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.ProjectileImpactEvent', event => {
  if (!DR || DR.stav !== 'jizda') return
  let e = event.getProjectile(); if (String(e.type) !== 'minecraft:arrow') return
  let o = e.getOwner(), h = o && DR.hraci[String(o.uuid)]; if (!h) return
  let zbran = e.getWeaponItem(); if (!zbran || String(zbran.get('minecraft:custom_data') || '').indexOf('bb_strelnice') < 0) return
  let r = event.getRayTraceResult(), typ = String(r.getType())
  if (typ === 'ENTITY') { event.setCanceled(true); e.discard(); return }
  if (typ !== 'BLOCK' || h.stav !== 'jede') return
  let q = r.getBlockPos(), m = D.mesto, x = q.getX() - m[0], y = q.getY() - m[1] + 1, z = q.getZ() - m[2], i = DRAHA_TERC[x + ',' + y + ',' + z]
  if (i === undefined || !DR.dnes[i]) return
  event.setCanceled(true); e.discard()
  if (DR.terce[i]) return   // ještě je zakrytý po předchozím zásahu
  let k = r.getLocation(), od = [Math.abs(k.x() - q.getX() - 0.5), Math.abs(k.y() - q.getY() - 0.5), Math.abs(k.z() - q.getZ() - 0.5)].sort((a, b) => a - b)[1]
  let b = (od < 0.16 ? 5 : od < 0.32 ? 3 : 1) * S1.terce[i][3], stred = od < 0.16
  h.serie++; let navic = h.serie % 5 === 0; if (navic) b += 5
  h.body += b; h.zas++; h.zprava = ted() + 1200
  DR.terce[i] = ted() + 2500; DR.zakryt = (DR.zakryt || []).concat([i])
  o.setStatusMessage(st((stred ? 'Střed! ' : 'Zásah ') + '+' + b, stred ? 'gold' : 'green').append(st(navic ? '  (pátý zásah)' : '', 'aqua')).append(st('   celkem ' + h.body, 'white')))
  s1Zvuk(o, stred ? 'minecraft:block.note_block.bell' : 'minecraft:entity.arrow.hit_player', stred ? '1.6' : '1')
})
const drahaTik = server => {
  if (!DR) return
  let sek = server.tickCount % 20 === 0, us = Object.keys(DR.hraci)
  if (!us.length) { drahaUklid(server); return }
  if (DR.zakryt) { let v = DR.zakryt; DR.zakryt = null; v.forEach(i => { drahaTerc(server, i, false); let q = S1.terce[i], m = D.mesto; svet(server).spawnParticles(Castice.CRIT, true, m[0] + q[0] + 0.5, m[1] + q[1] - 0.5, m[2] + q[2] + 0.5, 0.4, 0.4, 0.4, 16, 0.3) }) }
  if (server.tickCount % 5 === 0) for (let i in DR.terce) if (DR.terce[i] < ted()) { delete DR.terce[i]; drahaTerc(server, Number(i), true) }
  if (DR.stav === 'cekani') {
    if (!sek && DR.do > ted()) return
    us.forEach(u => { let p = hrac(server, u), h = DR.hraci[u]; if (!p || !p.isAlive() || !drahaZde(p)) { if (p) { vratLuk(p); s1Pust(p, 'draha'); pokyn(p, Text.gray('Odešel/odešla jsi ze stanice.')) } else pustHrace(u); delete DR.hraci[u] } else p.setStatusMessage(st('Vozík přijede za ' + Math.max(0, Math.ceil((DR.do - ted()) / 1000)) + ' s', 'yellow')) })
    if (DR.do > ted()) return
    DR.stav = 'jizda'; DR.od = ted(); Object.keys(DR.hraci).sort((a, b) => DR.hraci[a].poradi - DR.hraci[b].poradi).forEach((u, i) => { DR.hraci[u].start = ted() + i * 3000 })
    return
  }
  let m = D.mesto, n = S1.trat.length
  us.forEach(u => {
    let p = hrac(server, u), h = DR.hraci[u]
    if (!p) { s1Zahod(h.v); delete DR.hraci[u]; pustHrace(u); return }
    if (!p.isAlive()) { p.stopRiding(); s1Zahod(h.v); vratLuk(p); s1Pust(p, 'draha'); delete DR.hraci[u]; return }
    if (h.stav === 'ceka') {
      if (!drahaZde(p)) { drahaKonec(server, p, h, 'Odešel/odešla jsi ze stanice.'); return }
      if (h.start <= ted()) drahaOdjezd(server, p, h); else if (sek) p.setStatusMessage(st('Jedeš za ' + Math.ceil((h.start - ted()) / 1000) + ' s', 'yellow'))
      return
    }
    let v = h.v, vuz = p.getVehicle()
    if (!v || v.isRemoved() || !vuz || String(vuz.uuid) !== String(v.uuid)) { drahaKonec(server, p, h, 'Vystoupil/a jsi za jízdy, body se nepočítají.'); return }
    let proc = strazTik(p, h, { vozidlo: true }); if (proc) { drahaKonec(server, p, h, proc); return }
    let a = Math.floor(v.x) - m[0], b = Math.floor(v.y + 0.01) - m[1] + 1, c = Math.floor(v.z) - m[2], i = DRAHA_POLE[a + ',' + b + ',' + c]
    if (i === undefined) i = DRAHA_POLE[a + ',' + (b - 1) + ',' + c]
    if (i !== undefined) { let d = (i - h.i + n) % n; if (d > 0 && d < 9) { h.i = i; h.ujeto += d; h.hnul = ted() } }
    if (h.ujeto >= n * DRAHA_KOL) { drahaKonec(server, p, h, null); return }
    if (ted() - h.hnul > 2000) {   // stojí nebo couvá: postrčit, a když to nepomůže, jízdu ukončit
      if (++h.strceno > 3 || i === undefined) { drahaKonec(server, p, h, 'Vozík se zasekl, vracím tě do stanice. Zkus to znovu.'); return }
      let q = S1.trat[(i + 1) % n]; h.i = i; h.hnul = ted(); v.setDeltaMovement(new Vektor((q[0] - a) * 0.4, 0, (q[2] - c) * 0.4))
    }
    if (ted() - h.od > 120000) { drahaKonec(server, p, h, 'Jízda trvala moc dlouho, vracím tě do stanice.'); return }
    if (sek && !drahaMaLuk(p)) { vratLuk(p); drahaLuk(p) }
    if (server.tickCount % 10 === 0 && h.zprava < ted()) p.setStatusMessage(st('Kolo ' + Math.min(DRAHA_KOL, 1 + Math.floor(h.ujeto / n)) + ' z ' + DRAHA_KOL, 'yellow').append(st('   body ' + h.body + '   zásahy ' + h.zas, 'white')))
  })
}
const oknoDraha = p => otevri(p, Text.of('Důlní dráha'), 3, g => {
  ram(g, 3)
  tlac(g, 4, 1, vec('minecraft:minecart', DR && DR.stav === 'cekani' ? 'Přidat se k jízdě' : 'Svézt se', 'gold', ['Dvě kola, zdarma. Luk ti půjčím.', 'Vejdou se až čtyři vozíky za sebou.', st('Klikni a jdeme na to', 'green')]), () => drahaPrihlas(p))
  tlac(g, 2, 1, vec('minecraft:book', 'Jak se hraje', 'aqua', ['Střílej z vozíku na terče.', 'Okraj 1, blíž středu 3, střed 5,', 'v dole a daleko dvojnásob. Pátý zásah +5.'].concat(FER_VETA())))
  tlac(g, 6, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', hraPoradi('draha')))
  zavri(g, 8, 2, p)
})

// ----- RUSKÉ KOLO -----
// Rám se otáčí změnou transformation (každý díl jednou za 82 tiků, tedy jeden díl na tik), kabinky se posouvají jako entity a díly kabinky na nich "jedou", takže se samy hýbat nemusí.
const KOLO_VYSTUP = [70, 1, 131, 180], KOLO_PLOSINA = [72, 15, 131, 180], KOLO_DOLE = [57, 1, 128, 90]
const KOLO_RAM = 82, KOLO_KAB = 20, KOLO_ROZBEH = 200
let KO = null            // { faze: stavim | toci | brzdi | stoji, ukoly, ram: [{e, d, f}], kab: [{e, f}], vse: [], t, a0 }
let KOLO_UHEL = 0, KOLO_BLIZKO = 0, KOLO_FRONTA = [], KOLO_JEZDCI = {}, KOLO_RAKETY = 0
const s1Cislo = v => (Math.round(v * 10000) / 10000) + 'f'
const koloUhel = t => KO.a0 + 360 / KOLO_OTACKA * (t < KOLO_ROZBEH ? t * t / (2 * KOLO_ROZBEH) : t - KOLO_ROZBEH / 2)   // plynulý rozjezd
const koloTvar = (d, uhel, trva) => {   // d = [blok, úhel, poloměr, šířka, výška, hloubka, z, jas]
  let q = (uhel + d[1]) % 360 * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), x = -d[3] / 2, y = -d[2] - d[4] / 2
  return (trva ? 'start_interpolation:0,interpolation_duration:' + trva + ',' : '') + 'transformation:{left_rotation:[0f,0f,' + s1Cislo(Math.sin(q / 2)) + ',' + s1Cislo(Math.cos(q / 2)) + '],right_rotation:[0f,0f,0f,1f],translation:[' + s1Cislo(c * x - s * y) + ',' + s1Cislo(s * x + c * y) + ',' + s1Cislo(d[6] - d[5] / 2) + '],scale:[' + s1Cislo(d[3]) + ',' + s1Cislo(d[4]) + ',' + s1Cislo(d[5]) + ']}'
}
const koloMisto = (i, uhel) => { let q = (uhel + i * 45) * Math.PI / 180, o = S1.osa; return [o[0] + o[3] * Math.sin(q), o[1] - o[3] * Math.cos(q) - o[4], o[2]] }
const koloPosun = (e, k, dx) => e.setPosition(D.mesto[0] + 0.5 + k[0] + (dx || 0), D.mesto[1] + k[1], D.mesto[2] + 0.5 + k[2])
const koloPostav = server => {
  server.runCommandSilent('kill @e[tag=bb_docasne_kolo]')
  KO = { faze: 'stavim', ukoly: [], ram: [], kab: [], vse: [], t: 0, a0: KOLO_UHEL }
  let o = S1.osa
  S1.dily.forEach((d, i) => KO.ukoly.push(() => {
    let e = s1Entita(server, 'block_display', o[0], o[1], o[2], { nbt: 'block_state:{Name:"minecraft:' + d[0] + '"},brightness:{sky:15,block:' + d[7] + '},view_range:4f,' + koloTvar(d, KO.a0, 0) }, 'kolo')
    KO.ram.push({ e: e, d: d, f: Math.floor(i * KOLO_RAM / S1.dily.length) }); KO.vse.push(e)
  }))
  S1.barvy.forEach((barva, i) => {
    let kab = { e: null, od: 0 }, k = koloMisto(i, KO.a0)
    KO.ukoly.push(() => {
      kab.e = s1Entita(server, 'item_display', k[0], k[1], k[2], { nbt: 'teleport_duration:' + (KOLO_KAB + 2) + ',view_range:4f' }, 'kolo'); kab.od = server.tickCount; KO.kab.push(kab); KO.vse.push(kab.e)
      let q = s1Entita(server, 'interaction', k[0], k[1], k[2], { tagy: ',"bb_menu_kolo_kab"', nbt: 'width:2.4f,height:1.6f,response:1b' }, 'kolo'); q.startRiding(kab.e, true); KO.vse.push(q)
    })
    S1.kab[0].forEach(d => KO.ukoly.push(() => {
      let e = s1Entita(server, 'block_display', k[0], k[1], k[2], { nbt: 'block_state:{Name:"minecraft:' + d[0].replace('@', barva) + '"},brightness:{sky:15,block:9},view_range:3f,transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[' + d.slice(1, 4).map(s1Cislo).join(',') + '],scale:[' + d.slice(4, 7).map(s1Cislo).join(',') + ']}' }, 'kolo')
      e.startRiding(kab.e, true); KO.vse.push(e)
    }))
  })
}
const koloVysad = (server, p, h, kam) => {   // kam = null: vystoupil sám, spustí se pomalu dolů
  delete KOLO_JEZDCI[h.u]; if (p) { p.stopRiding(); p.resetFallDistance(); if (kam) s1Domu(p, kam); else if (p.y - D.mesto[1] > 3) { p.potionEffects.add('minecraft:slow_falling', 500, 0, false, true); p.setStatusMessage(st('Pomalu se snášíš dolů.', 'aqua')) } s1Pust(p, 'kolo') } else pustHrace(h.u)
  s1Zahod(h.e)
}
const koloPryc = server => {
  Object.keys(KOLO_JEZDCI).forEach(u => koloVysad(server, hrac(server, u), KOLO_JEZDCI[u], KOLO_VYSTUP))
  KOLO_FRONTA.forEach(u => { let p = hrac(server, u); if (p) s1Pust(p, 'kolo'); else pustHrace(u) }); KOLO_FRONTA = []
  if (KO) { KO.vse.forEach(s1Zahod); KO = null }
  server.runCommandSilent('kill @e[tag=bb_docasne_kolo]')
}
const koloNastup = p => {
  let u = String(p.uuid); p.closeMenu()
  if (!s1Muze(p, 'kolo', 'Ruské kolo')) return
  if (!KO || KO.faze === 'stavim') { pokyn(p, Text.gray('Kolo se teprve rozjíždí, zkus to za chvilku.')); return }
  if (!koloUKola(p)) { pokyn(p, Text.yellow('Stoupni si pod kolo.')); return }
  if (!s1Zaber(p, 'kolo')) return
  KOLO_FRONTA.push(u); p.setStatusMessage(st('Zůstaň tady, hned přijede volná kabinka.', 'yellow'))
}
const koloUKola = p => { let m = D.mesto; return jeOW(p.level) && Math.abs(p.x - m[0] - 71) < 20 && Math.abs(p.z - m[2] - 128) < 12 && p.y - m[1] < 8 }
const koloUhelKab = (i, uhel) => ((uhel + i * 45) % 360 + 360) % 360
// Posadí čekající do kabinky, která je právě dole. ted0 = kde kabinka je, pak = kam zrovna jede.
const koloUsad = (server, i, ted0, pak, uhel) => {
  let volno = [-0.55, 0.55].filter(dx => !Object.keys(KOLO_JEZDCI).some(u => KOLO_JEZDCI[u].kab === i && KOLO_JEZDCI[u].dx === dx))
  volno.forEach(dx => {
    let p = null, u = null
    while (!p && KOLO_FRONTA.length) {
      u = KOLO_FRONTA.shift(); p = hrac(server, u)
      if (!p) pustHrace(u)
      else if (!p.isAlive() || !koloUKola(p)) { s1Pust(p, 'kolo'); pokyn(p, Text.gray('Odešel/odešla jsi od kola.')); p = null }
    }
    if (!p) return
    let e = s1Entita(server, 'item_display', ted0[0] + dx, ted0[1], ted0[2], { nbt: 'teleport_duration:' + (KOLO_KAB + 2) }, 'kolo')
    p.stopRiding(); p.startRiding(e, true); KOLO_JEZDCI[u] = { u: u, e: e, kab: i, dx: dx, a0: uhel }
    server.scheduleInTicks(1, () => { if (zivy() && !e.isRemoved()) koloPosun(e, pak, dx) })   // až příští tik, ať se nejdřív ukáže tam, kde je kabinka teď
    s1Zvuk(p, 'minecraft:block.iron_door.close', '1.4')
  })
}
const koloTik = server => {
  if (!KO && server.tickCount % 20 !== 0) return
  if (!s1Stoji('kolo')) { if (KO) koloPryc(server); return }
  if (server.tickCount % 20 === 0) {
    let nej = 9999, x = D.mesto[0] + S1.osa[0], z = D.mesto[2] + S1.osa[2]
    server.players.forEach(p => { if (jeOW(p.level)) nej = Math.min(nej, Math.max(Math.abs(p.x - x), Math.abs(p.z - z))) })
    KOLO_BLIZKO = nej <= 100 ? KOLO_BLIZKO + 1 : 0
    if (!KO) { if (KOLO_BLIZKO >= 3) koloPostav(server); return }     // chvilku počkat, ať jsou načtené i entity v okolí
    if (nej > 130 || KO.kab.length && KO.kab[0].e.isRemoved() || KO.ram.length && KO.ram[0].e.isRemoved()) { koloPryc(server); return }
    if (!KOLO_BLIZKO && KO.faze === 'toci') { KO.faze = 'brzdi'; KO.konec = koloUhel(KO.t + KOLO_RAM); KO.i = 0 }
    if (KOLO_BLIZKO && KO.faze === 'stoji') { KO.faze = 'toci'; KO.t = 0 }
  }
  if (KO.faze === 'stavim') { for (let i = 0; i < 8 && KO.ukoly.length; i++) KO.ukoly.shift()(); if (!KO.ukoly.length) KO.faze = 'toci'; return }
  if (KO.faze === 'stoji') return
  if (KO.faze === 'brzdi') {   // všechny díly dojedou do stejného úhlu
    for (let i = 0; i < 8 && KO.i < KO.ram.length + 8; i++, KO.i++) { if (KO.i < KO.ram.length) { let q = KO.ram[KO.i]; q.e.mergeNbt(S1Nbt.parseTag('{' + koloTvar(q.d, KO.konec, KOLO_RAM) + '}')) } else { let j = KO.i - KO.ram.length; koloPosun(KO.kab[j].e, koloMisto(j, KO.konec)) } }
    if (KO.i >= KO.ram.length + 8) { KO.faze = 'stoji'; KO.a0 = KOLO_UHEL = KO.konec % 360; KO.t = 0 }
    return
  }
  let t = ++KO.t, uhel = koloUhel(t); KOLO_UHEL = uhel % 360
  KO.ram.forEach(q => { if ((t + q.f) % KOLO_RAM === 0) q.e.mergeNbt(S1Nbt.parseTag('{' + koloTvar(q.d, koloUhel(t + KOLO_RAM + 2), KOLO_RAM + 2) + '}')) })
  KO.kab.forEach((q, i) => {
    if ((server.tickCount - q.od) % KOLO_KAB !== 0) return   // ve stejném rytmu, v jakém server sám posílá polohu (po 60 tikách od vzniku), jinak by pohyb cukal
    let k = koloMisto(i, koloUhel(t + KOLO_KAB + 2)), a = koloUhelKab(i, uhel), lide = Object.keys(KOLO_JEZDCI).filter(u => KOLO_JEZDCI[u].kab === i)
    koloPosun(q.e, k)
    lide.forEach(u => {
      let h = KOLO_JEZDCI[u], p = hrac(server, u)
      if (!p) return
      if (uhel - h.a0 >= 355) { koloVysad(server, p, h, KOLO_VYSTUP); p.setStatusMessage(st('Tak co, dobrý výhled?', 'gold')); return }
      koloPosun(h.e, k, h.dx)
      if (a > 140 && a < 220) p.setStatusMessage(st('Jsi nahoře! Klikni pravým a pustíš ohňostroj.', 'gold')); else if (Math.floor(t / 20) % 4 === 0) p.setStatusMessage(st('Shift = vystoupit (snesl/a by ses pomalu dolů)', 'gray'))
    })
    if (KOLO_JIZDA && KOLO_FRONTA.length && (a < 7 || a > 354)) koloUsad(server, i, koloMisto(i, uhel), k, uhel)
  })
  if (t % 5 === 0) Object.keys(KOLO_JEZDCI).forEach(u => { let h = KOLO_JEZDCI[u], p = hrac(server, u), v = p && p.getVehicle(); if (!p || !p.isAlive()) koloVysad(server, p, h, null); else if (!v || String(v.uuid) !== String(h.e.uuid)) koloVysad(server, p, h, null) })
  if (KOLO_FRONTA.length && t % 20 === 0) KOLO_FRONTA.slice().forEach(u => { let p = hrac(server, u); if (p && koloUKola(p)) p.setStatusMessage(st('Hned přijede volná kabinka…', 'yellow')); else { KOLO_FRONTA.splice(KOLO_FRONTA.indexOf(u), 1); if (p) s1Pust(p, 'kolo'); else pustHrace(u) } })
}
const koloOhen = p => {
  let h = KOLO_JEZDCI[String(p.uuid)], server = p.server
  if (h) { let a = koloUhelKab(h.kab, KOLO_UHEL); if (a < 125 || a > 235) { p.setStatusMessage(st('Ohňostroj pustíš až nahoře.', 'yellow')); return } }
  if (KOLO_RAKETY > ted()) { p.setStatusMessage(st('Rakety se ještě chystají, chvilku počkej.', 'yellow')); return }
  KOLO_RAKETY = ted() + 15000
  let barvy = ['16738740,16777215', '65535,16777215', '16766720,16738740', '8388564,65535'], tvary = ['large_ball', 'star', 'burst', 'large_ball', 'star', 'creeper', 'burst', 'large_ball', 'large_ball', 'star']
  tvary.forEach((tvar, i) => server.scheduleInTicks(1 + i * 7, () => {
    if (zivy()) vOW(server, 'summon minecraft:firework_rocket ' + (D.mesto[0] + 72 + (i % 5 - 2) * 5) + ' ' + (D.mesto[1] + 32) + ' ' + (D.mesto[2] + 128 + (i % 3 - 1) * 3) + ' {LifeTime:' + (22 + i % 4 * 4) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2b,explosions:[{shape:"' + tvar + '",colors:[I;' + barvy[i % 4] + '],has_trail:1b,has_twinkle:1b}]}}}}')
  }))
}
const oknoKolo = p => otevri(p, Text.of('Ruské kolo'), 3, g => {
  ram(g, 3)
  if (KOLO_JIZDA) tlac(g, 3, 1, vec('minecraft:pink_dye', 'Nastoupit', 'light_purple', ['Jedna otočka trvá minutu a půl,', 'do kabinky se vejdou dva.', 'Nahoře si můžeš pustit ohňostroj.', st('Klikni a hned přijede kabinka', 'green')]), () => koloNastup(p))
  tlac(g, KOLO_JIZDA ? 5 : 4, 1, vec('minecraft:spyglass', 'Na vyhlídkovou plošinu', 'aqua', ['Výtah tě vyveze až k ose kola.', st('Klikni a jedeme', 'green')]), () => { p.closeMenu(); if (!IN_HRA[String(p.uuid)]) presun(p, KOLO_PLOSINA[0], KOLO_PLOSINA[1], KOLO_PLOSINA[2], KOLO_PLOSINA[3]) })
  zavri(g, 8, 2, p)
})

// ----- PRASTROM -----
const STROM_DOLE = [-67, 1, 70, 90], STROM_NAHORE = [-68, 23, 70, 180], STROM_START = [-79, 41, 70, -90], STROM_KRUH = 1.5, STROM_SEKUND = 20
const STROM_DARKY = [['oak_sapling', 1], ['spruce_sapling', 1], ['birch_sapling', 1], ['jungle_sapling', 1], ['acacia_sapling', 1], ['dark_oak_sapling', 1], ['cherry_sapling', 1], ['mangrove_propagule', 1], ['azalea', 1], ['flowering_azalea', 1], ['spore_blossom', 1], ['pink_petals', 4], ['lily_of_the_valley', 3], ['blue_orchid', 3], ['allium', 3], ['azure_bluet', 3], ['oxeye_daisy', 3], ['cornflower', 3], ['red_tulip', 3], ['pink_tulip', 3], ['white_tulip', 3], ['orange_tulip', 3], ['sunflower', 2], ['lilac', 2], ['rose_bush', 2], ['peony', 2], ['glow_lichen', 3], ['big_dripleaf', 1], ['lily_pad', 3]]
let SM = null, STROM_ROZ = -1, STROM_VNUTIT = -1   // SM = { u, stav: chystam | rimsa | leti | konec, ukoly, kruhy, ... }; STROM_ROZ = které překážky teď v kmeni jsou
const stromRoz = () => STROM_VNUTIT >= 0 ? STROM_VNUTIT : cisloDne() % 3
const stromBlok = (x, y, z) => vMistoBloku(S1.sachta[0] + x, y, S1.sachta[1] + z)
const stromPruh = (server, x1, x2, y, z, blok) => () => vOW(server, 'fill ' + stromBlok(x1, y, z) + ' ' + stromBlok(x2, y, z) + ' ' + blok)
const stromUkoly = (server, r) => {   // příkazy na přestavbu překážek, provádějí se po kouskách
  let o = []
  S1.patra.forEach((y, i) => {
    let blok = 'minecraft:' + S1.druhy[i], d = S1.diry[r][i]
    o.push(() => vOW(server, 'fill ' + stromBlok(-3, y, -3) + ' ' + stromBlok(3, y, 3) + ' minecraft:air replace ' + blok.split('[')[0]))
    for (let z = -3; z <= 3; z++) {
      let zac = null, sir = z === 3 || z === -3 ? 1 : z === 2 || z === -2 ? 2 : 3
      for (let x = -sir; x <= sir + 1; x++) {
        let je = x <= sir && (Math.abs(x - d[0]) > 1 || Math.abs(z - d[1]) > 1)
        if (je && zac === null) zac = x
        if (!je && zac !== null) { o.push(stromPruh(server, zac, x - 1, y, z, blok)); zac = null }
      }
    }
  })
  return o
}
const stromKruh = (server, k) => {   // osm svítících dílků do kruhu
  let v = [], w = 2 * STROM_KRUH * Math.tan(Math.PI / 8) + 0.05
  for (let i = 0; i < 8; i++) {
    let q = i * Math.PI / 4, c = Math.cos(q), s = Math.sin(q), x = -w / 2, z = STROM_KRUH - 0.08
    v.push('block_state:{Name:"minecraft:ochre_froglight"},brightness:{sky:15,block:15},transformation:{left_rotation:[0f,' + s1Cislo(Math.sin(q / 2)) + ',0f,' + s1Cislo(Math.cos(q / 2)) + '],right_rotation:[0f,0f,0f,1f],translation:[' + s1Cislo(c * x + s * z) + ',-0.08f,' + s1Cislo(-s * x + c * z) + '],scale:[' + s1Cislo(w) + ',0.16f,0.16f]}')
  }
  return v.map(n => () => { if (SM) k.e.push(s1Entita(server, 'block_display', S1.sachta[0] + k.x, k.y, S1.sachta[1] + k.z, { nbt: n }, 'strom')) })
}
const stromSkok = p => {
  let u = String(p.uuid); p.closeMenu()
  if (!s1Muze(p, 'strom', 'Prastrom')) return
  if (SM) { pokyn(p, Text.gray('Zrovna skáče ' + SM.jm + ', za chvilku je kmen volný.')); return }
  let proc = strazStart(p); if (proc) { pokyn(p, Text.yellow(proc)); return }
  if (!s1Zaber(p, 'strom')) return
  let r = stromRoz()
  SM = { u: u, jm: String(p.username), stav: 'chystam', r: r, ukoly: STROM_ROZ === r ? [] : stromUkoly(p.server, r), kruhy: S1.kruhy[r].map(k => ({ x: k[0], y: k[1] - 1, z: k[2], e: [] })), n: 0, do: ted() + 30000 }
  if (STROM_ROZ !== r) { STROM_ROZ = -1; SM.stavi = true }
  SM.kruhy.forEach(k => { SM.ukoly = SM.ukoly.concat(stromKruh(p.server, k)) })
  p.setStatusMessage(st('Lesník chystá kruhy, chvilku vydrž…', 'yellow'))
}
const stromKonec = (server, p, duvod, kam) => {
  let q = SM; SM = null; if (!q) return
  q.kruhy.forEach(k => k.e.forEach(s1Zahod))
  if (!p) { pustHrace(q.u); return }
  if (p.isAlive()) { server.runCommandSilent('effect clear ' + p.username + ' minecraft:slow_falling'); if (kam) s1Domu(p, kam) }
  s1Pust(p, 'strom'); if (duvod) pokyn(p, Text.yellow(duvod))
}
const stromTik = server => {
  if (!SM) return
  let p = hrac(server, SM.u)
  if (!p || !p.isAlive()) { stromKonec(server, p, null, null); return }
  if (SM.stav === 'chystam') {
    for (let i = 0; i < 9 && SM.ukoly.length; i++) SM.ukoly.shift()()
    if (SM.ukoly.length) return
    if (SM.stavi) STROM_ROZ = SM.r
    p.potionEffects.add('minecraft:slow_falling', 1600, 0, false, false)
    s1Domu(p, STROM_START); SM.stav = 'rimsa'; SM.od = ted(); SM.do = ted() + 25000; return
  }
  let m = D.mesto, x = p.x - m[0] - 0.5 - S1.sachta[0], y = p.y - m[1], z = p.z - m[2] - 0.5 - S1.sachta[1]
  if (SM.stav === 'konec') { if (ted() > SM.do) stromKonec(server, p, null, STROM_DOLE); return }
  if (ted() - SM.od > 400 && (Math.abs(x) > 5 || Math.abs(z) > 5 || y > 45 || y < -7)) { stromKonec(server, p, 'Skok skončil mimo kmen, nepočítá se.', y > 3 ? STROM_NAHORE : STROM_DOLE); return }
  if (ted() > SM.do) { stromKonec(server, p, SM.stav === 'rimsa' ? 'Tak třeba příště.' : 'Už to trvá moc dlouho, skok se nepočítá.', STROM_NAHORE); return }
  if (SM.stav === 'rimsa') {
    if (server.tickCount % 10 === 0) p.setStatusMessage(st('Skoč dolů! Proleť co nejvíc kruhů a nezdržuj se.', 'gold'))
    if (y < 39.7 && ted() - SM.od > 400) { SM.stav = 'leti'; SM.od = ted(); SM.do = ted() + 60000; SM.px = x; SM.py = y; SM.pz = z } else return
  }
  let proc = strazTik(p, SM, {}); if (proc) { stromKonec(server, p, proc, STROM_DOLE); return }
  SM.kruhy.forEach(k => {
    if (k.pryc || !(SM.py >= k.y && y <= k.y)) return
    let f = SM.py - y > 0.0001 ? (SM.py - k.y) / (SM.py - y) : 0, a = SM.px + (x - SM.px) * f - k.x, b = SM.pz + (z - SM.pz) * f - k.z
    k.pryc = true; if (a * a + b * b > (STROM_KRUH + 0.1) * (STROM_KRUH + 0.1)) return
    SM.n++; k.e.forEach(s1Zahod); k.e = []; s1Zvuk(p, 'minecraft:block.note_block.chime', (0.7 + SM.n * 0.13).toFixed(2)); p.setStatusMessage(st('Kruh ' + SM.n + ' z ' + SM.kruhy.length, 'gold'))
    svet(server).spawnParticles(Castice.END_ROD, true, p.x, p.y + 0.5, p.z, 0.8, 0.2, 0.8, 14, 0.05)
  })
  SM.px = x; SM.py = y; SM.pz = z
  if (y > -2.9 && !p.isInWater()) return
  let cas = (ted() - SM.od) / 1000, body = SM.n ? SM.n * 10 + Math.max(0, Math.round((STROM_SEKUND - cas) * 2)) : 0
  naObraz(p, body ? hryB(body) : 'Žbluňk!', 'Kruhy ' + SM.n + ' z ' + SM.kruhy.length + ', čas ' + cas.toFixed(1).replace('.', ',') + ' s'); if (body) s1Zvuk(p, 'minecraft:entity.player.levelup', '1')
  SM.stav = 'konec'; SM.do = ted() + 1500
  if (body) { hraVysledek(p, 'strom', body, HRY_INFO.strom); ulozHned(server, p) }
}
const stromDarek = p => {
  let h = zapisHrace(p)
  if (!s1Stoji('strom') || !p.isAlive()) return
  if (h.s1d === cisloDne()) { pokyn(p, Text.yellow('Dnešní dárek už máš, přijď zítra.')); return }
  let v = STROM_DARKY[Math.floor(Math.random() * STROM_DARKY.length)], i = Item.of('minecraft:' + v[0], v[1])
  h.s1d = cisloDne(); pokyn(p, Text.green('Tady máš na zahrádku: ').append(i.hoverName).append(Text.gray(v[1] > 1 ? ' (' + v[1] + '×)' : ''))); p.give(i); ulozHned(p.server, p); zvuk(p, 'minecraft:block.azalea.place')
}
const oknoStrom = p => {
  let mam = zapisHrace(p).s1d === cisloDne()
  otevri(p, Text.of('Prastrom'), 3, g => {
    ram(g, 3)
    tlac(g, 2, 1, vec('minecraft:book', 'Jak se hraje', 'aqua', ['Skoč z vršku a proleť kruhy.', 'Kruh je za 10, k tomu body za čas.', 'Padá se pomalu, nic se ti nestane.'].concat(FER_VETA())))
    tlac(g, 4, 0, vec(mam ? 'minecraft:gray_dye' : 'minecraft:flowering_azalea', mam ? 'Dnešní dárek už máš' : 'Dárek na zahradu', mam ? 'gray' : 'green', mam ? ['Zítra pro tebe najdu něco dalšího.'] : ['Každý den jedna sazenice', 'nebo květina, co zrovna vyrostla.', st('Klikni a vezmi si ji', 'green')]), mam ? null : () => { stromDarek(p); oknoStrom(p) })
    tlac(g, 4, 1, vec('minecraft:honeycomb', 'Skok kmenem', 'gold', ['Z vršku až do jezírka, zdarma.', 'Kruhy jsou každý den jinde.', st('Klikni a jdeme na to', 'green')]), () => stromSkok(p))
    tlac(g, 6, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', hraPoradi('strom')))
    tlac(g, 0, 2, vec('minecraft:ladder', 'Dolů na zem', 'gold', [st('Klikni a svezu tě dolů', 'green')]), () => { p.closeMenu(); if (!IN_HRA[String(p.uuid)]) presun(p, STROM_DOLE[0], STROM_DOLE[1], STROM_DOLE[2], STROM_DOLE[3]) })
    zavri(g, 8, 2, p)
  })
}

// ----- napojení na město -----
const s1Presun = kam => p => { if (!IN_HRA[String(p.uuid)] && !p.isPassenger()) presun(p, kam[0], kam[1], kam[2], kam[3]) }
MODULY.okna.bb_menu_draha = oknoDraha
MODULY.okna.bb_menu_kolo = oknoKolo
MODULY.okna.bb_menu_kolo_kab = p => { if (KOLO_JEZDCI[String(p.uuid)]) koloOhen(p); else if (!IN_HRA[String(p.uuid)]) oknoKolo(p) }
MODULY.okna.bb_menu_kolo_ohen = koloOhen
MODULY.okna.bb_menu_kolo_dolu = s1Presun(KOLO_DOLE)
MODULY.okna.bb_menu_strom = oknoStrom
MODULY.okna.bb_menu_strom_nahoru = s1Presun(STROM_NAHORE)
MODULY.okna.bb_menu_strom_dolu = s1Presun(STROM_DOLE)
MODULY.okna.bb_menu_strom_skok = stromSkok
HRY_ODCHOD.draha = p => { let h = DR && DR.hraci[String(p.uuid)]; if (h) drahaKonec(p.server, p, h, 'Tak zase příště, body se nepočítají.') }
HRY_ODCHOD.strom = p => { if (SM && SM.u === String(p.uuid)) stromKonec(p.server, p, 'Tak zase příště.', SM.stav === 'chystam' ? null : STROM_DOLE) }
MODULY.tik.push(drahaTik); MODULY.tik.push(koloTik); MODULY.tik.push(stromTik)
// Hráč, který byl při pádu serveru nebo /reload uprostřed: poslední místo ve světě mohlo být ve výšce.
const s1Zachran = p => {
  let t = p.getTags(), kam = t.contains('bb_s1_draha') ? DRAHA_STANICE : t.contains('bb_s1_kolo') ? KOLO_VYSTUP : t.contains('bb_s1_strom') ? STROM_DOLE : null
  if (!kam || !D || !D.mesto) return
  let v = p.getVehicle(); p.stopRiding(); if (v && (v.getTags().contains(S1_TAGY[0]) || v.getTags().contains(S1_TAGY[1]))) v.discard()
  vratLuk(p); p.server.runCommandSilent('effect clear ' + p.username + ' minecraft:slow_falling')
  if (jeOW(p.level) && vMeste(p.x, p.y, p.z)) s1Domu(p, kam)
  S1_TAGY.forEach(x => p.removeTag('bb_s1_' + x.slice(11))); pustHrace(String(p.uuid))
}
MODULY.uklid.push(server => {
  if (!D || !D.mesto) return
  if (DR) Object.keys(DR.hraci).forEach(u => s1Zahod(DR.hraci[u].v))
  drahaUklid(server); if (SM) stromKonec(server, null, null, null); STROM_ROZ = -1
  Object.keys(KOLO_JEZDCI).forEach(u => s1Zahod(KOLO_JEZDCI[u].e)); KOLO_JEZDCI = {}; KOLO_FRONTA = []
  if (KO) { KO.vse.forEach(s1Zahod); KO = null }
  server.players.forEach(p => s1Zachran(p))
  S1_TAGY.forEach(t => server.runCommandSilent('kill @e[tag=' + t + ']'))
})
// Odpojení: ještě před uložením hráče ho vysadit na zem, jinak by se vozítko uložilo s ním.
MODULY.odchod.push(p => {
  let u = String(p.uuid), h = DR && DR.hraci[u], k = KOLO_JEZDCI[u], kam = null
  if (h) { p.stopRiding(); s1Zahod(h.v); vratLuk(p); delete DR.hraci[u]; kam = DRAHA_STANICE }
  if (k) { p.stopRiding(); s1Zahod(k.e); delete KOLO_JEZDCI[u]; kam = KOLO_VYSTUP }
  if (KOLO_FRONTA.indexOf(u) >= 0) { KOLO_FRONTA.splice(KOLO_FRONTA.indexOf(u), 1); p.removeTag('bb_s1_kolo') }
  if (SM && SM.u === u) { kam = SM.stav === 'chystam' ? null : STROM_DOLE; SM.kruhy.forEach(q => q.e.forEach(s1Zahod)); SM = null; p.removeTag('bb_s1_strom') }
  if (kam) { p.resetFallDistance(); p.setPosition(D.mesto[0] + kam[0] + 0.5, D.mesto[1] + kam[1] - 1, D.mesto[2] + kam[2] + 0.5); S1_TAGY.forEach(x => p.removeTag('bb_s1_' + x.slice(11))) }
  pustHrace(u)
})
MODULY.prichod.push(p => { s1Zachran(p) })
MODULY.smrt.push(p => {
  let u = String(p.uuid), h = DR && DR.hraci[u], k = KOLO_JEZDCI[u]
  if (h) { s1Zahod(h.v); vratLuk(p); delete DR.hraci[u]; s1Pust(p, 'draha') }
  if (k) { s1Zahod(k.e); delete KOLO_JEZDCI[u]; s1Pust(p, 'kolo') }
  if (SM && SM.u === u) stromKonec(p.server, p, null, null)
})
// Zkoušení pro správce: /mesto modul draha test | koleje | jizda | body <n>     /mesto modul kolo test | stav | pryc | uhel <n> | ohen     /mesto modul strom test | roz <0-2> | skok | darek
const s1Prepni = p => { S1_TEST = !S1_TEST; p.tell(Text.yellow('Zkoušení staveb: ' + (S1_TEST ? 'zapnuto (chovají se jako hotové)' : 'vypnuto'))) }
MODULY.prikazy.draha = (p, text) => {
  let a = String(text || '').trim().split(' ')
  if (a[0] === 'test') s1Prepni(p)
  else if (a[0] === 'koleje') p.tell(Text.yellow('Opraveno kolejí: ' + drahaKoleje(p.server) + ' z ' + S1.trat.length))
  else if (a[0] === 'jizda') drahaPrihlas(p)
  else if (a[0] === 'body' && DR && DR.hraci[String(p.uuid)]) DR.hraci[String(p.uuid)].body = Number(a[1]) || 0
  else p.tell(Text.gray('test | koleje | jizda | body <n>' + (DR ? '   stav: ' + DR.stav + ', lidí ' + Object.keys(DR.hraci).length : '')))
}
MODULY.prikazy.kolo = (p, text) => {
  let a = String(text || '').trim().split(' ')
  if (a[0] === 'test') s1Prepni(p)
  else if (a[0] === 'pryc') koloPryc(p.server)
  else if (a[0] === 'uhel') { koloPryc(p.server); KOLO_UHEL = Number(a[1]) || 0 }
  else if (a[0] === 'ohen') { KOLO_RAKETY = 0; koloOhen(p) }
  else p.tell(Text.gray('test | stav | pryc | uhel <n> | ohen   stav: ' + (KO ? KO.faze + ', entit ' + KO.vse.length + ', úhel ' + Math.round(KOLO_UHEL) + ', jede ' + Object.keys(KOLO_JEZDCI).length + ', čeká ' + KOLO_FRONTA.length : 'nic nestojí')))
}
MODULY.prikazy.strom = (p, text) => {
  let a = String(text || '').trim().split(' ')
  if (a[0] === 'test') s1Prepni(p)
  else if (a[0] === 'roz') { STROM_VNUTIT = a[1] === undefined || a[1] === '' ? -1 : Math.max(0, Math.min(2, Number(a[1]) || 0)); p.tell(Text.yellow('Rozestavení: ' + stromRoz())) }
  else if (a[0] === 'skok') stromSkok(p)
  else if (a[0] === 'darek') { zapisHrace(p).s1d = 0; stromDarek(p) }
  else p.tell(Text.gray('test | roz <0-2> | skok | darek   dnes rozestavení ' + stromRoz()))
}

// ---------- STAVBY 2: PARNÍ OBR, DRAK, AKVÁRIUM, LÉTAJÍCÍ OSTROV ----------
// Bloky a postavy dodává gen_stavby2.py. Všechny názvy tady začínají s2/S2_, dočasné entity mají tag bb_docasne_stavby2.
VELKE.push(
  { k: 'obr', jm: 'Parní obr', kde: [-37, 1, 15, 0], ik: 'create:precision_mechanism', popis: ['Mosazný robot v cylindru,', '37 bloků vysoký. A kouří.'], dar: ['V břiše má drapák: za 5 grošů', 'vždycky něco vytáhneš.', 'Když v kasinu padne jackpot,', 'rozsvítí se mu oči.'], plys: ['m_obr', 'Medvěd strojník'],
    mat: { 'minecraft:tuff': 8192, 'mekanism:ingot_osmium': 6144, 'mekanism:ingot_bronze': 6144, 'mekanism:ingot_tin': 4096, 'create:brass_sheet': 4096, 'create:andesite_casing': 2048, 'minecraft:dried_kelp_block': 2048, 'create:brass_casing': 1024, 'create:electron_tube': 1024, 'create:fluid_tank': 1024, 'create:large_cogwheel': 512, 'create:belt_connector': 512, 'mekanism:basic_control_circuit': 512, 'create:precision_mechanism': 128 } },
  { k: 'drak', jm: 'Drak na hradbách', kde: [79, 1, 44, -90], ik: 'minecraft:dragon_breath', popis: ['Obrovský rudý drak omotaný', 'kolem východní bašty.'], dar: ['Večer chrlí oheň (nepálí).', 'U jeho drakařky začíná hon', 'za deseti vejci po celém městě.'], plys: ['m_drak', 'Medvěd dráček'],
    mat: { 'minecraft:nether_wart_block': 8192, 'minecraft:nether_brick': 8192, 'minecraft:blackstone': 8192, 'minecraft:crimson_stem': 4096, 'minecraft:bone_block': 4096, 'minecraft:basalt': 4096, 'create:cinder_flour': 4096, 'minecraft:blaze_powder': 2048, 'minecraft:magma_cream': 1024, 'minecraft:ghast_tear': 64 } },
  { k: 'akvarium', jm: 'Akvárium', kde: [34, 1, -69, 180], ik: 'minecraft:nautilus_shell', popis: ['Skleněná koule na kamenných', 'drápech. Projdeš skrz ni tunelem', 'a ryby ti plavou nad hlavou.'], dar: ['U jezírka se pořádá', 'rybářský závod.'], plys: ['m_akvarium', 'Medvěd potápěč'],
    mat: { 'minecraft:prismarine_shard': 8192, 'minecraft:sand': 8192, 'minecraft:prismarine_crystals': 4096, 'minecraft:kelp': 4096, 'minecraft:clay_ball': 4096, 'create:framed_glass': 4096, 'mekanism:hdpe_sheet': 2048, 'minecraft:cod': 1024, 'minecraft:salmon': 1024, 'minecraft:ink_sac': 1024, 'minecraft:sea_pickle': 512, 'minecraft:nautilus_shell': 32 } },
  { k: 'ostrov', jm: 'Létající ostrov', kde: [62, 1, 47, 180], ik: 'aether:cold_aercloud', popis: ['Ostrov s palmami a vodopády', '45 bloků nad kovárnou.', 'Uprostřed kasino s kopulí.'], dar: ['Nahoře se sází i ve velkém', 'a bar tam má výhled.'], plys: ['m_ostrov', 'Medvěd boháč'],
    mat: { 'minecraft:dirt': 12288, 'minecraft:sandstone': 8192, 'aether:holystone': 8192, 'aether:cold_aercloud': 4096, 'minecraft:calcite': 4096, 'minecraft:red_nether_bricks': 4096, 'minecraft:sugar_cane': 4096, 'minecraft:melon_slice': 4096, 'minecraft:bamboo': 4096, 'minecraft:cherry_log': 2048, 'minecraft:blaze_rod': 1024, 'minecraft:emerald': 512, 'aether:zanite_gemstone': 512 } }
)
HRY_INFO.vejce = { jm: 'Hon za vejci', mensi: true }
HRY_INFO.ryby = { jm: 'Rybářský závod', mensi: false, jed: ' b.' }
const S2_TAG = 'bb_docasne_stavby2'
const S2_TADY = { obr: [-39, 22, 60], drak: [85, 44, 70], akvarium: [35, -77, 40] }   // kde musí někdo být, aby se kouřilo a chrlilo
const S2_BLIZ = {}
let S2_SRV = null, S2_NAPOJENO = false
const s2Zpet = (p, t) => p.setStatusMessage(typeof t === 'string' ? st(t, 'yellow') : t)
const s2Nablizku = server => {
  for (let k in S2_TADY) {
    let t = S2_TADY[k], x = D.mesto[0] + t[0], z = D.mesto[2] + t[1]; S2_BLIZ[k] = false
    if (maVelkou(k)) server.players.forEach(p => { if (jeOW(p.level) && Math.abs(p.x - x) < t[2] && Math.abs(p.z - z) < t[2]) S2_BLIZ[k] = true })
  }
}
// Místa do rozcestníku přibudou, až budova opravdu stojí.
const S2_KDE = {
  obr: ['drapak', 'Drapák', 'minecraft:hopper', 'V břiše Parního obra. Obsluhuje Strojník Kamil.', [-39, 1, 13, 0]],
  drak: ['vejce', 'Hon za vejci', 'minecraft:dragon_egg', 'Deset dračích vajec po městě, na čas.', [79, 1, 41, -90]],
  akvarium: ['ryby', 'Rybářský závod', 'minecraft:fishing_rod', 'Tři minuty s půjčeným prutem.', [29, 1, -68, 180]],
  ostrov: ['oblaka', 'Kasino v oblacích', 'minecraft:emerald', 'Kasino a bar na Létajícím ostrově.', [60, 57, 58, 180]]
}
const s2Kde = () => { for (let k in S2_KDE) if (S2_KDE[k] && maVelkou(k)) { MODULY.kde.push(S2_KDE[k]); S2_KDE[k] = null } }
// Entity uložené na disk uprostřed hry (pád serveru, odchod z dosahu) se při načtení světa zahodí.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => { if (event.loadedFromDisk() && event.getEntity().getTags().contains(S2_TAG)) event.setCanceled(true) })

// ----- Parní obr: oči a kouř
const S2_OCI = [[-41, 29, 18], [-37, 29, 18]]
let S2_SVITI = null
const s2Oci = (server, on) => S2_OCI.forEach(o => vOW(server, 'setblock ' + vMistoBloku(o[0], o[1], o[2]) + ' minecraft:waxed_copper_bulb[lit=' + on + ',powered=false]'))
const s2Jackpot = () => { if (!S2_SRV || !D || !D.mesto || !maVelkou('obr')) return; S2_SVITI = { od: S2_SRV.tickCount, on: false }; vOW(S2_SRV, 'playsound minecraft:block.beacon.activate master @a ' + vMistoBloku(-39, 29, 17) + ' 5 0.7') }
const s2ObrTik = server => {
  let t = server.tickCount
  if (S2_SVITI && t % 6 === 0) {
    let n = t - S2_SVITI.od, on = n < 100 ? !S2_SVITI.on : n < 500
    if (on !== S2_SVITI.on) { S2_SVITI.on = on; s2Oci(server, on) }
    if (S2_BLIZ.obr && on) S2_OCI.forEach(o => { for (let i = 0; i < 3; i++) svet(server).spawnParticles(Castice.END_ROD, true, D.mesto[0] + o[0] + 0.5, D.mesto[1] + o[1] - 0.5, D.mesto[2] + o[2] - 0.6, (Math.random() - 0.5) * 0.5, -0.1, -1, 0, 0.5) })
    if (n >= 500) { if (S2_SVITI.on) s2Oci(server, false); S2_SVITI = null }
  }
  if (!S2_BLIZ.obr || t % 5) return
  let l = svet(server), x = D.mesto[0] - 38.5, y = D.mesto[1] + 37.2, z = D.mesto[2] + 22.5
  l.spawnParticles(t % 15 ? Castice.CAMPFIRE_COSY_SMOKE : Castice.LARGE_SMOKE, true, x + Math.random() * 0.8 - 0.4, y, z + Math.random() * 0.8 - 0.4, 0.01, 0.08, 0, 0, 1)
  if (t % 160 < 20) for (let s = -1; s <= 1; s += 2) l.spawnParticles(Castice.CLOUD, true, x + s * 4.3, D.mesto[1] + 28.6, z, s * 0.18, 0.04, 0, 0, 1)   // pára z uší
}

// ----- Parní obr: drapák
// Průměrná hodnota ceny vychází na 4,7 groše, pokus stojí 5 (počítáno podle cen v obchodech; ověřuje se v s2Prumer).
const S2_DRAPAK_CENA = 5
const S2_CENY = [
  { jm: 'Svačina', b: 'white', v: 57, h: 2, veci: [['extradelight:popcorn', 2], ['extradelight:ice_cream', 2], ['farmersdelight:hot_cocoa', 2], ['bakery:waffle', 2], ['extradelight:candy_apple', 2], ['farmersdelight:melon_popsicle', 2], ['bakery:strawberry_cupcake', 2]] },
  { jm: 'Konfety', b: 'green', v: 24, h: 2.5, veci: [['supplementaries:confetti_popper', 4]] },
  { jm: 'Motýl ve sklenici', b: 'aqua', v: 7, h: 15, veci: ['blue_monarch', 'emerald_swallowtail', 'rustypage', 'soul_monarch', 'ender_eyespot', 'crimson_monarch'].map(x => ['luminous_butterflies:' + x + '_jar', 1]) },
  { jm: 'Maličká lebka', b: 'aqua', v: 5, h: 10, veci: [['endermanoverhaul:tiny_skull', 1]] },
  { jm: 'Plyšák z Plyšárny', b: 'gold', v: 7, h: 20, veci: null }
]
const s2Prumer = () => { let a = 0, v = 0; S2_CENY.forEach(c => { a += c.v * c.h; v += c.v }); return a / v }
const s2Plysaci = () => PLYS_NAS.map(x => x[0]).concat(PLYS_STALE, PLYS_PB().map(x => x[0]).filter(k => PLYS_STALE.indexOf(k) < 0))
const s2Los = vynuceno => {   // -> [druh, předmět, počet]
  let i = vynuceno, n = Math.random() * 100
  if (i === undefined || !S2_CENY[i]) { i = 0; while (i < S2_CENY.length - 1 && (n -= S2_CENY[i].v) >= 0) i++ }
  if (!S2_CENY[i].veci) { let v = s2Plysaci(); return [i, plysId(v[Math.floor(Math.random() * v.length)]), 1] }
  let veci = S2_CENY[i].veci.filter(q => Item.exists(q[0])); if (!veci.length) return [1, 'bombovo:gros', 5]   // předmět, který v modpacku není, se nenabídne
  let q = veci[Math.floor(Math.random() * veci.length)]; return [i, q[0], q[1]]
}
const S2_DR = {}           // kdo zrovna hraje
let S2_DRKDO = null, S2_DRTEST = undefined
// Skutečný drapák za sklem: díly mají stejnou polohu, liší se jen transformací. Hýbe se podle toho, kdo začal první.
const s2Prst = (i, nakl) => {
  let a = i * 2 * Math.PI / 3 + 0.5, ca = Math.cos(a / 2), sa = Math.sin(a / 2), cp = Math.cos(nakl / 2), sp = Math.sin(nakl / 2), q = [ca * sp, sa * cp, -sa * sp, ca * cp]
  let x = -0.07, y = -0.75, z = -0.07, tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x), f = v => '[' + v.map(w => w.toFixed(4) + 'f').join(',') + ']'
  let o = [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]
  return '{start_interpolation:0,interpolation_duration:6,transformation:{left_rotation:' + f(q) + ',right_rotation:[0f,0f,0f,1f],translation:' + f([0.3 * Math.sin(a) + o[0], 0.04 + o[1], 0.3 * Math.cos(a) + o[2]]) + ',scale:[0.14f,0.75f,0.14f]}}'
}
const s2DilyDr = server => { let v = [], x = D.mesto[0] - 38.5, y = D.mesto[1] + 14.7, z = D.mesto[2] + 21.8; svet(server).getEntitiesWithin(AABB.of(x - 4, y - 5, z - 4, x + 4, y + 4, z + 4)).forEach(e => { if (e.getTags().contains('bb_drapak')) v.push(e) }); return v }
const s2PosunDr = (d, dx, dy) => d.dily.concat(d.cena ? [d.cena] : []).forEach(e => { if (!e.isRemoved()) e.setPosition(D.mesto[0] - 38.5 + dx, D.mesto[1] + 14.7 + dy - (e === d.cena ? 0.75 : 0), D.mesto[2] + 21.8) })
const s2SevriDr = (d, sevri) => d.dily.forEach(e => { for (let i = 0; i < 3; i++) if (e.getTags().contains('bb_drapak_p' + i)) e.mergeNbt(s2Prst(i, sevri ? -0.05 : -0.55)) })
const s2UklidDr = d => { if (!d) return; try { if (d.cena) d.cena.discard(); d.cena = null; s2PosunDr(d, 0, 0); s2SevriDr(d, false) } catch (e) { console.error('bombovo_mesto: drapák: ' + e) } }
const s2ItemDr = h => { let i = Item.of(h[1]); i.count = h[2]; return i }
// Výhra je zapsaná v datech od zaplacení (h.drap), takže ji odpojení, /reload ani pád serveru nevezme a dvakrát ji nikdo nedostane.
const s2VydejDr = p => {
  let h = D.hraci[String(p.uuid)]; if (!h || !h.drap || !p.isAlive()) return
  let v = h.drap; h.drap = null; ulozHned(p.server, p); let i = s2ItemDr(v), jm = i.hoverName, c = S2_CENY[v[0]] || S2_CENY[0]
  p.give(i); p.tell(st('Drapák ti podal: ', 'gray').append(Text.of(jm).color(c.b)).append(st(v[2] > 1 ? ' (' + v[2] + '×)' : '', 'gray')))
  if (v[0] === S2_CENY.length - 1) p.server.tell(Text.of('🧸 ' + p.username + ' vytáhl/a z drapáku plyšáka: ').color('light_purple').append(Text.of(jm).gold()))
}
const s2OknoDr = p => {
  let u = String(p.uuid), d = S2_DR[u]
  otevri(p, Text.of('Drapák'), 6, g => {
    let sklo = (x, y, b, t) => tlac(g, x, y, vec('minecraft:' + b + '_stained_glass_pane', t || ' '))
    for (let y = 0; y < 5; y++) { sklo(0, y, 'orange'); sklo(8, y, 'orange') }
    for (let x = 1; x < 8; x++) sklo(x, 0, d && d.x === x && d.faze !== 'konec' ? 'yellow' : 'gray')
    let pol = d ? d.pol : [0, 1, 2, 3, 4, 5, 6].map(i => s2Los(i % 5))
    for (let x = 1; x < 8; x++) { if (!(d && d.nese && d.x0 === x)) tlac(g, x, 4, s2UkazDr(pol[x - 1])) }
    if (d && d.faze !== 'konec') {
      for (let y = 1; y < d.y; y++) tlac(g, d.x, y, vec('minecraft:chain', ' '))
      tlac(g, d.x, d.y, vec('minecraft:hopper', 'Drapák', 'gold')); if (d.nese && d.y < 4) tlac(g, d.x, d.y + 1, s2UkazDr(d.vyhra))
    }
    if (d && d.faze === 'konec') tlac(g, 4, 2, s2UkazDr(d.vyhra, true))
    for (let x = 0; x < 9; x++) sklo(x, 5, 'brown')
    if (!d || d.faze === 'konec') tlac(g, 4, 5, vec('minecraft:lever', d ? 'Ještě jednou' : 'Vhodit ' + grosu(S2_DRAPAK_CENA), 'green', ['Vždycky něco vytáhneš.', st('Cena: ' + grosu(S2_DRAPAK_CENA), 'yellow')]), () => s2HrajDr(p))
    else if (d.faze === 'jezdi') tlac(g, 4, 5, vec('minecraft:lime_dye', 'Pusť ho dolů!', 'green', ['Co chytne, je náhoda.']), () => { if (S2_DR[u] === d && d.faze === 'jezdi') { d.faze = 'dolu'; d.x0 = d.x; zvuk(p, 'minecraft:block.lever.click') } })
    else tlac(g, 4, 5, vec('minecraft:gray_dye', 'Už jede…', 'gray'))
    tlac(g, 2, 5, vec('minecraft:book', 'Co je uvnitř', 'aqua', S2_CENY.map(c => st(c.jm + ': ' + c.v + ' %', c.b))))
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}
const s2UkazDr = (v, tvoje) => { let i = s2ItemDr(v), c = S2_CENY[v[0]]; return i.withCustomName(Text.of(i.hoverName).color(c.b).italic(false)).withLore([st(tvoje ? 'Tohle je tvoje!' : c.jm, tvoje ? 'green' : 'gray')]) }
const s2DokonciDr = (server, u) => { let d = S2_DR[u]; if (d && S2_DRKDO === u) { S2_DRKDO = null; s2UklidDr(d) } delete S2_DR[u] }
const s2HrajDr = p => {
  let u = String(p.uuid), h = zapisHrace(p), s = p.server
  if (S2_DR[u] && S2_DR[u].faze !== 'konec' || h.drap) return
  if (IN_HRA[u]) { pokyn(p, Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return }
  if (!zaplatil(p, S2_DRAPAK_CENA)) return
  let vyhra = s2Los(S2_DRTEST), pol = []; S2_DRTEST = undefined; for (let i = 0; i < 7; i++) pol.push(s2Los(i % 5))
  h.drap = vyhra; ulozHned(s, p)
  let d = S2_DR[u] = { faze: 'jezdi', x: 1 + Math.floor(Math.random() * 7), y: 1, smer: 1, vyhra: vyhra, pol: pol, krok: 0, nese: false, dily: [], cena: null }
  if (!S2_DRKDO) { S2_DRKDO = u; d.dily = s2DilyDr(s) }
  let tik = () => {
    if (!zivy() || S2_DR[u] !== d) return
    let q = hrac(s, u), dal = 4; d.krok++
    try {
      if (d.faze === 'jezdi') {
        if (d.x + d.smer > 7 || d.x + d.smer < 1) d.smer = -d.smer
        d.x += d.smer; if (d.krok > 45 || !q || !maOkno(q, 'Drapák')) { d.faze = 'dolu'; d.x0 = d.x }   // zavřené okno: drapák dojede sám
      } else if (d.faze === 'dolu') {
        if (++d.y >= 4) { d.y = 3; d.faze = 'nahoru'; d.nese = true; d.pol[d.x - 1] = d.vyhra; dal = 9; s2SevriDr(d, true)
          if (S2_DRKDO === u) { d.cena = svet(s).createEntity('minecraft:item_display'); d.cena.mergeNbt('{Tags:["' + S2_TAG + '"],teleport_duration:4,item_display:"fixed",brightness:{sky:15,block:15},item:{id:"' + d.vyhra[1] + '",count:1},transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.7f,0.7f,0.7f]}}'); s2PosunDr(d, (4 - d.x) * 0.55, -2.6); d.cena.spawn() } }
        else dal = 5
      } else if (d.faze === 'nahoru') { if (d.y > 1) { d.y--; dal = 6 } else d.faze = 'konec' }
      if (q && maOkno(q, 'Drapák')) { s2OknoDr(q); zvuk(q, d.faze === 'konec' ? (d.vyhra[0] > 1 ? 'minecraft:ui.toast.challenge_complete' : 'minecraft:entity.player.levelup') : d.faze === 'jezdi' ? 'minecraft:block.copper_bulb.turn_on' : 'minecraft:block.chain.step') }
      if (S2_DRKDO === u) s2PosunDr(d, (4 - d.x) * 0.55, d.y > 1 || d.nese ? [0, 0, -1.3, -2.6][Math.min(3, d.y)] : 0)
    } catch (e) { console.error('bombovo_mesto: drapák: ' + e); d.faze = 'konec' }
    if (d.faze !== 'konec') { s.scheduleInTicks(dal, tik); return }
    if (q) s2VydejDr(q)
    if (S2_DRKDO === u) { S2_DRKDO = null; s.scheduleInTicks(12, () => { if (zivy() && !S2_DRKDO) s2UklidDr(d); else if (d.cena) d.cena.discard() }) }
    if (q && maOkno(q, 'Drapák')) s2OknoDr(q); else delete S2_DR[u]
  }
  s2OknoDr(p); zvuk(p, 'minecraft:block.iron_trapdoor.open'); s.scheduleInTicks(4, tik)
}
MODULY.okna.bb_menu_drapak = p => { let u = String(p.uuid); if (S2_DR[u] && S2_DR[u].faze === 'konec') delete S2_DR[u]; s2OknoDr(p) }

// ----- Drak: večerní oheň (jen částice)
let S2_OHEN = 0, S2_PRISTE = 0
const s2DrakTik = server => {
  if (!S2_BLIZ.drak) return
  let t = server.tickCount, l = svet(server), x = D.mesto[0] + 77.2, y = D.mesto[1] + 28.3, z = D.mesto[2] + 44.5
  if (!S2_OHEN) {
    if (t % 20) return
    let c = Number(l.getDayTime()) % 24000; if (t >= S2_PRISTE && c > 11800 && c < 18500) { S2_OHEN = t + 50; vOW(server, 'playsound minecraft:entity.ender_dragon.growl ambient @a ' + x + ' ' + y + ' ' + z + ' 2.5 0.8') }
    else if (t % 60 === 0) l.spawnParticles(Castice.SMOKE, true, x, y + 1.5, z, -0.05, 0.06, 0, 0, 1)   // z nozder se mu trochu kouří pořád
    return
  }
  if (t > S2_OHEN) { S2_OHEN = 0; S2_PRISTE = t + 220 + Math.floor(Math.random() * 200); return }
  if (t % 2) return
  let k = Math.sin(t / 9) * 0.28
  for (let i = 0; i < 5; i++) l.spawnParticles(i < 4 ? Castice.FLAME : Castice.LARGE_SMOKE, true, x, y, z, -1, -0.12 + Math.random() * 0.22, k + (Math.random() - 0.5) * 0.34, 0, 0.45 + Math.random() * 0.35)
  if (t % 10 === 0) vOW(server, 'playsound minecraft:item.firecharge.use ambient @a ' + x + ' ' + y + ' ' + z + ' 2 0.6')
}

// ----- Drak: hon za vejci
// 50 míst ručně prošlých v plánu města (na každé se dá dojít pěšky od náměstí), každý den jiných deset.
const S2_VEJCE = /*VJ*/[[59, 3, 37], [-35, 9, 44], [-65, 4, 23], [18, 6, 51], [15, 6, -31], [38, 5, 78], [-44, 3, -53], [49, 16, -67], [59, 2, -14], [83, 1, -87], [-10, 10, -83], [-83, 1, -87], [88, 1, -19], [-87, 1, 83], [-88, 1, -19], [-60, 5, -74], [87, 1, 83], [85, 4, -45], [-85, 4, -45], [39, 11, -42], [-85, 4, 43], [30, 1, 10], [-63, 3, 62], [-12, 2, 61], [30, 1, -88], [-39, 1, -2], [-37, 1, -88], [4, 2, 86], [-47, 1, 85], [88, 1, 17], [-5, 1, -10], [-88, 1, 9], [40, 9, 50], [11, 1, -75], [54, 1, 12], [57, 1, -88], [73, 1, 56], [33, 1, -12], [-36, 6, -35], [-31, 3, -67], [-18, 1, 16], [-88, 1, -68], [88, 1, -64], [-88, 1, 64], [-67, 1, 85], [-67, 0, 41], [-88, 1, 26], [88, 1, 64], [85, 1, -2], [-20, 1, 77]]/*KONEC*/
const S2_VEJCE_MAX = 20 * 60000, S2_DRAKAR = [82, 1, 41]
let S2_V = null
const s2VejDnes = () => denniVyber(S2_VEJCE, 10, 211)
const s2VejZrus = i => { let e = S2_V && S2_V.ent[i]; if (!e) return; e.forEach(x => { try { x.discard() } catch (y) {} }); delete S2_V.ent[i] }
const s2VejKonec = () => { if (!S2_V) return; for (let i in S2_V.ent) s2VejZrus(i); for (let u in S2_V.h) pustHrace(u); S2_V = null }
const s2VejVen = (server, u, duvod) => { let p = hrac(server, u); delete S2_V.h[u]; pustHrace(u); if (p && duvod) { naObraz(p, '', 'Hon za vejci končí. ' + duvod); zvuk(p, 'minecraft:entity.villager.no') } if (!Object.keys(S2_V.h).length) s2VejKonec() }
const s2VejPoloz = (server, i) => {
  let m = S2_V.mista[i], x = D.mesto[0] + m[0] + 0.5, y = D.mesto[1] + m[1] - 1, z = D.mesto[2] + m[2] + 0.5, l = svet(server)
  let a = l.createEntity('minecraft:item_display'); a.mergeNbt('{Tags:["' + S2_TAG + '","bb_vejce"],item:{id:"minecraft:dragon_egg",count:1},brightness:{sky:13,block:13},view_range:0.7f,transformation:{left_rotation:[0f,' + (i * 0.17 % 0.9).toFixed(3) + 'f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0.36f,0f],scale:[0.72f,0.72f,0.72f]}}'); a.setPosition(x, y, z); a.spawn()
  let b = l.createEntity('minecraft:interaction'); b.mergeNbt('{Tags:["' + S2_TAG + '","bb_menu_vejce","bb_uder","bb_vj_' + i + '"],width:0.95f,height:0.95f,response:1b}'); b.setPosition(x, y, z); b.spawn()
  S2_V.ent[i] = [a, b]
}
const s2VejStart = p => {
  let s = p.server, u = String(p.uuid); p.closeMenu()
  let m = D.mesto; if (!maVelkou('drak') || !jeOW(p.level) || Math.abs(p.x - m[0] - S2_DRAKAR[0]) > 12 || Math.abs(p.z - m[2] - S2_DRAKAR[2]) > 12) { pokyn(p, Text.yellow('Začíná se u draka.')); return }
  let d = strazStart(p); if (d) { pokyn(p, Text.yellow(d)); return }
  if (!S2_V) S2_V = { mista: s2VejDnes(), ent: {}, h: {} }
  zaberHrace(p, 'vejce'); S2_V.h[u] = { od: ted(), ma: {}, n: 0 }
  p.server.runCommandSilent('title ' + p.username + ' times 5 40 10'); p.server.runCommandSilent('title ' + p.username + ' subtitle ' + JSON.stringify({ text: 'Najdi 10 vajec, šipka ukazuje k nejbližšímu', color: 'yellow' })); p.server.runCommandSilent('title ' + p.username + ' title ' + JSON.stringify({ text: 'Čas běží!', color: 'gold' }))
  zvuk(p, 'minecraft:entity.ender_dragon.ambient')
}
const s2VejCas = z => (ted() - z.od) / 1000
const s2VejSeber = (p, e) => {
  let u = String(p.uuid), z = S2_V && S2_V.h[u], i = -1
  if (!S2_V || !e.getTags().contains(S2_TAG)) { if (e.getTags().contains(S2_TAG)) e.discard(); return true }
  for (let k = 0; k < S2_V.mista.length; k++) if (e.getTags().contains('bb_vj_' + k)) i = k
  if (i < 0) return true
  if (!z) { s2Zpet(p, 'Vejce patří do honu. Začíná se u draka na východní baště.'); return true }
  if (z.ma[i]) { z.zprava = ['Tohle už máš.', 'gray', ted() + 1500]; return true }
  if (Math.abs(p.x - e.x) > 6 || Math.abs(p.z - e.z) > 6 || Math.abs(p.y - e.y) > 6) return true
  z.ma[i] = 1; z.n++; p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.chime master @s ~ ~ ~ 1 ' + (0.7 + z.n * 0.1).toFixed(1))
  svet(p.server).spawnParticles(Castice.HAPPY_VILLAGER, true, e.x, e.y + 0.5, e.z, 0.3, 0.3, 0.3, 12, 0)
  if (z.n < S2_V.mista.length) { z.zprava = ['Vejce ' + z.n + ' z ' + S2_V.mista.length + '!', 'green', ted() + 1500]; return true }
  let cas_ = Math.round(s2VejCas(z) * 100) / 100, s = p.server
  s2VejVen(s, u); naObraz(p, 'Všech deset!', 'Tvůj čas: ' + hraBody('vejce', cas_)); zvuk(p, 'minecraft:ui.toast.challenge_complete')
  hraVysledek(p, 'vejce', cas_, { jm: 'Hon za vejci', mensi: true }); return true
}
MODULY.okna.bb_menu_vejce = (p, e) => { s2VejSeber(p, e) }
MODULY.udery.push((p, e) => e.getTags().contains('bb_vejce') || e.getTags().contains('bb_menu_vejce') ? s2VejSeber(p, e) : false)
const s2VejTik = server => {
  if (!S2_V) return
  let t = server.tickCount, m = D.mesto, zde = []
  Object.keys(S2_V.h).forEach(u => {
    let p = hrac(server, u), z = S2_V && S2_V.h[u]; if (!z) return
    if (!p) { s2VejVen(server, u); return }
    let d = !p.isAlive() ? 'Umřel/a jsi.' : !jeOW(p.level) || !vMeste(p.x, p.y, p.z, 4) ? 'Odešel/odešla jsi z města.' : p.isCreative() || p.isSpectator() ? 'Hraje se jen v survivalu.' : p.isPassenger() ? 'Hledá se pěšky.' : ted() - z.od > S2_VEJCE_MAX ? 'Došel čas.' : strazTik(p, z, { skok: 3 })
    if (d) { s2VejVen(server, u, d); return }
    zde.push([p, z])
  })
  if (!S2_V || t % 10) return
  for (let i = 0; i < S2_V.mista.length; i++) {   // vejce existuje, jen když je hráč poblíž (jinak by zůstalo v nenačteném kusu mapy)
    let v = S2_V.mista[i], bl = 1e9; zde.forEach(q => { bl = Math.min(bl, Math.max(Math.abs(q[0].x - m[0] - v[0]), Math.abs(q[0].z - m[2] - v[2]))) })
    let e = S2_V.ent[i]; if (e && (e[0].isRemoved() || e[1].isRemoved())) { s2VejZrus(i); e = null }
    if (!e && bl < 60) s2VejPoloz(server, i); else if (e && bl > 80) s2VejZrus(i)
    else if (e && bl < 14 && t % 40 === 0) svet(server).spawnParticles(Castice.PORTAL, false, m[0] + v[0] + 0.5, m[1] + v[1] - 0.6, m[2] + v[2] + 0.5, 0.2, 0.2, 0.2, 4, 0.2)
  }
  zde.forEach(q => {
    let p = q[0], z = q[1], nej = null, nd = 1e9
    S2_V.mista.forEach((v, i) => { if (z.ma[i]) return; let dx = m[0] + v[0] + 0.5 - p.x, dy = m[1] + v[1] - 1 - p.y, dz = m[2] + v[2] + 0.5 - p.z, k = Math.sqrt(dx * dx + dz * dz); if (k < nd) { nd = k; nej = [m[0] + v[0] + 0.5, m[2] + v[2] + 0.5, dy] } })
    let zpr = z.zprava && z.zprava[2] > ted() ? st(z.zprava[0] + '   ', z.zprava[1]) : st('◆ ' + z.n + '/' + S2_V.mista.length + '   ', 'gold')
    let smer = !nej ? '' : nd < 9 ? (nej[2] > 2.5 ? 'Je tady, ale výš!' : nej[2] < -2.5 ? 'Je tady, ale níž!' : 'Je někde tady!') : sipka(p, nej[0], nej[1]) + ' ' + Math.round(nd / 5) * 5 + ' bloků'
    p.setStatusMessage(zpr.append(st(smer, nd < 9 ? 'light_purple' : 'white')).append(st('   ' + cas(Math.floor(s2VejCas(z))), 'gray')))
  })
}
MODULY.okna.bb_menu_drakar = p => {
  let u = String(p.uuid), hr = S2_V && S2_V.h[u]
  otevri(p, Text.of('Hon za vejci'), 3, g => {
    ram(g, 3)
    tlac(g, 2, 1, vec('minecraft:book', 'Jak se hraje', 'aqua', ['Najdi po městě deset vajec.', 'Každý den leží jinde.', 'Jen po svých, bez létání a teleportu.'].concat(FER_VETA())))
    if (hr) tlac(g, 4, 1, vec('minecraft:red_dye', 'Vzdát to', 'red', ['Máš ' + hr.n + ' z 10.']), () => { p.closeMenu(); if (S2_V && S2_V.h[u]) s2VejVen(p.server, u, 'Třeba příště.') })
    else tlac(g, 4, 1, vec('minecraft:clock', 'Začít hledat', 'gold', ['Čas běží hned od kliknutí.', 'Můžete hledat i proti sobě,', 'každý si sbírá svoje.', st('Klikni a běž!', 'green')]), () => s2VejStart(p))
    tlac(g, 6, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', hraPoradi('vejce'))); zavri(g, 8, 2, p)
  })
}

// ----- Akvárium: rybářský závod
// Prut jen spouští záběr. Co se chytilo, losuje skript, takže na očarování ani na štěstí nezáleží; úlovek se nedává do inventáře.
const S2_RYBY = [[30, 'Karas', 1, 12, 30], [23, 'Okoun', 2, 15, 40], [18, 'Pstruh', 3, 25, 55], [11, 'Candát', 5, 40, 80], [8, 'Štika', 8, 50, 120], [4, 'Sumec', 12, 90, 210], [2, 'Zlatá rybka', 25, 8, 14], [4, 'Stará bota', 0, 41, 47]]
const S2_JEZ = [[30, 31, -80, -74], [39, 40, -80, -74]], S2_RYBOX = [21, -90, 49, -62], S2_RYBMS = 180000
let S2_R = null
const s2JePrut = i => String(i.get('minecraft:custom_data') || '').indexOf('bb_ryby') >= 0
const s2Pruty = p => { let v = 0; for (let i = 0; i < p.inventory.getContainerSize(); i++) if (s2JePrut(p.inventory.getItem(i))) v++; return v }
const s2VemPrut = p => { let n = 0; try { if (p.fishing) p.fishing.discard() } catch (e) {} for (let i = 0; i < p.inventory.getContainerSize(); i++) if (s2JePrut(p.inventory.getItem(i))) { p.inventory.setItem(i, Item.of('minecraft:air')); n++ } if (n) p.sendInventoryUpdate(); p.server.runCommandSilent('clear ' + p.username + ' minecraft:fishing_rod[minecraft:custom_data~{bb_ryby:1b}]') }   // clear sáhne i na kurzor a do políček výroby
const s2DejPrut = p => p.give(Item.of('minecraft:fishing_rod[minecraft:custom_data={bb_strelnice:1b,bb_ryby:1b},minecraft:unbreakable={show_in_tooltip:false},minecraft:enchantments={levels:{"minecraft:lure":5},show_in_tooltip:false},minecraft:enchantment_glint_override=false,minecraft:item_name=\'{"text":"Půjčený prut"}\']'))
const s2URyb = p => { let m = D.mesto, b = S2_RYBOX; return jeOW(p.level) && p.x >= m[0] + b[0] && p.x <= m[0] + b[2] && p.z >= m[2] + b[1] && p.z <= m[2] + b[3] && Math.abs(p.y - m[1]) < 6 }
const s2RybVen = (server, u, duvod) => { let p = hrac(server, u); delete S2_R.h[u]; pustHrace(u); if (p) { s2VemPrut(p); if (duvod) naObraz(p, '', 'Závod pro tebe končí. ' + duvod) } }
const s2RybKonec = server => { if (!S2_R) return; Object.keys(S2_R.h).forEach(u => s2RybVen(server, u)); S2_R = null }
const s2RybStart = p => {
  let s = p.server, u = String(p.uuid); p.closeMenu()
  if (!maVelkou('akvarium') || !s2URyb(p)) { pokyn(p, Text.yellow('Stoupni si k jezírku u akvária.')); return }
  if (S2_R && S2_R.h[u]) { pokyn(p, Text.gray('Už jsi přihlášený/á.')); return }
  if (S2_R && S2_R.stav !== 'cekani') { pokyn(p, Text.gray('Zrovna se závodí, za chvilku bude volno.')); return }
  let d = strazStart(p); if (d) { pokyn(p, Text.yellow(d)); return }
  if (!volneMisto(p)) { pokyn(p, Text.red('Udělej si v inventáři jedno volné místo na prut.')); return }
  if (!S2_R) { S2_R = { stav: 'cekani', do: ted() + 8000, h: {} }; s.tell(zlata('🎣 ' + p.username + ' začíná rybářský závod. ').append(Text.gray('Kdo je u akvária, může se do pár vteřin přidat.'))) }
  zaberHrace(p, 'ryby'); S2_R.h[u] = { b: 0, n: 0, dr: {} }; s2DejPrut(p)
}
const s2RybChyt = p => {
  let z = S2_R.h[String(p.uuid)], n = Math.random() * 100, i = 0; while (i < S2_RYBY.length - 1 && (n -= S2_RYBY[i][0]) >= 0) i++
  let r = S2_RYBY[i], cm = r[3] + Math.floor(Math.random() * (r[4] - r[3] + 1)), novy = r[2] > 0 && !z.dr[i], b = r[2] + (novy ? 2 : 0)
  z.dr[i] = 1; z.b += b; if (r[2]) z.n++
  z.zprava = [r[1] + (r[2] ? ' ' + cm + ' cm' : ', velikost ' + cm) + '  +' + b + (novy ? ' (nový druh)' : ''), r[2] >= 8 ? 'gold' : r[2] ? 'green' : 'gray', ted() + 2500]
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + (r[2] >= 8 ? 'minecraft:entity.player.levelup' : r[2] ? 'minecraft:entity.experience_orb.pickup' : 'minecraft:entity.villager.no') + ' master @s ~ ~ ~ 0.7 ' + (r[2] >= 8 ? '1.4' : '1'))
}
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.ItemFishedEvent', event => {
  if (!S2_R) return
  let p = event.getEntity(), z = S2_R.h[String(p.uuid)]; if (!z) return
  event.setCanceled(true)   // žádná ryba ani zkušenosti, jen body
  if (S2_R.stav !== 'hra') return
  let h = event.getHookEntity(), m = D.mesto, x = h.x - m[0], q = h.z - m[2]
  if (!S2_JEZ.some(j => x >= j[0] - 0.3 && x <= j[1] + 1.3 && q >= j[2] - 0.3 && q <= j[3] + 1.3)) { z.zprava = ['Počítá se jen jezírko u akvária.', 'red', ted() + 2500]; return }
  s2RybChyt(p)
})
const s2RybTik = server => {
  if (!S2_R) return
  let t = server.tickCount, zb = Math.ceil((S2_R.do - ted()) / 1000)
  Object.keys(S2_R.h).forEach(u => {
    let p = hrac(server, u), z = S2_R.h[u]; if (!p) { s2RybVen(server, u); return }
    let d = !p.isAlive() ? 'Umřel/a jsi.' : !s2URyb(p) ? 'Odešel/odešla jsi od jezírka.' : p.isCreative() || p.isSpectator() ? 'Hraje se jen v survivalu.' : strazTik(p, z, { skok: 3 })
    if (d) { s2RybVen(server, u, d); return }
    if (p.containerMenu !== p.inventoryMenu && !(p.containerMenu instanceof CustomChestMenu)) p.closeMenu()   // prut se nedá uklidit do truhly
    let a = p.mainHandItem, b = p.offHandItem, cizi = i => String(i.id).indexOf('fishing_rod') >= 0 && !s2JePrut(i)
    if (p.fishing && (S2_R.stav !== 'hra' || cizi(a) || cizi(b) || !s2JePrut(a) && !s2JePrut(b))) { p.fishing.discard(); z.zprava = [S2_R.stav === 'hra' ? 'Chytá se jen půjčeným prutem.' : 'Ještě chvilku…', 'red', ted() + 1500] }
    if (t % 20 === 0 && !s2Pruty(p) && p.inventory.getFreeSlot() >= 0) s2DejPrut(p)
    if (t % 10 === 0) {
      let zpr = z.zprava && z.zprava[2] > ted() ? st(z.zprava[0], z.zprava[1]) : S2_R.stav === 'hra' ? st('Zatáhni, když splávek zmizí pod vodu', 'gray') : st('Začínáme za ' + Math.max(0, zb) + ' s', 'yellow')
      p.setStatusMessage(S2_R.stav === 'hra' ? st('🎣 ' + z.b + ' b.   ', 'gold').append(zpr).append(st('   ' + cas(Math.max(0, zb)), zb <= 10 ? 'red' : 'white')) : zpr)
      if (S2_R.stav === 'hra' && zb <= 5 && zb > 0 && t % 20 === 0) zvuk(p, 'minecraft:block.note_block.hat')
    }
  })
  let kdo = Object.keys(S2_R.h); if (!kdo.length) { S2_R = null; return }
  if (S2_R.do > ted()) return
  if (S2_R.stav === 'cekani') { S2_R.stav = 'hra'; S2_R.do = ted() + S2_RYBMS; kdo.forEach(u => { let p = hrac(server, u); S2_R.h[u].zprava = ['Nahoďte!', 'green', ted() + 2500]; zvuk(p, 'minecraft:block.note_block.pling') }); return }
  let v = kdo.map(u => [hrac(server, u), S2_R.h[u]]).sort((a, b) => b[1].b - a[1].b)
  s2RybKonec(server)
  v.forEach(q => { naObraz(q[0], hryB(q[1].b), (v.length > 1 ? (v.filter(x => !!(x[1].b > q[1].b)).length + 1) + '. místo z ' + v.length : 'Konec závodu') + ', ryb ' + q[1].n); if (v.length > 1) q[0].tell(Text.gray(v.map((x, i) => (i + 1) + '. ' + x[0].username + ' ' + x[1].b).join('   '))); zvuk(q[0], 'minecraft:ui.toast.challenge_complete'); hraVysledek(q[0], 'ryby', q[1].b, { jm: 'Rybářský závod', mensi: false, jed: ' b.' }) })
}
HRY_ODCHOD.vejce = p => s2VejVen(p.server, String(p.uuid), 'Tak zase příště.')
HRY_ODCHOD.ryby = p => s2RybVen(p.server, String(p.uuid), 'Tak zase příště.')
MODULY.okna.bb_menu_rybar = p => {
  let ce = S2_R && S2_R.stav === 'cekani'
  otevri(p, Text.of('Rybářský závod'), 3, g => {
    ram(g, 3)
    tlac(g, 2, 1, vec('minecraft:book', 'Jak se hraje', 'aqua', ['Zatáhni, když splávek zmizí.'].concat(S2_RYBY.map(r => st(r[1] + ': ' + r[2], r[2] >= 8 ? 'gold' : 'gray')).concat([st('První ryba každého druhu: +2', 'green')]).concat(FER_VETA()))))
    tlac(g, 4, 1, vec('minecraft:fishing_rod', ce ? 'Přidat se' : 'Začít závod', 'gold', ['Tři minuty, zdarma. Prut ti půjčím.', 'Chytá se v jezírkách vedle akvária.', st('Klikni a jdeme na to', 'green')]), () => s2RybStart(p))
    tlac(g, 6, 1, vec('minecraft:writable_book', 'Žebříček', 'aqua', hraPoradi('ryby'))); zavri(g, 8, 2, p)
  })
}

// ----- Létající ostrov: výtah a pomalý pád
MODULY.okna.bb_menu_vytah = p => { if (IN_HRA[String(p.uuid)]) { pokyn(p, Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return } if (p.y > D.mesto[1] + 40) presun(p, 62, 1, 47, 0); else presun(p, 60, 57, 58, 180) }
const S2_PADA = {}
const s2PadTik = server => {
  if (server.tickCount % 4 || !maVelkou('ostrov')) return
  let m = D.mesto
  server.players.forEach(p => {
    let u = String(p.uuid)
    if (!S2_PADA[u] && (!jeOW(p.level) || Math.abs(p.x - m[0] - 60) > 30 || Math.abs(p.z - m[2] - 50) > 30 || p.y < m[1] + 24 || p.y > m[1] + 70 || p.fallDistance < 4)) return   // střechy pod ostrovem jsou nejvýš 17 vysoko
    if (p.onGround() || p.isInWater() || p.isFallFlying() || p.abilities.flying || p.isPassenger() || !p.isAlive() || !jeOW(p.level)) { delete S2_PADA[u]; return }
    if (!S2_PADA[u]) { S2_PADA[u] = 1; s2Zpet(p, st('Ostrov tě snese dolů pomalu.', 'aqua')) }
    p.potionEffects.add('minecraft:slow_falling', 40, 0, false, false); p.fallDistance = 0
  })
}

// ----- Společné háčky
MODULY.tik.push(server => {
  S2_SRV = server; if (!D || !D.mesto) return
  if (!S2_NAPOJENO) { S2_NAPOJENO = true; try { if (typeof KASINO_JACKPOT !== 'undefined') KASINO_JACKPOT.push(s2Jackpot); else console.warn('bombovo_mesto: kasino nevystavilo KASINO_JACKPOT, obr nebude svítit') } catch (e) { console.warn('bombovo_mesto: KASINO_JACKPOT: ' + e) } }
  let t = server.tickCount
  if (t % 20 === 0) s2Nablizku(server)
  if (t % 100 === 0) { s2Kde(); server.players.forEach(p => { let h = D.hraci[String(p.uuid)], d = S2_DR[String(p.uuid)]; if (h && h.drap && !d) s2VydejDr(p); if (d && d.faze === 'konec' && !maOkno(p, 'Drapák')) delete S2_DR[String(p.uuid)] }) }
  if (t % 600 === 20) { if (S2_BLIZ.drak) hraTabule(server, 'vejce'); if (S2_BLIZ.akvarium) hraTabule(server, 'ryby') }   // nový den a čerstvě postavené tabule
  if (S2_SVITI || S2_BLIZ.obr) s2ObrTik(server)
  s2DrakTik(server); s2VejTik(server); s2RybTik(server); s2PadTik(server)
})
MODULY.uklid.push(server => {
  s2VejKonec(); s2RybKonec(server); for (let u in S2_DR) s2DokonciDr(server, u)
  server.runCommandSilent('kill @e[tag=' + S2_TAG + ']')
  server.players.forEach(p => { if (!S2_R) s2VemPrut(p) })   // prut po /reload
  if (D && D.mesto && maVelkou('obr')) { S2_SVITI = null; s2Oci(server, false); let v = s2DilyDr(server); if (v.length) s2UklidDr({ dily: v, cena: null }) }
})
MODULY.odchod.push(p => {
  let u = String(p.uuid); delete S2_PADA[u]
  if (S2_V && S2_V.h[u]) { delete S2_V.h[u]; pustHrace(u); if (!Object.keys(S2_V.h).length) s2VejKonec() }
  if (S2_R && S2_R.h[u]) { delete S2_R.h[u]; pustHrace(u); s2VemPrut(p) }
  if (S2_DR[u]) s2DokonciDr(p.server, u)   // výhra čeká v datech a dostane ji po návratu
})
MODULY.prichod.push(p => { if (!S2_R || !S2_R.h[String(p.uuid)]) s2VemPrut(p) })
MODULY.smrt.push(p => { let u = String(p.uuid); if (S2_V && S2_V.h[u]) s2VejVen(p.server, u, 'Umřel/a jsi.'); if (S2_R && S2_R.h[u]) s2RybVen(p.server, u, 'Umřel/a jsi.') })
// Zkoušení (jen OP): /mesto modul s2 <co>
MODULY.prikazy.s2 = (p, text) => {
  let a = String(text).trim().split(' '), n = Number(a[1]), s = p.server, u = String(p.uuid)
  if (a[0] === 'oci') { s2Jackpot(); p.tell(Text.green('Oči obra svítí.')) }
  else if (a[0] === 'drapak') { if (n >= 0 && S2_CENY[n]) { S2_DRTEST = n; p.tell(Text.green('Příští pokus v drapáku: ' + S2_CENY[n].jm)) } else p.tell(Text.gray('Průměr ' + s2Prumer().toFixed(2) + ' groše. Druhy: ' + S2_CENY.map((c, i) => i + ' ' + c.jm).join(', '))) }
  else if (a[0] === 'ohen') { S2_OHEN = s.tickCount + 50; p.tell(Text.green('Drak chrlí.')) }
  else if (a[0] === 'vejce') {   // vejce = seznam, vejce N = přesun k N-tému dnešnímu (ukončí hon), vejce vse = všech 50 míst postupně
    let v = a[1] === 'misto' ? S2_VEJCE[Number(a[2])] : s2VejDnes()[n]
    if (a[1] && v) presun(p, v[0], v[1], v[2], 0); else p.tell(Text.gray('Dnes: ' + s2VejDnes().map((x, i) => i + ': ' + x.join(' ')).join(' | ') + '. Jdi: vejce 0-9, nebo vejce misto 0-' + (S2_VEJCE.length - 1)))
  }
  else if (a[0] === 'vejceHotovo') { if (S2_V && S2_V.h[u]) { let z = S2_V.h[u]; for (let i = 0; i < 9; i++) if (!z.ma[i]) { z.ma[i] = 1; z.n++ } p.tell(Text.green('Zbývá poslední vejce.')) } }
  else if (a[0] === 'ryba') { if (S2_R && S2_R.h[u]) s2RybChyt(p) }
  else if (a[0] === 'rybyKonec') { if (S2_R) S2_R.do = ted() + 3000 }
  else p.tell(Text.yellow('/mesto modul s2 oci | drapak [0-4] | ohen | vejce [0-9] | vejce misto [0-49] | vejceHotovo | ryba | rybyKonec'))
}

// ---------- MĚSTO: PRŮVODCE POUTÍ, PLYŠÁKOVÝ KOUTEK, ODPOČÍVADLO ----------
// Kasino je jen jedno, na pouti u jezera. V krčmě stojí průvodce, který tam hráče zavede, rovnou ke hře, kterou si vybere.
const oknoPoutnik = p => {
  if (IN_HRA[String(p.uuid)]) { p.tell(Text.yellow('Nejdřív dohraj, co máš rozehrané.')); return }
  let ok = kasPoutOk(), kam = k => ok ? [st('Klikni a zavedu tě tam.', 'green')] : [st(KAS_PRESTAVBA, 'yellow')]
  let jdi = (k, jm) => { if (!kasPoutOk()) { p.tell(Text.yellow(KAS_PRESTAVBA)); return } zavedMe(p, k, jm) }
  otevri(p, Text.of('Průvodce poutí'), 5, g => {
    ram(g, 5)
    tlac(g, 4, 1, vec('minecraft:nether_star', 'Zaveď mě na pouť', 'gold', ['Kasino a pouť jsou na molu u jezera.', 'Pěšky: jižní branou ven, u arény', 'doleva a pak podle cedulí.'].concat(kam())), () => jdi([51, 1, 160, 0], 'Kasino a pouť'))
    ;['rak', 'most', 'dost', 'kolo', 'kost'].forEach((q, i) => { let H = KAS_HRY[q]; tlac(g, 2 + i, 2, vec(H.ik, H.jm, 'gold', H.popis.concat(kam())), () => jdi(KAS_KDE.stul[q], H.jm)) })
    ;['automat', 'mince', 'oko', 'bedna'].forEach((q, i) => { let H = KAS_STOLY[q]; tlac(g, [2, 3, 5, 6][i], 3, vec(H.ik, H.jm, q === 'bedna' ? 'light_purple' : 'gold', H.popis.concat(kam())), () => jdi(KAS_KDE.stul[q], H.jm)) })
    tlac(g, 4, 3, vec('minecraft:sunflower', 'Jackpot: ' + grosu(jackpot(nacti(p.server))), 'yellow', ['Bere ho, komu na automatu', 'padnou tři hvězdy.']))
    penezenka(p, g, 0, 4); zavri(g, 8, 4, p)
  })
}
MODULY.okna.bb_menu_poutnik = oknoPoutnik
MODULY.mista.push(['Plyšákový koutek', 'bombovo:plys_m_kapybara', 49, 1, 25])
MODULY.mista.push(['Odpočívadlo za východní branou', 'minecraft:campfire', 110, 5, 0])
// Když se server restartuje nebo spadne uprostřed stavby, zůstaly by kusy světa kolem města načtené napořád a zbytečně by braly výkon.
// Jednou po každém startu, až je všechno postavené, se proto uvolní.
let MESTO_UVOLNENO = false
MODULY.tik.push(server => {
  if (MESTO_UVOLNENO || server.tickCount % 200 !== 150 || !D || !D.mesto || D.stavi || STAVIM2 || LOM || NACITAM || A || ted() < STAVIM3) return
  if (D.postavy2 !== POSTAVY2_VERZE || D.stavba4 !== STAVBA4_VERZE || D.velV !== VEL_VERZE || !poutHotova()) return
  let v = velka(D); if (v && D.vel.st < velCil(D)) return
  MESTO_UVOLNENO = true
  let m = D.mesto, x0 = (m[0] - 125) >> 4, x1 = (m[0] + 125) >> 4, z0 = (m[2] - 110) >> 4, z1 = (m[2] + 250) >> 4
  for (let z = z0; z <= z1; z += 8) vOW(server, 'forceload remove ' + x0 * 16 + ' ' + z * 16 + ' ' + x1 * 16 + ' ' + Math.min(z + 7, z1) * 16)
  server.runCommandSilent('function stavby:trofeje_priprav')
})

VELKE.forEach(b => { JMENA_PLYS[b.plys[0]] = b.plys[1] })
const OKNA = { bb_menu_starosta: oknoStarosta, bb_menu_arena: oknoArena, bb_menu_pruvodce: oknoPruvodce, bb_menu_kronikar: oknoKronikar, bb_menu_portretista: oknoPortret, bb_menu_potulny: oknoPotulny, bb_menu_svaca: oknoSvaca, bb_menu_semena: oknoSemena, bb_menu_vycep: oknoVycep, bb_menu_krupier: oknoKasino, bb_menu_sberatelka: oknoSbirka, bb_menu_krejci: oknoKrejci, bb_menu_socha: oknoSocha, bb_menu_strelec: oknoStrelnice, bb_menu_plysarka: oknoPlysarka, bb_menu_trh: oknoTrh, bb_menu_stavitel: oknoStavitel, bb_menu_vez: klikVez, bb_menu_hvezdar: oknoHvezdar, bb_menu_lod: klikLod, bb_menu_kapitanka: oknoKapitanka }
for (let k in MODULY.okna) OKNA[k] = MODULY.okna[k]
ItemEvents.entityInteracted(event => {
  let e = event.target, p = event.player
  if (!e || !p || !(String(e.type).startsWith('easy_npc:') || String(e.type) === 'minecraft:interaction') || String(event.item.id).startsWith('easy_npc:')) return
  let t = e.getTags(), okno = null
  if (t.contains('bb_npc') && String(event.item.id) === 'minecraft:name_tag' && !p.isCreative()) { event.cancel(); return }   // obyvatele nejde přejmenovat
  for (let k in OKNA) if (t.contains(k)) okno = OKNA[k]
  if (!okno) return
  if (String(event.hand) === 'MAIN_HAND' && !p.isSpectator()) {
    if (!nacti(p.server).mesto) najdiMesto(p.server, p.x, p.z)
    okno(p, e)
  }
  event.cancel()
})

// ---------- PŘÍKAZY ----------
// Těla příkazů jsou v global: po samotném znovunačtení skriptů by jinak příkazy dál pracovaly se starou kopií dat.
const PRIKAZY = {
  rozcestnik: p => { if (nacti(p.server).mesto && jeOW(p.level) && vMeste(p.x, p.y, p.z, 12)) oknoPruvodce(p, null, 0); else p.tell(Text.yellow('Rozcestník funguje jen ve městě.')) },
  zakazka: ukazZakazku, predat: predej, ozivit: ozivit,
  pridat: p => prihlas(p, null), panos: p => prihlas(p, 'panos'), rytir: p => prihlas(p, 'rytir'), sampion: p => prihlas(p, 'sampion'),
  nekonecna: p => prihlas(p, 'nekonecna'), vyber1: p => vyberVyl(p, 0), vyber2: p => vyberVyl(p, 1), vyber3: p => vyberVyl(p, 2),
  vzdat: p => {
    let u = String(p.uuid)
    if (A && A.stav === 'cekani' && A.hraci[u]) { delete A.hraci[u]; p.tell(Text.gray('Odhlášeno.')) }
    else if (vArene(u)) vyrad(p, true)
    else p.tell(Text.gray('Teď v žádném zápase nejsi.'))
  },
  fond: p => { let h = zapisHrace(p); p.tell(zlata('Ve fondu arény máš ' + grosu(fond(h)) + '. ').append(Text.gray('Každý den přibude ' + FOND_DNE + ' a nic nepropadá.'))) },
  zkontroluj: p => {
    if (!jeOW(p.level)) { p.tell(Text.red('Město se staví jen v Overworldu.')); return }
    let x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z); sNactenym(p, x, z, () => { zkontroluj(p, x, y, z) })
  },
  postav: p => postav(p, false), postavPresto: p => postav(p, true),
  prestav: p => prestav(p, false), prestavPresto: p => prestav(p, true),
  dalsi: p => { let d = nacti(p.server); if (!d.zak.od) d.zak.od = ted(); vydano(d); d.zak.den--; uloz(p.server); tabule(p.server); p.tell(Text.green('Vypsána další zakázka.')) },
  pravidlo: p => { let d = nacti(p.server); d.posun = (d.posun || 0) + 1; let pr = denAreny(d); uloz(p.server); tabule(p.server); p.tell(Text.green('Pravidlo arény je teď: ' + pr.jmeno + '. ').append(Text.gray('Dnešní rekordy začínají znovu.'))) },
  plysaci: p => { let n = 0; p.server.players.forEach(x => { let h = zapisHrace(x); if (!h.plys) h.plys = {}; BOSSOVE.forEach(b => { if (cislo(p.server, 'bb_trofeje', '#' + b[0]) > 0 && !h.plys[b[0]]) { h.plys[b[0]] = 1; n++; dejVeci(h, x, 'bombovo:plys_' + b[0], zlata('Za dřívější souboj: ' + JMENA_PLYS[b[0]] + '!')) } }) }); ulozHned(p.server, p); p.tell(Text.green('Rozdáno plyšáků: ' + n)) },
  modul: (p, t) => { let i = String(t).indexOf(' '), n = i < 0 ? String(t) : String(t).slice(0, i), f = MODULY.prikazy[n]; if (f) f(p, i < 0 ? '' : String(t).slice(i + 1)); else p.tell(Text.yellow('Znám: ' + Object.keys(MODULY.prikazy).join(', '))) },
  stavbaPridej: (p, t) => { let d = nacti(p.server), v = velka(d), n = Number(t); if (!v || !(n > 0)) { p.tell(Text.yellow('Zadej, kolik procent přidat.')); return } let u = String(p.uuid); zapisHrace(p); for (let id in v.mat) { let k = Math.min(v.mat[id] - (d.vel.d[id] || 0), Math.ceil(v.mat[id] * n / 100)); d.vel.d[id] = (d.vel.d[id] || 0) + k; d.vel.p[u] = (d.vel.p[u] || 0) + k / v.mat[id] / Object.keys(v.mat).length } uloz(p.server); velTabule(p.server); p.tell(Text.green(v.jm + ': ' + procent(d) + ' %')) },
  hlaska: (p, t) => hlaska(p, t), rytina: (p, t) => rytina(p, t), sochaVolna: (p, t) => { if (!veMeste(p)) return; let i = Number(t) - 1, d = nacti(p.server); if (d.sochy && d.sochy[i]) { delete d.sochy[i]; podstavec(p.server, i); socha(p.server, i); ulozHned(p.server); p.tell(Text.green('Podstavec ' + t + ' je volný.')) } else p.tell(Text.yellow('Zadej číslo obsazeného podstavce 1 až 4.')) },
  bossZkus: (p, t) => { let b = BOSS_DNE.filter(x => x.k === String(t).trim())[0]; if (b) prihlas(p, 'boss', b); else p.tell(Text.yellow('Bossové: ' + BOSS_DNE.map(x => x.k).join(', '))) },
  chran: p => { nacti(p.server).ochrana = true; uloz(p.server); p.tell(Text.green('Ochrana města je zapnutá.')) },
  nechran: p => { nacti(p.server).ochrana = false; uloz(p.server); p.tell(Text.yellow('Ochrana města je vypnutá.')) }
}
for (let k in PRIKAZY) global.bbPrikazy[k] = PRIKAZY[k]   // prázdný global.bbPrikazy zakládá startup_scripts/bombovo_mena.js
ServerEvents.commandRegistry(event => {
  const C = event.commands
  const hr = k => ctx => { let p = ctx.source.player; if (!p) return 0; global.bbPrikazy[k](p); return 1 }
  event.register(C.literal('zakazka').executes(hr('zakazka')).then(C.literal('predat').executes(hr('predat'))))
  const A_ = event.arguments, txt = k => C.argument('text', A_.GREEDY_STRING.create(event)).executes(ctx => { let p = ctx.source.player; if (!p) return 0; global.bbPrikazy[k](p, String(A_.GREEDY_STRING.getResult(ctx, 'text'))); return 1 })
  event.register(C.literal('hlaska').then(txt('hlaska')))
  event.register(C.literal('rytina').then(txt('rytina')))
  event.register(C.literal('rozcestnik').executes(hr('rozcestnik')))
  let ar = C.literal('arena')
  ;['pridat', 'vzdat', 'fond', 'panos', 'rytir', 'sampion', 'nekonecna', 'vyber1', 'vyber2', 'vyber3'].forEach(k => { ar = ar.then(C.literal(k).executes(hr(k))) })
  event.register(ar)
  event.register(C.literal('mesto').requires(s => s.hasPermission(2))
    .then(C.literal('ozivit').executes(hr('ozivit')))
    .then(C.literal('boss').then(txt('bossZkus')))
    .then(C.literal('modul').then(txt('modul')))
    .then(C.literal('stavba_pridej').then(txt('stavbaPridej')))
    .then(C.literal('socha_uvolnit').then(txt('sochaVolna')))
    .then(C.literal('zkontroluj').executes(hr('zkontroluj')))
    .then(C.literal('postav').executes(hr('postav')).then(C.literal('presto').executes(hr('postavPresto'))))
    .then(C.literal('prestav').executes(hr('prestav')).then(C.literal('presto').executes(hr('prestavPresto'))))
    .then(C.literal('dalsi_zakazka').executes(hr('dalsi')))
    .then(C.literal('plysaci_za_drivejsi').executes(hr('plysaci')))
    .then(C.literal('dalsi_pravidlo').executes(hr('pravidlo')))
    .then(C.literal('ochrana').then(C.literal('zapnout').executes(hr('chran'))).then(C.literal('vypnout').executes(hr('nechran')))))
})

// Z modu Bosses'Rise chceme jen bosse do arény: jeho zbraně a brnění se nedají vyrobit (stavby a kořist vypíná kubejs/data/block_factorys_bosses).
// Plyšáci z Plushie Buddies jsou jen v Plyšárně.
ServerEvents.recipes(event => { event.remove({ mod: 'block_factorys_bosses' }); event.remove({ mod: 'plushie_buddies' }) })

ServerEvents.loaded(event => {
  D = null; nacti(event.server)
  if (D.mesto) { event.server.runCommandSilent('bossbar remove bombovo:arena'); event.server.scheduleInTicks(100, () => tabule(event.server)) }
})

