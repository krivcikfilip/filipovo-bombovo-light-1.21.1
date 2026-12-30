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
const TYDEN = 7 * 24 * 3600 * 1000
const ODMENA_ZAKAZKA = 12        // grošů každému hráči
const FOND_TYDNE = 15            // kolik grošů týdně přibude každému do fondu arény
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
  nekonecna: { jmeno: 'Nekonečná', odmena: 0, neko: true, vlny: [] }
}
const HLAVNI = ['panos', 'rytir', 'sampion']
const MILNIKY = { 4: 2, 8: 4, 12: 6 }     // nekonečná: groše za dosaženou vlnu (z týdenního fondu)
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
// Pravidlo týdne: střídají se samy každé pondělí. pocet/zivot násobí obyčejné nepřátele (ne bosse), velikost, rychli = nepřátelé.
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
  return D
}
const uloz = server => { server.persistentData.putString('bombovo_mesto', JSON.stringify(D)) }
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
  if (!d.hraci[u]) { d.hraci[u] = { jmeno: String(player.username), od: ted(), ceka: 0, vyplaceno: 0 }; uloz(player.server) }
  return d.hraci[u]
}
const vyplat = (player, n) => { mince(n).forEach(i => player.give(i)) }
const fond = h => FOND_TYDNE * (1 + Math.floor((ted() - h.od) / TYDEN)) - h.vyplaceno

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
})

// Číslo týdne od pondělí do neděle. S novým týdnem začínají týdenní rekordy arény znovu.
const cisloTydne = () => Math.floor((ted() - 4 * 86400000) / TYDEN)
const tydenAreny = d => {
  let t = cisloTydne() + (d.posun || 0)
  if (d.tydenAr !== t) { d.tydenAr = t; d.rekTyd = {} }
  return PRAVIDLA[t % PRAVIDLA.length]
}

// ---------- ZAKÁZKY ----------
// Každý týden přibude jedna. Nesplněné se neztrácí, čekají ve frontě.
const vydano = d => d.zak.od ? 1 + Math.floor((ted() - d.zak.od) / TYDEN) : 0
const aktualni = d => d.zak.hotovo < vydano(d) ? ZAKAZKY[d.zak.hotovo % ZAKAZKY.length] : null
const zbyva = (d, z) => { let r = {}; for (let id in z[1]) { let k = z[1][id] - (d.zak.dodano[id] || 0); if (k > 0) r[id] = k } return r }

const ukazZakazku = p => {
  let d = nacti(p.server), z = aktualni(d)
  if (!d.zak.od) { p.tell(Text.gray('Město zatím žádnou zakázku nevypsalo.')); return }
  if (!z) {
    let dni = Math.ceil((d.zak.od + vydano(d) * TYDEN - ted()) / 86400000)
    p.tell(zlata('Všechno je splněno! ').append(Text.gray('Další zakázka přibude za ' + (dni === 1 ? '1 den' : dni < 5 ? dni + ' dny' : dni + ' dní') + '.'))); return
  }
  p.tell(zlata('Zakázka města: ' + z[0]))
  for (let id in z[1]) {
    let m = d.zak.dodano[id] || 0, c = z[1][id]
    p.tell(Text.of(m >= c ? ' ✔ ' : ' • ').color(m >= c ? 'green' : 'gray').append(nazev(id)).append(Text.of('  ' + m + ' / ' + c).color(m >= c ? 'green' : 'yellow')))
  }
  p.tell(Text.gray('Odměna: ' + grosu(ODMENA_ZAKAZKA) + ' každému hráči, i kdo zrovna není online.'))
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
  if (!dal.length) { p.tell(Text.red('Nemáš u sebe nic, co město potřebuje.')); ukazZakazku(p); return }
  p.sendInventoryUpdate()
  let t = Text.of(p.username).white().append(Text.gray(' přinesl/a pro město: '))
  dal.forEach((x, i) => { t.append(Text.of((i ? ', ' : '') + x[1] + '× ').yellow()).append(nazev(x[0])) })
  p.server.tell(t)
  if (Object.keys(zbyva(d, z)).length === 0) {
    d.zak.hotovo++; d.zak.dodano = {}
    p.server.tell(zlata('✦ Zakázka „' + z[0] + '“ je splněná! Každý dostává ' + grosu(ODMENA_ZAKAZKA) + '.'))
    for (let u in d.hraci) d.hraci[u].ceka += ODMENA_ZAKAZKA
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
    t.push({ text: 'Odměna: ' + grosu(ODMENA_ZAKAZKA) + ' každému', color: 'yellow' })
  } else t.push({ text: 'Všechno splněno,\ndíky! Další zakázka\npřibude příští týden.', color: 'green' })
  if (d.zak.hotovo) t.push({ text: '\nSplněno celkem: ' + d.zak.hotovo, color: 'dark_gray' })
  server.runCommandSilent('data merge entity @e[type=text_display,tag=bb_tab_zakazka,limit=1] {text:' + js(t) + '}')
  let pr = tydenAreny(d), r = ['', { text: 'REKORDY TÝDNE\n', color: 'gold', bold: true }, { text: 'Pravidlo: ' + pr.jmeno + '\n', color: 'aqua' }]
  HLAVNI.forEach(k => {
    let q = d.rekTyd[k]
    r.push({ text: OBTIZNOST[k].jmeno + ': ', color: 'yellow' }, q ? { text: cas(q.cas) + '  ' + q.kdo + '\n', color: 'white' } : { text: 'zatím nikdo\n', color: 'gray' })
  })
  let nk = lepsiNeko(d.rekTyd)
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
  delete D.stavi; D.postavy2 = 0; ulozHned(server)
  postavy2(server)
  server.tell(zlata('Město je připravené. ').append(Text.gray('Obchodníci, starosta i aréna fungují. Průvodce čeká na náměstí.')))
}

