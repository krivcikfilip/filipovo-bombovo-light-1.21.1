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
  if (b < -12 || b > 60) return false
  return a >= -92 - okraj && a < 93 + okraj && c >= -92 - okraj && c < 177 + okraj || a >= -140 - okraj && a < -92 && c >= -40 - okraj && c < 41 + okraj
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
  delete D.stavi; D.postavy2 = 0; D.stavba2 = 0; D.velV = 0; ulozHned(server)
  postavy2(server)
  server.tell(zlata('Město je připravené. ').append(Text.gray('Obchodníci, starosta i aréna fungují. Průvodce čeká na náměstí.')))
}

// Postavy, které přibyly později. Jsou v kubejs/data (ne v datapacku světa), takže se po aktualizaci packu objeví samy.
const POSTAVY2 = /*P2*/[["potulny", -13, 1, 21], ["svaca", 12, 1, 101], ["vycep", -11, 2, -30], ["krupier", 9, 2, 73], ["sberatelka", 50, 1, 104], ["krejci", 24, 1, 10], ["semena", 38, 1, 27], ["strelec", 19, 1, 98], ["popisek", 30, 1, -19], ["popisek", -13, 1, 21], ["popisek", 24, 1, 10], ["popisek", 31, 1, -9], ["popisek", 40, 1, 9], ["popisek", 40, 1, 14], ["popisek", 40, 1, 19], ["popisek", -16, 1, -16], ["popisek", 30, 1, -14], ["popisek", 16, 1, 16], ["popisek", 16, 1, -16], ["popisek", 31, 1, 24], ["popisek", 38, 1, 27], ["popisek", 19, 1, 98], ["popisek", -16, 1, 16], ["popisek", 24, 1, -6], ["popisek", 12, 1, 101], ["popisek", 4, 1, -52], ["popisek", 5, 1, 104], ["popisek", 9, 2, 73], ["popisek", 50, 1, 104], ["popisek", 63, 1, 107], ["popisek", -11, 2, -30], ["popisek", 3, 1, 15]]/*KONEC*/
const POSTAVY2_VERZE = /*V2*/172122384/*KONEC*/
// Stavby, které přibyly později (střelnice). Postaví se jednou, a pak jen když se změní.
const STAVBA2_VERZE = /*V3*/257122835/*KONEC*/
const STAVBA2_KDE = [['', 13, 1, 89], ['', 18, 1, 96], ['', 26, 1, 92], ['', 33, 1, 92], ['', 39, 1, 89], ['', 39, 1, 95], ['', 12, 1, 12], ['', -12, 1, 12], ['', 12, 1, -12], ['', -12, 1, -12], ['', -27, 1, 90], ['', -27, 1, 103], ['', -35, 1, 97], ['', -18, 1, 97], ['', -57, 1, 97], ['', -57, 1, 103], ['', -50, 1, 99], ['', -65, 1, 99], ['', 34, 1, -6]]
let STAVIM2 = false
const postavy2 = server => {
  if (!D.mesto || STAVIM2 || !POSTAVY2) return
  STAVIM2 = true
  let m = D.mesto, kusy = {}
  POSTAVY2.concat(STAVBA2_KDE).forEach(q => { kusy[((m[0] + q[1]) >> 4) + ',' + ((m[2] + q[3]) >> 4)] = 1 })
  let drz2 = co => { for (let k in kusy) { let a = k.split(','); server.runCommandSilent('execute in minecraft:overworld run forceload ' + co + ' ' + a[0] * 16 + ' ' + a[1] * 16) } }
  drz2('add')
  server.scheduleInTicks(160, () => {
    STAVIM2 = false; if (!zivy()) return
    //   // 8 s: ať se stihnou načíst i entity, jinak by vznikli dvojníci
    server.runCommandSilent('kill @e[tag=bb_npc2]')
    if (D.stavba2 !== STAVBA2_VERZE) { server.runCommandSilent('execute in minecraft:overworld positioned ' + (m[0] + 0.5) + ' ' + m[1] + ' ' + (m[2] + 0.5) + ' run function bombovo:stavba2'); D.stavba2 = STAVBA2_VERZE }
    server.runCommandSilent('execute in minecraft:overworld positioned ' + (m[0] + 0.5) + ' ' + m[1] + ' ' + (m[2] + 0.5) + ' run function bombovo:postavy2'); velFce(server, 'postavy3'); velTabule(server)
    for (let i = 0; i < 4; i++) { podstavec(server, i); socha(server, i) }
    strTabule(server)
    D.postavy2 = POSTAVY2_VERZE; uloz(server)
    server.runCommandSilent('save-all')   // jinak by po pádu data tvrdila, že postavy stojí, ale ve světě by nebyly
    server.scheduleInTicks(20, () => { drz2('remove'); server.runCommandSilent('function stavby:trofeje_priprav') })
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
const vlna = server => {
  if (A.boss) { zacniBosse(server); return }
  A.ukol = null; A.elity = []
  let pr = A.pr, cv = A.vlna + 1, v = A.neko ? nekoVlna(cv) : A.vlny[A.vlna], poradi = Math.floor(Math.random() * AR.kruh.length), krok = 7
  let level = server.getLevel('minecraft:overworld')
  if (A.kl.ravager && cv === A.o.vlny.length) v = v.concat([['minecraft:ravager', 1]])
  level.getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  let silni = v.filter(m => m[1] === 1).map(m => m[0])   // bosse pravidla neoslabují ani neposilují
  A.vlna++; A.mobove = {}; A.zivi = []; A.celkem = 0; A.efekty = []; SPAWNUJI = true
  let kus = m => Math.max(1, Math.round(m[1] * (m[1] === 1 ? 1 : (pr.pocet || 1) * (A.neko ? Math.min(1.6, 1 + 0.05 * (cv - 1)) : 1)) * (1 + (m[1] === 1 ? 0.3 : 0.6) * (A.pocet - 1))))
  let vsech = 0; v.forEach(m => { vsech += kus(m) })
  v.forEach(m => {
    let n = vsech > 34 ? Math.max(1, Math.floor(kus(m) * 34 / vsech)) : kus(m)   // silné kusy přibývají pomaleji
    for (let i = 0; i < n; i++) {
      let r = AR.kruh[poradi % AR.kruh.length], w = W([r[0] + 0.5, AR.stred[1], r[1] + 0.5]); poradi += krok
      server.runCommandSilent('execute in minecraft:overworld run summon ' + m[0] + ' ' + w[0] + ' ' + w[1] + ' ' + w[2] +
        ' {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,CanPickUpLoot:0b,DeathLootTable:"minecraft:empty",ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f],active_effects:[{id:"minecraft:fire_resistance",duration:-1,show_particles:0b}' + (pr.rychli || A.kl.rychlost ? ',{id:"minecraft:speed",duration:-1,show_particles:0b}' : '') + ']' + (pr.velikost ? ',attributes:[{id:"minecraft:generic.scale",base:' + pr.velikost + 'd}]' : '') + (m[2] ? ',' + m[2] : '') + '}')
    }
  })
  let navic = vsech > 34 ? vsech / 34 : 1   // co se nevejde do počtu, přidá se na životech
  level.getEntities().forEach(e => {
    if (!e.getTags().contains('bb_novy')) return
    e.removeTag('bb_novy')
    let zv = (silni.indexOf(String(e.type)) < 0 ? (pr.zivot || 1) * navic : 1) * (A.kl.zivot ? 1.25 : 1) * (A.neko ? 1 + (silni.indexOf(String(e.type)) < 0 ? 0.08 : 0.04) * (cv - 1) : 1)
    if (zv !== 1) { e.setMaxHealth(Math.max(4, e.getMaxHealth() * zv)); e.setHealth(e.getMaxHealth()) }
    e.skipDropExperience(); A.mobove[String(e.uuid)] = true; A.zivi.push(e); A.celkem++
  })
  SPAWNUJI = false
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
  server.getLevel('minecraft:overworld').getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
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
  vratLuk(event.player); if (S) delete S.hraci[String(event.player.uuid)]
  let u = String(event.player.uuid), srv = event.player.server
  srv.scheduleInTicks(1, () => { if (zivy()) zapis(srv, u) })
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
  if (A && A.stav !== 'cekani') { nelitat(server); hudTik(server) }
  if (A && A.stav === 'boj' && A.efekty.length && server.tickCount % 2 === 0) efektyTik(server)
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
    if (D.mesto) { uklidStrelnici(server); strTabule(server); if (!A) { uklid(server) } if (D.griefPo && ted() - D.griefPo[1] < 900000) server.runCommandSilent('gamerule mobGriefing ' + D.griefPo[0]) }
    server.players.forEach(p => { let h = D.hraci[String(p.uuid)]; if (h && (h.vyhra || h.vsazeno)) { h.ceka += (h.vyhra || 0) + (h.vsazeno || 0); h.vyhra = 0; h.vsazeno = 0 } })
  }
  if (S) try { strelniceTik(server) } catch (e) { console.error('bombovo_mesto: střelnice: ' + e); strelciZde(server).forEach(vratLuk); S = null; uklidStrelnici(server) }
  if (server.tickCount % 60 === 0) { doplat(server); server.players.forEach(p => { if (!S || !S.hraci[String(p.uuid)]) vratLuk(p) }) }
  if (server.tickCount % 200 === 100 && D.mesto && D.postavy2 !== POSTAVY2_VERZE && !D.stavi) postavy2(server)
  if (server.tickCount % 40 === 20 && D.mesto) try { velTik(server); hodinyTik(server) } catch (e) { if (ted() - CHYBA_VEL > 600000) { CHYBA_VEL = ted(); console.error('bombovo_mesto: velké stavby: ' + e) } }
  if (server.tickCount % 1200 === 0 && nacti(server).mesto) { tabule(server); strTabule(server) }
  if (server.tickCount % 40 === 0 && cislo(server, 'bb_stav', '#hotovo') === 1) dostaveno(server)
  if (A) try { arenaTik(server) } catch (e) {   // chyba by se jinak opakovala každý tik
    console.error('bombovo_mesto: aréna: ' + e); SPAWNUJI = false
    if (A) { vsem(server, Text.yellow('Zápas se kvůli chybě ukončil. O nic jste nepřišli.')); ucastnici(server, true).forEach(naTribunu); uklid(server) }
  }
})

// ---------- ARÉNA: ELITY, ÚKOLY, ZÁCHRANA, BOSSOVÉ ----------
const Prach = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
const Vek = Java.loadClass('org.joml.Vector3f')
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
  svet(server).getEntities().forEach(e => { if (POZUSTATKY.indexOf(String(e.type)) >= 0 && Math.abs(e.x - s[0]) < 60 && Math.abs(e.z - s[2]) < 45) e.discard() })
  if (D.grief !== undefined) { server.runCommandSilent('gamerule mobGriefing ' + D.grief); D.griefPo = [D.grief, ted()]; delete D.grief; uloz(server) }
}
const summonB = (co, x, z, nbt) => 'execute in minecraft:overworld run summon ' + co + ' ' + x + ' ' + W(AR.stred)[1] + ' ' + z + ' {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,CanPickUpLoot:0b,DeathLootTable:"minecraft:empty",ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f],active_effects:[{id:"minecraft:fire_resistance",duration:-1,show_particles:0b}]' + (nbt ? ',' + nbt : '') + '}'
const seber = server => { let v = []; svet(server).getEntities().forEach(e => { if (!e.getTags().contains('bb_novy')) return; e.removeTag('bb_novy'); e.skipDropExperience(); A.mobove[String(e.uuid)] = true; A.zivi.push(e); v.push(e) }); return v }
const zacniBosse = server => {
  let b = A.boss, s = W(AR.stred), hp = Math.round(b.hp * (1 + HP_HRAC * (A.pocet - 1)))
  A.vlna = 1; A.mobove = {}; A.zivi = []; SPAWNUJI = true
  if (b.mod) {
    if (D.grief === undefined) { D.grief = String(server.gameRules.getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_MOBGRIEFING)); uloz(server) }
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
  ["krupier", "Krupiér", "minecraft:bell", "Kasino s jackpotem a bedny.", [9, 2, 75, 180]],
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
  zal = zal || 0
  otevri(p, Text.of('Kam to bude?'), 5, g => {
    for (let x = 0; x < 9; x++) { tlac(g, x, 0, vec('minecraft:brown_stained_glass_pane', ' ')); tlac(g, x, 4, vec('minecraft:brown_stained_glass_pane', ' ')) }
    let zalozky = [['Místa ve městě', 'minecraft:compass']].concat(KDE.map(k => [k[0], k[1]]))
    zalozky.forEach((z, i) => tlac(g, 2 + i * 2, 0, vec(z[1], z[0], i === zal ? 'green' : 'gray', [i === zal ? 'Tady právě jsi' : 'Klikni a ukážu ti to']), () => oknoPruvodce(p, null, i)))
    if (zal === 0) MISTA.concat([['Plyšárna', 'bombovo:plys_m_panda_cervena', -27, 1, 104]], VELKE.filter(b => maVelkou(b.k)).map(b => [b.jm, b.ik].concat(b.kde.slice(0, 3)))).forEach((m, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(m[1], m[0], 'gold', ['Klikni a zavedu tě tam.']), () => zavedMe(p, [m[2], m[3], m[4]], m[0])))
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
const jeNase = s => { let c = String(s.get('minecraft:custom_data') || ''); return c.indexOf('bb_okno') >= 0 || c.indexOf('bb_strelnice') >= 0 }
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
const strRekord = d => { let t = cisloDne(); if (d.strDen !== t) { d.strDen = t; d.strR = {} } return d.strR }
const strelbaPrihlas = p => {
  let d = nacti(p.server), u = String(p.uuid)
  p.closeMenu()
  if (!d.mesto || !naStrelnici(p)) { p.tell(Text.yellow('Stoupni si ke střelnici.')); return }
  if (p.isCreative() || p.isSpectator()) { p.tell(Text.yellow('Střílí se jen v survivalu.')); return }
  if (A && A.hraci[u]) { p.tell(Text.yellow('Jsi přihlášený/á v aréně.')); return }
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
    p.tell(zlata('🏹 Konec! ').append(Text.white(h.body + ' bodů, zásahů ' + h.zas + '.')))
    if (h.body && (!R[u] || h.body > R[u].b)) R[u] = { jm: h.jm, b: h.body }
    if (h.body && (!d.strMax || h.body > d.strMax.b)) { d.strMax = { jm: h.jm, b: h.body }; server.tell(zlata('✦ ' + h.jm + ' má nový rekord střelnice: ' + h.body + ' bodů!')) }
    else if (h.body > nejDnes) server.tell(zlata('🏹 ' + h.jm + ' vede dnešní střelnici: ' + h.body + ' bodů.'))
  })
  if (por.length > 1) por.forEach(q => q[1].tell(Text.gray(por.map((x, i) => (i + 1) + '. ' + x[0].jm + ' ' + x[0].body).join('   '))))
  uklidStrelnici(server); S = null; ulozHned(server); strTabule(server)
}
const strTabule = server => {
  let d = nacti(server), R = strRekord(d), t = [{ text: 'STŘELNICE\n', color: 'gold', bold: true }], v = Object.keys(R).map(k => R[k]).sort((a, b) => b.b - a.b).slice(0, 4)
  v.forEach((q, i) => t.push({ text: (i + 1) + '. ' + q.jm + '  ' + q.b + '\n', color: 'white' })); if (!v.length) t.push({ text: 'Dnes zatím nikdo\n', color: 'gray' })
  t.push({ text: d.strMax ? 'Rekord: ' + d.strMax.jm + '  ' + d.strMax.b : 'Rekord čeká na tebe', color: 'aqua' })
  vOW(server, 'data modify entity @e[tag=bb_str_tab,limit=1] text set value ' + js(t))
}
const oknoStrelnice = p => {
  let d = nacti(p.server), R = strRekord(d), v = Object.keys(R).map(k => R[k]).sort((a, b) => b.b - a.b).slice(0, 4)
  otevri(p, Text.of('Střelnice'), 3, g => {
    ram(g, 3)
    tlac(g, 4, 1, vec('minecraft:bow', S && S.stav === 'cekani' ? 'Přidat se' : 'Začít střílet', 'gold', ['Minuta, zdarma. Luk ti půjčím.', 'Můžete střílet i společně.', st('Klikni a jdeme na to', 'green')]), () => strelbaPrihlas(p))
    tlac(g, 2, 1, vec('minecraft:target', 'Jak se počítá', 'aqua', ['Okraj 1, blíž středu 3, střed 5.', 'Zadní stěna a jezdící terč', 'dávají dvojnásob.', 'Každý pátý zásah: +5.', 'Terč po 7 vteřinách zmizí.']))
    tlac(g, 6, 1, vec('minecraft:writable_book', 'Dnešní pořadí', 'aqua', (v.length ? v.map((q, i) => st((i + 1) + '. ' + q.jm + ': ' + q.b, 'white')) : ['Dnes zatím nikdo']).concat([st(d.strMax ? 'Rekord: ' + d.strMax.jm + ', ' + d.strMax.b : 'Rekord čeká na tebe', 'gold')])))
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
// Hraje se jen o herní groše. Dům má malou výhodu a sázky mají denní strop, takže se tu nedá vydělávat ani přijít o všechno.
const SAZKY = [1, 2, 5]
const STROP_SAZEK = 60
const JACKPOT_ZAKLAD = 20
// [symbol, váha, násobek při třech stejných]. Návratnost automatu: asi 89 % + 5 % do jackpotu.
const VALCE = [['minecraft:sweet_berries', 5, 6, 'Bobule'], ['minecraft:bell', 4, 12, 'Zvon'], ['minecraft:emerald', 3, 25, 'Smaragd'], ['minecraft:diamond', 2, 60, 'Diamant'], ['minecraft:nether_star', 2, 20, 'Hvězda']]
const TOCI = {}, OKO = {}, SAZKA = {}
const jackpot = d => Math.floor(d.jackpot === undefined ? JACKPOT_ZAKLAD : d.jackpot)
const doJackpotu = (d, n) => { d.jackpot = (d.jackpot === undefined ? JACKPOT_ZAKLAD : d.jackpot) + n }
const maOkno = (p, t) => p.containerMenu instanceof CustomChestMenu && p.containerMenu.data.title.getString() === t
const sazka = p => SAZKA[String(p.uuid)] || 1
const dnes = () => Math.floor((ted() + 3600000) / 86400000)
const zbyvaSazek = h => { if (h.sazDen !== dnes()) { h.sazDen = dnes(); h.sazeno = 0 } return STROP_SAZEK - h.sazeno }
const vsad = (p, n) => {
  let h = zapisHrace(p)
  if (zbyvaSazek(h) < n) { p.tell(Text.yellow('Pro dnešek dost, krupiér tě posílá na čerstvý vzduch. Zítra zase!')); return null }
  if (!zaplatil(p, n)) return null
  h.sazeno += n; return h
}
// Výsledek je rozhodnutý a uložený hned při sázce, animace je jen na efekt.
const vyplatVyhru = (p, h) => { let n = h.vyhra || 0; h.vyhra = 0; if (n) zaplat(h, hrac(p.server, String(p.uuid)), n); ulozHned(p.server, p) }
const chlubSe = (p, n, cim) => { if (n >= 50) p.server.tell(zlata('🎰 ' + p.username + ' vyhrál/a v kasinu ' + grosu(n) + '! ').append(Text.gray(cim))) }
const tlacSazek = (p, g, y, zpet) => SAZKY.forEach((b, i) => tlac(g, 3 + i, y, vec(sazka(p) === b ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 'Sázka ' + grosu(b), sazka(p) === b ? 'green' : 'gray', [sazka(p) === b ? 'Vybraná' : 'Klikni a vyber'], b), () => { if (TOCI[String(p.uuid)]) return; SAZKA[String(p.uuid)] = b; zpet(p) }))
const zpetKasino = (p, g, x, y) => tlac(g, x, y, vec('minecraft:arrow', 'Zpět', 'gray'), () => { if (!TOCI[String(p.uuid)]) oknoKasino(p) })

const oknoKasino = p => {
  let d = nacti(p.server), h = zapisHrace(p)
  otevri(p, Text.of('Kasino'), 4, g => {
    ram(g, 4)
    tlac(g, 1, 1, vec('minecraft:bell', 'Automat', 'gold', ['Tři stejné vyhrávají.', 'Tři hvězdy berou jackpot!', st('Klikni a hraj', 'green')]), () => oknoAutomat(p, null))
    tlac(g, 3, 1, vec('minecraft:sunflower', 'Panna, nebo orel', 'gold', ['Trefíš se a máš dvojnásobek.', st('Klikni a hraj', 'green')]), () => oknoMince(p, null))
    tlac(g, 5, 1, vec('minecraft:paper', 'Oko bere', 'gold', ['Karty proti krupiérovi.', 'Kdo je blíž k 21, bere.', st('Klikni a hraj', 'green')]), () => oknoOko(p))
    tlac(g, 7, 1, vec('minecraft:chest', 'Bedna s překvapením', 'light_purple', ['Náhodná ozdoba, plyšák, deska...', 'nebo něco, co jinde nekoupíš.', st('Cena: ' + grosu(CENA_BEDNY), 'yellow'), st('Klikni a podívej se', 'green')]), () => oknoBedna(p, null))
    tlac(g, 4, 2, vec('minecraft:nether_star', 'JACKPOT: ' + grosu(jackpot(d)), 'yellow', ['Část vsazených grošů padá sem.', 'Bere ho, komu na automatu', 'padnou tři hvězdy.', d.jackpotKdo ? st('Naposledy: ' + d.jackpotKdo, 'aqua') : st('Zatím ho nikdo netrefil', 'aqua')]))
    tlac(g, 2, 3, vec('minecraft:clock', 'Dnes můžeš vsadit ještě ' + grosu(Math.max(0, zbyvaSazek(h))), 'gray', ['Hraj jen pro zábavu. Kasino má', 'vždycky trochu navrch.']))
    penezenka(p, g, 0, 3); zavri(g, 8, 3, p)
  })
}

const losValec = () => { let n = Math.random() * 16; for (let i = 0; i < VALCE.length; i++) { n -= VALCE[i][1]; if (n < 0) return i } return 0 }
const oknoAutomat = (p, v, hlaska) => {
  let d = nacti(p.server)
  otevri(p, Text.of('Automat'), 5, g => {
    ram(g, 5)
    for (let i = 0; i < 3; i++) tlac(g, 3 + i, 1, v ? vec(VALCE[v[i]][0], VALCE[v[i]][3], 'white') : vec('minecraft:light_gray_stained_glass_pane', '?', 'gray'))
    tlac(g, 1, 1, vec('minecraft:book', 'Co vyhrává', 'aqua', VALCE.map(x => st('3× ' + x[3] + ': ' + x[2] + '× sázka' + (x[3] === 'Hvězda' ? ' + jackpot' : ''), 'gray')).concat([st('2× Bobule: sázka zpátky', 'gray'), st('Se sázkou 5 bereš celý jackpot,', 'yellow'), st('s menší jen jeho část.', 'yellow')])))
    tlac(g, 7, 1, vec('minecraft:nether_star', 'Jackpot: ' + grosu(jackpot(d)), 'yellow'))
    if (hlaska) tlac(g, 4, 0, hlaska)
    tlacSazek(p, g, 2, x => oknoAutomat(x, v))
    tlac(g, 4, 3, vec('minecraft:lever', 'ZATOČIT', 'green', ['Sázka: ' + grosu(sazka(p))]), () => zatoc(p))
    penezenka(p, g, 0, 4); zpetKasino(p, g, 6, 4); zavri(g, 8, 4, p)
  })
}
const zatoc = p => {
  let u = String(p.uuid), b = sazka(p); if (TOCI[u]) return
  let h = vsad(p, b); if (!h) { oknoAutomat(p, null); return }
  let d = nacti(p.server), v = [losValec(), losValec(), losValec()], n = 0, jp = 0
  doJackpotu(d, b * 0.05)
  if (v[0] === v[1] && v[1] === v[2]) { n = b * VALCE[v[0]][2]; if (v[0] === 4) { jp = Math.floor(jackpot(d) * b / 5); d.jackpot = Math.max(JACKPOT_ZAKLAD, d.jackpot - jp); d.jackpotKdo = String(p.username) + ' (' + grosu(jp) + ')' } }
  else if (v.filter(x => x === 0).length === 2) n = b
  h.vyhra = n + jp; TOCI[u] = true; ulozHned(p.server, p)
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let hotovo = [krok >= 6, krok >= 9, krok >= 13], uk = v.map((x, i) => hotovo[i] ? x : losValec()), konec = krok >= 13
    if (konec) delete TOCI[u]
    if (konec) vyplatVyhru(p, h)
    try {
    if (maOkno(p, 'Automat')) {
      oknoAutomat(p, uk, konec ? (n + jp ? vec('minecraft:lime_stained_glass_pane', 'VÝHRA ' + grosu(n + jp) + '!', 'green') : vec('minecraft:red_stained_glass_pane', 'Tentokrát nic', 'red')) : null)
      zvuk(p, konec ? (n + jp > b ? 'minecraft:entity.player.levelup' : 'minecraft:block.note_block.bass') : 'minecraft:block.note_block.hat')
    }
    } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) { p.server.scheduleInTicks(krok > 9 ? 5 : 3, tik); return }
    if (jp) { p.server.tell(zlata('💥 JACKPOT! ' + p.username + ' bere ' + grosu(n + jp) + '!')); p.server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.7 1') }
    else chlubSe(p, n, '3× ' + VALCE[v[0]][3])
  }
  tik()
}

const oknoMince = (p, stav) => {
  otevri(p, Text.of('Panna, nebo orel'), 4, g => {
    ram(g, 4)
    tlac(g, 4, 1, !stav ? vec('minecraft:gold_nugget', 'Co padne?', 'gold') : stav.toci ? vec(stav.krok % 2 ? 'bombovo:gros' : 'minecraft:gold_nugget', 'Točí se...', 'yellow') : vec(stav.padlo === 'panna' ? 'bombovo:gros' : 'minecraft:feather', 'Padl' + (stav.padlo === 'panna' ? 'a panna' : ' orel') + (stav.vyhra ? ' – vyhráváš ' + grosu(stav.vyhra) + '!' : ' – příště to vyjde'), stav.vyhra ? 'green' : 'red'))
    tlac(g, 2, 1, vec('bombovo:gros', 'Panna', 'gold', ['Sázka: ' + grosu(sazka(p)), st('Klikni a hoď', 'green')]), () => hod(p, 'panna'))
    tlac(g, 6, 1, vec('minecraft:feather', 'Orel', 'gold', ['Sázka: ' + grosu(sazka(p)), st('Klikni a hoď', 'green')]), () => hod(p, 'orel'))
    tlacSazek(p, g, 2, x => oknoMince(x, null))
    penezenka(p, g, 0, 3); zpetKasino(p, g, 6, 3); zavri(g, 8, 3, p)
  })
}
const hod = (p, tip) => {
  let u = String(p.uuid), b = sazka(p); if (TOCI[u]) return
  let h = vsad(p, b); if (!h) { oknoMince(p, null); return }
  let trefa = Math.random() < 0.48, padlo = trefa ? tip : tip === 'panna' ? 'orel' : 'panna'
  h.vyhra = trefa ? 2 * b : 0; if (!trefa) doJackpotu(nacti(p.server), b * 0.03)
  TOCI[u] = true; ulozHned(p.server, p)
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let konec = krok >= 7
    if (konec) { delete TOCI[u]; vyplatVyhru(p, h) }
    try { if (maOkno(p, 'Panna, nebo orel')) { oknoMince(p, konec ? { padlo: padlo, vyhra: trefa ? 2 * b : 0 } : { toci: true, krok: krok }); zvuk(p, konec ? (trefa ? 'minecraft:entity.experience_orb.pickup' : 'minecraft:block.note_block.bass') : 'minecraft:block.note_block.hat') } } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) p.server.scheduleInTicks(4, tik)
  }
  tik()
}

// Oko bere: karta = [hodnota, název, barva]
const KARTY = [['A', 11], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7], ['8', 8], ['9', 9], ['10', 10], ['J', 10], ['Q', 10], ['K', 10]]
const BARVY = [['♥', 'red'], ['♦', 'red'], ['♠', 'dark_gray'], ['♣', 'dark_gray']]
const lizni = () => { let k = KARTY[Math.floor(Math.random() * 13)], b = BARVY[Math.floor(Math.random() * 4)]; return [k[1], b[0] + ' ' + k[0], b[1]] }
const soucet = ruka => { let n = 0, es = 0; ruka.forEach(k => { n += k[0]; if (k[0] === 11) es++ }); while (n > 21 && es) { n -= 10; es-- } return n }
const kartaItem = k => Item.of('minecraft:paper', k[0]).withCustomName(st(k[1], k[2] === 'red' ? 'red' : 'white')).withLore([st('Hodnota: ' + (k[0] === 11 ? '11 nebo 1' : k[0]), 'gray')])
const oknoOko = p => {
  let u = String(p.uuid), o = OKO[u]
  otevri(p, Text.of('Oko bere'), 5, g => {
    ram(g, 5)
    if (o) {
      let odkryto = o.konec
      tlac(g, 0, 1, vec('minecraft:villager_spawn_egg', odkryto ? 'Krupiér: ' + soucet(o.on) : 'Krupiér: ' + o.on[0][0] + ' + ?', 'yellow'))
      o.on.slice(0, 8).forEach((k, i) => tlac(g, 1 + i, 1, !odkryto && i === 1 ? vec('minecraft:map', 'Zakrytá karta', 'gray') : kartaItem(k)))
      tlac(g, 0, 2, vec('minecraft:player_head', 'Ty: ' + soucet(o.ja), 'green'))
      o.ja.slice(0, 8).forEach((k, i) => tlac(g, 1 + i, 2, kartaItem(k)))
      if (!o.konec) {
        tlac(g, 3, 3, vec('minecraft:lime_dye', 'Další kartu', 'green', ['Máš ' + soucet(o.ja) + '.']), () => { if (OKO[u] !== o || o.konec) return; o.ja.push(lizni()); zvuk(p, 'minecraft:item.book.page_turn'); if (soucet(o.ja) >= 21) okoKonec(p, o); else oknoOko(p) })
        tlac(g, 5, 3, vec('minecraft:red_dye', 'Stačí', 'red', ['Teď táhne krupiér,', 'zastaví se na 17.']), () => { if (OKO[u] === o && !o.konec) okoKonec(p, o) })
      } else tlac(g, 4, 0, vec(o.vyhra > o.b ? 'minecraft:lime_stained_glass_pane' : o.vyhra ? 'minecraft:yellow_stained_glass_pane' : 'minecraft:red_stained_glass_pane', o.text, o.vyhra > o.b ? 'green' : o.vyhra ? 'yellow' : 'red'))
    }
    if (!o || o.konec) {
      if (!o) tlacSazek(p, g, 2, oknoOko)
      tlac(g, 4, 3, vec('minecraft:paper', 'Rozdat karty', 'green', ['Sázka: ' + grosu(sazka(p)), 'Remíza vrací sázku.']), () => {
        if (TOCI[u] || OKO[u] && !OKO[u].konec) return
        let b = sazka(p), h = vsad(p, b); if (!h) { delete OKO[u]; oknoOko(p); return }
        h.vsazeno = b; ulozHned(p.server, p)
        OKO[u] = { b: b, ja: [lizni(), lizni()], on: [lizni(), lizni()], konec: false }
        zvuk(p, 'minecraft:item.book.page_turn')
        if (soucet(OKO[u].ja) === 21) okoKonec(p, OKO[u]); else oknoOko(p)
      })
      if (o) tlac(g, 6, 3, vec('minecraft:gold_nugget', 'Změnit sázku', 'gray'), () => { delete OKO[u]; oknoOko(p) })
    }
    penezenka(p, g, 0, 4)
    tlac(g, 2, 4, vec('minecraft:book', 'Jak se hraje', 'aqua', ['Kdo je blíž k 21, vyhrává dvojnásobek.', 'Přes 21 je konec. J, Q, K jsou za 10,', 'eso za 11 nebo za 1.', st('Odejít uprostřed hry = prohra', 'red')]))
    if (!o || o.konec) zpetKasino(p, g, 6, 4)
    zavri(g, 8, 4, p)
  })
}
const okoKonec = (p, o) => {
  let h = zapisHrace(p), ja = soucet(o.ja)
  if (ja <= 21) while (soucet(o.on) < 17) o.on.push(lizni())
  let on = soucet(o.on)
  o.vyhra = ja > 21 ? 0 : on > 21 || ja > on ? 2 * o.b : ja === on ? o.b : 0
  o.text = ja > 21 ? 'Přetáhl/a jsi (' + ja + ')' : o.vyhra > o.b ? 'Vyhráváš ' + grosu(o.vyhra) + '!' : o.vyhra ? 'Remíza, sázka zpátky' : 'Krupiér má ' + on + ', bere'
  o.konec = true; h.vsazeno = 0; h.vyhra = (h.vyhra || 0) + o.vyhra; if (!o.vyhra) doJackpotu(nacti(p.server), o.b * 0.02)
  vyplatVyhru(p, h); zvuk(p, o.vyhra > o.b ? 'minecraft:entity.player.levelup' : 'minecraft:block.note_block.bass')
  oknoOko(p)
}

