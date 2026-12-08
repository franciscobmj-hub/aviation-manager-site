/* Panel trainer. Hit areas are normalized to the complete original Pilot’s Guide figures. */
(() => {
  "use strict";
  const screens={
    "4-67": {owner:"SDU",module:"CPDLC",controls:[
      ["Logon / Details", 0.2267, 0.15, 0.3975, 0.275, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.354, 0.0375, 0.4099, 0.1313, "fig:4-105"],
      ["Flight ID", 0.6118, 0.3438, 0.7795, 0.4625, "do:edit|flight", "flight"],
      ["Facility", 0.7919, 0.3438, 0.9503, 0.4625, "do:facilityEdit", "facility"],
      ["Filed DEP Airport", 0.6118, 0.4813, 0.7795, 0.6, "do:edit|dep", "dep"],
      ["Destination", 0.7919, 0.4813, 0.9503, 0.6, "do:edit|dest", "dest"],
      ["Send Logon", 0.6118, 0.625, 0.9503, 0.7375, "do:logon"],
      ["Back", 0.6056, 0.0375, 0.6832, 0.125, "do:back"],
      ["Messages", 0.0248, 0.3063, 0.4037, 0.9563, "do:cpList"],
    ]},
    "4-69": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0741, 0.027, 0.2275, 0.1396, "do:back"],
      ["Flight ID", 0.0794, 0.3378, 0.4815, 0.464, "do:edit|flight", "flight"],
      ["Facility", 0.5185, 0.3378, 0.9048, 0.464, "do:facilityEdit", "facility"],
      ["Filed DEP Airport", 0.0794, 0.4775, 0.4815, 0.5946, "do:edit|dep", "dep"],
      ["Destination", 0.5185, 0.4775, 0.9048, 0.5946, "do:edit|dest", "dest"],
      ["Send Logon", 0.0899, 0.6261, 0.9101, 0.7342, "do:logon"],
    ]},
    "4-70": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0688, 0.027, 0.2222, 0.1396, "do:back"],
      ["Flight ID", 0.0847, 0.3333, 0.5026, 0.4595, "do:edit|flight", "flight"],
      ["Facility", 0.5185, 0.3333, 0.8783, 0.4595, "do:facilityEdit", "facility"],
      ["Filed DEP Airport", 0.0847, 0.473, 0.3545, 0.5901, "do:edit|dep", "dep"],
      ["Destination", 0.3704, 0.473, 0.6296, 0.5901, "do:edit|dest", "dest"],
      ["Filed DEP Time", 0.6455, 0.473, 0.9101, 0.5901, "do:editTime", "depTime"],
      ["Send Logon", 0.0952, 0.6261, 0.9101, 0.7342, "do:logon"],
    ]},
    "4-75": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0667, 0.027, 0.2154, 0.1396, "do:back"],
      ["Flight ID", 0.0821, 0.3333, 0.4872, 0.4595, "do:edit|flight", "flight"],
      ["Facility", 0.5026, 0.3333, 0.8513, 0.4595, "do:facilityEdit", "facility"],
      ["Filed DEP Airport", 0.0821, 0.473, 0.3436, 0.5901, "do:edit|dep", "dep"],
      ["Destination", 0.359, 0.473, 0.6103, 0.5901, "do:edit|dest", "dest"],
      ["Filed DEP Time", 0.6256, 0.473, 0.8821, 0.5901, "do:editTime", "depTime"],
      ["Send Logon", 0.0923, 0.6261, 0.8821, 0.7342, "do:logon"],
    ]},
    "4-71": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0606, 0.0405, 0.2222, 0.1441, "do:back"],
      ["Find", 0.0758, 0.1577, 0.2222, 0.2928, "fig:4-72"],
      ["1", 0.0636, 0.3108, 0.1384, 0.4099, "do:type|facility|1"],
      ["2", 0.1515, 0.3108, 0.2263, 0.4099, "do:type|facility|2"],
      ["3", 0.2394, 0.3108, 0.3141, 0.4099, "do:type|facility|3"],
      ["4", 0.3273, 0.3108, 0.402, 0.4099, "do:type|facility|4"],
      ["5", 0.4152, 0.3108, 0.4899, 0.4099, "do:type|facility|5"],
      ["6", 0.503, 0.3108, 0.5778, 0.4099, "do:type|facility|6"],
      ["7", 0.5909, 0.3108, 0.6657, 0.4099, "do:type|facility|7"],
      ["8", 0.6788, 0.3108, 0.7535, 0.4099, "do:type|facility|8"],
      ["9", 0.7667, 0.3108, 0.8414, 0.4099, "do:type|facility|9"],
      ["0", 0.8545, 0.3108, 0.9293, 0.4099, "do:type|facility|0"],
      ["Q", 0.0636, 0.4414, 0.1384, 0.5405, "do:type|facility|Q"],
      ["W", 0.1515, 0.4414, 0.2263, 0.5405, "do:type|facility|W"],
      ["E", 0.2394, 0.4414, 0.3141, 0.5405, "do:type|facility|E"],
      ["R", 0.3273, 0.4414, 0.402, 0.5405, "do:type|facility|R"],
      ["T", 0.4152, 0.4414, 0.4899, 0.5405, "do:type|facility|T"],
      ["Y", 0.503, 0.4414, 0.5778, 0.5405, "do:type|facility|Y"],
      ["U", 0.5909, 0.4414, 0.6657, 0.5405, "do:type|facility|U"],
      ["I", 0.6788, 0.4414, 0.7535, 0.5405, "do:type|facility|I"],
      ["O", 0.7667, 0.4414, 0.8414, 0.5405, "do:type|facility|O"],
      ["P", 0.8545, 0.4414, 0.9293, 0.5405, "do:type|facility|P"],
      ["A", 0.1091, 0.5766, 0.1838, 0.6757, "do:type|facility|A"],
      ["S", 0.197, 0.5766, 0.2717, 0.6757, "do:type|facility|S"],
      ["D", 0.2848, 0.5766, 0.3596, 0.6757, "do:type|facility|D"],
      ["F", 0.3727, 0.5766, 0.4475, 0.6757, "do:type|facility|F"],
      ["G", 0.4606, 0.5766, 0.5354, 0.6757, "do:type|facility|G"],
      ["H", 0.5485, 0.5766, 0.6232, 0.6757, "do:type|facility|H"],
      ["J", 0.6364, 0.5766, 0.7111, 0.6757, "do:type|facility|J"],
      ["K", 0.7242, 0.5766, 0.799, 0.6757, "do:type|facility|K"],
      ["L", 0.8121, 0.5766, 0.8869, 0.6757, "do:type|facility|L"],
      ["Z", 0.1949, 0.7072, 0.2697, 0.8063, "do:type|facility|Z"],
      ["X", 0.2828, 0.7072, 0.3576, 0.8063, "do:type|facility|X"],
      ["C", 0.3707, 0.7072, 0.4455, 0.8063, "do:type|facility|C"],
      ["V", 0.4586, 0.7072, 0.5333, 0.8063, "do:type|facility|V"],
      ["B", 0.5465, 0.7072, 0.6212, 0.8063, "do:type|facility|B"],
      ["N", 0.6343, 0.7072, 0.7091, 0.8063, "do:type|facility|N"],
      ["M", 0.7222, 0.7072, 0.797, 0.8063, "do:type|facility|M"],
      ["Delete", 0.697, 0.1622, 0.9343, 0.2838, "do:type|facility|del"],
      ["Enter", 0.6869, 0.8378, 0.9343, 0.9505, "do:type|facility|enter"],
      ["Text entry", 0.2273, 0.1532, 0.6768, 0.2883, "do:type|facility|edit", "draft|facility"],
    ]},
    "4-72": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0833, 0.036, 0.2604, 0.1441, "do:back"],
      ["KUSA · FAA DATA COMM · FANS", 0.3385, 0.2568, 0.6302, 0.3964, "do:pickFacility|KUSA"],
      ["BIRD · REYKJAVIK · FANS", 0.3385, 0.4099, 0.6302, 0.5541, "do:pickFacility|BIRD"],
      ["Search facility", 0.1042, 0.4505, 0.3021, 0.5946, "do:facilityEdit"],
    ]},
    "4-73": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0711, 0.1171, 0.2234, 0.2252, "do:back"],
      ["0", 0.2437, 0.8153, 0.3655, 0.9234, "do:type|time|0"],
      ["1", 0.0863, 0.4099, 0.2081, 0.518, "do:type|time|1"],
      ["2", 0.2437, 0.4099, 0.3655, 0.518, "do:type|time|2"],
      ["3", 0.401, 0.4099, 0.5228, 0.518, "do:type|time|3"],
      ["4", 0.0863, 0.545, 0.2081, 0.6532, "do:type|time|4"],
      ["5", 0.2437, 0.545, 0.3655, 0.6532, "do:type|time|5"],
      ["6", 0.401, 0.545, 0.5228, 0.6532, "do:type|time|6"],
      ["7", 0.0863, 0.6802, 0.2081, 0.7883, "do:type|time|7"],
      ["8", 0.2437, 0.6802, 0.3655, 0.7883, "do:type|time|8"],
      ["9", 0.401, 0.6802, 0.5228, 0.7883, "do:type|time|9"],
      ["Delete", 0.5685, 0.2613, 0.9137, 0.3784, "do:type|time|del"],
      ["Enter", 0.5736, 0.7973, 0.9086, 0.9099, "do:type|time|enter"],
      ["Numeric entry", 0.0914, 0.2613, 0.5533, 0.3784, "do:type|time|edit", "draft|time"],
    ]},
    "4-74": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0821, 0.0405, 0.2513, 0.1486, "do:back"],
      ["Cancel", 0.1128, 0.3874, 0.3846, 0.4955, "do:timeCancel"],
      ["OK", 0.641, 0.3874, 0.8974, 0.4955, "do:timeConfirm"],
    ]},
    "4-76": {owner:"SDU",module:"CPDLC",controls:[
      ["Cancel", 0.1179, 0.6216, 0.9077, 0.7342, "do:disconnect"],
      ["Back", 0.0974, 0.0315, 0.2718, 0.1396, "do:back"],
    ]},
    "4-77": {owner:"SDU",module:"CPDLC",controls:[
      ["Logoff", 0.1179, 0.6261, 0.9026, 0.7342, "do:disconnect"],
      ["Back", 0.1026, 0.0315, 0.2718, 0.1441, "do:back"],
    ]},
    "4-68": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0556, 0.3423, 0.9242, 0.5721, "do:thread|0", "thread|0"],
      ["Message 2", 0.0556, 0.5856, 0.9242, 0.8063, "do:thread|1", "thread|1"],
      ["Create Message", 0.0657, 0.8694, 0.9192, 0.964, "do:create"],
      ["Details / Logon", 0.5051, 0.1441, 0.9293, 0.2613, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.798, 0.018, 0.9293, 0.1216, "fig:4-105"],
    ]},
    "4-81": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0625, 0.3153, 0.9271, 0.5991, "do:thread|0", "thread|0"],
      ["Create Message", 0.0625, 0.8514, 0.9375, 0.964, "do:create"],
      ["Details / Logon", 0.5208, 0.1441, 0.9375, 0.2703, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.8073, 0.027, 0.9375, 0.1171, "fig:4-105"],
    ]},
    "4-89": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0729, 0.3378, 0.9271, 0.509, "do:thread|0", "thread|0"],
      ["Message 2", 0.0729, 0.5225, 0.9271, 0.7297, "do:thread|1", "thread|1"],
      ["Create Message", 0.0573, 0.8649, 0.9271, 0.964, "do:create"],
      ["Details / Logon", 0.5208, 0.1486, 0.9323, 0.2613, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.7969, 0.027, 0.9271, 0.1216, "fig:4-105"],
    ]},
    "4-93": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0653, 0.3694, 0.9095, 0.5856, "do:thread|0", "thread|0"],
      ["Message 2", 0.0653, 0.6081, 0.9095, 0.8198, "do:thread|1", "thread|1"],
      ["Create Message", 0.0653, 0.8649, 0.9095, 0.9595, "do:create"],
      ["Details / Logon", 0.4975, 0.1622, 0.9095, 0.2703, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.7889, 0.0315, 0.9146, 0.1261, "fig:4-105"],
    ]},
    "4-99": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0677, 0.3333, 0.9323, 0.5135, "do:thread|0", "thread|0"],
      ["Create Message", 0.0625, 0.8604, 0.9427, 0.964, "do:create"],
      ["Details / Logon", 0.5312, 0.1486, 0.9375, 0.2658, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.8073, 0.027, 0.9375, 0.1216, "fig:4-105"],
    ]},
    "4-102": {owner:"SDU",module:"CPDLC",controls:[
      ["Message 1", 0.0625, 0.3468, 0.9271, 0.5631, "do:thread|0", "thread|0"],
      ["Message 2", 0.0625, 0.5811, 0.9271, 0.8063, "do:thread|1", "thread|1"],
      ["Create Message", 0.0625, 0.8559, 0.9375, 0.9595, "do:create"],
      ["Details / Logon", 0.5104, 0.1486, 0.9427, 0.2703, "do:cpDetails", "connectButton"],
      ["ATC Datalink Menu", 0.8073, 0.0225, 0.9323, 0.1306, "fig:4-105"],
    ]},
    "4-82": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0691, 0.0315, 0.25, 0.1396, "do:back"],
      ["Vertical", 0.0957, 0.3063, 0.4734, 0.4189, "do:vertical"],
      ["Free Text", 0.0957, 0.5856, 0.4787, 0.6982, "do:cpText"],
    ]},
    "4-83": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0979, 0.0225, 0.2474, 0.1351, "do:back"],
      ["Altitude", 0.1031, 0.4009, 0.3608, 0.5225, "do:editAlt", "alt"],
      ["Cruise Climb", 0.1031, 0.545, 0.3557, 0.6667, "do:reqType|Cruise climb"],
      ["Climb To", 0.3814, 0.545, 0.634, 0.6667, "do:reqType|Climb to"],
      ["Descend To", 0.6598, 0.545, 0.9124, 0.6667, "do:reqType|Descend to"],
      ["Reason · Due To", 0.6598, 0.6847, 0.9072, 0.8018, "do:reason", "reason"],
      ["Clear All", 0.1031, 0.8243, 0.3608, 0.9324, "do:clearReq"],
      ["Send", 0.6598, 0.8243, 0.9072, 0.9324, "do:sendReq"],
    ]},
    "4-86": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0979, 0.027, 0.2474, 0.1396, "do:back"],
      ["Altitude", 0.1031, 0.4054, 0.3608, 0.527, "do:editAlt", "alt"],
      ["Cruise Climb", 0.1031, 0.5495, 0.3557, 0.6712, "do:reqType|Cruise climb"],
      ["Climb To", 0.3814, 0.5495, 0.634, 0.6712, "do:reqType|Climb to"],
      ["Descend To", 0.6598, 0.5495, 0.9124, 0.6712, "do:reqType|Descend to"],
      ["Reason · Due To", 0.6598, 0.6892, 0.9072, 0.8063, "do:reason", "reason"],
      ["Clear All", 0.1031, 0.8288, 0.3608, 0.9369, "do:clearReq"],
      ["Send", 0.6598, 0.8288, 0.9072, 0.9369, "do:sendReq"],
    ]},
    "4-88": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0947, 0.027, 0.2474, 0.1396, "do:back"],
      ["Altitude", 0.1, 0.4054, 0.3632, 0.527, "do:editAlt", "alt"],
      ["Cruise Climb", 0.1, 0.5495, 0.3579, 0.6712, "do:reqType|Cruise climb"],
      ["Climb To", 0.3842, 0.5495, 0.6421, 0.6712, "do:reqType|Climb to"],
      ["Descend To", 0.6684, 0.5495, 0.9263, 0.6712, "do:reqType|Descend to"],
      ["Reason · Due To", 0.6684, 0.6892, 0.9211, 0.8063, "do:reason", "reason"],
      ["Clear All", 0.1, 0.8288, 0.3632, 0.9369, "do:clearReq"],
      ["Send", 0.6684, 0.8288, 0.9211, 0.9369, "do:sendReq"],
    ]},
    "4-87": {owner:"SDU",module:"CPDLC",controls:[
      ["None", 0.6546, 0.1216, 0.9072, 0.2342, "do:why|None"],
      ["Weather", 0.6546, 0.2568, 0.9072, 0.3694, "do:why|Weather"],
      ["Aircraft Performance", 0.6546, 0.3919, 0.9072, 0.5045, "do:why|Aircraft Performance"],
      ["Pilot’s Discretion", 0.6546, 0.536, 0.9072, 0.6486, "do:why|Pilot’s Discretion"],
    ]},
    "4-84": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0761, 0.1216, 0.2437, 0.2342, "do:back"],
      ["0", 0.2437, 0.7973, 0.3655, 0.9054, "do:type|alt|0"],
      ["1", 0.0863, 0.4054, 0.2081, 0.5135, "do:type|alt|1"],
      ["2", 0.2437, 0.4054, 0.3655, 0.5135, "do:type|alt|2"],
      ["3", 0.401, 0.4054, 0.5228, 0.5135, "do:type|alt|3"],
      ["4", 0.0863, 0.536, 0.2081, 0.6441, "do:type|alt|4"],
      ["5", 0.2437, 0.536, 0.3655, 0.6441, "do:type|alt|5"],
      ["6", 0.401, 0.536, 0.5228, 0.6441, "do:type|alt|6"],
      ["7", 0.0863, 0.6667, 0.2081, 0.7748, "do:type|alt|7"],
      ["8", 0.2437, 0.6667, 0.3655, 0.7748, "do:type|alt|8"],
      ["9", 0.401, 0.6667, 0.5228, 0.7748, "do:type|alt|9"],
      ["Delete", 0.5838, 0.2613, 0.9137, 0.3829, "do:type|alt|del"],
      ["Enter", 0.5838, 0.7928, 0.9137, 0.9054, "do:type|alt|enter"],
      ["Numeric entry", 0.0863, 0.2613, 0.5381, 0.3874, "do:type|alt|edit", "draft|alt"],
      ["Flight Level", 0.5838, 0.4369, 0.9086, 0.545, "do:altMode|Flight Level", "altMode|Flight Level"],
      ["MSL", 0.5838, 0.5631, 0.9086, 0.6712, "do:altMode|MSL", "altMode|MSL"],
    ]},
    "4-85": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0808, 0.1216, 0.2525, 0.2342, "do:back"],
      ["0", 0.2475, 0.7973, 0.3687, 0.9054, "do:type|alt|0"],
      ["1", 0.0909, 0.4054, 0.2121, 0.5135, "do:type|alt|1"],
      ["2", 0.2475, 0.4054, 0.3687, 0.5135, "do:type|alt|2"],
      ["3", 0.404, 0.4054, 0.5253, 0.5135, "do:type|alt|3"],
      ["4", 0.0909, 0.536, 0.2121, 0.6441, "do:type|alt|4"],
      ["5", 0.2475, 0.536, 0.3687, 0.6441, "do:type|alt|5"],
      ["6", 0.404, 0.536, 0.5253, 0.6441, "do:type|alt|6"],
      ["7", 0.0909, 0.6667, 0.2121, 0.7748, "do:type|alt|7"],
      ["8", 0.2475, 0.6667, 0.3687, 0.7748, "do:type|alt|8"],
      ["9", 0.404, 0.6667, 0.5253, 0.7748, "do:type|alt|9"],
      ["Delete", 0.5859, 0.2613, 0.9141, 0.3829, "do:type|alt|del"],
      ["Enter", 0.5859, 0.7928, 0.9141, 0.9054, "do:type|alt|enter"],
      ["Numeric entry", 0.0909, 0.2613, 0.5404, 0.3874, "do:type|alt|edit", "draft|alt"],
      ["Flight Level", 0.5859, 0.4369, 0.9091, 0.545, "do:altMode|Flight Level", "altMode|Flight Level"],
      ["MSL", 0.5859, 0.5631, 0.9091, 0.6712, "do:altMode|MSL", "altMode|MSL"],
      ["QFE", 0.5859, 0.6847, 0.9091, 0.7928, "do:altMode|QFE", "altMode|QFE"],
    ]},
    "4-90": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0825, 0.0315, 0.2423, 0.1351, "do:back"],
      ["Free Text", 0.1031, 0.6847, 0.6959, 0.8018, "do:editCpText", "cpText"],
      ["Clear All", 0.0979, 0.8288, 0.3505, 0.9369, "do:clearCpText"],
      ["Send", 0.6649, 0.8288, 0.9072, 0.9369, "do:sendCpText"],
    ]},
    "4-92": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0625, 0.036, 0.224, 0.1396, "do:back"],
      ["Free Text", 0.0833, 0.6892, 0.6823, 0.8063, "do:editCpText", "cpText"],
      ["Clear All", 0.0781, 0.8333, 0.3333, 0.9414, "do:clearCpText"],
      ["Send", 0.651, 0.8333, 0.8958, 0.9414, "do:sendCpText"],
    ]},
    "4-91": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0714, 0.0405, 0.2449, 0.1396, "do:back"],
      ["1", 0.0607, 0.3108, 0.1332, 0.4099, "do:type|text|1"],
      ["2", 0.1495, 0.3108, 0.2219, 0.4099, "do:type|text|2"],
      ["3", 0.2383, 0.3108, 0.3107, 0.4099, "do:type|text|3"],
      ["4", 0.327, 0.3108, 0.3995, 0.4099, "do:type|text|4"],
      ["5", 0.4158, 0.3108, 0.4883, 0.4099, "do:type|text|5"],
      ["6", 0.5046, 0.3108, 0.577, 0.4099, "do:type|text|6"],
      ["7", 0.5934, 0.3108, 0.6658, 0.4099, "do:type|text|7"],
      ["8", 0.6821, 0.3108, 0.7546, 0.4099, "do:type|text|8"],
      ["9", 0.7709, 0.3108, 0.8434, 0.4099, "do:type|text|9"],
      ["0", 0.8597, 0.3108, 0.9321, 0.4099, "do:type|text|0"],
      ["Q", 0.0607, 0.4414, 0.1332, 0.5405, "do:type|text|Q"],
      ["W", 0.1495, 0.4414, 0.2219, 0.5405, "do:type|text|W"],
      ["E", 0.2383, 0.4414, 0.3107, 0.5405, "do:type|text|E"],
      ["R", 0.327, 0.4414, 0.3995, 0.5405, "do:type|text|R"],
      ["T", 0.4158, 0.4414, 0.4883, 0.5405, "do:type|text|T"],
      ["Y", 0.5046, 0.4414, 0.577, 0.5405, "do:type|text|Y"],
      ["U", 0.5934, 0.4414, 0.6658, 0.5405, "do:type|text|U"],
      ["I", 0.6821, 0.4414, 0.7546, 0.5405, "do:type|text|I"],
      ["O", 0.7709, 0.4414, 0.8434, 0.5405, "do:type|text|O"],
      ["P", 0.8597, 0.4414, 0.9321, 0.5405, "do:type|text|P"],
      ["A", 0.1066, 0.5766, 0.1791, 0.6757, "do:type|text|A"],
      ["S", 0.1954, 0.5766, 0.2679, 0.6757, "do:type|text|S"],
      ["D", 0.2842, 0.5766, 0.3566, 0.6757, "do:type|text|D"],
      ["F", 0.373, 0.5766, 0.4454, 0.6757, "do:type|text|F"],
      ["G", 0.4617, 0.5766, 0.5342, 0.6757, "do:type|text|G"],
      ["H", 0.5505, 0.5766, 0.623, 0.6757, "do:type|text|H"],
      ["J", 0.6393, 0.5766, 0.7117, 0.6757, "do:type|text|J"],
      ["K", 0.7281, 0.5766, 0.8005, 0.6757, "do:type|text|K"],
      ["L", 0.8168, 0.5766, 0.8893, 0.6757, "do:type|text|L"],
      ["Z", 0.1934, 0.7072, 0.2658, 0.8063, "do:type|text|Z"],
      ["X", 0.2821, 0.7072, 0.3546, 0.8063, "do:type|text|X"],
      ["C", 0.3709, 0.7072, 0.4434, 0.8063, "do:type|text|C"],
      ["V", 0.4597, 0.7072, 0.5321, 0.8063, "do:type|text|V"],
      ["B", 0.5485, 0.7072, 0.6209, 0.8063, "do:type|text|B"],
      ["N", 0.6372, 0.7072, 0.7097, 0.8063, "do:type|text|N"],
      ["M", 0.726, 0.7072, 0.7985, 0.8063, "do:type|text|M"],
      ["Space", 0.2398, 0.8378, 0.5, 0.9369, "do:type|text|space"],
      ["Delete", 0.699, 0.1622, 0.9337, 0.2838, "do:type|text|del"],
      ["Enter", 0.699, 0.8378, 0.9337, 0.9414, "do:type|text|enter"],
      ["Text entry", 0.0561, 0.1622, 0.4745, 0.2838, "do:type|text|edit", "draft|text"],
    ]},
    "4-79": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0769, 0.0315, 0.2513, 0.1306, "do:back"],
      ["Send Standby", 0.641, 0.464, 0.9026, 0.5811, "do:reply|STANDBY"],
      ["Response", 0.1231, 0.7613, 0.6308, 0.9099, "do:pickResponse", "reply"],
      ["Send", 0.641, 0.7613, 0.9026, 0.9099, "do:reply|send"],
    ]},
    "4-100": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0833, 0.027, 0.2708, 0.1306, "do:back"],
      ["Response", 0.1094, 0.7613, 0.6406, 0.9054, "do:pickResponse", "reply"],
      ["Send", 0.651, 0.7613, 0.9219, 0.9054, "do:reply|send"],
    ]},
    "4-80": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0872, 0.036, 0.2667, 0.1441, "do:back"],
    ]},
    "4-105": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.299, 0.027, 0.4691, 0.1306, "do:back"],
      ["Delete Closed Messages", 0.3196, 0.1577, 0.9021, 0.2838, "fig:4-106"],
      ["Armed Action Status", 0.3196, 0.3018, 0.9021, 0.4234, "fig:4-97"],
      ["Diagnostics", 0.3196, 0.5811, 0.9021, 0.7117, "app:Datalink Status"],
    ]},
    "4-106": {owner:"SDU",module:"CPDLC",controls:[
      ["Cancel", 0.1256, 0.6036, 0.397, 0.7387, "do:back"],
      ["OK", 0.6181, 0.6036, 0.8744, 0.7387, "do:deleteClosed"],
    ]},
    "4-104": {owner:"SDU",module:"CPDLC",controls:[
      ["CPDLC · Messages", 0.028, 0.4804, 0.1677, 0.9216, "do:inbox"],
    ]},
    "4-94": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0905, 0.045, 0.2412, 0.1351, "do:back"],
      ["Arm Report", 0.1307, 0.2748, 0.4322, 0.3829, "fig:4-95"],
      ["Create Message", 0.4573, 0.2748, 0.6482, 0.4054, "do:create"],
    ]},
    "4-103": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0657, 0.045, 0.2172, 0.1351, "do:back"],
      ["Arm Report", 0.1111, 0.2793, 0.4293, 0.3874, "fig:4-95"],
      ["Create Message", 0.4495, 0.2748, 0.6465, 0.4054, "do:create"],
    ]},
    "4-96": {owner:"SDU",module:"CPDLC",controls:[
      ["Back", 0.0938, 0.0315, 0.25, 0.1216, "do:back"],
      ["Arm Report", 0.125, 0.2793, 0.4167, 0.4099, "fig:4-95"],
      ["Create Message", 0.4688, 0.2748, 0.6979, 0.4234, "do:create"],
    ]},
    "4-95": {owner:"SDU",module:"CPDLC",controls:[
      ["Cancel", 0.1256, 0.6036, 0.392, 0.7162, "do:back"],
      ["OK", 0.6231, 0.6036, 0.8744, 0.7162, "do:arm"],
    ]},
    "4-97": {owner:"SDU",module:"CPDLC",controls:[
      ["Armed Action Status", 0.1522, 0.2973, 0.4752, 0.427, "fig:4-97"],
      ["EXEC Now", 0.8354, 0.1892, 0.9472, 0.3243, "do:executeArmed"],
      ["Remove", 0.8354, 0.3297, 0.9503, 0.4703, "fig:4-98"],
      ["Back", 0.5497, 0.0324, 0.6366, 0.1351, "do:back"],
    ]},
    "4-98": {owner:"SDU",module:"CPDLC",controls:[
      ["Cancel", 0.08, 0.6842, 0.36, 0.8947, "do:back"],
      ["OK", 0.6333, 0.6842, 0.9167, 0.8947, "do:removeArmed"],
    ]},
    "8-58": {owner:"SDU",module:"ACARS",controls:[
      ["ACARS Menu", 0.8187, 0.027, 0.9378, 0.1351, "fig:8-59"],
      ["Create New", 0.057, 0.8604, 0.9378, 0.9685, "fig:8-64"],
      ["Messages", 0.0518, 0.2973, 0.9326, 0.8333, "do:acInbox", "acInbox"],
    ]},
    "8-66": {owner:"SDU",module:"ACARS",controls:[
      ["ACARS Menu", 0.8229, 0.0405, 0.9531, 0.1351, "fig:8-59"],
      ["Create New", 0.0677, 0.8604, 0.9427, 0.9685, "fig:8-64"],
      ["ACARS Message 1", 0.0677, 0.3288, 0.9375, 0.6216, "do:acRead|0", "acRow|0"],
    ]},
    "8-69": {owner:"SDU",module:"ACARS",controls:[
      ["ACARS Menu", 0.8063, 0.036, 0.9319, 0.1351, "fig:8-59"],
      ["Create New", 0.0576, 0.8559, 0.9215, 0.964, "fig:8-64"],
      ["ACARS Message 1", 0.0576, 0.3243, 0.9162, 0.5991, "do:acRead|0", "acRow|0"],
      ["ACARS Message 2", 0.0576, 0.6036, 0.9162, 0.8198, "do:acRead|1", "acRow|1"],
    ]},
    "8-74": {owner:"SDU",module:"ACARS",controls:[
      ["ACARS Menu", 0.8021, 0.0405, 0.9375, 0.1351, "fig:8-59"],
      ["Create New", 0.0625, 0.8694, 0.9375, 0.973, "fig:8-64"],
      ["ACARS Message 1", 0.0625, 0.3198, 0.9323, 0.5766, "do:acRead|0", "acRow|0"],
      ["ACARS Message 2", 0.0625, 0.5901, 0.9271, 0.8243, "do:acRead|1", "acRow|1"],
    ]},
    "8-79": {owner:"SDU",module:"ACARS",controls:[
      ["ACARS Menu", 0.8021, 0.0315, 0.9271, 0.1351, "fig:8-59"],
      ["Create New", 0.0625, 0.8604, 0.9219, 0.964, "fig:8-64"],
      ["ACARS Message 1", 0.0573, 0.3198, 0.9167, 0.5631, "do:acRead|0", "acRow|0"],
      ["ACARS Message 2", 0.0573, 0.5676, 0.9167, 0.8153, "do:acRead|1", "acRow|1"],
    ]},
    "8-59": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.2969, 0.0631, 0.4635, 0.1532, "do:back"],
      ["Sort Messages By", 0.3073, 0.1847, 0.8802, 0.2838, "fig:8-82"],
      ["Outbox Queue", 0.3073, 0.3198, 0.8802, 0.4189, "fig:8-83"],
      ["Mark All Read", 0.3073, 0.455, 0.8802, 0.5541, "do:acMarkRead"],
      ["Delete All", 0.3073, 0.5901, 0.8802, 0.6892, "fig:8-77"],
      ["Diagnostics", 0.3073, 0.7252, 0.8802, 0.8243, "fig:8-62"],
      ["Connection Settings", 0.3073, 0.8604, 0.8802, 0.9595, "fig:8-61"],
    ]},
    "8-81": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.2969, 0.0541, 0.4635, 0.1441, "do:back"],
      ["Sort Messages By", 0.3073, 0.1757, 0.8802, 0.2748, "fig:8-82"],
      ["Outbox Queue", 0.3073, 0.3108, 0.8802, 0.4099, "fig:8-83"],
      ["Mark All Read", 0.3073, 0.4459, 0.8802, 0.545, "do:acMarkRead"],
      ["Delete All", 0.3073, 0.5811, 0.8802, 0.6802, "fig:8-77"],
      ["Diagnostics", 0.3073, 0.7162, 0.8802, 0.8153, "fig:8-62"],
      ["Connection Settings", 0.3073, 0.8514, 0.8802, 0.9505, "fig:8-61"],
    ]},
    "8-76": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.2969, 0.0541, 0.4635, 0.1441, "do:back"],
      ["Sort Messages By", 0.3073, 0.1757, 0.8802, 0.2748, "fig:8-82"],
      ["Outbox Queue", 0.3073, 0.3108, 0.8802, 0.4099, "fig:8-83"],
      ["Mark All Read", 0.3073, 0.4459, 0.8802, 0.545, "do:acMarkRead"],
      ["Delete All", 0.3073, 0.5811, 0.8802, 0.6802, "fig:8-77"],
      ["Diagnostics", 0.3073, 0.7162, 0.8802, 0.8153, "fig:8-62"],
      ["Connection Settings", 0.3073, 0.8514, 0.8802, 0.9505, "fig:8-61"],
    ]},
    "8-60": {owner:"SDU",module:"ACARS",controls:[
      ["Cancel", 0.0822, 0.6897, 0.3596, 0.9064, "do:back"],
      ["OK", 0.6404, 0.6897, 0.911, 0.9064, "do:acDisable"],
    ]},
    "8-61": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0691, 0.0495, 0.2287, 0.1667, "do:back"],
      ["ACARS", 0.2872, 0.2162, 0.5798, 0.3378, "do:acToggle", "acEnabled"],
      ["ACARS VHF · Diagnostics", 0.2926, 0.3604, 0.8936, 0.5315, "fig:8-62"],
    ]},
    "8-62": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0885, 0.0495, 0.25, 0.1577, "do:back"],
      ["POA Frequencies", 0.5104, 0.536, 0.8802, 0.6622, "fig:8-63"],
    ]},
    "8-63": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0781, 0.0541, 0.2708, 0.1667, "do:back"],
    ]},
    "8-64": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0833, 0.0495, 0.2604, 0.1577, "do:back"],
      ["D-ATIS", 0.1094, 0.1847, 0.4792, 0.3018, "do:acCompose|D-ATIS"],
      ["Weather & NOTAMs", 0.5104, 0.1847, 0.8802, 0.3018, "fig:6-44"],
      ["PDC / DCL", 0.1094, 0.3243, 0.4792, 0.4414, "do:acCompose|PDC / DCL"],
      ["Free Text", 0.5104, 0.3243, 0.8802, 0.4414, "do:acCompose|Free Text"],
      ["NAT Message", 0.1094, 0.4595, 0.4792, 0.5766, "do:acCompose|NAT"],
    ]},
    "8-65": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0781, 0.045, 0.2656, 0.1667, "do:back"],
      ["Airport", 0.1042, 0.1847, 0.4896, 0.3243, "do:edit|airport", "airport"],
      ["ATIS Type", 0.5104, 0.1847, 0.8906, 0.3243, "do:atisType", "atisType"],
      ["Send", 0.2448, 0.8198, 0.75, 0.9324, "do:acSend|D-ATIS"],
    ]},
    "8-67": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0729, 0.0315, 0.25, 0.1261, "do:back"],
      ["D-ATIS", 0.2812, 0.1622, 0.9271, 0.3649, "do:acInbox"],
    ]},
    "8-68": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0881, 0.045, 0.2591, 0.1532, "do:back"],
      ["Flight ID", 0.1088, 0.1847, 0.3472, 0.3018, "do:edit|flight", "flight"],
      ["Current ATIS", 0.3782, 0.1847, 0.6166, 0.3018, "do:edit|atis", "atis"],
      ["Gate Number", 0.6425, 0.1847, 0.8808, 0.3018, "do:edit|gate", "gate"],
      ["Origin", 0.1088, 0.3243, 0.487, 0.4414, "do:edit|dep", "dep"],
      ["Destination", 0.5078, 0.3243, 0.8808, 0.4414, "do:edit|dest", "dest"],
      ["Free Text", 0.1088, 0.4595, 0.8808, 0.5766, "do:edit|pdcText", "pdcText"],
      ["Send", 0.114, 0.8243, 0.8808, 0.9369, "do:acSend|PDC / DCL"],
    ]},
    "8-70": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0781, 0.045, 0.25, 0.1486, "do:back"],
      ["Reject", 0.1094, 0.5495, 0.4792, 0.6757, "do:acAccept|Rejected"],
      ["Accept", 0.5104, 0.5495, 0.8906, 0.6757, "do:acAccept|Accepted"],
    ]},
    "8-71": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0885, 0.045, 0.2604, 0.1486, "do:back"],
    ]},
    "8-75": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0785, 0.0495, 0.2513, 0.1667, "do:back"],
    ]},
    "8-77": {owner:"SDU",module:"ACARS",controls:[
      ["Cancel", 0.125, 0.5991, 0.375, 0.7342, "do:back"],
      ["OK", 0.6146, 0.5991, 0.8698, 0.7342, "do:acDelete"],
    ]},
    "8-78": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0881, 0.036, 0.2642, 0.1532, "do:back"],
      ["To", 0.1088, 0.1802, 0.8808, 0.2973, "do:edit|recipient", "recipient"],
      ["New Message", 0.1088, 0.3198, 0.886, 0.5811, "do:edit|acText", "acText"],
      ["Send", 0.2539, 0.8243, 0.7409, 0.9324, "do:acSend|Free Text"],
    ]},
    "8-80": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0885, 0.045, 0.2448, 0.1622, "do:back"],
      ["Reply", 0.1094, 0.5495, 0.8958, 0.6667, "do:acReply"],
    ]},
    "8-82": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0938, 0.045, 0.2604, 0.1622, "do:back"],
      ["Time Received", 0.099, 0.1892, 0.8646, 0.3018, "do:acSort|Time Received", "acSort|Time Received"],
      ["Type", 0.1042, 0.3108, 0.8698, 0.4369, "do:acSort|Type", "acSort|Type"],
    ]},
    "8-83": {owner:"SDU",module:"ACARS",controls:[
      ["Back", 0.0885, 0.045, 0.2552, 0.1712, "do:back"],
    ]},
    "8-84": {owner:"SDU",module:"ACARS",controls:[
      ["Cancel", 0.1257, 0.5991, 0.3874, 0.7387, "do:back"],
      ["OK", 0.6073, 0.5991, 0.8743, 0.7387, "do:acDelete"],
    ]},
    "4-108": {owner:"SDU",module:"Intercom",controls:[
      ["Pilot · Isolate", 0.0559, 0.3133, 0.1273, 0.44, "do:icsGroup|pilot|Isolate", "icsGroup|pilot|Isolate"],
      ["Pilot · Copilot", 0.1304, 0.3133, 0.2019, 0.44, "do:icsGroup|pilot|Copilot", "icsGroup|pilot|Copilot"],
      ["Pilot · PAX", 0.205, 0.3133, 0.2764, 0.44, "do:icsGroup|pilot|PAX", "icsGroup|pilot|PAX"],
      ["Pilot · All", 0.2795, 0.3133, 0.3509, 0.44, "do:icsGroup|pilot|All", "icsGroup|pilot|All"],
      ["Pilot · Volume 0%", 0.0807, 0.4933, 0.1211, 0.6, "do:icsVolume|pilot|0"],
      ["Pilot · Volume 20%", 0.1211, 0.4933, 0.1615, 0.6, "do:icsVolume|pilot|20"],
      ["Pilot · Volume 40%", 0.1615, 0.4933, 0.2019, 0.6, "do:icsVolume|pilot|40"],
      ["Pilot · Volume 60%", 0.2019, 0.4933, 0.2422, 0.6, "do:icsVolume|pilot|60"],
      ["Pilot · Volume 80%", 0.2422, 0.4933, 0.2826, 0.6, "do:icsVolume|pilot|80"],
      ["Pilot · Volume 100%", 0.2826, 0.4933, 0.323, 0.6, "do:icsVolume|pilot|100"],
      ["Pilot · MIC VOX Auto", 0.0714, 0.6533, 0.1553, 0.7667, "do:icsAuto|pilot", "icsAuto|pilot"],
      ["Pilot · MIC VOX 0%", 0.1553, 0.64, 0.1894, 0.7667, "do:icsSquelch|pilot|0"],
      ["Pilot · MIC VOX 25%", 0.1894, 0.64, 0.2236, 0.7667, "do:icsSquelch|pilot|25"],
      ["Pilot · MIC VOX 50%", 0.2236, 0.64, 0.2578, 0.7667, "do:icsSquelch|pilot|50"],
      ["Pilot · MIC VOX 75%", 0.2578, 0.64, 0.2919, 0.7667, "do:icsSquelch|pilot|75"],
      ["Pilot · MIC VOX 100%", 0.2919, 0.64, 0.3261, 0.7667, "do:icsSquelch|pilot|100"],
      ["Pilot · COM", 0.0466, 0.1467, 0.1087, 0.28, "app:Pilot Audio"],
      ["Pilot · NAV", 0.1273, 0.1467, 0.1894, 0.28, "app:Pilot Audio"],
      ["Pilot · AUX", 0.2019, 0.1467, 0.264, 0.28, "app:Pilot Audio"],
      ["Copilot · Isolate", 0.646, 0.3133, 0.7174, 0.44, "do:icsGroup|copilot|Isolate", "icsGroup|copilot|Isolate"],
      ["Copilot · Pilot", 0.7205, 0.3133, 0.7919, 0.44, "do:icsGroup|copilot|Pilot", "icsGroup|copilot|Pilot"],
      ["Copilot · PAX", 0.795, 0.3133, 0.8665, 0.44, "do:icsGroup|copilot|PAX", "icsGroup|copilot|PAX"],
      ["Copilot · All", 0.8696, 0.3133, 0.941, 0.44, "do:icsGroup|copilot|All", "icsGroup|copilot|All"],
      ["Copilot · Volume 0%", 0.6708, 0.4933, 0.7112, 0.6, "do:icsVolume|copilot|0"],
      ["Copilot · Volume 20%", 0.7112, 0.4933, 0.7516, 0.6, "do:icsVolume|copilot|20"],
      ["Copilot · Volume 40%", 0.7516, 0.4933, 0.7919, 0.6, "do:icsVolume|copilot|40"],
      ["Copilot · Volume 60%", 0.7919, 0.4933, 0.8323, 0.6, "do:icsVolume|copilot|60"],
      ["Copilot · Volume 80%", 0.8323, 0.4933, 0.8727, 0.6, "do:icsVolume|copilot|80"],
      ["Copilot · Volume 100%", 0.8727, 0.4933, 0.913, 0.6, "do:icsVolume|copilot|100"],
      ["Copilot · MIC VOX Auto", 0.6615, 0.6533, 0.7453, 0.7667, "do:icsAuto|copilot", "icsAuto|copilot"],
      ["Copilot · MIC VOX 0%", 0.7453, 0.64, 0.7795, 0.7667, "do:icsSquelch|copilot|0"],
      ["Copilot · MIC VOX 25%", 0.7795, 0.64, 0.8137, 0.7667, "do:icsSquelch|copilot|25"],
      ["Copilot · MIC VOX 50%", 0.8137, 0.64, 0.8478, 0.7667, "do:icsSquelch|copilot|50"],
      ["Copilot · MIC VOX 75%", 0.8478, 0.64, 0.882, 0.7667, "do:icsSquelch|copilot|75"],
      ["Copilot · MIC VOX 100%", 0.882, 0.64, 0.9161, 0.7667, "do:icsSquelch|copilot|100"],
      ["Copilot · COM", 0.6366, 0.1467, 0.6988, 0.28, "app:Copilot Audio"],
      ["Copilot · NAV", 0.7174, 0.1467, 0.7795, 0.28, "app:Copilot Audio"],
      ["Copilot · AUX", 0.7919, 0.1467, 0.854, 0.28, "app:Copilot Audio"],
    ]},
    "4-24": {owner:"SDU",module:"Audio",controls:[
      ["Back", 0.0661, 0.3423, 0.1942, 0.4459, "do:back"],
      ["COM1 standby", 0.624, 0.8288, 0.8802, 0.955, "app:COM1"],
      ["COM1 MIC", 0.2893, 0.6712, 0.4504, 0.8198, "do:radioMic|COM1"],
    ]},
    "4-42": {owner:"SDU",module:"Audio",controls:[
      ["Back", 0.0687, 0.045, 0.206, 0.1577, "do:back"],
      ["Intercom", 0.6953, 0.1802, 0.8755, 0.3243, "fig:4-108"],
      ["NAV1 monitor", 0.1159, 0.3649, 0.3648, 0.509, "do:navMon|NAV1", "navMon|NAV1"],
      ["NAV1 · standby", 0.6524, 0.509, 0.8884, 0.6667, "app:NAV1"],
      ["NAV2 monitor", 0.1159, 0.6937, 0.3648, 0.8378, "do:navMon|NAV2", "navMon|NAV2"],
      ["NAV2 · standby", 0.6524, 0.8378, 0.8884, 0.9955, "app:NAV2"],
    ]},
    "4-109": {owner:"SDU",module:"Audio",controls:[
      ["Back", 0.0722, 0.0225, 0.2474, 0.1532, "do:back"],
      ["Intercom", 0.6649, 0.1667, 0.9072, 0.2838, "fig:4-108"],
      ["Cockpit Speaker", 0.1186, 0.3108, 0.866, 0.4369, "do:audioFlag|speaker", "audioFlag|speaker"],
    ]},
    "4-110": {owner:"SDU",module:"Audio",controls:[
      ["Back", 0.0379, 0.2117, 0.1207, 0.3108, "do:back"],
      ["Intercom", 0.3552, 0.3018, 0.469, 0.4189, "fig:4-108"],
      ["PA MIC", 0.069, 0.8333, 0.4724, 0.9369, "do:audioFlag|pa", "audioFlag|pa"],
    ]},
    "4-111": {owner:"SDU",module:"Audio",controls:[
      ["Back", 0.0471, 0.0225, 0.2094, 0.1396, "do:back"],
      ["Intercom", 0.7016, 0.1532, 0.9215, 0.2793, "fig:4-108"],
      ["COM2 standby", 0.6126, 0.4009, 0.9058, 0.5405, "app:COM2"],
      ["COM2 MIC", 0.288, 0.3018, 0.4607, 0.4279, "do:radioMic|COM2"],
      ["PA MIC", 0.1152, 0.7883, 0.8848, 0.9189, "do:audioFlag|pa", "audioFlag|pa"],
    ]},
  };
  const entries={"CPDLC": "4-67", "ACARS": "8-58", "Intercom": "4-108", "Datalink": "4-67"};
  const readings={
  "4-67": [
    [
      "cpStatus",
      0.0248,
      0.15,
      0.2236,
      0.2687
    ]
  ],
  "4-69": [
    [
      "cpStatus",
      0.1005,
      0.1396,
      0.873,
      0.2297
    ]
  ],
  "4-70": [
    [
      "cpStatus",
      0.0952,
      0.1396,
      0.8677,
      0.2297
    ]
  ],
  "4-75": [
    [
      "cpStatus",
      0.0923,
      0.1396,
      0.841,
      0.2297
    ]
  ],
  "4-74": [
    [
      "filedUTC",
      0.1128,
      0.3108,
      0.8974,
      0.3784
    ]
  ],
  "4-76": [
    [
      "cpStatus",
      0.1179,
      0.1351,
      0.8872,
      0.2207
    ]
  ],
  "4-77": [
    [
      "cpStatus",
      0.1077,
      0.1396,
      0.8974,
      0.2207
    ]
  ],
  "4-83": [
    [
      "reqSummary",
      0.1031,
      0.1441,
      0.9021,
      0.3514
    ]
  ],
  "4-86": [
    [
      "reqSummary",
      0.1031,
      0.1486,
      0.9021,
      0.3559
    ]
  ],
  "4-88": [
    [
      "reqSummary",
      0.1,
      0.1486,
      0.9158,
      0.3559
    ]
  ],
  "4-90": [
    [
      "cpText",
      0.0979,
      0.1486,
      0.9227,
      0.491
    ]
  ],
  "4-92": [
    [
      "cpText",
      0.0781,
      0.1532,
      0.9115,
      0.4955
    ]
  ],
  "4-79": [
    [
      "currentMsg",
      0.1282,
      0.1802,
      0.8513,
      0.4099
    ]
  ],
  "4-100": [
    [
      "currentMsg",
      0.1146,
      0.1712,
      0.9115,
      0.6757
    ]
  ],
  "4-80": [
    [
      "currentMsg",
      0.1077,
      0.1802,
      0.9128,
      0.4324
    ],
    [
      "currentStatus",
      0.7179,
      0.4595,
      0.8974,
      0.5946
    ]
  ],
  "4-97": [
    [
      "armed",
      0.5404,
      0.2,
      0.8292,
      0.4649
    ]
  ],
  "8-62": [
    [
      "acVhf",
      0.0938,
      0.1982,
      0.8646,
      0.3243
    ]
  ],
  "8-70": [
    [
      "acCurrent",
      0.1094,
      0.1667,
      0.9062,
      0.5225
    ]
  ],
  "8-71": [
    [
      "acCurrent",
      0.0885,
      0.1802,
      0.8958,
      0.5856
    ]
  ],
  "8-75": [
    [
      "acCurrent",
      0.1047,
      0.1757,
      0.8901,
      0.4099
    ]
  ],
  "8-80": [
    [
      "acCurrent",
      0.1094,
      0.1712,
      0.901,
      0.509
    ]
  ],
  "8-83": [
    [
      "outbox",
      0.0938,
      0.1847,
      0.9219,
      0.8378
    ]
  ],
  "4-108": [
    [
      "icsVolume|pilot",
      0.0683,
      0.4467,
      0.3292,
      0.5067
    ],
    [
      "icsSquelch|pilot",
      0.1677,
      0.5867,
      0.3323,
      0.6533
    ],
    [
      "icsVolume|copilot",
      0.6584,
      0.4467,
      0.9193,
      0.5067
    ],
    [
      "icsSquelch|copilot",
      0.7578,
      0.5867,
      0.9224,
      0.6533
    ]
  ]
};
  const keyboards=new Map();
  let connectionTimer=0,connectionSerial=0;
  const utc=()=>new Date().toISOString().slice(11,16)+'Z';
  const state=()=>globalThis.ExtraApps.state;
  function desk(){
    const s=state();
    if(!s.panelComms)s.panelComms={
      network:'FANS',dep:'',dest:'',filed:'',airport:'',atisType:'Departure',atis:'',gate:'',pdcText:'',
      reqType:'',alt:'',altMode:'Flight Level',reason:'None',cpText:'',threads:[],active:null,reply:'WILCO',armed:false,
      enabled:true,records:[],selected:null,sequence:0,sort:'Time Received',sender:'',acReplyTo:'',
    };
    return s.panelComms;
  }
  function temp(hooks){
    const id=hooks.display||'SDU1';
    if(!keyboards.has(id))keyboards.set(id,{facility:'',time:'',alt:'',text:'',returnTo:''});
    return keyboards.get(id);
  }
  const origin=()=>globalThis.FlightSuite?.state?.().route?.[0]||'';
  const destination=()=>globalThis.FlightSuite?.state?.().route?.at(-1)||'';
  const currentThread=d=>d.threads.find(item=>item.id===d.active);
  const currentRecord=d=>d.records.find(item=>item.id===d.selected);
  const currentSeat=h=>['SDU2','CPFD'].includes(h.display)?'copilot':'pilot';
  const nextId=d=>++d.sequence;
  const changed=()=>window.dispatchEvent(new CustomEvent('panel-static-change'));
  function update(hooks,msg){changed();hooks.refresh?.();return msg||true;}
  function page(hooks,id){changed();hooks.figure(id);return true;}
  function operated(hooks,name){hooks.operate(name);return true;}
  const cpInfo=()=>state().cp==='ready'?'CPDLC Ready':state().cp==='waiting'?'Waiting for ATC':'Dual Link Available';
  function altitude(d){return d.alt===''?'—':d.altMode==='Flight Level'?'FL'+String(d.alt).padStart(3,'0'):d.alt+' FT '+d.altMode;}
  function requested(d){
    if(!d.alt)return 'Create Altitude Request Message';
    return ['Request',d.reqType,altitude(d),d.reason==='None'?'':'due to '+d.reason].filter(Boolean).join(' ');
  }
  function sortedRecords(d){
    return d.sort==='Type'?[...d.records].sort((a,b)=>a.type.localeCompare(b.type)||b.id-a.id):d.records;
  }
  function read(key,hooks={}){
    const s=state(),d=desk(),[name,x,y]=key.split('|'),t=temp(hooks);
    switch(name){
      case 'cpStatus':return cpInfo();
      case 'connectButton':return s.cp==='idle'?'Logon':'Details';
      case 'flight':return s.flight||'—';
      case 'facility':return s.facility||'—';
      case 'dep':return d.dep||origin()||'—';
      case 'dest':return d.dest||destination()||'—';
      case 'depTime':case 'filedUTC':return d.filed||'— UTC';
      case 'draft':return t[x]||'—';
      case 'reqSummary':return requested(d);
      case 'alt':return altitude(d);
      case 'altMode':return d.altMode===x?x:'';
      case 'reason':return d.reason;
      case 'reply':return d.reply;
      case 'cpText':return d.cpText||'—';
      case 'thread':{const row=d.threads[Number(x)];return row?row.status+' · '+row.body:'—';}
      case 'currentMsg':return currentThread(d)?.body||'—';
      case 'currentStatus':return currentThread(d)?.status||'—';
      case 'armed':return d.armed?'Armed · Report leaving level':'No armed report';
      case 'airport':return d.airport||d.dep||origin()||'—';
      case 'atisType':return d.atisType;
      case 'atis':case 'gate':case 'pdcText':return d[name]||'—';
      case 'recipient':return s.recipient||'—';
      case 'acText':return s.draft||'—';
      case 'acEnabled':return d.enabled?'Enabled':'Disabled';
      case 'acVhf':return d.enabled?'VHF · disponível no exercício':'Disabled';
      case 'acInbox':return d.records.length?d.records.length+' · '+d.records.filter(i=>!i.read).length+' unread':s.acars.length?s.acars.length+' · Outbox':'No messages';
      case 'acCurrent':{const m=currentRecord(d);return m?(m.decision?m.decision+' · ':'')+m.body:'—';}
      case 'acRow':{const m=sortedRecords(d)[Number(x)];return m?(m.read?'':'● ')+m.type+' · '+m.body:'—';}
      case 'acSort':return d.sort===x?x:'';
      case 'outbox':return s.acars.length?s.acars.slice(0,5).join(' / '):'No queued messages';
      case 'icsGroup':{const i=DeckComms.state.ics[x];return (i.isolate?'Isolate':i.group&&i.group!=='Isolate'?i.group:'All')===y?y:'';}
      case 'icsVolume':return 'Volume '+DeckComms.state.ics[x].volume+'%';
      case 'icsAuto':return DeckComms.state.ics[x].auto?'Auto':'MAN';
      case 'icsSquelch':return DeckComms.state.ics[x].auto?'MIC VOX AUTO':'MIC VOX '+DeckComms.state.ics[x].squelch+'%';
      case 'navMon':return AvionicsApp.state.audio[currentSeat(hooks)][x.toLowerCase()]?'MON':'';
      case 'audioFlag':return AvionicsApp.state.audio[currentSeat(hooks)][x]?'ON':'OFF';
      default:return '';
    }
  }
  function readouts(id,hooks){return (readings[id]||[]).map(([name,...rect])=>[read(name,hooks),...rect]);}
  const fieldInfo={
    flight:['Flight ID',7,/^[A-Z0-9]{1,7}$/],dep:['Filed DEP Airport',4,/^[A-Z0-9]{4}$/],
    dest:['Destination',4,/^[A-Z0-9]{4}$/],airport:['Airport',4,/^[A-Z0-9]{4}$/],atis:['Current ATIS',1,/^[A-Z]$/],
    gate:['Gate Number',8,/^[A-Z0-9 -]{1,8}$/],recipient:['To',80,/^[^\r\n]{1,80}$/],
    pdcText:['Free Text',240,null],acText:['New Message',240,null],facility:['Facility',4,/^[A-Z]{4}$/],
    time:['Filed Departure Time · HHMM UTC',4,/^([01][0-9]|2[0-3])[0-5][0-9]$/],
    alt:['Altitude',5,/^\d{1,5}$/],text:['Free Text',220,null],
  };
  // The character-entry and selection windows stay below the CNS bar on the initiating display.
  function entryWindow(hooks,title){
    const host=hooks.host;
    const area=(host?.matches('.ns-window-content')?host:host?.querySelector('.ns-window-content'))||host?.querySelector('.ns-body')||host?.querySelector('.guide-face')||host?.querySelector('.ni')||host;
    if(!area)return null;
    area.querySelector('.comms-entry-layer [aria-label=Back]')?.click();
    const opener=document.activeElement;
    const element=(parent,tag,cls,label)=>{
      const item=document.createElement(tag);if(cls)item.className=cls;
      if(label!=null)item.textContent=label;parent.append(item);return item;
    };
    const covered=Array.from(area.children).filter(child=>!child.inert);
    for(const child of covered)child.inert=true;
    const layer=element(area,'section','comms-entry-layer');layer.setAttribute('role','dialog');layer.setAttribute('aria-label',title);
    const close=()=>{layer.remove();for(const child of covered)child.inert=false;if(opener?.isConnected)opener.focus({preventScroll:true});};
    const button=(parent,label,run,legend)=>{
      const b=element(parent,'button','ns-key comms-entry-key',label);b.type='button';b.setAttribute('aria-label',label);
      const icon=legend&&globalThis.ManualSymbols?.controlLegend(legend);
      if(icon)b.innerHTML=icon;b.onclick=run;return b;
    };
    const header=element(layer,'header','comms-entry-head');
    button(header,'Back',close,'Back');element(header,'span','',title);
    const body=element(layer,'div','comms-entry-body');
    layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
    return {body,element,button,close};
  }
  function editor(hooks,key,initial,save) {
    const [label,length,pattern]=fieldInfo[key],ui=entryWindow(hooks,label);
    if(!ui)return false;
    const {body,element,button,close}=ui;
    const form=element(body,'form','comms-entry-form'),line=element(form,'div','comms-entry-line');
    const text=['text','pdcText','acText'].includes(key);
    const field=element(line,text?'textarea':'input','comms-entry-value');
    field.setAttribute('aria-label',label);field.maxLength=length;field.value=initial||'';field.autocomplete='off';
    const digits=['time','alt'].includes(key);
    if(digits)field.inputMode='numeric';
    function type(character){
      let low=field.selectionStart??field.value.length,high=field.selectionEnd??low;
      if(character===null&&low===high)low=Math.max(0,low-1);
      const value=character||'';
      if(field.value.length-(high-low)+value.length>length)return;
      field.setRangeText(value,low,high,'end');field.focus({preventScroll:true});
    }
    button(line,'Backspace',()=>type(null),'Backspace');
    const pad=element(form,'div','comms-entry-pad'+(digits?' is-numeric':''));
    const rows=digits?['123','456','789','0']:
      globalThis.PrimePages?.state?.setup?.keyboard==='ABC'?['1234567890','ABCDEFGHI','JKLMNOPQR','STUVWXYZ']:['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
    for(const row of rows){
      const band=element(pad,'div','comms-entry-row');
      for(const ch of row)button(band,ch,()=>type(ch));
    }
    if(!digits&&(text||key==='gate'||key==='recipient')){
      const band=element(pad,'div','comms-entry-row');
      button(band,'Space',()=>type(' '));button(band,'-',()=>type('-'));
      if(text||key==='recipient'){button(band,'.',()=>type('.'));button(band,'/',()=>type('/'));button(band,'@',()=>type('@'));}
    }
    const msg=element(form,'output','comms-entry-msg');msg.setAttribute('role','status');
    const enter=button(form,'Enter',null,'Enter');enter.type='submit';enter.classList.add('comms-enter');
    form.onsubmit=e=>{
      e.preventDefault();const raw=field.value.trim(),value=pattern&&key!=='recipient'?raw.toUpperCase():raw;
      if(pattern&&!pattern.test(value)){msg.textContent='Confira o formato de '+label+'.';field.focus();return;}
      if(save(value)===false){msg.textContent='Valor fora da faixa disponível.';field.focus();return;}
      close();changed();hooks.refresh?.();
    };
    field.focus({preventScroll:true});field.select();return true;
  }
  function selectOption(hooks,title,options,selected,onSelect,acceptLabel='Enter'){
    const ui=entryWindow(hooks,title);if(!ui)return false;
    const {body,button,close}=ui,keys=[];
    function pick(value){selected=value;for(const b of keys)b.setAttribute('aria-pressed',String(b.textContent===value));}
    for(const value of options)keys.push(button(body,value,()=>pick(value)));
    pick(options.includes(selected)?selected:options[0]);
    button(body,acceptLabel,()=>{close();onSelect(selected);changed();hooks.refresh?.();},acceptLabel==='Enter'?'Enter':null).classList.add('comms-enter');
    keys.find(b=>b.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true});return true;
  }
  function edit(hooks,key){
    const s=state(),d=desk();const owner=['flight','recipient','acText'].includes(key)?s:d;
    const prop=key==='acText'?'draft':key;
    let initial=owner[prop]||'';
    if(!initial&&key==='airport')initial=d.dep||origin();
    if(!initial&&key==='dep')initial=origin();if(!initial&&key==='dest')initial=destination();
    return editor(hooks,key,initial,value=>{owner[prop]=value;});
  }
  function connectionPage(){const s=state(),d=desk();return s.cp==='ready'?'4-77':s.cp==='waiting'?'4-76':d.network==='ATN'?'4-70':'4-69';}
  function inbox(h){return page(h,state().cp==='idle'&&!desk().threads.length?'4-67':'4-68');}
  function startConnection(h){
    const s=state(),d=desk();if(s.cp!=='idle')return page(h,connectionPage());
    if(!/^[A-Z]{4}$/.test(s.facility)||!/^[A-Z0-9]{1,7}$/.test(s.flight))return 'Informe Facility (4 letras) e Flight ID (1 a 7 letras/números).';
    if(d.network==='ATN'&&!d.filed)return 'Informe a hora UTC de partida do plano.';
    s.cp='waiting';s.log.unshift(utc()+' · LOGON '+s.flight+' / '+s.facility);
    const generation=++connectionSerial;clearTimeout(connectionTimer);
    page(h,'4-76');
    connectionTimer=setTimeout(()=>{
      if(generation!==connectionSerial||s.cp!=='waiting')return;
      s.cp='ready';s.log.unshift(utc()+' · conexão aceita pela estação de exercício '+s.facility);changed();
      const waiting=Array.from(document.querySelectorAll('[data-native-id="4-76"]'))
        .filter(node=>node.dataset.display===h.display);
      const expanded=waiting.find(node=>node.closest('dialog[open]'));
      const showing=expanded||waiting.find(node=>!node.closest('dialog,[hidden]'));
      showing?.dispatchEvent(new CustomEvent('native-page-request',{detail:'4-77'}));
    },1200);
    return true;
  }
  function disconnect(h){
    const s=state(),d=desk();++connectionSerial;clearTimeout(connectionTimer);
    if(s.cp!=='idle')s.log.unshift(utc()+' · sessão encerrada');
    s.cp='idle';s.msg='none';d.armed=false;return page(h,'4-67');
  }
  function draftEnter(h,key){
    const s=state(),d=desk(),t=temp(h);const value=t[key].trim();
    if(key==='facility'){
      if(!/^[A-Z]{4}$/.test(value))return 'Facility exige quatro letras.';
      s.facility=value;d.network=value==='EDYY'?'ATN':'FANS';return page(h,connectionPage());
    }
    if(key==='time'){
      if(!fieldInfo.time[2].test(value))return 'Digite a hora UTC de 0000 a 2359.';
      return page(h,'4-74');
    }
    if(key==='alt'){
      if(!/^\d+$/.test(value)||Number(value)>(d.altMode==='Flight Level'?600:60000))return 'Confira a altitude e a unidade selecionada.';
      d.alt=String(Number(value));return page(h,d.reason==='None'?'4-86':'4-88');
    }
    if(!value)return 'Digite o texto da mensagem.';
    d.cpText=value;return page(h,'4-92');
  }
  function keys(h,key,letter){
    const t=temp(h),max=fieldInfo[key][1];
    if(letter==='enter')return draftEnter(h,key);
    if(letter==='edit')return editor(h,key,t[key],value=>{t[key]=value;});
    if(letter==='del')t[key]=t[key].slice(0,-1);
    else if(t[key].length<max) t[key]+=letter==='space'?' ':letter;
    return update(h,t[key]||'—');
  }
  function requireReady(){return state().cp==='ready';}
  const connectPrompt='Conecte-se a uma estação de exercício antes de enviar a mensagem.';
  function thread(d,body,status,kind){
    const record={id:nextId(d),body,status,kind};d.threads.unshift(record);d.active=record.id;
    if(d.threads.length>100)d.threads.pop();return record;
  }
  function cpSend(h,kind){
    if(!requireReady())return connectPrompt;
    const s=state(),d=desk();
    if(kind==='vertical'&&!d.alt)return 'Introduza a altitude antes de enviar.';
    if(kind==='text'&&!d.cpText.trim())return 'Introduza a mensagem antes de enviar.';
    const body=kind==='vertical'?requested(d):d.cpText.trim();thread(d,body,'Sent',kind);
    s.log.unshift(utc()+' · '+s.flight+' → '+s.facility+' · '+body);
    if(kind==='vertical'&&globalThis.ScenarioApp?.state?.active){
      const reply='EXERCÍCIO · '+(d.reqType||'ALTITUDE')+' '+altitude(d);
      thread(d,reply,'Need Response','uplink');s.log.unshift(utc()+' · '+s.facility+' → '+s.flight+' · '+reply);
      s.msg='open';d.reply='WILCO';
    }
    if(kind==='text')d.cpText='';return page(h,'4-89');
  }
  function openThread(h,index){
    const s=state(),d=desk();let item=d.threads[Number(index)];
    if(!item && globalThis.ScenarioApp?.state?.active && s.msg==='open'&&Number(index)===0)item=thread(d,'EXERCÍCIO · PROCEED DIRECT TO TRAINING FIX','Need Response','uplink');
    if(!item)return 'Nenhuma mensagem nesta posição.';
    d.active=item.id;d.reply='WILCO';return page(h,item.status==='Need Response'||item.status==='STANDBY'?'4-79':'4-80');
  }
  function cpReply(h,code){
    const s=state(),d=desk(),r=currentThread(d);if(!requireReady())return connectPrompt;
    if(!r||!['Need Response','STANDBY'].includes(r.status))return 'Selecione uma mensagem recebida que aguarda resposta.';
    const choice=code==='send'?d.reply:code;
    r.status=choice==='STANDBY'?'STANDBY':'Closed · '+choice;
    s.msg=choice==='STANDBY'?'standby':'closed';s.log.unshift(utc()+' · '+choice+' · '+r.body);
    return page(h,choice==='STANDBY'?'4-79':'4-80');
  }
  function acTypePage(type){return {'D-ATIS':'8-66','PDC / DCL':'8-69',NAT:'8-74','Free Text':'8-79'}[type]||'8-58';}
  function acRecord(h,type,body,outgoing){
    const s=state(),d=desk();if(!d.enabled)return 'ACARS está desabilitado no painel de estudo.';
    if(outgoing)s.acars.unshift(utc()+' · '+outgoing);
    if(!globalThis.ScenarioApp?.state?.active)return page(h,'8-58');
    const m={id:nextId(d),type,body,read:false,decision:'',sender:type==='Free Text'?s.recipient:''};
    d.records.unshift(m);if(d.records.length>100)d.records.pop();d.selected=m.id;
    return page(h,acTypePage(type));
  }
  function acSend(h,type){
    const d=desk(),s=state();if(!d.enabled)return 'Habilite o ACARS em Connection Settings.';
    const airport=d.airport||d.dep||origin();
    if(type==='D-ATIS'){
      if(!/^[A-Z0-9]{4}$/.test(airport))return 'Informe o aeroporto ICAO.';
      const rq='D-ATIS '+airport+' · '+d.atisType;
      return acRecord(h,type,'EXERCÍCIO · pedido '+rq+' recebido',rq);
    }
    if(type==='PDC / DCL'){
      const from=d.dep||origin(),to=d.dest||destination();
      if(!s.flight||!from||!to)return 'Informe Flight ID, origem e destino.';
      const rq='PDC/DCL '+s.flight+' '+from+'–'+to;
      return acRecord(h,type,'EXERCÍCIO · '+rq+(d.gate?' · gate '+d.gate:'')+(d.pdcText?' · '+d.pdcText:''),rq);
    }
    if(type==='NAT')return acRecord(h,type,'EXERCÍCIO · pedido NAT '+d.natDirection+' registrado.','NAT · '+d.natDirection);
    if(!s.recipient.trim()||!s.draft.trim())return 'Preencha destinatário e mensagem.';
    const body=s.draft.trim(),to=s.recipient;s.draft='';
    return acRecord(h,'Free Text','EXERCÍCIO · '+to+' confirmou o recebimento da mensagem.',to+' · '+body);
  }
  function acOpen(h,index){
    const d=desk(),record=sortedRecords(d)[Number(index)];if(!record)return 'Nenhuma mensagem nesta posição.';
    d.selected=record.id;record.read=true;
    if(record.type==='PDC / DCL')return page(h,record.decision?'8-71':'8-70');
    if(record.type==='NAT')return page(h,'8-75');
    if(record.type==='D-ATIS')return update(h,record.body);
    return page(h,'8-80');
  }
  function dispatch(key,hooks={},host){
    if(host&&!hooks.host)hooks={...hooks,host};
    const [cmd,x,y]=key.split('|'),s=state(),d=desk(),t=temp(hooks),seat=currentSeat(hooks);
    try{
      switch(cmd){
        case 'back':hooks.back();return true;
        case 'edit':return edit(hooks,x);
        case 'type':return keys(hooks,x,y);
        case 'cpDetails':return page(hooks,connectionPage());
        case 'inbox':return inbox(hooks);
        case 'testMode':d.testMode=!d.testMode;return page(hooks,'4-105');
        case 'cpList':return s.cp==='idle'&&!d.threads.length?'Nenhuma mensagem CPDLC na sessão.':inbox(hooks);
        case 'facilityEdit':t.facility='';return page(hooks,'4-71');
        case 'pickFacility':s.facility=x;d.network='FANS';t.facility=x;return page(hooks,connectionPage());
        case 'editTime':t.time='';d.network='ATN';return page(hooks,'4-73');
        case 'timeConfirm':if(!fieldInfo.time[2].test(t.time))return 'Informe a hora UTC.';d.filed=t.time.slice(0,2)+':'+t.time.slice(2)+' UTC';return page(hooks,'4-75');
        case 'timeCancel':return page(hooks,'4-70');
        case 'logon':return startConnection(hooks);
        case 'disconnect':return disconnect(hooks);
        case 'thread':return openThread(hooks,x);
        case 'create':return requireReady()?page(hooks,'4-82'):connectPrompt;
        case 'vertical':d.reqType='';d.alt='';d.reason='None';return page(hooks,'4-83');
        case 'reqType':d.reqType=x;t.alt='';return page(hooks,d.network==='ATN'?'4-84':'4-85');
        case 'editAlt':t.alt='';return page(hooks,d.network==='ATN'?'4-84':'4-85');
        case 'altMode':d.altMode=x;t.alt='';return update(hooks,x);
        case 'reason':return page(hooks,'4-87');
        case 'why':d.reason=x;return page(hooks,'4-88');
        case 'sendReq':return cpSend(hooks,'vertical');
        case 'clearReq':d.alt='';d.reqType='';d.reason='None';return page(hooks,'4-83');
        case 'cpText':d.cpText='';return page(hooks,'4-90');
        case 'editCpText':t.text=d.cpText;return page(hooks,'4-91');
        case 'clearCpText':d.cpText='';return page(hooks,'4-90');
        case 'sendCpText':return cpSend(hooks,'text');
        case 'pickResponse':{
          return selectOption(hooks,'Response',['WILCO','UNABLE'],d.reply,value=>{d.reply=value;});
        }
        case 'reply':return cpReply(hooks,x);
        case 'deleteClosed':{
          const old=d.threads.length;d.threads=d.threads.filter(m=>!m.status.startsWith('Closed'));
          if(!currentThread(d))d.active=null;s.log.unshift(utc()+' · '+(old-d.threads.length)+' diálogo(s) fechado(s) removido(s)');return inbox(hooks);
        }
        case 'arm':if(!requireReady())return connectPrompt;d.armed=true;s.log.unshift(utc()+' · relatório do exercício armado');return page(hooks,'4-97');
        case 'removeArmed':d.armed=false;return page(hooks,'4-97');
        case 'executeArmed':if(!requireReady()||!d.armed)return 'Nenhum relatório armado nesta sessão.';d.armed=false;thread(d,'Report leaving level · exercício','Sent','report');s.log.unshift(utc()+' · relatório enviado');return page(hooks,'4-89');
        case 'acCompose':{
          if(!d.enabled)return 'Habilite o ACARS em Connection Settings.';
          if(x==='NAT')return selectOption(hooks,'NAT Message',['Eastbound','Westbound'],d.natDirection||'Eastbound',value=>{d.natDirection=value;acSend(hooks,'NAT');},'Send');
          if(x==='Free Text'){s.draft='';d.acReplyTo='';}
          return page(hooks,{'D-ATIS':'8-65','PDC / DCL':'8-68','Free Text':'8-78'}[x]);
        }
        case 'acSend':return acSend(hooks,x);
        case 'acRead':return acOpen(hooks,x);
        case 'acInbox':{
          const first=sortedRecords(d)[0];return first?page(hooks,acTypePage(first.type)):s.acars.length?page(hooks,'8-83'):update(hooks,'Nenhuma mensagem ACARS.');
        }
        case 'acToggle':if(d.enabled)return page(hooks,'8-60');d.enabled=true;return update(hooks,'ACARS enabled');
        case 'acDisable':d.enabled=false;return page(hooks,'8-61');
        case 'acSort':d.sort=x;return page(hooks,d.records.length?acTypePage(sortedRecords(d)[0].type):'8-58');
        case 'acMarkRead':for(const m of d.records)m.read=true;return update(hooks,'Todas as mensagens ACARS estão lidas.');
        case 'acDelete':d.records=[];d.selected=null;s.acars.length=0;return page(hooks,'8-58');
        case 'acAccept':{const r=currentRecord(d);if(!r||r.type!=='PDC / DCL')return 'Selecione um PDC/DCL recebido.';r.decision=x;r.read=true;s.acars.unshift(utc()+' · PDC / DCL '+x);return page(hooks,'8-71');}
        case 'acReply':{
          const r=currentRecord(d);if(!r)return 'Selecione uma mensagem.';
          d.acReplyTo=r.id;s.recipient=r.sender||s.recipient;s.draft='';return page(hooks,'8-78');
        }
        case 'atisType':d.atisType=d.atisType==='Departure'?'Arrival':'Departure';return update(hooks,d.atisType);
        case 'icsGroup':{const i=DeckComms.state.ics[x];i.group=y;i.isolate=y==='Isolate';return update(hooks,x+' · '+y);}
        case 'icsVolume':DeckComms.state.ics[x].volume=Number(y);return update(hooks,read('icsVolume|'+x,hooks));
        case 'icsAuto':{const i=DeckComms.state.ics[x];i.auto=!i.auto;return update(hooks,read('icsAuto|'+x,hooks));}
        case 'icsSquelch':{const i=DeckComms.state.ics[x];if(i.auto)return 'Desative MIC VOX Auto para ajustar o limiar manual.';i.squelch=Number(y);return update(hooks,read('icsSquelch|'+x,hooks));}
        case 'radioMic':AvionicsApp.act('mic',{seat,value:x});return update(hooks,'MIC '+x);
        case 'navMon':AvionicsApp.act('nav-monitor',{seat,value:x.toLowerCase()});return update(hooks,x+' · '+(read('navMon|'+x,hooks)||'Off'));
        case 'audioFlag':{const audio=AvionicsApp.state.audio[seat];audio[x]=!audio[x];return update(hooks,x+' · '+(audio[x]?'On':'Off'));}
        default:return false;
      }
    }catch(error){return error.message;}
  }
  function fields(id,hooks) {
    return (readings[id]||[]).map(([key])=>[key,read(key,hooks)]);
  }
  globalThis.FigureComms={screens,entries,dispatch,read,readouts,fields};
})();