// Postavy, které přibyly později. Jsou v kubejs/data (ne v datapacku světa), takže se po aktualizaci packu objeví samy.
const POSTAVY2 = /*P2*/[["potulny", -13, 1, 21], ["svaca", 12, 1, 101], ["vycep", -11, 2, -30], ["krupier", 9, 2, 73], ["sberatelka", 50, 1, 104], ["krejci", 24, 1, 10], ["semena", 38, 1, 27], ["popisek", 30, 1, -19], ["popisek", -13, 1, 21], ["popisek", 24, 1, 10], ["popisek", 31, 1, -9], ["popisek", 40, 1, 9], ["popisek", 40, 1, 14], ["popisek", 40, 1, 19], ["popisek", -16, 1, -16], ["popisek", 30, 1, -14], ["popisek", 16, 1, 16], ["popisek", 16, 1, -16], ["popisek", 31, 1, 24], ["popisek", 38, 1, 27], ["popisek", -16, 1, 16], ["popisek", 24, 1, -6], ["popisek", 12, 1, 101], ["popisek", 4, 1, -52], ["popisek", 5, 1, 104], ["popisek", 9, 2, 73], ["popisek", 50, 1, 104], ["popisek", 63, 1, 107], ["popisek", -11, 2, -30], ["popisek", 3, 1, 15]]/*KONEC*/
const POSTAVY2_VERZE = /*V2*/47001634/*KONEC*/
let STAVIM2 = false
const postavy2 = server => {
  if (!D.mesto || STAVIM2 || !POSTAVY2) return
  STAVIM2 = true
  let m = D.mesto, kusy = {}
  POSTAVY2.forEach(q => { kusy[((m[0] + q[1]) >> 4) + ',' + ((m[2] + q[3]) >> 4)] = 1 })
  let drz2 = co => { for (let k in kusy) { let a = k.split(','); server.runCommandSilent('execute in minecraft:overworld run forceload ' + co + ' ' + a[0] * 16 + ' ' + a[1] * 16) } }
  drz2('add')
  server.scheduleInTicks(160, () => {
    STAVIM2 = false; if (!zivy()) return
    //   // 8 s: ať se stihnou načíst i entity, jinak by vznikli dvojníci
    server.runCommandSilent('kill @e[tag=bb_npc2]')
    server.runCommandSilent('execute in minecraft:overworld positioned ' + (m[0] + 0.5) + ' ' + m[1] + ' ' + (m[2] + 0.5) + ' run function bombovo:postavy2')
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
      let zq = A.hraci[String(q.uuid)], s = W(AR.stred)
      zq.hraje = true; zq.padl = 0; zq.venku = 0; zq.nezr = ted() + 3000
      p.server.runCommandSilent('execute in minecraft:overworld run tp ' + q.username + ' ' + (s[0] + 0.5) + ' ' + s[1] + ' ' + (s[2] + 0.5))
      nasad(q); q.setHealth(q.getMaxHealth() / 2)
      vsem(p.server, Text.green(p.username + ' vrátil/a do boje: ' + q.username + '!'))
    } else p.heal(8)
  } else { nasad(p); if (k === 'srdce') p.heal(4) }
  p.tell(Text.green((sam ? 'Vybráno za tebe: ' : 'Máš vylepšení: ') + VYLEPSENI[k].jm + '. '))
  if (p.containerMenu instanceof CustomChestMenu) p.closeMenu()
}
// Sestava vlny v nekonečné aréně. Losuje se podle týdne, takže celý týden mají všichni stejné vlny.
const nekoVlna = v => {
  let r = nahoda((cisloTydne() + (D.posun || 0)) * 7919 + 17), ven = null, minule = ''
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
  let d = nacti(server), v = A.hotovo, k = A.pocet > 1 ? 'nekoT' : 'neko1', z = { vlna: v, kdo: Object.keys(A.hraci).map(u => A.hraci[u].jmeno).join(', ') }
  tydenAreny(d)
  if (!d.rekTyd[k] || v > d.rekTyd[k].vlna) d.rekTyd[k] = z
  if (!d.rekordy[k] || v > d.rekordy[k].vlna) d.rekordy[k] = z
  uloz(server)
}
const zapisNeko = server => {
  let v = A.hotovo || 0, d = nacti(server), jm = Object.keys(A.hraci).map(u => A.hraci[u].jmeno).join(', '), k = A.pocet > 1 ? 'nekoT' : 'neko1'
  if (!v) return
  tydenAreny(d)
  let t = A.staryT, q = A.staryQ, z = { vlna: v, kdo: jm }   // porovnává se se stavem před zápasem
  server.tell(zlata('✦ Nekonečná aréna: ' + jm + ' – přežitých vln: ' + v + '!'))
  zapisVlnu(server)
  if (!q || v > q.vlna) { server.tell(zlata('Nový rekord všech dob' + (A.pocet > 1 ? ' pro skupinu' : ' pro jednotlivce') + '!')) }
  else if (!t || v > t.vlna) server.tell(zlata('Nejlepší výkon tohoto týdne!'))
  else if (t.vlna - v <= 2) vsem(server, Text.gray(t.vlna === v ? 'Vyrovnali jste rekord týdne!' : 'Do rekordu týdne chyběly jen ' + (t.vlna - v + 1) + ' vlny.'))
}
const milnik = (server, v) => {
  let n0 = MILNIKY[v], d = nacti(server); if (!n0) return
  Object.keys(A.hraci).forEach(u => {
    let p = hrac(server, u), h = d.hraci[u]; if (!p || !(A.hraci[u].hraje || naTribune(p))) return
    let n = Math.max(0, Math.min(n0, fond(h))); if (!n) return
    h.vyplaceno += n; zaplat(h, p, n); p.tell(zlata('Vlna ' + v + ' přežita: ' + grosu(n) + '. ').append(Text.gray('Ve fondu ti zbývá ' + grosu(fond(h)) + '.')))
  })
  ulozHned(server)
}
const VYBRANE = {}   // zapnuté kletby jednotlivých hráčů
const kletbaPlati = (k, pr) => !(k === 'rychlost' && pr.rychli || k === 'leceni' && pr.bezOddechu)