// Bedna: [předmět, popis, počet, název]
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
  p.tell(Text.of('Z bedny: ').gray().append(Text.of(jmenoBedny(k)).color(BEDNA[k[0]].barva)))
  if (k[0] >= 2) p.server.tell(Text.of('📦 ' + p.username + ' vytáhl/a z bedny: ').color('light_purple').append(Text.of(jmenoBedny(k)).color(BEDNA[k[0]].barva)))
}
const oknoBedna = (p, pas, konec) => {
  otevri(p, Text.of('Bedna s překvapením'), 4, g => {
    ram(g, 4)
    for (let i = 0; i < 9; i++) tlac(g, i, 1, pas ? ukazBedny(pas[i]) : vec('minecraft:purple_stained_glass_pane', '?', 'light_purple'))
    tlac(g, 4, 0, vec(konec ? 'minecraft:lime_stained_glass_pane' : 'minecraft:yellow_stained_glass_pane', konec ? 'Tohle je tvoje!' : '▼', konec ? 'green' : 'yellow'))
    tlac(g, 4, 2, vec('minecraft:chest', 'Otevřít bednu', 'light_purple', [st('Cena: ' + grosu(CENA_BEDNY), 'yellow')]), () => otevriBednu(p))
    BEDNA.forEach((t, i) => tlac(g, 1 + i * 2 - (i > 1 ? 0 : 0), 3, vec(['minecraft:white_dye', 'minecraft:lime_dye', 'minecraft:light_blue_dye', 'minecraft:orange_dye'][i], t.jm + ': ' + t.sance + ' %', t.barva, t.veci.slice(0, 15).map((z, j) => Text.of(' ').append(Text.of(jmenoBedny([i, j])).color('gray').italic(false))))))
    penezenka(p, g, 0, 3); zavri(g, 8, 3, p)
  })
}
const otevriBednu = p => {
  let u = String(p.uuid); if (TOCI[u] || zapisHrace(p).vyhraVec) return
  if (!zaplatil(p, CENA_BEDNY)) { oknoBedna(p, null); return }
  let h = zapisHrace(p), k = losBedna(), pas = [], KROKU = 22
  for (let i = 0; i < KROKU + 10; i++) pas.push(losBedna())
  pas[KROKU + 4] = k; h.vyhraVec = k; TOCI[u] = true; ulozHned(p.server, p)
  let krok = 0, tik = () => {
    if (!zivy()) return
    krok++
    let konec = krok >= KROKU
    if (konec) { delete TOCI[u]; let q = hrac(p.server, u); if (h.vyhraVec === k && q && q.isAlive()) { h.vyhraVec = null; dejVec(q, k); ulozHned(p.server, p) } }
    try { if (maOkno(p, 'Bedna s překvapením')) { oknoBedna(p, pas.slice(krok, krok + 9), konec); zvuk(p, konec ? (k[0] > 1 ? 'minecraft:ui.toast.challenge_complete' : 'minecraft:entity.player.levelup') : 'minecraft:block.note_block.hat') } } catch (e) { console.error('bombovo_mesto kasino: ' + e) }
    if (!konec) p.server.scheduleInTicks(krok < 12 ? 2 : krok < 18 ? 4 : 7, tik)
  }
  tik()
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
const VEL_VERZE = /*V4*/62102010/*KONEC*/
const VEL_KDE = /*VK*/{"vez": [-50, 89, -36, 103], "hvezdarna": [-86, 89, -63, 109], "lod": [-96, 118, -50, 134]}/*KONEC*/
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
    VELKE.forEach((b, i) => { let on = i === d.vel.i, h = i < d.vel.i; tlac(g, 2 + i * 2, 0, vec(b.ik, b.jm, h ? 'green' : on ? 'gold' : 'gray', b.popis.concat(b.dar.map(x => st(x, 'aqua')), [st(h ? 'Hotovo!' : on ? 'Právě se staví: ' + procent(d) + ' %' : 'Přijde na řadu potom', h ? 'green' : on ? 'yellow' : 'dark_gray')]))) })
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
  let d = D; if (!d.mesto || d.stavi || STAVIM2 || ted() < STAVIM3 || d.postavy2 !== POSTAVY2_VERZE) return
  if (d.velV !== VEL_VERZE) { velObnov(server); return }
  let v = velka(d); if (!v || d.vel.st >= velCil(d)) return
  let krok = d.vel.st + 1; STAVIM3 = ted() + 15000; velDrz(server, v.k, 'add')
  server.scheduleInTicks(krok === VEL_KROKU ? 160 : 40, () => {
    if (!zivy() || velka(D) !== v || D.vel.st !== krok - 1) return
    velFce(server, 'velke_' + v.k + '_' + krok); D.vel.st = krok
    server.players.forEach(p => { if (jeOW(p.level) && p.isInWall() && vMeste(p.x, p.y, p.z)) presun(p, v.kde[0], v.kde[1], v.kde[2], v.kde[3]) })   // koho by stavba zazdila, toho postaví před ni
    let q = VEL_KDE[v.k], sx = (q[0] + q[2]) / 2, sz = (q[1] + q[3]) / 2, m = D.mesto
    if (krok) { vOW(server, 'particle minecraft:cloud ' + (m[0] + sx) + ' ' + (m[1] + 3 + krok * 2) + ' ' + (m[2] + sz) + ' 5 2 5 0.02 120 force'); vOW(server, 'playsound minecraft:block.anvil.use master @a ' + (m[0] + sx) + ' ' + (m[1] + 5) + ' ' + (m[2] + sz) + ' 2 0.8') }
    if (krok === VEL_KROKU) velDokonci(server, v)
    uloz(server)   // blok i data se zapisují při stejném ukládání; kdyby server spadl mezi tím, krok se prostě postaví znovu
    STAVIM3 = ted() + 2500; server.scheduleInTicks(20, () => velDrz(server, v.k, 'remove'))
  })
}
const velDokonci = (server, v) => {
  for (let i = 0; i <= VEL_KROKU; i++) velFce(server, 'velke_' + v.k + '_' + i)   // pro jistotu celé ještě jednou
  let p = D.vel.p, soucet = 0; for (let u in p) soucet += p[u]
  let jm = jmenaPodilu(D).map(x => x[0]).join(', ')
  D.vel.kdo = D.vel.kdo || {}; D.vel.kdo[v.k] = jm
  for (let u in p) {
    let h = D.hraci[u]; if (!h) continue
    let n = Math.max(5, Math.round(VEL_GROSU * p[u] / (soucet || 1))), q = hrac(server, u)
    if (!h.plys) h.plys = {}; h.plys[v.plys[0]] = 1
    dejVeci(h, q, 'bombovo:plys_' + v.plys[0], zlata('Za stavbu máš: ' + v.plys[1] + '!')); zaplat(h, q, n)
    if (q) q.tell(zlata('A k tomu ' + grosu(n) + '.')); else { h.zpravy = (h.zpravy || []).slice(-19); h.zpravy.push(v.jm + ' je hotová! Dostáváš medvěda a ' + grosu(n) + '.') }
  }
  D.vel.i++; D.vel.d = {}; D.vel.p = {}; D.vel.st = -1
  velPostavy(server, v.k); velTabule(server); slavit(server)
  server.tell(zlata('🏗 ' + v.jm + ' je hotová! ').append(Text.gray('Postavili ji: ' + jm + '.')))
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
    VELKE.forEach((b, i) => { let n = i < D.vel.i ? VEL_KROKU : i === D.vel.i ? D.vel.st : -1; for (let j = 0; j <= n; j++) velFce(server, 'velke_' + b.k + '_' + j) })
    VELKE.forEach((b, i) => { if (i < D.vel.i) velPostavy(server, b.k) }); velTabule(server); D.velV = VEL_VERZE; uloz(server); STAVIM3 = ted() + 3000
    server.scheduleInTicks(20, () => co.forEach(b => velDrz(server, b.k, 'remove')))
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

const OKNA = { bb_menu_starosta: oknoStarosta, bb_menu_arena: oknoArena, bb_menu_pruvodce: oknoPruvodce, bb_menu_kronikar: oknoKronikar, bb_menu_portretista: oknoPortret, bb_menu_potulny: oknoPotulny, bb_menu_svaca: oknoSvaca, bb_menu_semena: oknoSemena, bb_menu_vycep: oknoVycep, bb_menu_krupier: oknoKasino, bb_menu_sberatelka: oknoSbirka, bb_menu_krejci: oknoKrejci, bb_menu_socha: oknoSocha, bb_menu_strelec: oknoStrelnice, bb_menu_plysarka: oknoPlysarka, bb_menu_trh: oknoTrh, bb_menu_stavitel: oknoStavitel, bb_menu_vez: klikVez, bb_menu_hvezdar: oknoHvezdar, bb_menu_lod: klikLod, bb_menu_kapitanka: oknoKapitanka }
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

