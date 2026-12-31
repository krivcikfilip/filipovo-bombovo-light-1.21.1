// Okna města (obchody, kasino...): bez tohohle by hra po kliknutí nejdřív ukázala tlačítko "v ruce", než odpoví server.
// Položky oken mají značku bb_okno. Klik na ně se na straně hráče jen pošle serveru a nic se nebere na kurzor.
const jeZOkna = s => { try { return !s.isEmpty() && String(s.get('minecraft:custom_data')).indexOf('bb_okno') >= 0 } catch (e) { return false } }
NativeEvents.onEvent('net.neoforged.neoforge.event.ItemStackedOnOtherEvent', event => {
  if (jeZOkna(event.getStackedOnItem()) || jeZOkna(event.getCarriedItem())) event.setCanceled(true)
})

// Šicí stroj a látky z Plushie Buddies na nic nejsou: plyšáci se prodávají jen v Plyšárně. V prohlížeči receptů proto nestraší.
RecipeViewerEvents.removeEntries('item', event => { ['workbench', 'thread', 'stuffing', 'fabric', 'sewing_needle'].forEach(x => event.remove('plushie_buddies:' + x)) })
// Modely kasina a pouti jsou jen kulisy, v prohlížeči receptů taky nejsou.
RecipeViewerEvents.removeEntries('item', event => { (global.bbKasModely || []).forEach(x => event.remove('bombovo:' + x)) })

// ---------- JETPACKY ----------
// Žádný jetpack nevyletí výš než JET_VYSKA bloků nad zem (nebo vodu) pod hráčem. Create Jetpack má stejný limit i ve vlastním nastavení
// (config/create_jetpack-common.toml), Mekanism a Create Stuff & Additions žádný nemají, proto to hlídá tenhle skript.
const JET_VYSKA = 8
const JetVec = Java.loadClass('net.minecraft.world.phys.Vec3')
const maMekanism = Platform.isLoaded('mekanism')
let JetMek = null, jetVzduch = 0, jetChyba = false
const maJetpack = p => {
  if (String(p.getItemBySlot('chest').id).indexOf('jetpack') >= 0) return true
  if (!maMekanism) return false
  if (!JetMek) JetMek = Java.loadClass('mekanism.common.item.interfaces.IJetpackItem')
  return !JetMek.getActiveJetpack(p).isEmpty()   // i oblek MekaSuit s jetpackem a jetpack v doplňcích
}
const jetZem = p => { let l = p.level, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z); for (let i = 0; i <= JET_VYSKA + 1; i++) if (!l.getBlockState(new BlockPos(x, y - i, z)).isAir()) return i; return JET_VYSKA + 2 }
const jetStrop = () => {
  if (jetChyba) return
  try {
    let p = Client.player; if (!p || jetVzduch < 10) return   // deset tiků: obyčejný skok to neomezí
    let v = p.getDeltaMovement(); if (v.y() <= -0.35) return
    if (p.isFallFlying() || p.abilities.flying || !maJetpack(p)) return
    let vys = jetZem(p); if (vys <= JET_VYSKA) return
    p.setDeltaMovement(new JetVec(v.x(), Math.min(v.y(), vys > JET_VYSKA + 1 ? -0.35 : 0), v.z()))
  } catch (e) { jetChyba = true; console.error('bombovo: strop jetpacku: ' + e) }
}
NativeEvents.onEvent('lowest', 'net.neoforged.neoforge.client.event.ClientTickEvent$Pre', event => {
  let p = Client.player
  jetVzduch = !p || p.onGround() || p.isInWater() || p.onClimbable() || p.isPassenger() ? 0 : jetVzduch + 1
  jetStrop()
})
NativeEvents.onEvent('lowest', 'net.neoforged.neoforge.event.tick.PlayerTickEvent$Post', event => { if (event.getEntity() === Client.player) jetStrop() })