const prihlas = (p, kod) => {
  let d = nacti(p.server), u = String(p.uuid)
  if (!d.mesto) { p.tell(Text.red('Město ještě neožilo (správce: /mesto ozivit).')); return }
  if (A && A.stav !== 'cekani') { p.tell(Text.red('V aréně se právě bojuje. Sleduj to z tribuny a zkus to za chvíli.')); return }
  if (!uAreny(p)) { p.tell(Text.red('Přijď nejdřív k aréně.')); return }
  if (p.isSpectator() || p.isCreative()) { p.tell(Text.red('V aréně se bojuje jen v survivalu.')); return }
  if (!A) {
    if (!OBTIZNOST[kod]) { p.tell(Text.gray('Nikdo zápas nezačal. Vyber obtížnost u správce arény.')); return }
    if (String(p.server.worldData.difficulty).toLowerCase() === 'peaceful') { p.tell(Text.red('Na mírumilovné obtížnosti nejsou žádní nepřátelé.')); return }
    A = { kod: kod, o: OBTIZNOST[kod], pr: tydenAreny(d), vlny: OBTIZNOST[kod].vlny.map(v => v[Math.floor(Math.random() * v.length)]), stav: 'cekani', do: ted() + 20000, hraci: {}, mobove: {}, vlna: 0, celkem: 0, hotovo: 0, mezi: [], kl: {}, body: 0, neko: !!OBTIZNOST[kod].neko }
    if (!A.neko) KLETBY.forEach(x => { if ((VYBRANE[u] || {})[x.k] && kletbaPlati(x.k, A.pr)) { A.kl[x.k] = true; A.body += x.b } })
    p.server.runCommandSilent('bossbar add bombovo:arena "Aréna"')
    drz(p.server, 'add')
    p.server.runCommandSilent('bossbar set bombovo:arena color red')
    p.server.tell(zlata('⚔ ' + p.username + (A.neko ? ' se pouští do Nekonečné arény! ' : ' vyzývá arénu na obtížnosti ' + A.o.jmeno + '! ')).append(Text.aqua('Pravidlo týdne: ' + A.pr.jmeno + '. ')).append(A.body ? Text.lightPurple('Kletby: ' + KLETBY.filter(x => A.kl[x.k]).map(x => x.jm).join(', ') + '. ') : Text.of('')).append(Text.yellow('[Přidat se]').clickRunCommand('/arena pridat').hover('Klikni, když stojíš u arény')).append(Text.gray(' Začíná za 20 sekund.')))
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
  A.stav = 'pauza'; A.do = ted() + 5000; A.start = ted(); A.pocet = i
  if (A.neko) { let d = nacti(server), k = i > 1 ? 'nekoT' : 'neko1'; tydenAreny(d); A.staryT = d.rekTyd[k]; A.staryQ = d.rekordy[k] }
  titul(server, 'Připravit!', A.neko ? 'Kolik vln přežijete?' : A.o.jmeno + ' – ' + A.o.vlny.length + (A.o.vlny.length < 5 ? ' vlny' : ' vln'))
  vsem(server, Text.aqua('Pravidlo týdne – ' + A.pr.jmeno + ': ').append(Text.gray(A.pr.popis.join(' '))))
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
  let pr = A.pr, cv = A.vlna + 1, v = A.neko ? nekoVlna(cv) : A.vlny[A.vlna], poradi = Math.floor(Math.random() * AR.kruh.length), krok = 7
  let level = server.getLevel('minecraft:overworld')
  if (A.kl.ravager && cv === A.o.vlny.length) v = v.concat([['minecraft:ravager', 1]])
  level.getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  let silni = v.filter(m => m[1] === 1).map(m => m[0])   // bosse pravidla neoslabují ani neposilují
  A.vlna++; A.mobove = {}; A.zivi = []; A.celkem = 0; SPAWNUJI = true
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
  level.getEntities().forEach(e => {
    if (!e.getTags().contains('bb_novy')) return
    e.removeTag('bb_novy')
    let zv = (silni.indexOf(String(e.type)) < 0 ? pr.zivot || 1 : 1) * (A.kl.zivot ? 1.25 : 1) * (A.neko ? 1 + (silni.indexOf(String(e.type)) < 0 ? 0.08 : 0.04) * (cv - 1) : 1)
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
}

const uklid = server => {
  server.runCommandSilent('bossbar remove bombovo:arena')
  server.players.forEach(p => { sundej(p); if (A && naTribune(p)) p.clearFire() })
  server.getLevel('minecraft:overworld').getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  if (D && D.mesto) drz(server, 'remove')
  server.runCommandSilent('tag @a remove bb_bar')
  A = null
}

const vyhra = server => {
  let d = nacti(server), s = Math.round((ted() - A.start) / 1000), jm = Object.keys(A.hraci).map(u => A.hraci[u].jmeno).join(', ')
  titul(server, 'Vítězství!', cas(s)); zvukVsem(server, 'minecraft:ui.toast.challenge_complete')
  for (let i = 0; i < 6; i++) { let w = W([-20 + i * 8, 7, i % 2 ? 130 : 148]); server.runCommandSilent('execute in minecraft:overworld positioned ' + w.join(' ') + ' run summon minecraft:firework_rocket ~ ~ ~ {LifeTime:' + (20 + i * 4) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1b,explosions:[{shape:"large_ball",colors:[I;15790080,16711680],has_trail:1b}]}}}}') }
  server.tell(zlata('✦ Aréna: ' + jm + ' – ' + A.o.jmeno + ' zdolán za ' + cas(s) + '!'))
  tydenAreny(d)
  let q = d.rekordy[A.kod], t = d.rekTyd[A.kod]
  if (!t || s < t.cas) d.rekTyd[A.kod] = { cas: s, kdo: jm, mezi: A.mezi }
  if (!q || s < q.cas) { d.rekordy[A.kod] = { cas: s, kdo: jm, mezi: A.mezi }; server.tell(zlata('Nový rekord arény všech dob!')) }
  else if (!t || s < t.cas) server.tell(zlata('Nejlepší čas tohoto týdne!'))
  if (A.body) for (let u in A.hraci) {
    let h = d.hraci[u], sk = A.body + ZAKLAD_SKORE[A.kod], pred = titulZa(h.skore)
    if (sk <= (h.skore || 0)) continue
    h.skore = sk
    let t = titulZa(sk), p = hrac(server, u)
    if (p) p.tell(Text.lightPurple('Skóre za kletby: ' + sk + ' (tvoje nejlepší). '))
    if (t !== null && t !== pred) { server.tell(zlata('✦ ' + A.hraci[u].jmeno + ' získává titul ' + TITULY[t][1] + '!')); if (p) { if (h.nosi) nosTitul(p, h); else p.tell(Text.gray('Nosit ho můžeš z okna u správce arény.')) } }
  }
  for (let u in A.hraci) {
    let h = d.hraci[u], n = Math.max(0, Math.min(A.o.odmena, fond(h))), p = hrac(server, u)
    h.vyplaceno += n
    if (p) {
      if (n) { zaplat(h, p, n); p.tell(zlata('Odměna: ' + grosu(n) + '. ').append(Text.gray('Ve fondu ti zbývá ' + grosu(fond(h)) + ', každý týden přibude ' + FOND_TYDNE + '.'))) }
      else p.tell(Text.gray('Fond máš tento týden vybraný, tenhle zápas byl pro slávu. Každý týden přibude ' + FOND_TYDNE + ' grošů.'))
      if (A.hraci[u].hraje && p.isAlive()) { p.setHealth(p.getMaxHealth()); naTribunu(p) }
    } else h.ceka += n
  }
  ulozHned(server); uklid(server); tabule(server)
}
const prohra = (server, duvod) => { console.info('bombovo_mesto: zápas skončil: ' + duvod); titul(server, 'Konec', A.neko && A.hotovo ? 'Přežité vlny: ' + A.hotovo : duvod); if (A.neko && A.hotovo) zapisNeko(server); else vsem(server, Text.red('Aréna tentokrát vyhrála. ').append(Text.gray('O nic jste nepřišli, zkuste to znovu.'))); ucastnici(server, true).forEach(naTribunu); let nk = A.neko; uklid(server); if (nk) { ulozHned(server); tabule(server) } }

const SKODI = ['poison', 'wither', 'slowness', 'weakness', 'hunger', 'darkness', 'blindness', 'nausea', 'mining_fatigue', 'levitation']
const nosTitul = (p, h) => {
  let s = p.server, t = titulZa(h.skore), muj = p.team ? String(p.team.name) : ''
  if (muj && !muj.startsWith('bb_t')) { p.tell(Text.red('Jsi v jiném týmu, titul teď nosit nejde.')); h.nosi = false; return }
  if (!h.nosi || t === null) { if (muj) s.runCommandSilent('team leave ' + p.username); return }
  s.runCommandSilent('team add bb_t' + t); s.runCommandSilent('team modify bb_t' + t + ' prefix ' + JSON.stringify({ text: '[' + TITULY[t][1] + '] ', color: TITULY[t][2] }))
  s.runCommandSilent('team join bb_t' + t + ' ' + p.username)
}
const vyrad = (p, vzdal) => {
  let u = String(p.uuid)
  if (!vArene(u)) return
  A.hraci[u].hraje = false; A.hraci[u].padl = ted(); A.hraci[u].vzdal = !!vzdal; A.hraci[u].nabidka = null; sundej(p)
  p.server.scheduleInTicks(1, () => {
    if (!vzdal) p.setHealth(p.getMaxHealth())
    p.clearFire(); p.setAirSupply(p.getMaxAirSupply()); p.fallDistance = 0
    SKODI.forEach(x => p.server.runCommandSilent('effect clear ' + p.username + ' minecraft:' + x))
    naTribunu(p)
    if (vzdal) { p.tell(Text.gray('Vzdal/a ses. Věci máš všechny.')); return }
    p.tell(Text.red('Padl/a jsi! ').append(Text.gray('O nic nepřicházíš. Když ostatní vyhrají, odměnu dostaneš taky.')))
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
  let u = String(event.player.uuid), srv = event.player.server
  srv.scheduleInTicks(1, () => { if (zivy()) zapis(srv, u) })
  if (OKO[u]) { delete OKO[u]; let h = zapisHrace(event.player); h.vsazeno = 0; ulozHned(event.server || event.player.server) }   // odejít od rozehraných karet = prohra
  delete TOCI[u]
  if (!A || !A.hraci[u]) return
  if (A.stav === 'cekani') { delete A.hraci[u]; return }
  if (A.hraci[u].hraje || prave(u)) { let p = event.player; A.hraci[u].hraje = false; A.hraci[u].nabidka = null; sundej(p); sundej(p); p.setHealth(p.getMaxHealth()); p.clearFire(); naTribunu(p) }
})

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
    server.players.forEach(p => { let h = D.hraci[String(p.uuid)]; if (h && (h.vyhra || h.vsazeno)) { h.ceka += (h.vyhra || 0) + (h.vsazeno || 0); h.vyhra = 0; h.vsazeno = 0 } })
  }
  if (server.tickCount % 60 === 0) doplat(server)
  if (server.tickCount % 200 === 100 && D.mesto && D.postavy2 !== POSTAVY2_VERZE && !D.stavi) postavy2(server)
  if (server.tickCount % 1200 === 0 && nacti(server).mesto) tabule(server)
  if (server.tickCount % 40 === 0 && cislo(server, 'bb_stav', '#hotovo') === 1) dostaveno(server)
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
  if (!ucastnici(server, true).length) { prohra(server, 'Všichni padli'); return }
  // kdo z písku uteče, končí (když ho jen něco odhodí a hned se vrátí, nevadí)
  let s = W(AR.stred)
  ucastnici(server, true).forEach(p => {
    let z = A.hraci[String(p.uuid)], dx = Math.abs(p.x - s[0]), dz = Math.abs(p.z - s[2]), daleko = !jeOW(p.level) || dx > AR.hala + 20 || dz > 38
    if (!daleko && dx <= AR.hala + 6 && dz <= 22 && !(dz > 14.5 && p.y > s[1] + 2.5)) { z.venku = 0; return }
    z.venku = (z.venku || 0) + 1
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
    lista(server, 'Další vlna za ' + zbyvaS + ' s', zbyvaS, 5)
    if (zbyvaS === 0) vlna(server)
    return
  }
  let bojuji = ucastnici(server, true)
  server.players.forEach(p => { if (!vArene(String(p.uuid)) && naTribune(p)) p.clearFire() })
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
  lista(server, A.o.jmeno + ' – vlna ' + A.vlna + (A.neko ? '' : ' / ' + A.o.vlny.length) + ' – zbývá ' + zije, zije, A.celkem)
  if (zije === 0) {
    A.hotovo = A.vlna; A.mezi.push(Math.round((ted() - A.start) / 1000))
    if (!A.neko && A.vlna >= A.o.vlny.length) vyhra(server)
    else {
      let bez = A.pr.bezOddechu || A.kl.leceni, rk = !A.neko && (nacti(server).rekTyd[A.kod] || nacti(server).rekordy[A.kod]), ref = rk && rk.mezi && rk.mezi[A.vlna - 1]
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
        if (t && t.vlna > A.vlna && t.vlna - A.vlna <= 3) vsem(server, Text.aqua('  Do rekordu týdne zbývá vln: ' + (t.vlna - A.vlna + 1)))
        if (A.vlna % 2 === 0) { A.stav = 'volba'; A.do = ted() + 15000; nabidni(server) }
      }
      zvukVsem(server, 'minecraft:entity.player.levelup')
    }
  } else if (zbyvaS === 0) prohra(server, 'Došel čas')
})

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
      let dni = d.zak.od ? Math.max(1, Math.ceil((d.zak.od + vydano(d) * TYDEN - ted()) / 86400000)) : 7
      tlac(g, 4, 1, vec('minecraft:clock', 'Všechno je splněno!', 'green', ['Další zakázka přibude za ' + (dni === 1 ? '1 den' : dni < 5 ? dni + ' dny' : dni + ' dní') + '.']))
    } else {
      let ids = Object.keys(z[1]), x0 = 4 - ids.length + 1
      tlac(g, 4, 0, vec('minecraft:writable_book', z[0], 'gold', ['Plní se společně, nikdo nic nemusí.', st('Odměna: ' + grosu(ODMENA_ZAKAZKA) + ' každému hráči', 'yellow'), 'i když zrovna není online.']))
      ids.forEach((id, i) => {
        let m = d.zak.dodano[id] || 0, c = z[1][id], mas = 0
        for (let k = 0; k < 36; k++) { let q = p.inventory.getStackInSlot(k); if (String(q.id) === id) mas += q.count }
        tlac(g, x0 + i * 2, 1, vec(id, Text.of(nazev(id)).color(m >= c ? 'green' : 'white').italic(false), null, [st('Město má ' + m + ' z ' + c, m >= c ? 'green' : 'yellow'), 'Ty máš u sebe: ' + mas], c - m > 0 ? c - m : 1))
        tlac(g, x0 + i * 2, 2, m >= c ? vec('minecraft:lime_dye', 'Splněno', 'green') : vec('minecraft:gray_dye', 'Chybí ' + (c - m), 'yellow'))
      })
      tlac(g, 4, 3, vec('minecraft:barrel', 'Předat, co mám u sebe', 'green', ['Vezmou se jen věci, které město', 'potřebuje, a nikdy ne navíc.']), () => { predej(p); zvuk(p, 'minecraft:entity.villager.yes'); oknoStarosta(p) })
    }
    tlac(g, 0, 3, vec('minecraft:paper', 'Splněných zakázek: ' + d.zak.hotovo, 'gold', ['Každý týden přibude jedna nová.', 'Nesplněné počkají, nic nevyprší.']))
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
  let pr = tydenAreny(d)
  otevri(p, Text.of('Aréna'), 4, g => {
    ram(g, 4)
    tlac(g, 4, 0, vec('minecraft:clock', 'Pravidlo týdne: ' + pr.jmeno, 'aqua', pr.popis.concat(['Mění se každé pondělí a s ním', 'začínají znovu i týdenní rekordy.'])))
    HLAVNI.forEach((k, i) => {
      let o = OBTIZNOST[k], q = d.rekTyd[k], w = d.rekordy[k], druhy = [], pop = [st('Odměna: ' + grosu(o.odmena) + ' každému', 'yellow'), o.vlny.length + (o.vlny.length < 5 ? ' vlny' : ' vln') + ', pokaždé jiná sestava:']
      o.vlny.forEach(v => v.forEach(x => x.forEach(m => { if (druhy.indexOf(m[0]) < 0) druhy.push(m[0]) })))
      for (let a = 0; a < druhy.length; a += 3) {
        let t = st(' ', 'gray')
        druhy.slice(a, a + 3).forEach((m, b) => { t = t.append(st(b ? ', ' : '', 'gray')).append(Text.translate('entity.' + m.replace(':', '.')).color('white').italic(false)) })
        pop.push(t)
      }
      pop.push(st(q ? 'Tento týden: ' + cas(q.cas) + ' – ' + q.kdo : 'Tento týden zatím nikdo', 'aqua'))
      if (w) pop.push(st('Všech dob: ' + cas(w.cas) + ' – ' + w.kdo, 'dark_aqua'))
      pop.push(st('Klikni a začni!', 'green'))
      tlac(g, 1 + i * 2, 1, vec(ik[k], o.jmeno, 'gold', pop), () => { p.closeMenu(); prihlas(p, k) })
    })
    let radek = (r, k, jm) => r[k] ? jm + ': vlna ' + r[k].vlna + ' – ' + r[k].kdo : null, np = ['Vlny pořád sílí. Kolik jich přežiješ?', 'Po každé druhé si vybereš', 'jedno ze tří vylepšení.', st('Groše: 2 za vlnu 4, 4 za vlnu 8, 6 za vlnu 12', 'yellow')]
    let rad = [radek(d.rekTyd, 'neko1', 'Týden sám'), radek(d.rekTyd, 'nekoT', 'Týden spolu')].filter(x => x), rv = [radek(d.rekordy, 'neko1', 'Všech dob sám'), radek(d.rekordy, 'nekoT', 'Všech dob spolu')].filter(x => x)
    np = np.concat(rad.length ? rad.map(x => st(x, 'aqua')) : [st('Tento týden zatím nikdo', 'aqua')], rv.map(x => st(x, 'dark_aqua')), [st('Klikni a začni!', 'green')])
    tlac(g, 7, 1, vec('minecraft:nether_star', 'Nekonečná', 'light_purple', np), () => { p.closeMenu(); prihlas(p, 'nekonecna') })
    let body = 0; KLETBY.forEach(x => { if (moje[x.k] && kletbaPlati(x.k, pr)) body += x.b })
    KLETBY.forEach((x, i) => {
      let plati = kletbaPlati(x.k, pr), on = moje[x.k] && plati
      tlac(g, 1 + i + (i > 2 ? 1 : 0), 2, vec(on ? x.ik : 'minecraft:light_gray_dye', 'Kletba: ' + x.jm, on ? 'light_purple' : 'gray', [x.popis, st('Bodů: ' + x.b, 'yellow'), st(!plati ? 'Tento týden platí pro všechny' : on ? 'Zapnutá, kliknutím ji vypneš' : 'Kliknutím ji zapneš', on ? 'green' : 'dark_gray')]), () => { if (plati) { moje[x.k] = !moje[x.k]; oknoArena(p) } })
    })
    let ti = titulZa(h.skore), dal = TITULY.filter(x => x[0] > (h.skore || 0))[0]
    tlac(g, 4, 2, vec('minecraft:wither_rose', 'Kletby: ' + body + (body === 1 ? ' bod' : body > 1 && body < 5 ? ' body' : ' bodů'), 'light_purple', ['Dobrovolně si ztížíš Panoše, Rytíře', 'nebo Šampiona. Groše navíc nejsou,', 'jde o skóre a titul.', st('Rytíř přidá ke skóre 2, Šampion 4', 'yellow'), st('Tvoje nejlepší skóre: ' + (h.skore || 0), 'aqua')].concat(dal ? [st('Další titul od ' + dal[0] + ': ' + dal[1], 'gray')] : [])))
    tlac(g, 7, 3, vec('minecraft:name_tag', ti === null ? 'Zatím nemáš titul' : 'Titul: ' + TITULY[ti][1], ti === null ? 'gray' : TITULY[ti][2], ti === null ? ['Získáš ho za výhru s kletbami.'] : [h.nosi ? 'Nosíš ho u jména. Klikni a sundej.' : 'Klikni a ukáže se u tvého jména.']), () => { if (ti === null) return; h.nosi = !h.nosi; nosTitul(p, h); uloz(p.server); oknoArena(p) })
    let ceka = A && A.stav === 'cekani'
    tlac(g, 1, 3, vec(ceka ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 'Přidat se k zápasu', ceka ? 'green' : 'gray', [ceka ? 'Obtížnost: ' + A.o.jmeno + ', přihlášeno: ' + Object.keys(A.hraci).length : A ? 'V aréně se právě bojuje.' : 'Teď žádný zápas nečeká.']), () => { p.closeMenu(); prihlas(p, null) })
    tlac(g, 3, 3, vec('bombovo:gros', 'Tvůj fond: ' + grosu(Math.max(0, fond(h))), 'gold', ['Tolik si z arény teď můžeš vybojovat.', 'Každý týden přibude ' + FOND_TYDNE + ', nic nepropadá.', 'S prázdným fondem se dá bojovat pro slávu.'], Math.max(1, fond(h))))
    tlac(g, 5, 3, vec('minecraft:totem_of_undying', 'Co když prohraju?', 'gold', ['Nic se nestane. Vyléčíš se a objevíš', 'na tribuně se všemi věcmi.', 'Když ostatní vyhrají, odměnu máš taky.', 'Více hráčů = více nepřátel.']))
    zavri(g, 8, 3, p)
  })
}

