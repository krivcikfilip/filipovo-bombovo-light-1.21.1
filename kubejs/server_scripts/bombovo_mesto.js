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
      [['luminous_beasts:horseless_headsman', 1], ['minecraft:pillager', 4, KUS]] ]] }
}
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
const ulozHned = server => {
  uloz(server)
  try { server.getPlayerList().saveAll(); NbtIo.writeCompressed(server.persistentData, server.getWorldPath(new LevelResource('kubejs_persistent_data.nbt'))) }
  catch (e) { console.error('bombovo_mesto: okamžité uložení se nepovedlo: ' + e) }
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
    if (!h || !h.ceka || !p.isAlive()) return
    let n = h.ceka; h.ceka = 0; zmena = true
    vyplat(p, n); p.tell(zlata('Město ti vyplatilo, co na tebe čekalo: ' + grosu(n) + '.'))
  })
  if (zmena) ulozHned(server)
}
PlayerEvents.loggedIn(event => { zapisHrace(event.player) })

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
  ulozHned(p.server); tabule(p.server)
}

// ---------- TABULE ----------
const js = o => "'" + JSON.stringify(o).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
const cas = s => Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2)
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
  for (let k in OBTIZNOST) {
    let q = d.rekTyd[k]
    r.push({ text: OBTIZNOST[k].jmeno + ': ', color: 'yellow' }, q ? { text: cas(q.cas) + '  ' + q.kdo + '\n', color: 'white' } : { text: 'zatím nikdo\n', color: 'gray' })
  }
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
  delete D.stavi; ulozHned(server)
  server.tell(zlata('Město je připravené. ').append(Text.gray('Obchodníci, starosta i aréna fungují. Průvodce čeká na náměstí.')))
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

