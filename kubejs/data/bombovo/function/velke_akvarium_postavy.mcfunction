fill ~30 ~-1 ~-80 ~31 ~-1 ~-74 minecraft:water
fill ~39 ~-1 ~-80 ~40 ~-1 ~-74 minecraft:water
setblock ~32 ~3 ~-79 minecraft:kelp_plant
setblock ~38 ~3 ~-79 minecraft:kelp_plant
setblock ~38 ~3 ~-78 minecraft:fire_coral_block
setblock ~32 ~3 ~-77 minecraft:seagrass
setblock ~38 ~3 ~-77 minecraft:kelp_plant
setblock ~32 ~3 ~-76 minecraft:sea_pickle[pickles=1,waterlogged=true]
setblock ~38 ~3 ~-76 minecraft:tube_coral_block
setblock ~38 ~3 ~-75 minecraft:bubble_coral_block
setblock ~32 ~4 ~-80 minecraft:kelp_plant
setblock ~38 ~4 ~-80 minecraft:seagrass
setblock ~32 ~4 ~-79 minecraft:kelp[age=25]
setblock ~38 ~4 ~-79 minecraft:kelp[age=25]
setblock ~38 ~4 ~-78 minecraft:brain_coral[waterlogged=true]
setblock ~38 ~4 ~-77 minecraft:kelp_plant
setblock ~38 ~4 ~-76 minecraft:fire_coral[waterlogged=true]
setblock ~38 ~4 ~-75 minecraft:horn_coral[waterlogged=true]
setblock ~32 ~4 ~-74 minecraft:kelp_plant
setblock ~38 ~4 ~-74 minecraft:sea_pickle[pickles=3,waterlogged=true]
setblock ~32 ~5 ~-80 minecraft:kelp_plant
setblock ~38 ~5 ~-77 minecraft:kelp[age=25]
setblock ~32 ~5 ~-74 minecraft:kelp_plant
setblock ~32 ~6 ~-80 minecraft:kelp_plant
setblock ~32 ~6 ~-74 minecraft:kelp[age=25]
setblock ~31 ~7 ~-81 minecraft:seagrass
setblock ~39 ~7 ~-81 minecraft:horn_coral_block
setblock ~32 ~7 ~-80 minecraft:kelp_plant
setblock ~39 ~8 ~-81 minecraft:fire_coral[waterlogged=true]
setblock ~32 ~8 ~-80 minecraft:kelp[age=25]
summon minecraft:tropical_fish ~39 ~4.3 ~-77 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:65536}
summon minecraft:tropical_fish ~39 ~7.3 ~-75 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:262401}
summon minecraft:tropical_fish ~37 ~10.3 ~-73 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:68026880}
summon minecraft:salmon ~35 ~7.3 ~-74 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b}
summon minecraft:tropical_fish ~32 ~5.3 ~-73 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:67830784}
summon minecraft:cod ~31 ~7.3 ~-75 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b}
summon minecraft:tropical_fish ~31 ~10.3 ~-77 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:17104896}
summon minecraft:tropical_fish ~31 ~5.3 ~-79 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:590081}
summon minecraft:tropical_fish ~32 ~5.3 ~-81 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:655872}
summon minecraft:salmon ~35 ~7.3 ~-80 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b}
summon minecraft:tropical_fish ~37 ~10.3 ~-81 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b,Variant:67503104}
summon minecraft:cod ~39 ~5.3 ~-79 {Tags:["bb_vel_akvarium","bb_ryba"],PersistenceRequired:1b,FromBucket:1b,Invulnerable:1b,Silent:1b}
summon easy_npc:villager ~29 ~ ~-70 {Tags:["bb_npc","bb_rybar","bb_vel_akvarium","bb_menu_rybar"],EasyNPCVersion:3,Rotation:[0f,0f],VariantType:"SWAMP_FISHERMAN",VillagerData:{type:"minecraft:swamp",profession:"minecraft:fisherman",level:2},CustomName:'{"text":"Rybářka Hedvika","color":"gold"}',CustomNameVisible:1b,Invulnerable:1b,PersistenceRequired:1b,Silent:1b,attributes:[{id:"minecraft:generic.knockback_resistance",base:1.0d},{id:"minecraft:generic.movement_speed",base:0.0d}],ObjectiveData:{ObjectiveDataSet:[{Type:"LOOK_AT_PLAYER"},{Type:"LOOK_AT_RESET"}]},HandItems:[{id:"minecraft:fishing_rod",count:1},{}],HandDropChances:[0f,0f]}
summon text_display ~29 ~2.75 ~-70 {Tags:["bb_vel_akvarium","bb_popisek"],billboard:"center",alignment:"center",view_range:0.5f,background:1610612736,text:'{"text":"Rybářský závod","color":"gold","bold":true}',transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.9f,0.9f,0.9f]}}
summon text_display ~29 ~4.6 ~-69.9 {Tags:["bb_vel_akvarium","bb_popisek","bb_tab_ryby"],billboard:"center",alignment:"center",view_range:1.2f,background:1610612736,text:'{"text":" ","color":"white","bold":true}',transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[1.1f,1.1f,1.1f]}}
summon text_display ~35 ~7.6 ~-70 {Tags:["bb_vel_akvarium","bb_popisek"],billboard:"center",alignment:"center",view_range:1.2f,background:1610612736,text:'{"text":"AKVÁRIUM","color":"aqua","bold":true}',transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[1.8f,1.8f,1.8f]}}
