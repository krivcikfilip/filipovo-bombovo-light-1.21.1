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
  ["figurka_z_papousek", "figurka/z_papousek", "Papoušek"],
  ["figurka_z_kure", "figurka/z_kure", "Kuřátko"]]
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
  DRUHY.forEach(a => event.create('bombovo:aura_' + a[0]).displayName(a[1]).rarity('rare').unstackable()
    .tooltip(Text.gray(a[2])).tooltip(Text.darkGray('Nasadíš pravým klikem, sundáš v inventáři přes tlačítko doplňků.')))
})
// Jak se věc na postavě kreslí. Je to výchozí vlastnost předmětu, takže úprava čísel se projeví i na už koupených věcech.
// Čísla jsou vyzkoušená na opravdovém klientovi: x do strany, y výš/níž, z od těla; m velikost; otoc ve stupních.
const naTelo = (strana, x, y, z, m, otoc, blok) => ({
  type: 'transformation',
  transformations: [{ type: 'transform_to', model_part: 'body', side: strana }, { type: 'translation', x: x, y: y, z: z }, { type: 'scale', x: m, y: m, z: m }, { type: 'axis_rotation', angle: otoc, axis: { x: 0, y: 1, z: 0 } }],
  rendering_function: { type: 'block', id: 'bombovo:' + blok, properties: { facing: 'north' }, data: {} }
})
// [částice, jak často (s), rozptyl do stran, rozptyl do výšky]
const AURY = { srdce: ['heart', 0.9, 0.45, 0.5], noty: ['note', 0.7, 0.45, 0.5], vlocky: ['snowflake', 0.25, 0.45, 0.6], hvezdy: ['end_rod', 0.5, 0.45, 0.6] }
NativeEvents.onEvent('net.neoforged.neoforge.event.ModifyDefaultComponentsEvent', event => {
  const Rejstrik = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  // Kdyby se v modu Accessories něco změnilo, věc se jen nenakreslí na postavě; hra kvůli tomu nesmí spadnout.
  const nastav = (id, f) => { try { event.modify(Rejstrik.ITEM.get('bombovo:' + id), b => { try { b.set('accessories:custom_renderer', { rendering_functions: [f] }) } catch (e) { console.error('bombovo_doplnky: ' + id + ': ' + e) } }) } catch (e) { console.error('bombovo_doplnky: ' + id + ': ' + e) } }
  NOSITELNE().forEach(v => nastav('nos_' + v[0], v[0].startsWith('plys_') ? naTelo('BACK', 0, -0.55, -0.3, 1.3, 0, v[0]) : naTelo('TOP', -0.72, 0, 0, 0.8, 180, v[0])))
  for (let k in AURY) { let a = AURY[k]; nastav('aura_' + k, { type: 'particle', unique_id: 'bombovo:aura_' + k, particle_data: { type: 'minecraft:' + a[0] }, delay: a[1], x: a[2], y: a[3], z: a[2], speed: 0.01, count: 1, force: false }) }
})