const prihlas = (p, kod) => {
  let d = nacti(p.server), u = String(p.uuid)
  if (!d.mesto) { p.tell(Text.red('Město ještě neožilo (správce: /mesto ozivit).')); return }
  if (A && A.stav !== 'cekani') { p.tell(Text.red('V aréně se právě bojuje. Sleduj to z tribuny a zkus to za chvíli.')); return }
  if (!uAreny(p)) { p.tell(Text.red('Přijď nejdřív k aréně.')); return }
  if (p.isSpectator() || p.isCreative()) { p.tell(Text.red('V aréně se bojuje jen v survivalu.')); return }
  if (!A) {
    if (!OBTIZNOST[kod]) { p.tell(Text.gray('Nikdo zápas nezačal. Vyber obtížnost u správce arény.')); return }
    if (String(p.server.worldData.difficulty).toLowerCase() === 'peaceful') { p.tell(Text.red('Na mírumilovné obtížnosti nejsou žádní nepřátelé.')); return }
    A = { kod: kod, o: OBTIZNOST[kod], pr: tydenAreny(d), vlny: OBTIZNOST[kod].vlny.map(v => v[Math.floor(Math.random() * v.length)]), stav: 'cekani', do: ted() + 20000, hraci: {}, mobove: {}, vlna: 0, celkem: 0 }
    p.server.runCommandSilent('bossbar add bombovo:arena "Aréna"')
    drz(p.server, 'add')
    p.server.runCommandSilent('bossbar set bombovo:arena color red')
    p.server.tell(zlata('⚔ ' + p.username + ' vyzývá arénu na obtížnosti ' + A.o.jmeno + '! ').append(Text.aqua('Pravidlo týdne: ' + A.pr.jmeno + '. ')).append(Text.yellow('[Přidat se]').clickRunCommand('/arena pridat').hover('Klikni, když stojíš u arény')).append(Text.gray(' Začíná za 20 sekund.')))
  }
  if (A.hraci[u]) { p.tell(Text.gray('Už jsi přihlášen/a.')); return }
  zapisHrace(p)
  A.hraci[u] = { hraje: true, jmeno: String(p.username) }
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
  titul(server, 'Připravit!', A.o.jmeno + ' – ' + A.o.vlny.length + (A.o.vlny.length < 5 ? ' vlny' : ' vln'))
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
  let pr = A.pr, v = A.vlny[A.vlna], poradi = Math.floor(Math.random() * AR.kruh.length), krok = 7
  let level = server.getLevel('minecraft:overworld')
  level.getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  let silni = v.filter(m => m[1] === 1).map(m => m[0])   // bosse pravidla neoslabují ani neposilují
  A.vlna++; A.mobove = {}; A.zivi = []; A.celkem = 0; SPAWNUJI = true
  v.forEach(m => {
    let n = Math.max(1, Math.round(m[1] * (m[1] === 1 ? 1 : pr.pocet || 1) * (1 + (m[1] === 1 ? 0.3 : 0.6) * (A.pocet - 1))))   // silné kusy přibývají pomaleji
    for (let i = 0; i < n; i++) {
      let r = AR.kruh[poradi % AR.kruh.length], w = W([r[0] + 0.5, AR.stred[1], r[1] + 0.5]); poradi += krok
      server.runCommandSilent('execute in minecraft:overworld run summon ' + m[0] + ' ' + w[0] + ' ' + w[1] + ' ' + w[2] +
        ' {Tags:["bb_arena_mob","bb_novy"],PersistenceRequired:1b,CanPickUpLoot:0b,DeathLootTable:"minecraft:empty",ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f],active_effects:[{id:"minecraft:fire_resistance",duration:-1,show_particles:0b}' + (pr.rychli ? ',{id:"minecraft:speed",duration:-1,show_particles:0b}' : '') + ']' + (pr.velikost ? ',attributes:[{id:"minecraft:generic.scale",base:' + pr.velikost + 'd}]' : '') + (m[2] ? ',' + m[2] : '') + '}')
    }
  })
  level.getEntities().forEach(e => {
    if (!e.getTags().contains('bb_novy')) return
    e.removeTag('bb_novy')
    if (pr.zivot && silni.indexOf(String(e.type)) < 0) { e.setMaxHealth(Math.max(4, e.getMaxHealth() * pr.zivot)); e.setHealth(e.getMaxHealth()) }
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
  A.stav = 'boj'; A.do = ted() + 5 * 60000
  let h = ucastnici(server, true)
  if (h.length) A.zivi.forEach(e => poslat(e, h[Math.floor(Math.random() * h.length)]))
  titul(server, 'Vlna ' + A.vlna + ' / ' + A.o.vlny.length, A.celkem + (A.celkem === 1 ? ' nepřítel' : A.celkem < 5 ? ' nepřátelé' : ' nepřátel'))
  zvukVsem(server, 'minecraft:event.raid.horn')
}

const uklid = server => {
  server.runCommandSilent('bossbar remove bombovo:arena')
  if (A) server.players.forEach(p => { if (naTribune(p)) p.clearFire() })
  server.getLevel('minecraft:overworld').getEntities().forEach(e => { if (e.getTags().contains(TAG_MOB)) e.discard() })
  if (D && D.mesto) drz(server, 'remove')
  A = null
}

const vyhra = server => {
  let d = nacti(server), s = Math.round((ted() - A.start) / 1000), jm = Object.keys(A.hraci).map(u => A.hraci[u].jmeno).join(', ')
  titul(server, 'Vítězství!', cas(s)); zvukVsem(server, 'minecraft:ui.toast.challenge_complete')
  for (let i = 0; i < 6; i++) { let w = W([-20 + i * 8, 7, i % 2 ? 130 : 148]); server.runCommandSilent('execute in minecraft:overworld positioned ' + w.join(' ') + ' run summon minecraft:firework_rocket ~ ~ ~ {LifeTime:' + (20 + i * 4) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1b,explosions:[{shape:"large_ball",colors:[I;15790080,16711680],has_trail:1b}]}}}}') }
  server.tell(zlata('✦ Aréna: ' + jm + ' – ' + A.o.jmeno + ' zdolán za ' + cas(s) + '!'))
  tydenAreny(d)
  let q = d.rekordy[A.kod], t = d.rekTyd[A.kod]
  if (!t || s < t.cas) d.rekTyd[A.kod] = { cas: s, kdo: jm }
  if (!q || s < q.cas) { d.rekordy[A.kod] = { cas: s, kdo: jm }; server.tell(zlata('Nový rekord arény všech dob!')) }
  else if (!t || s < t.cas) server.tell(zlata('Nejlepší čas tohoto týdne!'))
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
const prohra = (server, duvod) => { console.info('bombovo_mesto: zápas skončil: ' + duvod); titul(server, 'Konec', duvod); vsem(server, Text.red('Aréna tentokrát vyhrála. ').append(Text.gray('O nic jste nepřišli, zkuste to znovu.'))); ucastnici(server, true).forEach(naTribunu); uklid(server) }

const SKODI = ['poison', 'wither', 'slowness', 'weakness', 'hunger', 'darkness', 'blindness', 'nausea', 'mining_fatigue', 'levitation']
const vyrad = (p, vzdal) => {
  let u = String(p.uuid)
  if (!vArene(u)) return
  A.hraci[u].hraje = false; A.hraci[u].padl = ted()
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
  if (event.damage >= p.health + p.absorptionAmount) { event.damage = 0; vyrad(p) }
})
// Pojistka, kdyby poškození přišlo jinudy (třeba /kill).
EntityEvents.death('minecraft:player', event => {
  let p = event.entity, u = String(p.uuid)
  if (!A || !(vArene(u) || prave(u))) return
  p.setHealth(1); if (vArene(u)) vyrad(p); event.cancel()
})
EntityEvents.drops(event => { if (event.entity.getTags().contains(TAG_MOB)) event.cancel() })
PlayerEvents.loggedOut(event => {
  let u = String(event.player.uuid)
  if (!A || !A.hraci[u]) return
  if (A.stav === 'cekani') { delete A.hraci[u]; return }
  if (A.hraci[u].hraje || prave(u)) { let p = event.player; A.hraci[u].hraje = false; p.setHealth(p.getMaxHealth()); p.clearFire(); naTribunu(p) }
})