// Rozcestník. Záložky: místa, obchody, zábava. [tag, jméno, ikona, co dělá, [x, y, z, natočení] kam hráče postavit]
const KDE = [["Kde nakoupit", "minecraft:emerald", [["smenarnik", "Směnárník", "bombovo:dukat", "Mění groše za dukáty a zpátky.", [30, 1, -17, 180]],
  ["potulny", "Potulný obchodník", "minecraft:nether_star", "Každý týden jiné zboží a unikáty.", [-13, 1, 19, 0]],
  ["krejci", "Krejčí Evžen", "minecraft:leather_chestplate", "Kostýmy, křídla a klobouky.", [24, 1, 7, 0]],
  ["kloboucnik", "Kloboučník", "minecraft:carved_pumpkin", "Hlavy a pokrývky hlavy.", [31, 1, -6, 180]],
  ["hrackar", "Hračkář", "naturalist:plush_bear", "Hračky, glóbusy a plyšáci.", [40, 1, 6, 0]],
  ["bard", "Bard", "minecraft:music_disc_cat", "Hudební desky.", [40, 1, 16, 180]],
  ["zbrojir", "Zbrojíř", "minecraft:sentry_armor_trim_smithing_template", "Vzory na zbroj.", [40, 1, 16, 0]],
  ["starozitnik", "Starožitník", "minecraft:clock", "Starožitnosti a vzácnější vzory.", [-16, 1, -13, 180]],
  ["kamenik", "Kameník", "minecraft:chiseled_stone_bricks", "Ozdobné kameny.", [30, 1, -17, 0]],
  ["vlajkar", "Vlajkař", "minecraft:red_banner", "Vlajky a vzory na ně.", [16, 1, 13, 0]],
  ["ohnostrujce", "Ohňostrůjce", "minecraft:firework_rocket", "Ohňostroje.", [16, 1, -13, 180]],
  ["kvetinarka", "Květinářka", "minecraft:peony", "Květiny.", [31, 1, 21, 0]],
  ["semena", "Semenářka Lída", "minecraft:wheat_seeds", "Semínka, každý týden jiná.", [36, 1, 27, -90]],
  ["lovec", "Lovec trofejí", "minecraft:skeleton_skull", "Trofeje na zeď.", [-16, 1, 13, 0]],
  ["portretista", "Portrétista", "minecraft:painting", "Tvoje vlastní hlava.", [24, 1, -8, 0]],
  ["svaca", "Stánkařka Jiřka", "extradelight:popcorn", "Svačiny u arény.", [12, 1, 98, 0]]]],
  ["Zábava a odměny", "minecraft:gold_ingot", [["starosta", "Starosta", "minecraft:writable_book", "Týdenní zakázka, 12 grošů každému.", [3, 1, -50, -153]],
  ["arena", "Správce arény", "minecraft:iron_sword", "Zápasy, nekonečná aréna a tituly.", [5, 1, 101, 0]],
  ["krupier", "Krupiér", "minecraft:bell", "Kasino s jackpotem a bedny.", [9, 2, 75, 180]],
  ["sberatelka", "Sběratelka Vlasta", "bombovo:nalez_end", "Otevírá nálezy a doplňuje sbírku.", [50, 1, 101, 0]],
  ["kronikar", "Kronikář", "minecraft:book", "Poražení bossové, plyšáci a rekordy.", [61, 1, 108, -117]],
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
    if (zal === 0) MISTA.forEach((m, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(m[1], m[0], 'gold', ['Klikni a zavedu tě tam.']), () => zavedMe(p, [m[2], m[3], m[4]], m[0])))
    else KDE[zal - 1][2].forEach((k, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(k[2], k[1], 'gold', [k[3], st('Klikni a zavedu tě k němu.', 'green')]), () => zavedMe(p, k[4], k[1])))
    tlac(g, 4, 4, vec('bombovo:gros', 'Jak získat groše?', 'gold', ['• truhly ve strukturách na výpravách', '• týdenní zakázky u starosty', '• zápasy v aréně', 'Zapečetěné nálezy z truhel nos sběratelce.']))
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
const SVACIN_TYDNE = 4
const SEMENA = [['corn_delight:corn_seeds', 2, null, 4], ['vinery:red_grape_seeds', 2, null, 4], ['culturaldelights:eggplant_seeds', 2, null, 4], ['farm_and_charm:strawberry_seeds', 2, null, 4], ['expandeddelight:chili_pepper_seeds', 2, null, 4], ['minecraft:torchflower_seeds', 5, null, 1]]
const CENA_RUNDY = 4
// Vybere n věcí pro tento týden. Celý seznam se protočí dokola, takže se každá věc zase vrátí.
const tydenniVyber = (seznam, n, sul) => {
  let kol = Math.ceil(seznam.length / n), t = cisloTydne(), rnd = nahoda(Math.floor(t / kol) * 131 + sul), m = seznam.map((x, i) => i)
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
// Vždy se prodává jen jeden. Po prodeji přijde další až následující pondělí.
const unikat = d => { if (!d.unik) d.unik = {}; if (d.unikOd !== undefined && cisloTydne() < d.unikOd) return null; let v = UNIKATY.filter(k => !d.unik[k]); return v.length ? v[0] : null }
const oknoPotulny = p => {
  let d = nacti(p.server), uq = unikat(d), prodane = UNIKATY.filter(k => d.unik[k]).map(k => st(JMENA_PLYS[k] + ': ' + d.unik[k], 'aqua'))
  let v = tydenniVyber(POTULNY.vzacne, 1, 11).concat(tydenniVyber(POTULNY.obrazy, 1, 23), tydenniVyber(POTULNY.desky, 1, 37), tydenniVyber(POTULNY.drobnosti, 2, 51))
  otevri(p, Text.of('Potulný obchodník'), 4, g => {
    ram(g, 4)
    let popU = ['Na celém serveru je jen jeden kus.', 'Kdo dřív přijde, ten ho má.']
    tlac(g, 4, 2, uq ? vec('bombovo:plys_' + uq, 'UNIKÁT: ' + JMENA_PLYS[uq], 'light_purple', popU.concat([st('Cena: ' + grosu(CENA_UNIKATU), 'yellow'), st('Klikni a kup', 'green')], prodane.length ? [st('Už mají majitele:', 'gray')].concat(prodane) : [])) : vec('minecraft:gray_dye', Object.keys(d.unik).length >= UNIKATY.length ? 'Unikáty jsou rozebrané' : 'Další unikát přivezu v pondělí', 'gray', prodane), () => {
      let uz = unikat(nacti(p.server)); if (!uq || uz !== uq) { oknoPotulny(p); return }
      if (!zaplatil(p, CENA_UNIKATU)) { oknoPotulny(p); return }
      D.unik[uq] = String(p.username); D.unikOd = cisloTydne() + 1
      p.give(Item.of('bombovo:plys_' + uq)); ulozHned(p.server, p); slavit(p.server)
      p.server.tell(Text.of('💎 ' + p.username + ' má unikát: ').color('light_purple').append(Text.gold(JMENA_PLYS[uq])).append(Text.gray('. Druhý na serveru není.')))
      oknoPotulny(p)
    })
    v.forEach((z, i) => vitrina(p, g, 2 + i, 1, z, null, () => { kup(p, z); oknoPotulny(p) }))
    tlac(g, 4, 0, vec('minecraft:clock', 'Nabídka tohoto týdne', 'aqua', ['V pondělí přivezu něco jiného.', 'Co ti uteče, to se zase vrátí.']))
    penezenka(p, g, 0, 3); zavri(g, 8, 3, p)
  })
}
const oknoSvaca = p => {
  let h = zapisHrace(p), t = cisloTydne(); if (h.svacT !== t) { h.svacT = t; h.svacN = 0 }
  let v = tydenniVyber(SVACINY, 4, 67), zb = SVACIN_TYDNE - h.svacN
  otevri(p, Text.of('Stánek u arény'), 3, g => {
    ram(g, 3)
    v.forEach((z, i) => vitrina(p, g, 1 + i * 2, 1, z, null, () => {
      if (h.svacN >= SVACIN_TYDNE) { p.tell(Text.yellow('Tenhle týden už jsi svoje snědl/a. V pondělí zase něco bude.')); return }
      if (kup(p, z)) { h.svacN++; ulozHned(p.server, p) } oknoSvaca(p)
    }))
    tlac(g, 4, 0, vec('minecraft:paper', 'Tento týden ještě ' + zb + (zb === 1 ? ' kus' : zb > 1 ? ' kusy' : ' kusů'), zb ? 'green' : 'red', ['Jen na ochutnání. Pořádné jídlo', 'si uvař, za pestrou stravu', 'máš srdíčka navíc.']))
    penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
  })
}
const oknoSemena = p => {
  let v = tydenniVyber(SEMENA, 3, 83)
  otevri(p, Text.of('Semenářka'), 3, g => {
    ram(g, 3)
    v.forEach((z, i) => vitrina(p, g, 2 + i * 2, 1, z, [st('Kusů: ' + (z[3] || 1), 'gray')], () => { kup(p, z); oknoSemena(p) }))
    tlac(g, 4, 0, vec('minecraft:wheat', 'Čerstvá semínka', 'green', ['Každý týden jiné druhy.']))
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
  if (!KROJE[kat]) kat = 'hlavy'
  otevri(p, Text.of('Krejčí'), 6, g => {
    for (let x = 0; x < 9; x++) tlac(g, x, 0, vec('minecraft:brown_stained_glass_pane', ' '))
    Object.keys(KROJE).forEach((k, i) => tlac(g, 1 + i * 2, 0, vec(KROJE[k][1], KROJE[k][0], k === kat ? 'green' : 'gray', [k === kat ? 'Tady právě jsi' : 'Klikni a ukážu ti to']), () => oknoKrejci(p, null, k)))
    tlac(g, 7, 0, vec('minecraft:book', 'Jak to nosit přes brnění?', 'aqua', ['V inventáři je u tvé postavy malé tlačítko.', 'Otevře druhou sadu míst na oblečení.', 'Co dáš tam, to je vidět, a chrání tě', 'dál tvoje opravdové brnění.']))
    KROJE[kat][2].forEach((z, i) => vitrina(p, g, i % 9, 1 + Math.floor(i / 9), krojItem(z, z[3] && z[3][0]).map((q, j) => j === 4 ? z[0] : q), z[3] ? [st('Barev: ' + z[3].length, 'aqua')] : null, () => { if (z[3]) oknoBarvy(p, z, kat); else { kup(p, krojItem(z)); oknoKrejci(p, null, kat) } }, z[3] ? 'Klikni a vyber barvu' : null))
    penezenka(p, g, 0, 5); zavri(g, 8, 5, p)
  })
}
const oknoBarvy = (p, z, kat) => otevri(p, Text.of('Vyber barvu'), 3, g => {
  ram(g, 3)
  z[3].forEach((b, i) => vitrina(p, g, (z[3].length > 7 ? 0 : 1) + i, 1, krojItem(z, b), null, () => { if (kup(p, krojItem(z, b))) oknoKrejci(p, null, kat); else oknoBarvy(p, z, kat) }))
  tlac(g, 4, 2, vec('minecraft:arrow', 'Zpět', 'gray'), () => oknoKrejci(p, null, kat))
  penezenka(p, g, 0, 2); zavri(g, 8, 2, p)
})

// ---------- SBÍRKA NÁLEZŮ A PLYŠÁCI ----------
// Nálezy (bombovo:nalez_*) padají v truhlách podle dimenze, viz data/bombovo/loot_modifiers. Sběratelka z nich dělá figurky, nikdy ne dvakrát stejnou.
const SADY = /*SADY*/[["ruiny", "Ruiny", "minecraft:mossy_cobblestone", ["kostlivec", "duch", "mumie", "obr", "rytir"]], ["nether", "Nether", "minecraft:netherrack", ["ohnivec", "snek", "pes", "netopyr", "demon"]], ["end", "End", "minecraft:end_stone", ["kocour", "brouk", "dracek", "oko", "meduza"]], ["twilight", "Twilight Forest", "twilightforest:firefly_jar", ["jelen", "sova", "muchomur", "skritek", "jezek"]], ["aether", "Aether", "aether:cold_aercloud", ["beranek", "velryba", "gryf", "zajic", "slunicko"]], ["vesmir", "Vesmír", "ad_astra:moon_stone", ["ufon", "raketka", "robot", "kosmonaut", "cerv"]]]   // [klíč, název, ikona, figurky]
const JMENA_FIG = {"kostlivec": "Kostlivec", "duch": "Zámecký duch", "mumie": "Mumie", "obr": "Kamenný obr", "rytir": "Zapomenutý rytíř", "ohnivec": "Ohnivec", "snek": "Lávový šnek", "pes": "Pekelný pes", "netopyr": "Popelavý netopýr", "demon": "Rohatý strážce", "kocour": "Stínový kocour", "brouk": "Krystalový brouk", "dracek": "Dráček prázdnoty", "oko": "Bdělé oko", "meduza": "Hvězdná medúza", "jelen": "Bludný jelen", "sova": "Noční sova", "muchomur": "Pan Muchomůrka", "skritek": "Lesní skřítek", "jezek": "Ježek s jablkem", "beranek": "Nebeský beránek", "velryba": "Oblačná velryba", "gryf": "Zlatý gryf", "zajic": "Okřídlený zajíc", "slunicko": "Ranní sluníčko", "ufon": "Zvědavý mimozemšťan", "raketka": "Raketka", "robot": "Zapomenutý robot", "kosmonaut": "Malý kosmonaut", "cerv": "Měsíční červ"}
const JMENA_PLYS = {"drak": "Dračí medvěd", "wither": "Medvěd temnoty", "warden": "Medvěd, co všechno slyší", "naga": "Hadí medvěd", "lich": "Medvěd čaroděj", "minoshroom": "Houbový medvěd", "hydra": "Trojhlavý medvěd", "rytiri": "Medvěd fantom", "urghast": "Uplakaný medvěd", "alfayeti": "Medvěd z ledovce", "kralovna": "Ledová medvědice", "slider": "Kamenný medvěd", "valkyra": "Medvědí valkýra", "slunce": "Sluneční medvěd", "boure": "Bouřkový medvěd", "strazce": "Hlubinný medvěd", "jezdec": "Dýňový medvěd", "luxtructo": "Lávový medvěd", "kat": "Medvěd kat", "forsaken": "Netopýří medvěd", "anu": "Faraonův medvěd", "cerv": "Medvěd z prázdnoty", "golem": "Medvěd golem", "krab": "Krabí medvěd", "yeti": "Zimní medvěd", "fenix": "Medvěd fénix", "s_ruiny": "Medvěd archeolog", "s_nether": "Pekelný medvěd", "s_end": "Hvězdný mág", "s_twilight": "Medvěd lesní duch", "s_aether": "Andělský medvěd", "s_vesmir": "Medvěd kosmonaut", "zlaty": "Zlatý medvěd", "u_diamant": "Diamantový medvěd", "u_duha": "Duhový medvěd", "u_kral": "Medvědí král", "u_duch": "Medvěd duch", "u_neon": "Neonový medvěd", "u_mramor": "Mramorový medvěd", "u_rytir": "Černý rytíř", "u_kostka": "Medvěd šašek", "b_krupier": "Medvěd krupiér", "b_pirat": "Medvěd pirát", "b_punk": "Medvěd pankáč"}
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

const OKNA = { bb_menu_starosta: oknoStarosta, bb_menu_arena: oknoArena, bb_menu_pruvodce: oknoPruvodce, bb_menu_kronikar: oknoKronikar, bb_menu_portretista: oknoPortret, bb_menu_potulny: oknoPotulny, bb_menu_svaca: oknoSvaca, bb_menu_semena: oknoSemena, bb_menu_vycep: oknoVycep, bb_menu_krupier: oknoKasino, bb_menu_sberatelka: oknoSbirka, bb_menu_krejci: oknoKrejci }
ItemEvents.entityInteracted(event => {
  let e = event.target, p = event.player
  if (!e || !p || !String(e.type).startsWith('easy_npc:') || String(event.item.id).startsWith('easy_npc:')) return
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
  fond: p => { let h = zapisHrace(p); p.tell(zlata('Ve fondu arény máš ' + grosu(fond(h)) + '. ').append(Text.gray('Každý týden přibude ' + FOND_TYDNE + ' a nic nepropadá.'))) },
  zkontroluj: p => {
    if (!jeOW(p.level)) { p.tell(Text.red('Město se staví jen v Overworldu.')); return }
    let x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z); sNactenym(p, x, z, () => { zkontroluj(p, x, y, z) })
  },
  postav: p => postav(p, false), postavPresto: p => postav(p, true),
  prestav: p => prestav(p, false), prestavPresto: p => prestav(p, true),
  dalsi: p => { let d = nacti(p.server); d.zak.od = (d.zak.od || ted()) - TYDEN; uloz(p.server); tabule(p.server); p.tell(Text.green('Vypsána další zakázka.')) },
  pravidlo: p => { let d = nacti(p.server); d.posun = (d.posun || 0) + 1; let pr = tydenAreny(d); uloz(p.server); tabule(p.server); p.tell(Text.green('Pravidlo arény je teď: ' + pr.jmeno + '. ').append(Text.gray('Týdenní rekordy začínají znovu.'))) },
  plysaci: p => { let n = 0; p.server.players.forEach(x => { let h = zapisHrace(x); if (!h.plys) h.plys = {}; BOSSOVE.forEach(b => { if (cislo(p.server, 'bb_trofeje', '#' + b[0]) > 0 && !h.plys[b[0]]) { h.plys[b[0]] = 1; n++; dejVeci(h, x, 'bombovo:plys_' + b[0], zlata('Za dřívější souboj: ' + JMENA_PLYS[b[0]] + '!')) } }) }); ulozHned(p.server, p); p.tell(Text.green('Rozdáno plyšáků: ' + n)) },
  chran: p => { nacti(p.server).ochrana = true; uloz(p.server); p.tell(Text.green('Ochrana města je zapnutá.')) },
  nechran: p => { nacti(p.server).ochrana = false; uloz(p.server); p.tell(Text.yellow('Ochrana města je vypnutá.')) }
}
for (let k in PRIKAZY) global.bbPrikazy[k] = PRIKAZY[k]   // prázdný global.bbPrikazy zakládá startup_scripts/bombovo_mena.js
ServerEvents.commandRegistry(event => {
  const C = event.commands
  const hr = k => ctx => { let p = ctx.source.player; if (!p) return 0; global.bbPrikazy[k](p); return 1 }
  event.register(C.literal('zakazka').executes(hr('zakazka')).then(C.literal('predat').executes(hr('predat'))))
  event.register(C.literal('rozcestnik').executes(hr('rozcestnik')))
  let ar = C.literal('arena')
  ;['pridat', 'vzdat', 'fond', 'panos', 'rytir', 'sampion', 'nekonecna', 'vyber1', 'vyber2', 'vyber3'].forEach(k => { ar = ar.then(C.literal(k).executes(hr(k))) })
  event.register(ar)
  event.register(C.literal('mesto').requires(s => s.hasPermission(2))
    .then(C.literal('ozivit').executes(hr('ozivit')))
    .then(C.literal('zkontroluj').executes(hr('zkontroluj')))
    .then(C.literal('postav').executes(hr('postav')).then(C.literal('presto').executes(hr('postavPresto'))))
    .then(C.literal('prestav').executes(hr('prestav')).then(C.literal('presto').executes(hr('prestavPresto'))))
    .then(C.literal('dalsi_zakazka').executes(hr('dalsi')))
    .then(C.literal('plysaci_za_drivejsi').executes(hr('plysaci')))
    .then(C.literal('dalsi_pravidlo').executes(hr('pravidlo')))
    .then(C.literal('ochrana').then(C.literal('zapnout').executes(hr('chran'))).then(C.literal('vypnout').executes(hr('nechran')))))
})

ServerEvents.loaded(event => {
  D = null; nacti(event.server)
  if (D.mesto) { event.server.runCommandSilent('bossbar remove bombovo:arena'); event.server.scheduleInTicks(100, () => tabule(event.server)) }
})

