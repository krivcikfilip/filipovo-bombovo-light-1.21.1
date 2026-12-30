// Filipovo Bombovo 2 - plyšáci, figurky a nálezy. Vlastní modely, jen na ozdobu. Musí mít server i hráči.
// [id, model, název, popis, vzácnost]
const VECI = [["plys_drak","plys/drak","Dračí medvěd","Odměna za poraženého bosse","rare"],
  ["plys_wither","plys/wither","Medvěd temnoty","Odměna za poraženého bosse","rare"],
  ["plys_warden","plys/warden","Medvěd, co všechno slyší","Odměna za poraženého bosse","rare"],
  ["plys_naga","plys/naga","Hadí medvěd","Odměna za poraženého bosse","rare"],
  ["plys_lich","plys/lich","Medvěd čaroděj","Odměna za poraženého bosse","rare"],
  ["plys_minoshroom","plys/minoshroom","Houbový medvěd","Odměna za poraženého bosse","rare"],
  ["plys_hydra","plys/hydra","Trojhlavý medvěd","Odměna za poraženého bosse","rare"],
  ["plys_rytiri","plys/rytiri","Medvěd fantom","Odměna za poraženého bosse","rare"],
  ["plys_urghast","plys/urghast","Uplakaný medvěd","Odměna za poraženého bosse","rare"],
  ["plys_alfayeti","plys/alfayeti","Medvěd z ledovce","Odměna za poraženého bosse","rare"],
  ["plys_kralovna","plys/kralovna","Ledová medvědice","Odměna za poraženého bosse","rare"],
  ["plys_slider","plys/slider","Kamenný medvěd","Odměna za poraženého bosse","rare"],
  ["plys_valkyra","plys/valkyra","Medvědí valkýra","Odměna za poraženého bosse","rare"],
  ["plys_slunce","plys/slunce","Sluneční medvěd","Odměna za poraženého bosse","rare"],
  ["plys_boure","plys/boure","Bouřkový medvěd","Odměna za poraženého bosse","rare"],
  ["plys_strazce","plys/strazce","Hlubinný medvěd","Odměna za poraženého bosse","rare"],
  ["plys_jezdec","plys/jezdec","Dýňový medvěd","Odměna za poraženého bosse","rare"],
  ["plys_luxtructo","plys/luxtructo","Lávový medvěd","Odměna za poraženého bosse","rare"],
  ["plys_kat","plys/kat","Medvěd kat","Odměna za poraženého bosse","rare"],
  ["plys_forsaken","plys/forsaken","Netopýří medvěd","Odměna za poraženého bosse","rare"],
  ["plys_anu","plys/anu","Faraonův medvěd","Odměna za poraženého bosse","rare"],
  ["plys_cerv","plys/cerv","Medvěd z prázdnoty","Odměna za poraženého bosse","rare"],
  ["plys_golem","plys/golem","Medvěd golem","Odměna za poraženého bosse","rare"],
  ["plys_krab","plys/krab","Krabí medvěd","Odměna za poraženého bosse","rare"],
  ["plys_yeti","plys/yeti","Zimní medvěd","Odměna za poraženého bosse","rare"],
  ["plys_fenix","plys/fenix","Medvěd fénix","Odměna za poraženého bosse","rare"],
  ["plys_s_ruiny","plys/s_ruiny","Medvěd archeolog","Odměna za sadu nálezů","rare"],
  ["plys_s_nether","plys/s_nether","Pekelný medvěd","Odměna za sadu nálezů","rare"],
  ["plys_s_end","plys/s_end","Hvězdný mág","Odměna za sadu nálezů","rare"],
  ["plys_s_twilight","plys/s_twilight","Medvěd lesní duch","Odměna za sadu nálezů","rare"],
  ["plys_s_aether","plys/s_aether","Andělský medvěd","Odměna za sadu nálezů","rare"],
  ["plys_s_vesmir","plys/s_vesmir","Medvěd kosmonaut","Odměna za sadu nálezů","rare"],
  ["plys_zlaty","plys/zlaty","Zlatý medvěd","Za kompletní sbírku","epic"],
  ["plys_u_diamant","plys/u_diamant","Diamantový medvěd","Jediný kus na serveru","epic"],
  ["plys_u_duha","plys/u_duha","Duhový medvěd","Jediný kus na serveru","epic"],
  ["plys_u_kral","plys/u_kral","Medvědí král","Jediný kus na serveru","epic"],
  ["plys_u_duch","plys/u_duch","Medvěd duch","Jediný kus na serveru","epic"],
  ["plys_u_neon","plys/u_neon","Neonový medvěd","Jediný kus na serveru","epic"],
  ["plys_u_mramor","plys/u_mramor","Mramorový medvěd","Jediný kus na serveru","epic"],
  ["plys_u_rytir","plys/u_rytir","Černý rytíř","Jediný kus na serveru","epic"],
  ["plys_u_kostka","plys/u_kostka","Medvěd šašek","Jediný kus na serveru","epic"],
  ["plys_b_krupier","plys/b_krupier","Medvěd krupiér","Legendární kousek z bedny","epic"],
  ["plys_b_pirat","plys/b_pirat","Medvěd pirát","Legendární kousek z bedny","epic"],
  ["plys_b_punk","plys/b_punk","Medvěd pankáč","Legendární kousek z bedny","epic"],
  ["figurka_kostlivec","figurka/kostlivec","Kostlivec","Sbírka: Ruiny","uncommon"],
  ["figurka_duch","figurka/duch","Zámecký duch","Sbírka: Ruiny","uncommon"],
  ["figurka_mumie","figurka/mumie","Mumie","Sbírka: Ruiny","uncommon"],
  ["figurka_obr","figurka/obr","Kamenný obr","Sbírka: Ruiny","uncommon"],
  ["figurka_rytir","figurka/rytir","Zapomenutý rytíř","Sbírka: Ruiny","uncommon"],
  ["figurka_ohnivec","figurka/ohnivec","Ohnivec","Sbírka: Nether","uncommon"],
  ["figurka_snek","figurka/snek","Lávový šnek","Sbírka: Nether","uncommon"],
  ["figurka_pes","figurka/pes","Pekelný pes","Sbírka: Nether","uncommon"],
  ["figurka_netopyr","figurka/netopyr","Popelavý netopýr","Sbírka: Nether","uncommon"],
  ["figurka_demon","figurka/demon","Rohatý strážce","Sbírka: Nether","uncommon"],
  ["figurka_kocour","figurka/kocour","Stínový kocour","Sbírka: End","uncommon"],
  ["figurka_brouk","figurka/brouk","Krystalový brouk","Sbírka: End","uncommon"],
  ["figurka_dracek","figurka/dracek","Dráček prázdnoty","Sbírka: End","uncommon"],
  ["figurka_oko","figurka/oko","Bdělé oko","Sbírka: End","uncommon"],
  ["figurka_meduza","figurka/meduza","Hvězdná medúza","Sbírka: End","uncommon"],
  ["figurka_jelen","figurka/jelen","Bludný jelen","Sbírka: Twilight Forest","uncommon"],
  ["figurka_sova","figurka/sova","Noční sova","Sbírka: Twilight Forest","uncommon"],
  ["figurka_muchomur","figurka/muchomur","Pan Muchomůrka","Sbírka: Twilight Forest","uncommon"],
  ["figurka_skritek","figurka/skritek","Lesní skřítek","Sbírka: Twilight Forest","uncommon"],
  ["figurka_jezek","figurka/jezek","Ježek s jablkem","Sbírka: Twilight Forest","uncommon"],
  ["figurka_beranek","figurka/beranek","Nebeský beránek","Sbírka: Aether","uncommon"],
  ["figurka_velryba","figurka/velryba","Oblačná velryba","Sbírka: Aether","uncommon"],
  ["figurka_gryf","figurka/gryf","Zlatý gryf","Sbírka: Aether","uncommon"],
  ["figurka_zajic","figurka/zajic","Okřídlený zajíc","Sbírka: Aether","uncommon"],
  ["figurka_slunicko","figurka/slunicko","Ranní sluníčko","Sbírka: Aether","uncommon"],
  ["figurka_ufon","figurka/ufon","Zvědavý mimozemšťan","Sbírka: Vesmír","uncommon"],
  ["figurka_raketka","figurka/raketka","Raketka","Sbírka: Vesmír","uncommon"],
  ["figurka_robot","figurka/robot","Zapomenutý robot","Sbírka: Vesmír","uncommon"],
  ["figurka_kosmonaut","figurka/kosmonaut","Malý kosmonaut","Sbírka: Vesmír","uncommon"],
  ["figurka_cerv","figurka/cerv","Měsíční červ","Sbírka: Vesmír","uncommon"]]