ServerEvents.tick(event => {
  let server = event.server
  if (!D) { nacti(server); if (D.mesto) uklid(server) }   // po /reload: hned zapnout ochranu a uklidit rozehraný zápas
  if (server.tickCount % 60 === 0) doplat(server)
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
    if (daleko || z.venku > 6) { z.hraje = false; p.tell(Text.gray('Opustil/a jsi arénu, zápas pro tebe končí.')) }
    else if (z.venku === 1) p.tell(Text.yellow('Vrať se na písek, jinak pro tebe zápas skončí!'))
  })
  if (A.pr.hraciEfekt) ucastnici(server, true).forEach(p => A.pr.hraciEfekt.forEach(x => server.runCommandSilent('effect give ' + p.username + ' minecraft:' + x + ' 4 0 true')))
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
  lista(server, A.o.jmeno + ' – vlna ' + A.vlna + ' / ' + A.o.vlny.length + ' – zbývá ' + zije, zije, A.celkem)
  if (zije === 0) {
    if (A.vlna >= A.o.vlny.length) vyhra(server)
    else {
      A.stav = 'pauza'; A.do = ted() + (A.pr.bezOddechu ? 2000 : 7000)
      ucastnici(server, true).forEach(p => { if (A.pr.bezOddechu) { p.tell(Text.green('Vlna zdolaná! ').append(Text.gray('Pozor, další je tu hned.'))); return }; p.heal(8); p.tell(Text.green('Vlna zdolaná! ').append(Text.gray('Trochu ses vyléčil/a.'))) })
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
const tlac = (g, x, y, v, f) => g.slot(x, y, s => { s.item = v; if (f) s.leftClicked = e => f() })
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

const oknoArena = p => {
  let d = nacti(p.server), h = zapisHrace(p), ik = { panos: 'minecraft:iron_sword', rytir: 'minecraft:diamond_sword', sampion: 'minecraft:netherite_sword' }
  let pr = tydenAreny(d)
  otevri(p, Text.of('Aréna'), 4, g => {
    ram(g, 4)
    tlac(g, 4, 0, vec('minecraft:clock', 'Pravidlo týdne: ' + pr.jmeno, 'aqua', pr.popis.concat(['Mění se každé pondělí a s ním', 'začínají znovu i týdenní rekordy.'])))
    Object.keys(OBTIZNOST).forEach((k, i) => {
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
      tlac(g, 2 + i * 2, 1, vec(ik[k], o.jmeno, 'gold', pop), () => { p.closeMenu(); prihlas(p, k) })
    })
    let ceka = A && A.stav === 'cekani'
    tlac(g, 1, 3, vec(ceka ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 'Přidat se k zápasu', ceka ? 'green' : 'gray', [ceka ? 'Čeká se na ' + A.o.jmeno + ', přihlášeno: ' + Object.keys(A.hraci).length : A ? 'V aréně se právě bojuje.' : 'Teď žádný zápas nečeká.']), () => { p.closeMenu(); prihlas(p, null) })
    tlac(g, 3, 3, vec('bombovo:gros', 'Tvůj fond: ' + grosu(Math.max(0, fond(h))), 'gold', ['Tolik si z arény teď můžeš vybojovat.', 'Každý týden přibude ' + FOND_TYDNE + ', nic nepropadá.', 'S prázdným fondem se dá bojovat pro slávu.'], Math.max(1, fond(h))))
    tlac(g, 5, 3, vec('minecraft:totem_of_undying', 'Co když prohraju?', 'gold', ['Nic se nestane. Vyléčíš se a objevíš', 'na tribuně se všemi věcmi.', 'Když ostatní vyhrají, odměnu máš taky.', 'Více hráčů = více nepřátel.']))
    zavri(g, 8, 3, p)
  })
}

const oknoPruvodce = p => {
  otevri(p, Text.of('Kam to bude?'), 4, g => {
    ram(g, 4)
    MISTA.forEach((m, i) => tlac(g, i % 8 + (i % 8 > 3 ? 1 : 0), 1 + Math.floor(i / 8), vec(m[1], m[0], 'gold', ['Klikni a zavedu tě tam.']), () => {
      let w = W([m[2] + 0.5, m[3], m[4] + 0.5]); p.closeMenu()
      if (vArene(String(p.uuid))) return
      p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + w[0] + ' ' + w[1] + ' ' + w[2]); zvuk(p, 'minecraft:entity.enderman.teleport')
      p.tell(st('Jsme tu: ', 'gray').append(st(m[0], 'gold')))
    }))
    tlac(g, 4, 3, vec('bombovo:gros', 'Jak získat groše?', 'gold', ['• truhly ve strukturách na výpravách', '• týdenní zakázky u starosty', '• zápasy v aréně', 'Utratíš je u obchodníků na tržišti', 'a ve stáncích na náměstí.']))
    zavri(g, 8, 3, p)
  })
}

const oknoKronikar = p => {
  let n = 0; BOSSOVE.forEach(b => { if (cislo(p.server, 'bb_trofeje', '#' + b[0]) > 0) n++ })
  otevri(p, Text.of('Kronika hrdinů'), 5, g => {
    ram(g, 5)
    BOSSOVE.forEach((b, i) => {
      let k = cislo(p.server, 'bb_trofeje', '#' + b[0])
      tlac(g, i % 9, 1 + Math.floor(i / 9), k > 0 ? vec(b[2], b[1], 'gold', [st('Poraženo ' + k + '×', 'green'), 'Trofej stojí na podstavci.']) : vec('minecraft:gray_dye', b[1], 'gray', ['Zatím neporaženo.', st('Kdo to dokáže první, získá trofej se jménem.', 'dark_gray')]))
    })
    tlac(g, 4, 0, vec('minecraft:book', 'Trofejí: ' + n + ' z ' + BOSSOVE.length, 'gold', ['Trofeje se vystavují samy, hned jak', 'bosse poprvé porazíte.']))
    zavri(g, 8, 4, p)
  })
}

const kupHlavu = p => {
  let mam = 0, dluh = CENA_HLAVY
  for (let i = 0; i < 36; i++) { let s = p.inventory.getStackInSlot(i); if (String(s.id) === 'bombovo:gros') mam += s.count }
  if (mam < CENA_HLAVY) { p.tell(Text.red('Portrét stojí ' + grosu(CENA_HLAVY) + ', máš u sebe ' + grosu(mam) + '. Dukát ti rozmění směnárník.')); return }
  for (let i = 0; i < 36 && dluh > 0; i++) { let s = p.inventory.getStackInSlot(i); if (String(s.id) !== 'bombovo:gros') continue; let n = Math.min(s.count, dluh); s.shrink(n); dluh -= n }
  p.server.runCommandSilent('give ' + p.username + ' minecraft:player_head[minecraft:profile="' + p.username + '"]')
  p.tell(Text.green('Tady je tvoje podobizna. Hezky ji někomu daruj.')); zvuk(p, 'minecraft:entity.villager.yes')
}
const oknoPortret = p => otevri(p, Text.of('Portrétista'), 3, g => {
  ram(g, 3)
  tlac(g, 4, 1, vec('minecraft:player_head', 'Tvoje hlava za ' + grosu(CENA_HLAVY), 'gold', ['Dekorace s tvojí podobou.', 'Dá se postavit nebo darovat.', st('Klikni a kup', 'green')]), () => { p.closeMenu(); kupHlavu(p) })
  zavri(g, 8, 2, p)
})

const OKNA = { bb_menu_starosta: oknoStarosta, bb_menu_arena: oknoArena, bb_menu_pruvodce: oknoPruvodce, bb_menu_kronikar: oknoKronikar, bb_menu_portretista: oknoPortret }
ItemEvents.entityInteracted(event => {
  let e = event.target, p = event.player
  if (!e || !p || !String(e.type).startsWith('easy_npc:') || String(event.item.id).startsWith('easy_npc:')) return
  let t = e.getTags(), okno = null
  if (t.contains('bb_npc') && String(event.item.id) === 'minecraft:name_tag' && !p.isCreative()) { event.cancel(); return }   // obyvatele nejde přejmenovat
  for (let k in OKNA) if (t.contains(k)) okno = OKNA[k]
  if (!okno) return
  if (String(event.hand) === 'MAIN_HAND' && !p.isSpectator()) {
    if (!nacti(p.server).mesto) najdiMesto(p.server, p.x, p.z)
    okno(p)
  }
  event.cancel()
})

// ---------- PŘÍKAZY ----------
// Těla příkazů jsou v global: po samotném znovunačtení skriptů by jinak příkazy dál pracovaly se starou kopií dat.
const PRIKAZY = {
  zakazka: ukazZakazku, predat: predej, ozivit: ozivit,
  pridat: p => prihlas(p, null), panos: p => prihlas(p, 'panos'), rytir: p => prihlas(p, 'rytir'), sampion: p => prihlas(p, 'sampion'),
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
  chran: p => { nacti(p.server).ochrana = true; uloz(p.server); p.tell(Text.green('Ochrana města je zapnutá.')) },
  nechran: p => { nacti(p.server).ochrana = false; uloz(p.server); p.tell(Text.yellow('Ochrana města je vypnutá.')) }
}
for (let k in PRIKAZY) global.bbPrikazy[k] = PRIKAZY[k]   // prázdný global.bbPrikazy zakládá startup_scripts/bombovo_mena.js
ServerEvents.commandRegistry(event => {
  const C = event.commands
  const hr = k => ctx => { let p = ctx.source.player; if (!p) return 0; global.bbPrikazy[k](p); return 1 }
  event.register(C.literal('zakazka').executes(hr('zakazka')).then(C.literal('predat').executes(hr('predat'))))
  let ar = C.literal('arena')
  ;['pridat', 'vzdat', 'fond', 'panos', 'rytir', 'sampion'].forEach(k => { ar = ar.then(C.literal(k).executes(hr(k))) })
  event.register(ar)
  event.register(C.literal('mesto').requires(s => s.hasPermission(2))
    .then(C.literal('ozivit').executes(hr('ozivit')))
    .then(C.literal('zkontroluj').executes(hr('zkontroluj')))
    .then(C.literal('postav').executes(hr('postav')).then(C.literal('presto').executes(hr('postavPresto'))))
    .then(C.literal('prestav').executes(hr('prestav')).then(C.literal('presto').executes(hr('prestavPresto'))))
    .then(C.literal('dalsi_zakazka').executes(hr('dalsi')))
    .then(C.literal('dalsi_pravidlo').executes(hr('pravidlo')))
    .then(C.literal('ochrana').then(C.literal('zapnout').executes(hr('chran'))).then(C.literal('vypnout').executes(hr('nechran')))))
})

ServerEvents.loaded(event => {
  D = null; nacti(event.server)
  if (D.mesto) { event.server.runCommandSilent('bossbar remove bombovo:arena'); event.server.scheduleInTicks(100, () => tabule(event.server)) }
})