global.bbVeci = VECI   // bombovo_doplnky.js z nich dělá věci na nošení
const NALEZY = [["ruiny","Prastarý nález","Ruiny"],
  ["nether","Žhavý nález","Nether"],
  ["end","Hvězdný nález","End"],
  ["twilight","Šerý nález","Twilight Forest"],
  ["aether","Nebeský nález","Aether"],
  ["vesmir","Kosmický nález","Vesmír"]]
StartupEvents.registry('block', event => {
  VECI.forEach(v => {
    let plys = v[0].startsWith('plys_')
    let b = event.create('bombovo:' + v[0], 'cardinal').displayName(v[2]).parentModel('bombovo:block/' + v[1])
      .hardness(0.3).resistance(1200).opaque(false).notSolid().suffocating(false).viewBlocking(false).redstoneConductor(false)
      .item(i => i.rarity(v[4]).maxStackSize(16).tooltip(Text.gray(v[3])))
    if (plys) b.box(3, 0, 3, 13, 13, 12); else b.box(4, 0, 4, 12, 12, 12)
    if (plys) b.soundType('wool'); else b.stoneSoundType()
  })
})
StartupEvents.registry('item', event => {
  NALEZY.forEach(n => event.create('bombovo:nalez_' + n[0]).displayName(n[1]).rarity('rare').maxStackSize(16)
    .tooltip(Text.gray('Zapečetěná krabička. Otevře ji sběratelka ve městě,')).tooltip(Text.gray('uvnitř je figurka, kterou ještě nemáš. Sada: ' + n[2])))
})
