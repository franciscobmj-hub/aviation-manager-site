/* Button locations measured on the original Pilot’s Guide images. Coordinates include complete figure margins and callouts. */
(() => {
  'use strict';
  const screens = {
    '1-31': { owner: "SDU", module: "Window Manager", controls: [
      ["PPFD · PFW", 0.3191, 0.6863, 0.3735, 0.7311, "do:window|PPFD|pfw|1-32"],
      ["PPFD · MFW", 0.3735, 0.6863, 0.4163, 0.7311, "do:window|PPFD|mfw|1-31"],
      ["MFD · left MFW", 0.4397, 0.6863, 0.4981, 0.7311, "do:window|MFD|left|1-33"],
      ["MFD · right MFW", 0.4981, 0.6863, 0.5486, 0.7311, "do:window|MFD|right|1-33"],
      ["CPFD · PFW", 0.5875, 0.6863, 0.6809, 0.7311, "do:window|CPFD|full|1-34"],
      ["Back", 0.3191, 0.6134, 0.3735, 0.6555, "do:back"],
      ["Apps", 0.6342, 0.9496, 0.6848, 0.9888, "app:Apps"],
      ["Map", 0.3346, 0.7535, 0.428, 0.7983, "do:content|PPFD|Map"],
      ["Traffic", 0.4514, 0.7535, 0.5447, 0.7983, "do:content|PPFD|Traffic"],
      ["Weather", 0.5681, 0.7535, 0.6615, 0.7983, "do:content|PPFD|Weather Radar"],
      ["Lightning", 0.3346, 0.8179, 0.428, 0.8627, "do:content|PPFD|Lightning"],
      ["Flight Plan", 0.4514, 0.8179, 0.5447, 0.8627, "do:content|PPFD|Flight Plan"],
      ["Audio", 0.5681, 0.8179, 0.6615, 0.8627, "do:content|PPFD|Audio"],
      ["Charts", 0.3346, 0.8768, 0.428, 0.9216, "do:content|PPFD|Charts"],
      ["Systems", 0.4514, 0.8768, 0.5447, 0.9216, "do:content|PPFD|Aircraft Systems"],
      ["Video", 0.5681, 0.8768, 0.6615, 0.9216, "do:content|PPFD|Video"],
    ] },
    '1-32': { owner: "SDU", module: "Window Manager", controls: [
      ["PPFD · Full / Split", 0.3178, 0.6863, 0.3721, 0.7311, "do:seatSplit|PPFD", "split|PPFD"],
      ["PPFD · MFW", 0.3721, 0.6863, 0.4147, 0.7311, "do:window|PPFD|mfw|1-31"],
      ["MFD · left MFW", 0.438, 0.6863, 0.4961, 0.7311, "do:window|MFD|left|1-33"],
      ["MFD · right MFW", 0.4961, 0.6863, 0.5465, 0.7311, "do:window|MFD|right|1-33"],
      ["CPFD · PFW", 0.5853, 0.6863, 0.6783, 0.7311, "do:window|CPFD|full|1-34"],
      ["Back", 0.3178, 0.6134, 0.3721, 0.6555, "do:back"],
      ["Apps", 0.6318, 0.9496, 0.6822, 0.9888, "app:Apps"],
      ["CDI · NAV Source", 0.3256, 0.7507, 0.4922, 0.8067, "do:cdi", "cdi"],
      ["SUSP", 0.5039, 0.7507, 0.6589, 0.8067, "do:susp", "susp"],
      ["Speed Bugs", 0.3256, 0.8151, 0.4186, 0.8627, "fig:2-5"],
      ["Timers & Messages", 0.4225, 0.8151, 0.5116, 0.8627, "app:Timers & Messages"],
      ["Minimums", 0.5194, 0.8151, 0.6589, 0.8627, "app:Minimums"],
      ["Bearing Pointers", 0.3256, 0.8711, 0.5, 0.93, "app:Navigation"],
      ["HSI Settings", 0.5078, 0.8711, 0.6589, 0.93, "fig:6-144"],
    ] },
    '1-33': { owner: "SDU", module: "Window Manager", controls: [
      ["PPFD · PFW", 0.3191, 0.6835, 0.3735, 0.7283, "do:window|PPFD|pfw|1-32"],
      ["PPFD · MFW", 0.3735, 0.6835, 0.4163, 0.7283, "do:window|PPFD|mfw|1-31"],
      ["MFD · left MFW", 0.4397, 0.6835, 0.4981, 0.7283, "do:window|MFD|left|1-33"],
      ["MFD · right MFW", 0.4981, 0.6835, 0.5486, 0.7283, "do:window|MFD|right|1-33"],
      ["CPFD · PFW", 0.5875, 0.6835, 0.6809, 0.7283, "do:window|CPFD|full|1-34"],
      ["Back", 0.3191, 0.6106, 0.3735, 0.6527, "do:back"],
      ["Apps", 0.6342, 0.9468, 0.6848, 0.986, "app:Apps"],
      ["Map", 0.3307, 0.7507, 0.4241, 0.7955, "do:content|MFD|Map"],
      ["Traffic", 0.4475, 0.7507, 0.5409, 0.7955, "do:content|MFD|Traffic"],
      ["Weather", 0.5642, 0.7507, 0.6576, 0.7955, "do:content|MFD|Datalink Weather"],
      ["Flight Plan", 0.3307, 0.8095, 0.4241, 0.8543, "do:content|MFD|Flight Plan"],
      ["Audio", 0.4475, 0.8095, 0.5409, 0.8543, "do:content|MFD|Audio"],
      ["Charts", 0.5642, 0.8095, 0.6576, 0.8543, "do:content|MFD|Charts"],
      ["Systems", 0.3307, 0.8711, 0.4241, 0.916, "do:content|MFD|Aircraft Systems"],
      ["Datalink", 0.4475, 0.8711, 0.5409, 0.916, "do:content|MFD|Datalink Weather"],
    ] },
    '1-34': { owner: "SDU", module: "Window Manager", controls: [
      ["PPFD · PFW", 0.3178, 0.6835, 0.3721, 0.7283, "do:window|PPFD|pfw|1-32"],
      ["PPFD · MFW", 0.3721, 0.6835, 0.4147, 0.7283, "do:window|PPFD|mfw|1-31"],
      ["MFD · left MFW", 0.438, 0.6835, 0.4961, 0.7283, "do:window|MFD|left|1-33"],
      ["MFD · right MFW", 0.4961, 0.6835, 0.5465, 0.7283, "do:window|MFD|right|1-33"],
      ["CPFD · Full / Split", 0.5853, 0.6835, 0.6783, 0.7283, "do:seatSplit|CPFD", "split|CPFD"],
      ["Back", 0.3178, 0.6106, 0.3721, 0.6527, "do:back"],
      ["Apps", 0.6318, 0.9468, 0.6822, 0.986, "app:Apps"],
      ["CDI · NAV Source", 0.3256, 0.7479, 0.4922, 0.8039, "do:cdi", "cdi"],
      ["SUSP", 0.5039, 0.7479, 0.6589, 0.8039, "do:susp", "susp"],
      ["Speed Bugs", 0.3256, 0.8123, 0.4186, 0.8599, "fig:2-5"],
      ["Timers & Messages", 0.4225, 0.8123, 0.5116, 0.8599, "app:Timers & Messages"],
      ["Minimums", 0.5194, 0.8123, 0.6589, 0.8599, "app:Minimums"],
      ["Bearing Pointers", 0.3256, 0.8683, 0.5, 0.9272, "app:Navigation"],
      ["HSI Settings", 0.5078, 0.8683, 0.6589, 0.9272, "fig:6-144"],
    ] },
    '1-37': { owner: "PFD", module: "PFD Menu", face: [0.0335, 0.0329, 0.9665, 0.963], controls: [
      ["Back", 0.6057, 0.5185, 0.6521, 0.5802, "do:back"],
      ["EIS Display Mode", 0.8325, 0.5185, 0.8763, 0.5802, "do:eis", "eis"],
      ["CDI · NAV Source", 0.6108, 0.5926, 0.732, 0.6749, "do:cdi", "cdi"],
      ["SUSP", 0.7371, 0.5926, 0.8608, 0.6749, "do:susp", "susp"],
      ["Speed Bugs", 0.6108, 0.6872, 0.6701, 0.7695, "fig:2-5"],
      ["Timers & Messages", 0.6727, 0.6872, 0.732, 0.7695, "app:Timers & Messages"],
      ["Minimums", 0.7371, 0.6872, 0.8608, 0.7695, "app:Minimums"],
      ["Bearing Pointers", 0.6108, 0.7819, 0.732, 0.8642, "app:Navigation"],
      ["HSI Settings", 0.7371, 0.7819, 0.8608, 0.8642, "fig:6-144"],
      ["Sensor Status", 0.6108, 0.8724, 0.732, 0.9506, "app:Sensor Status"],
      ["PFD Settings", 0.7371, 0.8724, 0.8608, 0.9506, "fig:2-8"],
    ] },
    '1-36': { owner: "PFD", module: "MFW Apps", face: [0.0335, 0.0329, 0.9665, 0.963], controls: [
      ["EIS Display Mode", 0.8686, 0.5144, 0.9175, 0.5761, "do:eis", "eis"],
      ["Back", 0.6727, 0.5144, 0.7191, 0.5761, "do:back"],
      ["Map", 0.6856, 0.5885, 0.7526, 0.6708, "app:Map"],
      ["Traffic", 0.7629, 0.5885, 0.8299, 0.6708, "fig:6-138"],
      ["Weather", 0.8402, 0.5885, 0.9072, 0.6708, "fig:6-66"],
      ["Flight Plan", 0.6856, 0.6872, 0.7526, 0.7695, "app:Flight Plan"],
      ["Audio", 0.7629, 0.6872, 0.8299, 0.7695, "app:Audio"],
      ["Charts", 0.8402, 0.6872, 0.9072, 0.7695, "app:Charts"],
      ["Systems", 0.6856, 0.8025, 0.7526, 0.8848, "fig:3-3"],
      ["Checklist", 0.7629, 0.8025, 0.8299, 0.8848, "app:Checklists"],
      ["Video", 0.8402, 0.8025, 0.9072, 0.8848, "app:Video"],
    ] },
    '1-4': { owner: "PFD", module: "MFW Apps", face: [0.0255, 0.025, 0.9745, 0.975], controls: [
      ["PFD Menu", 0.5451, 0.025, 0.5882, 0.0906, "fig:U56-1"],
      ["EIS Display Mode", 0.9157, 0.3937, 0.9608, 0.4406, "do:eis", "eis"],
      ["Back", 0.7078, 0.3937, 0.7608, 0.4406, "do:back"],
      ["Map", 0.7216, 0.4719, 0.7804, 0.5531, "app:Map"],
      ["Traffic", 0.8078, 0.4719, 0.8667, 0.5531, "fig:6-138"],
      ["Weather", 0.8863, 0.4719, 0.9451, 0.5531, "fig:6-66"],
      ["Flight Plan", 0.7235, 0.575, 0.7824, 0.6562, "app:Flight Plan"],
      ["Audio", 0.8078, 0.575, 0.8667, 0.6562, "app:Audio"],
      ["Charts", 0.8863, 0.575, 0.9451, 0.6562, "app:Charts"],
      ["Systems", 0.7235, 0.6906, 0.7824, 0.7719, "fig:3-3"],
      ["Video", 0.8078, 0.6906, 0.8667, 0.7719, "app:Video"],
      ["Map", 0.602, 0.9156, 0.649, 0.975, "app:Map"],
      ["Traffic", 0.651, 0.9156, 0.7059, 0.975, "fig:6-138"],
      ["Weather", 0.7098, 0.9156, 0.7627, 0.975, "fig:6-66"],
      ["Charts", 0.7647, 0.9156, 0.8098, 0.975, "app:Charts"],
      ["Apps", 0.9235, 0.9156, 0.9725, 0.975, "app:MFW Apps"],
    ] },
    '1-6': { owner: "MFD", module: "MFW Apps", controls: [
      ["Map", 0.0216, 0.1176, 0.1471, 0.8824, "app:Map"],
      ["Traffic", 0.1706, 0.1176, 0.2667, 0.8824, "fig:6-138"],
      ["Weather", 0.3039, 0.1176, 0.4137, 0.8824, "fig:6-66"],
      ["Charts", 0.451, 0.1176, 0.5529, 0.8824, "app:Charts"],
      ["Apps", 0.8608, 0.1176, 0.9529, 0.8824, "app:MFW Apps"],
    ] },
    '2-1': { owner: "PFD", module: "PFD Menu", face: [0.0275, 0.0251, 0.9765, 0.9718], controls: [
      ["PFD Menu", 0.9255, 0.0219, 0.9745, 0.094, "fig:U56-1"],
      ["Full / Split", 0.8765, 0.0219, 0.9216, 0.094, "do:toggleSplit", "split"],
      ["Selected Altitude", 0.6784, 0.1317, 0.7784, 0.1944, "fig:7-30"],
      ["Selected Heading", 0.3451, 0.5329, 0.4059, 0.605, "fig:7-16"],
      ["Selected Speed", 0.1961, 0.1317, 0.2725, 0.1975, "fig:7-36"],
      ["Altimeter", 0.6765, 0.4483, 0.7804, 0.511, "app:Altimeter"],
      ["CDI · NAV Source", 0.3353, 0.8495, 0.4078, 0.9154, "do:cdi", "cdi"],
      ["Bearing Pointers", 0.0941, 0.79, 0.2784, 0.8997, "app:Navigation"],
    ] },
    '1-22': { owner: "PFD", module: "PFD Menu", face: [0.0216, 0.0251, 0.9745, 0.9718], controls: [
      ["PFD Menu", 0.9255, 0.0251, 0.9725, 0.094, "fig:U56-1"],
      ["Full / Split", 0.8765, 0.0251, 0.9235, 0.094, "do:toggleSplit", "split"],
      ["Selected Speed", 0.1961, 0.1379, 0.2647, 0.2006, "fig:7-36"],
      ["Selected Altitude", 0.6765, 0.1379, 0.7667, 0.2006, "fig:7-30"],
      ["Selected Heading", 0.3373, 0.5423, 0.4059, 0.6082, "fig:7-16"],
      ["Altimeter", 0.6765, 0.4451, 0.7667, 0.5141, "app:Altimeter"],
      ["CDI · NAV Source", 0.3431, 0.8527, 0.4059, 0.9154, "do:cdi", "cdi"],
    ] },
    '7-6': { owner: "SDU", module: "Window Manager", controls: [
      ["PPFD", 0.0778, 0.1961, 0.3, 0.3053, "do:window|PPFD|pfw|1-32"],
      ["MFD", 0.3926, 0.1961, 0.6185, 0.3053, "do:window|MFD|left|1-33"],
      ["CPFD", 0.7, 0.1961, 0.9148, 0.3053, "do:window|CPFD|full|1-34"],
      ["Speed Bugs", 0.1037, 0.4062, 0.3, 0.5406, "fig:2-5"],
      ["Timers & Messages", 0.3185, 0.4062, 0.5111, 0.5406, "app:Timers & Messages"],
      ["Minimums", 0.5296, 0.4062, 0.8963, 0.5406, "app:Minimums"],
      ["Bearing Pointers", 0.1037, 0.563, 0.5111, 0.7003, "app:Navigation"],
      ["HSI Settings", 0.5296, 0.563, 0.8963, 0.7003, "fig:6-144"],
      ["Sensor Status", 0.1037, 0.7171, 0.5111, 0.8487, "app:Sensor Status"],
      ["PFD Settings", 0.5296, 0.7171, 0.8963, 0.8487, "fig:7-7"],
      ["Back", 0.0852, 0.0336, 0.1963, 0.1148, "do:back"],
      ["Apps", 0.8148, 0.8852, 0.9296, 0.9608, "app:Apps"],
    ] },
    '2-8': { owner: "PFD", module: "PFD Settings", controls: [
      ["Back", 0.0333, 0.0431, 0.1078, 0.1595, "do:back"],
      ["Single Cue", 0.0412, 0.5259, 0.1706, 0.6767, "do:cfg|fdFormat|Single Cue", "choice|fdFormat|Single Cue"],
      ["Dual Cue", 0.1706, 0.5259, 0.3, 0.6767, "do:cfg|fdFormat|Dual Cue", "choice|fdFormat|Dual Cue"],
      ["Flight Path", 0.3, 0.5259, 0.4294, 0.6767, "do:cfg|fdFormat|Flight Path", "choice|fdFormat|Flight Path"],
      ["Speed Error", 0.0392, 0.7845, 0.2275, 0.931, "do:cfgConditional|speedError", "cfg|speedError"],
      ["Acceleration Caret", 0.2431, 0.7845, 0.4294, 0.931, "do:cfgConditional|accelCaret", "cfg|accelCaret"],
      ["Airport Signs", 0.2471, 0.1767, 0.4196, 0.375, "do:cfgConditional|signs", "cfg|signs"],
      ["Runway Locator", 0.0412, 0.1767, 0.2314, 0.375, "do:cfgConditional|runwayLocator", "cfg|runwayLocator"],
    ] },
    '7-7': { owner: "SDU", module: "PFD Settings", controls: [
      ["Back", 0.0794, 0.028, 0.2383, 0.1092, "do:back"],
      ["Single Cue", 0.1119, 0.3978, 0.3658, 0.5154, "do:cfg|fdFormat|Single Cue", "choice|fdFormat|Single Cue"],
      ["Dual Cue", 0.3658, 0.3978, 0.6197, 0.5154, "do:cfg|fdFormat|Dual Cue", "choice|fdFormat|Dual Cue"],
      ["Flight Path", 0.6197, 0.3978, 0.8736, 0.5154, "do:cfg|fdFormat|Flight Path", "choice|fdFormat|Flight Path"],
      ["Speed Error", 0.0939, 0.6022, 0.4729, 0.7423, "do:cfgConditional|speedError", "cfg|speedError"],
      ["Acceleration Caret", 0.5054, 0.6022, 0.8809, 0.7423, "do:cfgConditional|accelCaret", "cfg|accelCaret"],
      ["Airport Signs", 0.509, 0.1373, 0.8845, 0.2801, "do:cfgConditional|signs", "cfg|signs"],
      ["Runway Locator", 0.0903, 0.1373, 0.4729, 0.2801, "do:cfgConditional|runwayLocator", "cfg|runwayLocator"],
    ] },
    '2-11': { owner: "PFD", module: "Altimeter", controls: [
      ["Back", 0.053, 0.0339, 0.1419, 0.1356, "do:back"],
      ["BARO Sync", 0.053, 0.2542, 0.5869, 0.4407, "do:baroSync", "baroSync"],
      ["CDI Sync", 0.053, 0.7593, 0.5869, 0.9322, "do:cdiSync", "cdiSync"],
      ["Altimeter", 0.7436, 0.861, 0.9725, 0.9695, "app:Altimeter"],
      ["Meters Overlay", 0.0508, 0.4814, 0.5911, 0.661, "do:cfgToggle|meters", "cfg|meters"],
    ] },
    '2-10': { owner: "PFD", module: "Altimeter", controls: [
      ["STD", 0.0537, 0.1429, 0.9268, 0.9286, "do:std", "std"],
    ] },
    '2-39': { owner: "PFD", module: "Wind", controls: [
      ["Wind · Option 1", 0.5041, 0.1864, 0.9106, 0.3475, "do:cfg|wind|Option 1", "choice|wind|Option 1"],
      ["Wind · Option 2", 0.5041, 0.3644, 0.9106, 0.5254, "do:cfg|wind|Option 2", "choice|wind|Option 2"],
      ["Wind · Option 3", 0.5041, 0.5466, 0.9106, 0.7076, "do:cfg|wind|Option 3", "choice|wind|Option 3"],
      ["Wind", 0.065, 0.7585, 0.4756, 0.9364, "do:toggleWind", "wind"],
      ["Back", 0.0854, 0.0424, 0.2073, 0.1398, "do:back"],
    ] },
    '2-21': { owner: "PFD", module: "HSI Settings", controls: [
      ["Selected Heading", 0.0332, 0.0676, 0.2324, 0.2162, "fig:7-16"],
      ["CDI · NAV Source", 0.0373, 0.6757, 0.2282, 0.7973, "do:cdi", "cdi"],
    ] },
    '2-5': { owner: "PFD", module: "Speed Bugs", controls: [
      ["Back", 0.0793, 0.0435, 0.2423, 0.1787, "do:back"],
      ["Takeoff", 0.1498, 0.2077, 0.326, 0.3478, "do:bugs|takeoff", "bugtab|takeoff"],
      ["Landing", 0.1498, 0.3575, 0.326, 0.4976, "do:bugs|landing", "bugtab|landing"],
      ["All On", 0.348, 0.2077, 0.6123, 0.3478, "do:bugs|on"],
      ["All Off", 0.63, 0.2077, 0.8811, 0.3478, "do:bugs|off"],
      ["Vr", 0.348, 0.3671, 0.6123, 0.4976, "do:bug|0", "bug|0"],
      ["Editar velocidade", 0.63, 0.3671, 0.8811, 0.4976, "do:editbug|0", "bugspeed|0"],
      ["Vx", 0.348, 0.5072, 0.6123, 0.6377, "do:bug|1", "bug|1"],
      ["Editar velocidade", 0.63, 0.5072, 0.8811, 0.6377, "do:editbug|1", "bugspeed|1"],
      ["Vy", 0.348, 0.6522, 0.6123, 0.7826, "do:bug|2", "bug|2"],
      ["Editar velocidade", 0.63, 0.6522, 0.8811, 0.7826, "do:editbug|2", "bugspeed|2"],
      ["Restore Defaults", 0.1101, 0.7633, 0.3128, 0.913, "do:bugs|default"],
    ] },
    '1-5': { owner: "MFD", module: "Aircraft Systems", controls: [
      ["Engine", 0.0314, 0.0437, 0.2039, 0.35, "app:Engine"],
      ["Fuel", 0.0314, 0.3531, 0.2039, 0.4875, "app:Fuel"],
      ["Electrical", 0.0314, 0.7406, 0.2039, 0.8281, "app:Electrical"],
      ["ECS", 0.0314, 0.8375, 0.2039, 0.9594, "app:ECS"],
      ["Fuel Reset", 0.498, 0.2062, 0.5706, 0.2906, "do:fuelReset"],
      ["Back", 0.2235, 0.0625, 0.2765, 0.1375, "do:back"],
    ] },
    '3-1': { owner: "MFD", module: "Aircraft Systems", face: [0.0176, 0.0188, 0.9824, 0.9875], controls: [
      ["Engine", 0.0176, 0.0219, 0.2, 0.348, "fig:3-2"],
      ["Fuel", 0.0176, 0.3511, 0.2, 0.489, "app:Fuel"],
      ["Electrical", 0.0176, 0.8182, 0.2, 0.906, "app:Electrical"],
      ["ECS", 0.0176, 0.9091, 0.2, 0.9718, "app:ECS"],
      ["Map", 0.5353, 0.0564, 0.5922, 0.116, "app:Map"],
      ["Charts", 0.9235, 0.0564, 0.9745, 0.116, "app:Charts"],
      ["Map", 0.2176, 0.9122, 0.2647, 0.9812, "app:Map"],
      ["Traffic", 0.2706, 0.9122, 0.3176, 0.9812, "fig:6-138"],
      ["Weather", 0.3216, 0.9122, 0.3765, 0.9812, "fig:6-66"],
      ["Charts", 0.3765, 0.9122, 0.4294, 0.9812, "app:Charts"],
      ["Apps", 0.5451, 0.9122, 0.5902, 0.9812, "app:MFW Apps"],
    ] },
    '3-2': { owner: "MFD", module: "Aircraft Systems", controls: [
      ["Engine", 0.0279, 0.0336, 0.3212, 0.3249, "app:Engine"],
      ["Fuel", 0.0279, 0.3473, 0.3212, 0.4874, "app:Fuel"],
      ["Electrical", 0.0279, 0.7451, 0.3212, 0.8207, "app:Electrical"],
      ["ECS", 0.0279, 0.8375, 0.3212, 0.9832, "app:ECS"],
      ["Fuel Reset", 0.852, 0.395, 0.9609, 0.4678, "do:fuelReset", "fuelUsed"],
      ["Temperatura −", 0.5084, 0.916, 0.5587, 0.9776, "do:temp|cockpitTemp|-1", "temp|cockpitTemp"],
      ["Temperatura +", 0.6732, 0.916, 0.7235, 0.9776, "do:temp|cockpitTemp|1", "temp|cockpitTemp"],
      ["Temperatura −", 0.7318, 0.916, 0.7821, 0.9776, "do:temp|cabinTemp|-1", "temp|cabinTemp"],
      ["Temperatura +", 0.8966, 0.916, 0.9469, 0.9776, "do:temp|cabinTemp|1", "temp|cabinTemp"],
      ["Prop Low Speed", 0.5503, 0.1232, 0.6899, 0.1905, "do:propLow", "propLow"],
    ] },
    '3-3': { owner: "MFD", module: "Aircraft Systems", controls: [
      ["Fuel Reset", 0.7166, 0.2997, 0.9393, 0.3866, "do:fuelReset", "fuelUsed"],
      ["ELEV Mode", 0.3117, 0.6527, 0.4899, 0.7339, "do:elevMode", "elevMode"],
      ["Temperatura −", 0.0648, 0.8207, 0.166, 0.902, "do:temp|cockpitTemp|-1", "temp|cockpitTemp"],
      ["Temperatura +", 0.3887, 0.8207, 0.4899, 0.902, "do:temp|cockpitTemp|1", "temp|cockpitTemp"],
      ["Temperatura −", 0.5142, 0.8207, 0.6154, 0.902, "do:temp|cabinTemp|-1", "temp|cabinTemp"],
      ["Temperatura +", 0.8381, 0.8207, 0.9393, 0.902, "do:temp|cabinTemp|1", "temp|cabinTemp"],
      ["Apps", 0.8421, 0.9104, 0.9595, 0.9832, "app:Apps"],
      ["Prop Low Speed", 0.0648, 0.1204, 0.3077, 0.1877, "do:propLow", "propLow"],
    ] },
    '3-4': { owner: "SDU", module: "Aircraft Systems", controls: [
      ["Engine", 0.0659, 0.1345, 0.2454, 0.2437, "app:Engine"],
      ["Fuel", 0.2637, 0.1345, 0.4432, 0.2437, "app:Fuel"],
      ["Electrical", 0.4615, 0.1345, 0.641, 0.2437, "app:Electrical"],
      ["ECS", 0.6593, 0.1345, 0.8388, 0.2437, "app:ECS"],
      ["ELEV Mode", 0.4103, 0.2661, 0.6007, 0.381, "do:elevMode", "elevMode"],
      ["Temperatura −", 0.0989, 0.5266, 0.2234, 0.6218, "do:temp|cockpitTemp|-1", "temp|cockpitTemp"],
      ["Temperatura +", 0.3443, 0.5266, 0.4689, 0.6218, "do:temp|cockpitTemp|1", "temp|cockpitTemp"],
      ["Temperatura −", 0.5275, 0.5266, 0.652, 0.6218, "do:temp|cabinTemp|-1", "temp|cabinTemp"],
      ["Temperatura +", 0.7729, 0.5266, 0.8974, 0.6218, "do:temp|cabinTemp|1", "temp|cabinTemp"],
      ["Window Manager", 0.619, 0.8908, 0.7729, 0.9776, "fig:1-31"],
      ["Apps", 0.7985, 0.8908, 0.9377, 0.9776, "app:Apps"],
    ] },
    '6-66': { owner: "MFD", module: "Weather Radar", controls: [
      ["Tilt ↑", 0.0386, 0.7163, 0.1114, 0.8062, "do:radar|tilt|0.25", "hz|tilt"],
      ["Tilt ↓", 0.0386, 0.882, 0.1114, 0.9579, "do:radar|tilt|-0.25", "hz|tilt"],
      ["Gain ↑", 0.4977, 0.7163, 0.5614, 0.8062, "do:radar|gain|1", "hz|gain"],
      ["Gain ↓", 0.4977, 0.882, 0.5614, 0.9579, "do:radar|gain|-1", "hz|gain"],
      ["Bearing L", 0.2295, 0.8848, 0.3, 0.9607, "do:radar|azimuth|-5", "hz|azimuth"],
      ["Bearing R", 0.3886, 0.8848, 0.4568, 0.9607, "do:radar|azimuth|5", "hz|azimuth"],
      ["Sector", 0.1386, 0.8848, 0.2273, 0.9607, "do:radar|sector", "hz|sector"],
      ["Standby", 0.6614, 0.1461, 0.8, 0.236, "do:radar|standby", "hz|radarMode"],
      ["MAN", 0.8045, 0.1461, 0.9455, 0.236, "do:radar|activate"],
      ["Controls", 0.6636, 0.2612, 0.9455, 0.3455, "do:native|Weather Radar"],
      ["Display Mode · Weather", 0.6636, 0.3624, 0.9455, 0.4466, "do:radar|display", "hz|radarMode"],
      ["Map Settings", 0.6636, 0.5618, 0.9432, 0.6376, "do:native|Weather Radar"],
      ["Back", 0.65, 0.0225, 0.7159, 0.0983, "do:back"],
    ] },
    '6-67': { owner: "MFD", module: "Weather Radar", controls: [
      ["Cancel", 0.06, 0.6915, 0.36, 0.9502, "do:radar|cancel"],
      ["OK", 0.6333, 0.6915, 0.93, 0.9502, "do:radar|confirm"],
    ] },
    '6-68': { owner: "MFD", module: "Weather Radar", controls: [
      ["Tilt ↑", 0.064, 0.7252, 0.1977, 0.8243, "do:radar|tilt|0.25", "hz|tilt"],
      ["Tilt ↓", 0.064, 0.8694, 0.1977, 0.955, "do:radar|tilt|-0.25", "hz|tilt"],
      ["Gain ↑", 0.8314, 0.7252, 0.9244, 0.8243, "do:radar|gain|1", "hz|gain"],
      ["Gain ↓", 0.8314, 0.8694, 0.9244, 0.955, "do:radar|gain|-1", "hz|gain"],
      ["Sector", 0.1744, 0.8694, 0.314, 0.9595, "do:radar|sector", "hz|sector"],
      ["Bearing L", 0.314, 0.8694, 0.4709, 0.9595, "do:radar|azimuth|-5", "hz|azimuth"],
      ["Bearing R", 0.5291, 0.8694, 0.686, 0.9595, "do:radar|azimuth|5", "hz|azimuth"],
      ["Onboard Radar Menu", 0.8256, 0.009, 0.9244, 0.1036, "fig:6-66"],
    ] },
    '6-86': { owner: "MFD", module: "Weather Radar", controls: [
      ["STBY", 0.7314, 0.3496, 0.8078, 0.4737, "do:radar|standby", "hz|radarMode"],
      ["MAN", 0.8863, 0.3496, 0.9588, 0.4737, "do:radar|activate"],
      ["Controls", 0.7294, 0.485, 0.8471, 0.6128, "do:native|Weather Radar"],
      ["Display Mode · GND Map", 0.7294, 0.6241, 0.9588, 0.7368, "do:radar|display", "hz|radarMode"],
      ["Tilt ↑", 0.0275, 0.6842, 0.0667, 0.7519, "do:radar|tilt|0.25", "hz|tilt"],
      ["Tilt ↓", 0.0275, 0.8346, 0.0667, 0.9023, "do:radar|tilt|-0.25", "hz|tilt"],
      ["Gain ↑", 0.6373, 0.6842, 0.6765, 0.7519, "do:radar|gain|1", "hz|gain"],
      ["Gain ↓", 0.6373, 0.8346, 0.6765, 0.9023, "do:radar|gain|-1", "hz|gain"],
      ["Sector", 0.2647, 0.8308, 0.3039, 0.8985, "do:radar|sector", "hz|sector"],
      ["Bearing L", 0.3098, 0.8308, 0.349, 0.8985, "do:radar|azimuth|-5", "hz|azimuth"],
      ["Bearing R", 0.4, 0.8308, 0.4392, 0.8985, "do:radar|azimuth|5", "hz|azimuth"],
      ["Back", 0.7294, 0.203, 0.7804, 0.2932, "do:back"],
    ] },
    '6-87': { owner: "MFD", module: "Weather Radar", controls: [
      ["Tilt ↑", 0.0364, 0.7387, 0.1455, 0.8108, "do:radar|tilt|0.25", "hz|tilt"],
      ["Tilt ↓", 0.0364, 0.9009, 0.1455, 0.973, "do:radar|tilt|-0.25", "hz|tilt"],
      ["Gain ↑", 0.8606, 0.7387, 0.9697, 0.8108, "do:radar|gain|1", "hz|gain"],
      ["Gain ↓", 0.8606, 0.9009, 0.9697, 0.973, "do:radar|gain|-1", "hz|gain"],
      ["Sector", 0.1758, 0.9009, 0.2848, 0.973, "do:radar|sector", "hz|sector"],
      ["Bearing L", 0.3152, 0.9009, 0.4242, 0.973, "do:radar|azimuth|-5", "hz|azimuth"],
      ["Bearing R", 0.5758, 0.9009, 0.6848, 0.973, "do:radar|azimuth|5", "hz|azimuth"],
      ["Onboard Radar Menu", 0.8242, 0.0135, 0.9455, 0.0856, "fig:6-66"],
    ] },
    '6-138': { owner: "MFD", module: "Traffic", face: [0.0273, 0.0225, 0.9727, 0.9775], controls: [
      ["Traffic Menu", 0.914, 0.0281, 0.9623, 0.0927, "fig:6-140"],
      ["Full / Split", 0.8491, 0.0281, 0.9057, 0.0927, "do:toggleSplit", "split"],
      ["Map", 0.0335, 0.9129, 0.0881, 0.9775, "app:Map"],
      ["Traffic", 0.0985, 0.9129, 0.1593, 0.9775, "fig:6-138"],
      ["Weather", 0.1677, 0.9129, 0.2264, 0.9775, "fig:6-66"],
      ["Charts", 0.2369, 0.9129, 0.2977, 0.9775, "app:Charts"],
      ["Apps", 0.9036, 0.9129, 0.9727, 0.9775, "app:MFW Apps"],
    ] },
    '6-140': { owner: "MFD", module: "Traffic", controls: [
      ["Back", 0.0984, 0.028, 0.2694, 0.1008, "do:back"],
      ["Normal", 0.114, 0.465, 0.886, 0.5602, "do:filter|Normal", "filter|Normal"],
      ["Above", 0.114, 0.5826, 0.886, 0.6779, "do:filter|Above", "filter|Above"],
      ["Below", 0.114, 0.7003, 0.886, 0.7955, "do:filter|Below", "filter|Below"],
      ["Unrestricted", 0.114, 0.8179, 0.886, 0.9132, "do:filter|Unrestricted", "filter|Unrestricted"],
    ] },
    '6-139': { owner: "SDU", module: "Transponder", controls: [
      ["ALT", 0.6451, 0.3377, 0.9431, 0.4305, "do:xpdr|ALT", "xpdr|ALT"],
      ["On", 0.6451, 0.4437, 0.9431, 0.5364, "do:xpdr|ON", "xpdr|ON"],
      ["Standby", 0.6451, 0.5497, 0.9431, 0.6424, "do:xpdr|STBY", "xpdr|STBY"],
      ["Transponder", 0.2353, 0.5199, 0.3784, 0.6391, "app:Transponder"],
      ["IDENT", 0.2353, 0.7285, 0.3784, 0.8377, "do:ident", "ident"],
      ["Transponder code", 0.0588, 0.4073, 0.2059, 0.5199, "app:Transponder"],
      ["Back", 0.6275, 0.2417, 0.6882, 0.3146, "do:back"],
    ] },
    '6-133': { owner: "MFD", module: "Map", face: [0.0271, 0.0224, 0.9729, 0.9748], controls: [
      ["Inset / VSD", 0.7265, 0.1232, 0.9415, 0.1905, "app:Vertical Situation Display"],
      ["Traffic", 0.7265, 0.2045, 0.8267, 0.2773, "do:mapLayer|traffic", "layer|traffic"],
      ["Traffic settings", 0.8309, 0.2045, 0.9415, 0.2773, "fig:6-140"],
      ["Terrain", 0.7265, 0.2941, 0.9415, 0.3613, "do:mapLayer|terrain", "layer|terrain"],
      ["Onboard Radar", 0.7265, 0.3697, 0.8267, 0.451, "do:mapLayer|weather", "layer|weather"],
      ["Radar Settings", 0.8309, 0.3697, 0.9415, 0.451, "fig:6-72"],
      ["Map Orientation", 0.7265, 0.5406, 0.9415, 0.6162, "do:native|Map"],
      ["Advanced Settings", 0.7265, 0.7927, 0.9415, 0.8627, "fig:6-134"],
      ["Back", 0.7244, 0.042, 0.7704, 0.098, "do:back"],
      ["Map", 0.0334, 0.8992, 0.0877, 0.9748, "app:Map"],
      ["Traffic", 0.0981, 0.8992, 0.1587, 0.9748, "fig:6-138"],
      ["Weather", 0.167, 0.8992, 0.2255, 0.9748, "fig:6-66"],
      ["Charts", 0.2359, 0.8992, 0.2944, 0.9748, "app:Charts"],
      ["Apps", 0.9123, 0.8992, 0.9645, 0.9748, "app:MFW Apps"],
    ] },
    '6-134': { owner: "MFD", module: "Map", controls: [
      ["Back", 0.0567, 0.0305, 0.1867, 0.1067, "do:back"],
      ["VSD", 0.06, 0.247, 0.2067, 0.3354, "app:Vertical Situation Display"],
      ["General", 0.06, 0.1463, 0.2067, 0.2348, "do:native|Map"],
      ["Aviation", 0.06, 0.3415, 0.2067, 0.4299, "do:native|Map"],
      ["Airspace", 0.06, 0.4421, 0.2067, 0.5305, "do:native|Map"],
      ["Land", 0.06, 0.5457, 0.2067, 0.6341, "do:native|Map"],
    ] },
    '6-143': { owner: "PFD", module: "HSI Settings", controls: [
      ["Off", 0.5333, 0.5732, 0.6784, 0.7364, "do:hsi|Off", "hsi|Off"],
      ["Map", 0.6804, 0.5732, 0.8255, 0.7364, "do:hsi|Map", "hsi|Map"],
      ["Traffic", 0.8275, 0.5732, 0.9725, 0.7364, "do:hsi|Traffic", "hsi|Traffic"],
      ["Orientation", 0.8608, 0.2636, 0.9706, 0.4644, "do:orient", "orientation"],
      ["CDI", 0.5333, 0.7657, 0.6353, 0.9163, "do:cfgToggle|cdi", "cfg|cdi"],
      ["Back", 0.5373, 0.1088, 0.5941, 0.2176, "do:back"],
      ["360°", 0.5392, 0.2971, 0.6373, 0.4561, "do:cfg|hsiFormat|360°", "choice|hsiFormat|360°"],
      ["180° Arc", 0.6392, 0.2971, 0.7373, 0.4561, "do:cfg|hsiFormat|180° Arc", "choice|hsiFormat|180° Arc"],
      ["120° Arc", 0.7392, 0.2971, 0.8373, 0.4561, "do:cfg|hsiFormat|120° Arc", "choice|hsiFormat|120° Arc"],
    ] },
    '6-144': { owner: "PFD", module: "HSI Settings", controls: [
      ["Off", 0.5333, 0.4776, 0.6784, 0.6367, "do:hsi|Off", "hsi|Off"],
      ["Map", 0.6804, 0.4776, 0.8255, 0.6367, "do:hsi|Map", "hsi|Map"],
      ["Traffic", 0.8275, 0.4776, 0.9725, 0.6367, "do:hsi|Traffic", "hsi|Traffic"],
      ["Orientation", 0.8608, 0.1755, 0.9706, 0.3714, "do:orient", "orientation"],
      ["CDI", 0.5333, 0.6653, 0.6353, 0.8122, "do:cfgToggle|cdi", "cfg|cdi"],
      ["Back", 0.5373, 0.0245, 0.5941, 0.1306, "do:back"],
      ["Terrain", 0.6412, 0.6531, 0.7451, 0.8041, "do:mapLayer|terrain", "layer|terrain"],
      ["Onboard Radar", 0.7529, 0.6531, 0.8451, 0.8041, "do:mapLayer|weather", "layer|weather"],
      ["Map Settings", 0.5333, 0.8204, 0.6353, 0.9551, "fig:6-133"],
      ["Traffic", 0.6431, 0.8204, 0.7431, 0.9551, "do:mapLayer|traffic", "layer|traffic"],
      ["360°", 0.5353, 0.2163, 0.6333, 0.3714, "do:cfg|hsiFormat|360°", "choice|hsiFormat|360°"],
      ["180° Arc", 0.6353, 0.2163, 0.7333, 0.3714, "do:cfg|hsiFormat|180° Arc", "choice|hsiFormat|180° Arc"],
      ["120° Arc", 0.7353, 0.2163, 0.8333, 0.3714, "do:cfg|hsiFormat|120° Arc", "choice|hsiFormat|120° Arc"],
    ] },
    '6-117': { owner: "SDU", module: "Inhibits", controls: [
      ["TAWS", 0.1433, 0.2119, 0.35, 0.4096, "do:inhibit|TAWS", "inhibit|TAWS"],
      ["GPWS", 0.38, 0.2119, 0.5867, 0.4096, "do:inhibit|GPWS", "inhibit|GPWS"],
      ["Flap Override", 0.2633, 0.4407, 0.47, 0.6384, "do:inhibit|Flap Override", "inhibit|Flap Override"],
      ["SurfaceWatch", 0.38, 0.7232, 0.5867, 0.9209, "do:inhibit|SurfaceWatch", "inhibit|SurfaceWatch"],
    ] },
    '6-2': { owner: "MFD", module: "Datalink Weather", controls: [
      ["SiriusXM", 0.6745, 0.7009, 0.9765, 0.7778, "do:sourcePick|SiriusXM", "wxSource|SiriusXM"],
      ["Connext", 0.6745, 0.7863, 0.9765, 0.8632, "do:sourcePick|Connext", "wxSource|Connext"],
      ["ACARS", 0.6745, 0.8761, 0.9765, 0.953, "do:sourcePick|ACARS", "wxSource|ACARS"],
      ["Radar", 0.4784, 0.2863, 0.6235, 0.3547, "do:wxLayer|Precipitation", "wxLayer|Precipitation"],
      ["METARs", 0.4784, 0.7821, 0.6235, 0.8504, "do:wxLayer|METAR", "wxLayer|METAR"],
      ["Settings and Info", 0.4765, 0.1923, 0.6275, 0.2778, "do:wxInfo"],
      ["Back", 0.4745, 0.0427, 0.5216, 0.1197, "do:back"],
      ["Source", 0.4745, 0.0983, 0.6255, 0.1923, "fig:6-43"],
    ] },
    '6-56': { owner: "MFD", module: "Lightning", controls: [
      ["Mode", 0.5054, 0.1289, 0.9422, 0.2073, "do:lightMode", "lightMode"],
      ["Clear Lightning", 0.5054, 0.2185, 0.9422, 0.2941, "do:clearLightning"],
      ["Back", 0.4946, 0.0308, 0.5653, 0.1036, "fig:6-55"],
      ["Map", 0.0278, 0.8852, 0.0899, 0.9664, "app:Map"],
      ["Traffic", 0.0985, 0.8852, 0.1542, 0.9664, "fig:6-138"],
      ["Weather", 0.1627, 0.8852, 0.2206, 0.9664, "fig:6-66"],
      ["Charts", 0.2313, 0.8852, 0.2912, 0.9664, "app:Charts"],
      ["Apps", 0.9079, 0.8852, 0.9679, 0.9664, "app:MFW Apps"],
    ] },
    '7-1': { owner: "GMC", module: "AFCS", controls: [
      ["BANK", 0.2882, 0.1765, 0.3353, 0.3445, "do:mode|BANK", "mode|BANK"],
      ["VNAV", 0.6137, 0.1765, 0.6608, 0.3445, "do:mode|VNAV", "mode|VNAV"],
      ["AP", 0.798, 0.1765, 0.8451, 0.3445, "do:mode|AP", "mode|AP"],
      ["YD", 0.8882, 0.1765, 0.9353, 0.3445, "do:mode|YD", "mode|YD"],
      ["FD", 0.8431, 0.437, 0.8902, 0.605, "do:mode|FD", "mode|FD"],
      ["AT", 0.102, 0.7059, 0.149, 0.8739, "do:mode|AT", "mode|AT"],
      ["APR", 0.2039, 0.7059, 0.251, 0.8739, "do:mode|APR", "mode|APR"],
      ["NAV", 0.2882, 0.7059, 0.3353, 0.8739, "do:mode|NAV", "mode|NAV"],
      ["HDG", 0.3745, 0.7059, 0.4216, 0.8739, "do:mode|HDG", "mode|HDG"],
      ["VS", 0.5294, 0.7059, 0.5765, 0.8739, "do:mode|VS", "mode|VS"],
      ["FLC", 0.6137, 0.7059, 0.6608, 0.8739, "do:mode|FLC", "mode|FLC"],
      ["ALT", 0.7, 0.7059, 0.7471, 0.8739, "do:mode|ALT", "mode|ALT"],
      ["SPD · Selected Speed", 0.0902, 0.2101, 0.1608, 0.5378, "fig:7-36"],
      ["HDG/TRK · Selected Heading", 0.3569, 0.2185, 0.4333, 0.5378, "fig:7-16"],
      ["ALT · Selected Altitude", 0.6824, 0.2185, 0.7647, 0.5378, "fig:7-30"],
      ["DN", 0.5333, 0.1933, 0.5706, 0.3866, "do:wheel|-100"],
      ["UP", 0.5333, 0.395, 0.5706, 0.5798, "do:wheel|100"],
      ["L/R · FD source", 0.8451, 0.6891, 0.8922, 0.8824, "do:fdSource", "fdSource"],
    ] },
    '7-16': { owner: "PFD", module: "AFCS", controls: [
      ["0", 0.152, 0.8016, 0.2304, 0.9231, "do:key|heading|0"],
      ["1", 0.0564, 0.3522, 0.1348, 0.4737, "do:key|heading|1"],
      ["2", 0.152, 0.3522, 0.2304, 0.4737, "do:key|heading|2"],
      ["3", 0.2475, 0.3522, 0.326, 0.4737, "do:key|heading|3"],
      ["4", 0.0564, 0.502, 0.1348, 0.6235, "do:key|heading|4"],
      ["5", 0.152, 0.502, 0.2304, 0.6235, "do:key|heading|5"],
      ["6", 0.2475, 0.502, 0.326, 0.6235, "do:key|heading|6"],
      ["7", 0.0564, 0.6518, 0.1348, 0.7733, "do:key|heading|7"],
      ["8", 0.152, 0.6518, 0.2304, 0.7733, "do:key|heading|8"],
      ["9", 0.2475, 0.6518, 0.326, 0.7733, "do:key|heading|9"],
      ["Delete", 0.3603, 0.1943, 0.5588, 0.332, "do:key|heading|delete"],
      ["Enter", 0.3603, 0.7935, 0.5588, 0.9271, "do:key|heading|enter"],
      ["Back", 0.0392, 0.0405, 0.1422, 0.1457, "do:key|heading|back"],
      ["Selected Heading", 0.1078, 0.1943, 0.2966, 0.3279, "do:key|heading|current", "value|heading"],
      ["SYNC", 0.3603, 0.3563, 0.5588, 0.4899, "do:key|heading|sync"],
    ] },
    '7-30': { owner: "PFD", module: "AFCS", controls: [
      ["0", 0.1599, 0.7927, 0.2411, 0.9146, "do:key|altitude|0"],
      ["1", 0.0609, 0.3415, 0.1421, 0.4634, "do:key|altitude|1"],
      ["2", 0.1599, 0.3415, 0.2411, 0.4634, "do:key|altitude|2"],
      ["3", 0.2589, 0.3415, 0.3401, 0.4634, "do:key|altitude|3"],
      ["4", 0.0609, 0.4919, 0.1421, 0.6138, "do:key|altitude|4"],
      ["5", 0.1599, 0.4919, 0.2411, 0.6138, "do:key|altitude|5"],
      ["6", 0.2589, 0.4919, 0.3401, 0.6138, "do:key|altitude|6"],
      ["7", 0.0609, 0.6423, 0.1421, 0.7642, "do:key|altitude|7"],
      ["8", 0.1599, 0.6423, 0.2411, 0.7642, "do:key|altitude|8"],
      ["9", 0.2589, 0.6423, 0.3401, 0.7642, "do:key|altitude|9"],
      ["Delete", 0.3756, 0.1667, 0.5838, 0.3089, "do:key|altitude|delete"],
      ["Enter", 0.3731, 0.7846, 0.5863, 0.9106, "do:key|altitude|enter"],
      ["Back", 0.0558, 0.0407, 0.1472, 0.1545, "do:key|altitude|back"],
      ["Selected Altitude", 0.0761, 0.1829, 0.3452, 0.2927, "do:key|altitude|current", "value|altitude"],
      ["+ / −", 0.0609, 0.7846, 0.1447, 0.9106, "do:key|altitude|sign"],
      ["MSL", 0.3731, 0.3374, 0.4772, 0.4756, "do:units|altitude|MSL", "units|altitude|MSL"],
      ["Flight Level", 0.4797, 0.3374, 0.5863, 0.4756, "do:units|altitude|FL", "units|altitude|FL"],
    ] },
    '7-33': { owner: "PFD", module: "AFCS", controls: [
      ["0", 0.1574, 0.8016, 0.2386, 0.9231, "do:key|vs|0"],
      ["1", 0.0584, 0.3522, 0.1396, 0.4737, "do:key|vs|1"],
      ["2", 0.1574, 0.3522, 0.2386, 0.4737, "do:key|vs|2"],
      ["3", 0.2563, 0.3522, 0.3376, 0.4737, "do:key|vs|3"],
      ["4", 0.0584, 0.502, 0.1396, 0.6235, "do:key|vs|4"],
      ["5", 0.1574, 0.502, 0.2386, 0.6235, "do:key|vs|5"],
      ["6", 0.2563, 0.502, 0.3376, 0.6235, "do:key|vs|6"],
      ["7", 0.0584, 0.6518, 0.1396, 0.7733, "do:key|vs|7"],
      ["8", 0.1574, 0.6518, 0.2386, 0.7733, "do:key|vs|8"],
      ["9", 0.2563, 0.6518, 0.3376, 0.7733, "do:key|vs|9"],
      ["Delete", 0.368, 0.1822, 0.5888, 0.3198, "do:key|vs|delete"],
      ["Enter", 0.3706, 0.7976, 0.5838, 0.9312, "do:key|vs|enter"],
      ["Back", 0.0508, 0.0364, 0.1472, 0.1498, "do:key|vs|back"],
      ["Vertical Speed Select", 0.0635, 0.1862, 0.3376, 0.3158, "do:key|vs|current", "value|vs"],
    ] },
    '7-36': { owner: "PFD", module: "AFCS", controls: [
      ["0", 0.4132, 0.8016, 0.509, 0.9231, "do:key|ias|0"],
      ["1", 0.2964, 0.3522, 0.3922, 0.4737, "do:key|ias|1"],
      ["2", 0.4132, 0.3522, 0.509, 0.4737, "do:key|ias|2"],
      ["3", 0.5299, 0.3522, 0.6257, 0.4737, "do:key|ias|3"],
      ["4", 0.2964, 0.502, 0.3922, 0.6235, "do:key|ias|4"],
      ["5", 0.4132, 0.502, 0.509, 0.6235, "do:key|ias|5"],
      ["6", 0.5299, 0.502, 0.6257, 0.6235, "do:key|ias|6"],
      ["7", 0.2964, 0.6518, 0.3922, 0.7733, "do:key|ias|7"],
      ["8", 0.4132, 0.6518, 0.509, 0.7733, "do:key|ias|8"],
      ["9", 0.5299, 0.6518, 0.6257, 0.7733, "do:key|ias|9"],
      ["Delete", 0.6647, 0.1862, 0.9222, 0.332, "do:key|ias|delete"],
      ["Enter", 0.6677, 0.7935, 0.9251, 0.9271, "do:key|ias|enter"],
      ["Back", 0.2874, 0.0364, 0.4012, 0.1619, "do:key|ias|back"],
      ["Selected Speed", 0.3323, 0.1903, 0.6108, 0.3239, "do:key|ias|current", "value|ias"],
      ["IAS", 0.6617, 0.3522, 0.7934, 0.4939, "do:units|ias|IAS", "units|ias|IAS"],
      ["Mach", 0.7964, 0.3522, 0.9222, 0.4939, "do:units|ias|Mach", "units|ias|Mach"],
    ] },
    '7-26': { owner: "PFD", module: "AFCS", controls: [
      ["0", 0.1273, 0.7895, 0.193, 0.9109, "do:key|course|0"],
      ["1", 0.0472, 0.3401, 0.1129, 0.4615, "do:key|course|1"],
      ["2", 0.1273, 0.3401, 0.193, 0.4615, "do:key|course|2"],
      ["3", 0.2074, 0.3401, 0.2731, 0.4615, "do:key|course|3"],
      ["4", 0.0472, 0.4899, 0.1129, 0.6113, "do:key|course|4"],
      ["5", 0.1273, 0.4899, 0.193, 0.6113, "do:key|course|5"],
      ["6", 0.2074, 0.4899, 0.2731, 0.6113, "do:key|course|6"],
      ["7", 0.0472, 0.6397, 0.1129, 0.7611, "do:key|course|7"],
      ["8", 0.1273, 0.6397, 0.193, 0.7611, "do:key|course|8"],
      ["9", 0.2074, 0.6397, 0.2731, 0.7611, "do:key|course|9"],
      ["Delete", 0.2977, 0.1781, 0.4764, 0.3158, "do:key|course|delete"],
      ["Enter", 0.2998, 0.7854, 0.4723, 0.919, "do:key|course|enter"],
      ["Back", 0.037, 0.0445, 0.1191, 0.1579, "do:key|course|back"],
      ["Course", 0.0801, 0.1741, 0.2382, 0.3117, "do:key|course|current", "value|course"],
      ["Direct", 0.2977, 0.336, 0.4764, 0.4737, "do:key|course|sync"],
    ] },
    '2-52': { owner: "PFD", module: "Minimums", controls: [
      ["0", 0.0824, 0.9272, 0.125, 0.972, "do:key|minimum|0"],
      ["1", 0.0319, 0.7843, 0.0745, 0.8291, "do:key|minimum|1"],
      ["2", 0.0824, 0.7843, 0.125, 0.8291, "do:key|minimum|2"],
      ["3", 0.133, 0.7843, 0.1755, 0.8291, "do:key|minimum|3"],
      ["4", 0.0319, 0.8319, 0.0745, 0.8768, "do:key|minimum|4"],
      ["5", 0.0824, 0.8319, 0.125, 0.8768, "do:key|minimum|5"],
      ["6", 0.133, 0.8319, 0.1755, 0.8768, "do:key|minimum|6"],
      ["7", 0.0319, 0.8796, 0.0745, 0.9244, "do:key|minimum|7"],
      ["8", 0.0824, 0.8796, 0.125, 0.9244, "do:key|minimum|8"],
      ["9", 0.133, 0.8796, 0.1755, 0.9244, "do:key|minimum|9"],
      ["Delete", 0.1915, 0.7283, 0.2926, 0.7759, "do:key|minimum|delete"],
      ["Enter", 0.1915, 0.9328, 0.2952, 0.9776, "do:key|minimum|enter"],
      ["Minimums Mode", 0.1915, 0.7787, 0.2952, 0.8347, "do:minimumMode", "minimumMode"],
      ["Delete MINS", 0.1915, 0.8852, 0.2952, 0.93, "do:minimumOff"],
      ["Minimums", 0.0372, 0.7311, 0.1729, 0.7759, "do:key|minimum|current", "value|minimum"],
      ["Back", 0.0266, 0.6807, 0.0851, 0.7255, "do:key|minimum|back"],
      ["PFD Menu", 0.9335, 0.0196, 0.9761, 0.0588, "fig:U56-1"],
    ] },
    '6-148': { owner: "SDU", module: "Transponder", controls: [
      ["Auto", 0.6431, 0.3411, 0.9471, 0.4482, "do:xpdr|Auto", "xpdr|Auto"],
      ["TA Only", 0.6431, 0.4615, 0.9471, 0.5686, "do:xpdr|TA Only", "xpdr|TA Only"],
      ["ALT", 0.6431, 0.592, 0.9471, 0.699, "do:xpdr|ALT", "xpdr|ALT"],
      ["On", 0.6431, 0.7124, 0.9471, 0.8194, "do:xpdr|ON", "xpdr|ON"],
      ["Standby", 0.6431, 0.8294, 0.9471, 0.9365, "do:xpdr|STBY", "xpdr|STBY"],
      ["IDENT", 0.2353, 0.7324, 0.3784, 0.8328, "do:ident", "ident"],
      ["Transponder code", 0.0569, 0.4214, 0.202, 0.5217, "app:Transponder"],
      ["Back", 0.6275, 0.2341, 0.6902, 0.3244, "do:back"],
    ] },
    '1-23': { owner: "MFD", module: "Window Manager", face: [0.0216, 0.018, 0.9784, 0.979], controls: [
      ["Engine", 0.0275, 0.0509, 0.2059, 0.3353, "app:Engine"],
      ["Fuel", 0.0275, 0.3383, 0.2059, 0.497, "app:Fuel"],
      ["Electrical", 0.0275, 0.7365, 0.2059, 0.8533, "app:Electrical"],
      ["ECS", 0.0275, 0.8623, 0.2059, 0.9701, "app:ECS"],
      ["Full / Split", 0.8647, 0.0808, 0.9255, 0.1437, "do:toggleSplit", "split"],
      ["Map Menu", 0.9255, 0.0808, 0.9686, 0.1437, "fig:6-133"],
      ["Map", 0.2176, 0.8862, 0.2706, 0.9731, "app:Map"],
      ["Traffic", 0.2725, 0.8862, 0.3235, 0.9731, "fig:6-138"],
      ["Weather", 0.3255, 0.8862, 0.3804, 0.9731, "fig:6-66"],
      ["Charts", 0.3804, 0.8862, 0.4314, 0.9731, "app:Charts"],
      ["Apps", 0.9275, 0.8862, 0.9706, 0.9731, "app:MFW Apps"],
    ] },
    '1-35': { owner: "MFD", module: "Window Manager", controls: [
      ["Full / Split · PFW full", 0.601, 0.0448, 0.6779, 0.0924, "do:toggleSplit", "split"],
      ["Full / Split · PFW split", 0.7692, 0.479, 0.851, 0.5266, "do:toggleSplit", "split"],
      ["Full / Split · MFW left", 0.2981, 0.8571, 0.3702, 0.9048, "do:toggleSplit", "split"],
      ["Full / Split · MFW right", 0.8413, 0.8571, 0.9135, 0.9048, "do:toggleSplit", "split"],
      ["PFD Menu", 0.6875, 0.0448, 0.7644, 0.0952, "fig:U56-1"],
      ["Map Menu", 0.851, 0.479, 0.9231, 0.5266, "fig:6-133"],
    ] },
    '1-3': { owner: "MFD", module: "Window Manager", controls: [
      ["PPFD · PFW", 0.0216, 0.1207, 0.1745, 0.3678, "fig:2-1"],
      ["PPFD · MFW", 0.1765, 0.1207, 0.2745, 0.3678, "fig:1-31"],
      ["EIS", 0.3647, 0.1207, 0.4176, 0.3678, "fig:3-2"],
      ["MFD · left MFW", 0.4216, 0.1207, 0.5176, 0.3678, "fig:6-138"],
      ["MFD · right MFW", 0.5235, 0.1207, 0.6196, 0.3678, "fig:6-138"],
      ["CPFD · PFW", 0.702, 0.1149, 0.9804, 0.3736, "fig:1-22"],
      ["PPFD · EIS", 0.3039, 0.6408, 0.402, 0.7443, "fig:3-2"],
      ["MFD · Full", 0.5431, 0.6466, 0.7882, 0.8707, "fig:1-23"],
    ] },
    '7-2': { owner: "PFD", module: "AFCS", face: [0.1217, 0.4006, 0.926, 0.9944], controls: [
      ["PFD Menu", 0.8807, 0.4062, 0.9236, 0.4426, "fig:U56-1"],
      ["Full / Split", 0.8449, 0.4062, 0.8807, 0.4426, "do:toggleSplit", "split"],
      ["Selected Altitude", 0.6683, 0.4734, 0.7494, 0.507, "fig:7-30"],
      ["Selected Heading", 0.389, 0.7171, 0.4415, 0.7647, "fig:7-16"],
      ["CDI · NAV Source", 0.3962, 0.9104, 0.4439, 0.9552, "do:cdi", "cdi"],
    ] },
    'U56-1': { owner: "PFD", module: "PFD Menu", controls: [
      ["Back", 0.0251, 0.0196, 0.1872, 0.1345, "do:back"],
      ["EIS Display Mode", 0.8128, 0.0196, 0.9609, 0.1204, "do:eis", "eis"],
      ["CDI · NAV Source", 0.0531, 0.1709, 0.5, 0.3473, "do:cdi", "cdi"],
      ["SUSP", 0.5168, 0.1709, 0.9413, 0.3473, "do:susp", "susp"],
      ["Speed Bugs", 0.0531, 0.3782, 0.2654, 0.5574, "fig:2-5"],
      ["Timers & Messages", 0.2877, 0.3782, 0.5, 0.5574, "app:Timers & Messages"],
      ["Minimums", 0.5223, 0.3782, 0.9413, 0.5574, "fig:2-52"],
      ["Bearing Pointers", 0.0531, 0.5882, 0.5, 0.7647, "app:Navigation"],
      ["HSI Settings", 0.5223, 0.5882, 0.9413, 0.7647, "fig:6-144"],
      ["Sensor Status", 0.0531, 0.7927, 0.5, 0.9636, "app:Sensor Status"],
      ["PFD Settings", 0.5223, 0.7927, 0.9413, 0.9636, "fig:2-8"],
    ] },
    'U56-2': { owner: "SDU", module: "Window Manager", controls: [
      ["Back", 0.0363, 0.0196, 0.1716, 0.1148, "do:back"],
      ["Displays", 0.1914, 0.0196, 0.8119, 0.1148, "do:native|Window Manager"],
      ["PPFD · Full / Split", 0.0396, 0.2101, 0.2673, 0.3361, "do:seatSplit|PPFD", "split|PPFD"],
      ["MFD · left MFW", 0.3795, 0.2101, 0.505, 0.3361, "do:window|MFD|left|1-33"],
      ["MFD · right MFW", 0.5083, 0.2101, 0.6205, 0.3361, "do:window|MFD|right|1-33"],
      ["CPFD", 0.7294, 0.2101, 0.9538, 0.3361, "do:window|CPFD|full|1-34"],
      ["CDI · NAV Source", 0.0693, 0.395, 0.5083, 0.5574, "do:cdi", "cdi"],
      ["SUSP", 0.538, 0.395, 0.934, 0.5574, "do:susp", "susp"],
      ["Speed Bugs", 0.0693, 0.577, 0.2739, 0.7367, "fig:2-5"],
      ["Timers & Messages", 0.297, 0.577, 0.5116, 0.7367, "app:Timers & Messages"],
      ["Minimums", 0.538, 0.577, 0.9307, 0.7367, "fig:2-52"],
      ["Bearing Pointers", 0.0693, 0.7591, 0.5083, 0.9188, "app:Navigation"],
      ["HSI Settings", 0.538, 0.7591, 0.9307, 0.9188, "fig:6-144"],
    ] },
    'U54-1': { owner: "MFD", module: "MFW Apps", controls: [
      ["Back", 0.0377, 0.0252, 0.1779, 0.1373, "do:back"],
      ["Display Mode · PFW / EIS", 0.7008, 0.0308, 0.8329, 0.1261, "do:appDisplayMode", "appDisplayMode"],
      ["Map", 0.0755, 0.1793, 0.2749, 0.3613, "fig:6-133"],
      ["Traffic", 0.3342, 0.1793, 0.5337, 0.3613, "fig:6-138"],
      ["Weather", 0.593, 0.1793, 0.7925, 0.3613, "do:mfwSub|Weather"],
      ["Flight Plan", 0.0755, 0.423, 0.2749, 0.605, "app:Flight Plan"],
      ["Audio", 0.3342, 0.423, 0.5337, 0.605, "do:mfwSub|CNS"],
      ["Charts", 0.593, 0.423, 0.7925, 0.605, "app:Charts"],
      ["Systems", 0.0755, 0.6639, 0.2749, 0.8459, "do:mfwSub|Systems"],
      ["Video", 0.3342, 0.6639, 0.5337, 0.8459, "app:Video"],
      ["Map", 0.876, 0.014, 0.9892, 0.1401, "fig:6-133"],
      ["Traffic", 0.876, 0.1849, 0.9892, 0.3109, "fig:6-138"],
      ["Weather", 0.876, 0.3445, 0.9892, 0.4706, "do:mfwSub|Weather"],
      ["Charts", 0.876, 0.507, 0.9892, 0.6331, "app:Charts"],
      ["Apps", 0.876, 0.8599, 0.9892, 0.986, "app:MFW Apps"],
    ] },
    '6-43': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.0521, 0.0396, 0.1615, 0.198, "do:back"],
      ["SiriusXM", 0.0521, 0.2525, 0.9401, 0.4554, "do:sourcePick|SiriusXM", "wxSource|SiriusXM"],
      ["Connext", 0.0521, 0.4802, 0.9401, 0.6832, "do:sourcePick|Connext", "wxSource|Connext"],
      ["ACARS", 0.0521, 0.7129, 0.9401, 0.9158, "do:sourcePick|ACARS", "wxSource|ACARS"],
    ] },
    '6-44': { owner: "MFD", module: "ACARS Weather", controls: [
      ["Back", 0.0567, 0.0306, 0.1633, 0.1441, "do:back"],
      ["Select Coverage", 0.0667, 0.3581, 0.49, 0.4891, "fig:6-45"],
      ["Select Report Types", 0.0667, 0.6594, 0.49, 0.786, "fig:6-48"],
      ["Send", 0.3733, 0.8079, 0.9233, 0.9301, "do:acarsSend"],
    ] },
    '6-45': { owner: "MFD", module: "ACARS Weather", controls: [
      ["Back", 0.0255, 0.0306, 0.098, 0.1531, "do:back"],
      ["Back", 0.5235, 0.3418, 0.598, 0.4592, "do:back"],
      ["Origin", 0.0333, 0.1786, 0.2451, 0.3112, "do:coverage|Origin", "coverage|Origin"],
      ["Destination", 0.0333, 0.4949, 0.2451, 0.6276, "do:coverage|Destination", "coverage|Destination"],
      ["METAR", 0.5294, 0.4796, 0.7373, 0.6071, "do:acarsProduct|METAR", "acarsProduct|METAR"],
      ["TAF", 0.7549, 0.4796, 0.9627, 0.6071, "do:acarsProduct|TAF", "acarsProduct|TAF"],
      ["Metro WX", 0.5294, 0.6378, 0.7373, 0.7653, "do:acarsProduct|Metro Weather", "acarsProduct|Metro Weather"],
      ["NOTAM", 0.7549, 0.6378, 0.9627, 0.7653, "do:acarsProduct|NOTAM", "acarsProduct|NOTAM"],
      ["PIREP", 0.5294, 0.801, 0.7373, 0.9286, "do:acarsProduct|PIREP", "acarsProduct|PIREP"],
    ] },
    '6-48': { owner: "MFD", module: "ACARS Weather", controls: [
      ["Back", 0.0255, 0.0305, 0.098, 0.1523, "do:back"],
      ["Back", 0.5235, 0.3401, 0.598, 0.4569, "do:back"],
      ["Origin", 0.0333, 0.1777, 0.2451, 0.3096, "do:coverage|Origin", "coverage|Origin"],
      ["Destination", 0.0333, 0.4924, 0.2451, 0.6244, "do:coverage|Destination", "coverage|Destination"],
      ["METAR", 0.5294, 0.4772, 0.7373, 0.6041, "do:acarsProduct|METAR", "acarsProduct|METAR"],
      ["TAF", 0.7549, 0.4772, 0.9627, 0.6041, "do:acarsProduct|TAF", "acarsProduct|TAF"],
      ["Metro WX", 0.5294, 0.6345, 0.7373, 0.7614, "do:acarsProduct|Metro Weather", "acarsProduct|Metro Weather"],
      ["NOTAM", 0.7549, 0.6345, 0.9627, 0.7614, "do:acarsProduct|NOTAM", "acarsProduct|NOTAM"],
      ["PIREP", 0.5294, 0.797, 0.7373, 0.9239, "do:acarsProduct|PIREP", "acarsProduct|PIREP"],
    ] },
    '6-3': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.0696, 0.0224, 0.2527, 0.1176, "do:back"],
    ] },
    '6-5': { owner: "MFD", module: "Datalink Weather", face: [0.0264, 0.0235, 0.9736, 0.9765], controls: [
      ["Datalink Weather Menu", 0.9085, 0.0235, 0.9675, 0.0938, "fig:6-2"],
      ["Full / Split", 0.8455, 0.0235, 0.9065, 0.0938, "do:toggleSplit", "split"],
      ["Overlay Status Detail", 0.0325, 0.8592, 0.1606, 0.9589, "fig:6-3"],
    ] },
    '6-7': { owner: "MFD", module: "Datalink Weather", face: [0.0294, 0.0242, 0.9706, 0.9758], controls: [
      ["Datalink Weather Menu", 0.8982, 0.0242, 0.9661, 0.0879, "fig:6-2"],
      ["Full / Split", 0.8394, 0.0242, 0.9005, 0.0879, "do:toggleSplit", "split"],
      ["Overlay Status Detail", 0.0385, 0.7121, 0.1561, 0.8848, "fig:6-3"],
      ["Map", 0.0385, 0.9091, 0.086, 0.9697, "fig:6-133"],
      ["Traffic", 0.0995, 0.9091, 0.1561, 0.9697, "fig:6-138"],
      ["Weather", 0.1652, 0.9091, 0.224, 0.9697, "do:mfwSub|Weather"],
      ["Charts", 0.233, 0.9091, 0.2964, 0.9697, "app:Charts"],
      ["Apps", 0.9095, 0.9091, 0.9638, 0.9697, "fig:U54-1"],
    ] },
    '6-13': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Datalink Weather Menu", 0.5882, 0.0304, 0.6294, 0.1174, "fig:6-2"],
      ["Full / Split", 0.5431, 0.0304, 0.5863, 0.1174, "do:toggleSplit", "split"],
      ["Overlay Status Detail", 0.0314, 0.8739, 0.102, 0.9522, "fig:6-3"],
      ["Back", 0.6706, 0.1957, 0.7333, 0.2957, "do:back"],
    ] },
    '6-16': { owner: "MFD", module: "Datalink Weather", face: [0.0283, 0.0234, 0.9737, 0.9678], controls: [
      ["Datalink Weather Menu", 0.903, 0.0234, 0.9677, 0.0965, "fig:6-2"],
      ["Full / Split", 0.8444, 0.0234, 0.903, 0.0965, "do:toggleSplit", "split"],
      ["Overlay Status Detail", 0.0343, 0.8713, 0.1636, 0.9591, "fig:6-3"],
    ] },
    '6-20': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.7241, 0.0383, 0.7925, 0.1062, "do:back"],
      ["METARs", 0.7261, 0.2094, 0.9481, 0.2832, "do:wxLayer|METAR", "wxLayer|METAR"],
      ["Lightning", 0.7261, 0.295, 0.9481, 0.3717, "do:wxLayer|Lightning", "wxLayer|Lightning"],
    ] },
    '6-46': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.4957, 0.035, 0.5696, 0.105, "do:back"],
      ["Map", 0.037, 0.9067, 0.0848, 0.9738, "fig:6-133"],
      ["Traffic", 0.1, 0.9067, 0.1565, 0.9738, "fig:6-138"],
      ["Weather", 0.1652, 0.9067, 0.2261, 0.9738, "do:mfwSub|Weather"],
      ["Charts", 0.2304, 0.9067, 0.2891, 0.9738, "app:Charts"],
      ["Apps", 0.9065, 0.9067, 0.9717, 0.9738, "fig:U54-1"],
    ] },
    '6-47': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.3412, 0.395, 0.4083, 0.4622, "do:back"],
    ] },
    '6-51': { owner: "MFD", module: "Datalink Weather", controls: [
      ["Back", 0.3392, 0.3591, 0.4098, 0.4332, "do:back"],
    ] },
    '6-53': { owner: "SDU", module: "ACARS Weather", controls: [
      ["Create New", 0.052, 0.7647, 0.9591, 0.8683, "do:native|ACARS Weather"],
      ["Window Manager", 0.6171, 0.8852, 0.803, 0.9748, "fig:1-31"],
      ["Apps", 0.8216, 0.8852, 0.948, 0.9748, "app:Apps"],
    ] },
    '6-50': { owner: "SDU", module: "ACARS Weather", controls: [
      ["Waypoint Info", 0.0235, 0.2882, 0.1157, 0.4029, "app:Waypoint Info"],
      ["Frequency", 0.0235, 0.4059, 0.1157, 0.5059, "app:Waypoint Info"],
      ["Weather", 0.0235, 0.5088, 0.1157, 0.6294, "fig:6-15"],
      ["Runway", 0.0235, 0.6324, 0.1157, 0.7441, "app:Waypoint Info"],
      ["NOTAMs", 0.0235, 0.7471, 0.1157, 0.8588, "app:ACARS Weather"],
      ["Create New", 0.5235, 0.7765, 0.9725, 0.8647, "do:native|ACARS Weather"],
      ["Window Manager", 0.3098, 0.8853, 0.402, 0.9765, "fig:1-31"],
      ["Apps", 0.4098, 0.8853, 0.4725, 0.9765, "app:Apps"],
      ["Window Manager", 0.8098, 0.8853, 0.9, 0.9765, "fig:1-31"],
      ["Apps", 0.9059, 0.8853, 0.9765, 0.9765, "app:Apps"],
    ] },
    '6-54': { owner: "MFD", module: "Lightning", face: [0.0278, 0.0224, 0.9722, 0.9748], controls: [
      ["Back", 0.7195, 0.0364, 0.7773, 0.1064, "do:back"],
      ["Clear Lightning", 0.7238, 0.1148, 0.9422, 0.2101, "do:clearLightning"],
      ["Mode · Strike / Cell", 0.7238, 0.2185, 0.9422, 0.3137, "do:lightMode", "lightMode"],
      ["Legend · Lightning Age and Symbols", 0.7238, 0.4314, 0.9422, 0.5238, "fig:U523-1"],
      ["Map", 0.0321, 0.8824, 0.0857, 0.9664, "fig:6-133"],
      ["Traffic", 0.0964, 0.8824, 0.1585, 0.9664, "fig:6-138"],
      ["Weather", 0.1649, 0.8824, 0.2248, 0.9664, "do:mfwSub|Weather"],
      ["Charts", 0.2334, 0.8824, 0.2934, 0.9664, "app:Charts"],
      ["Apps", 0.9036, 0.8824, 0.9679, 0.9664, "fig:U54-1"],
    ] },
    '6-55': { owner: "MFD", module: "Map", face: [0.0278, 0.0224, 0.9722, 0.9748], controls: [
      ["Map Menu", 0.9038, 0.0224, 0.9658, 0.0868, "fig:6-133"],
      ["Full / Split", 0.8462, 0.0224, 0.9017, 0.0868, "do:toggleSplit", "split"],
      ["Map", 0.0321, 0.8852, 0.0876, 0.9636, "fig:6-133"],
      ["Traffic", 0.094, 0.8852, 0.1517, 0.9636, "fig:6-138"],
      ["Weather", 0.1603, 0.8852, 0.2201, 0.9636, "do:mfwSub|Weather"],
      ["Charts", 0.2286, 0.8852, 0.2949, 0.9636, "app:Charts"],
      ["Apps", 0.9038, 0.8852, 0.9637, 0.9636, "fig:U54-1"],
    ] },
    '6-105': { owner: "MFD", module: "Terrain", face: [0.0269, 0.0239, 0.9731, 0.9761], controls: [
      ["Map Menu", 0.9089, 0.0269, 0.9648, 0.0925, "fig:6-133"],
      ["Full / Split", 0.8447, 0.0269, 0.9089, 0.0925, "do:toggleSplit", "split"],
      ["Terrain · Overlay Status Detail", 0.0373, 0.8866, 0.1615, 0.9642, "fig:6-135"],
    ] },
    '6-116': { owner: "MFD", module: "Terrain", face: [0.0269, 0.0239, 0.9731, 0.9761], controls: [
      ["Map Menu", 0.9089, 0.0269, 0.9648, 0.0925, "fig:6-133"],
      ["Full / Split", 0.8447, 0.0269, 0.9089, 0.0925, "do:toggleSplit", "split"],
      ["Terrain · Overlay Status Detail", 0.0373, 0.8866, 0.1615, 0.9642, "fig:6-135"],
    ] },
    '6-106': { owner: "MFD", module: "Terrain", controls: [
      ["Back", 0.5765, 0.2765, 0.6647, 0.4647, "do:back"],
    ] },
    '6-135': { owner: "MFD", module: "Terrain", face: [0.0251, 0.0224, 0.9728, 0.9748], controls: [
      ["Back", 0.0356, 0.2017, 0.1172, 0.2745, "do:back"],
      ["Map", 0.0293, 0.9076, 0.0879, 0.9748, "fig:6-133"],
      ["Traffic", 0.0962, 0.9076, 0.1569, 0.9748, "fig:6-138"],
      ["Weather", 0.1632, 0.9076, 0.2238, 0.9748, "do:mfwSub|Weather"],
      ["Charts", 0.228, 0.9076, 0.2887, 0.9748, "app:Charts"],
      ["Apps", 0.9059, 0.9076, 0.9707, 0.9748, "fig:U54-1"],
    ] },
    '6-107': { owner: "SDU", module: "Inhibits", controls: [
      ["TAWS · Inhibit", 0.4422, 0.8095, 0.552, 0.8571, "do:inhibitSet|TAWS|1", "inhibitOn|TAWS"],
      ["TAWS · Normal", 0.4422, 0.8571, 0.552, 0.8964, "do:inhibitSet|TAWS|0", "inhibitOff|TAWS"],
      ["Inhibits", 0.396, 0.9048, 0.4913, 0.9748, "fig:6-117"],
      ["OK", 0.5087, 0.9048, 0.6098, 0.9748, "do:back"],
    ] },
    '6-118': { owner: "SDU", module: "Inhibits", controls: [
      ["TAWS · Inhibit", 0.4422, 0.8095, 0.552, 0.8571, "do:inhibitSet|TAWS|1", "inhibitOn|TAWS"],
      ["TAWS · Normal", 0.4422, 0.8571, 0.552, 0.8964, "do:inhibitSet|TAWS|0", "inhibitOff|TAWS"],
      ["Inhibits", 0.396, 0.9048, 0.4913, 0.9748, "fig:6-117"],
      ["OK", 0.5087, 0.9048, 0.6098, 0.9748, "do:back"],
    ] },
    '6-126': { owner: "SDU", module: "Inhibits", controls: [
      ["TAWS · Inhibit", 0.6686, 0.2722, 0.7529, 0.4573, "do:inhibitSet|TAWS|1", "inhibitOn|TAWS"],
      ["TAWS · Normal", 0.6686, 0.4573, 0.7529, 0.557, "do:inhibitSet|TAWS|0", "inhibitOff|TAWS"],
      ["GPWS · Inhibit", 0.7608, 0.2722, 0.8471, 0.4573, "do:inhibitSet|GPWS|1", "inhibitOn|GPWS"],
      ["GPWS · Normal", 0.7608, 0.4573, 0.8471, 0.557, "do:inhibitSet|GPWS|0", "inhibitOff|GPWS"],
      ["Flap Override · OVRD", 0.7157, 0.5886, 0.8, 0.782, "do:inhibitSet|Flap Override|1", "inhibitOn|Flap Override"],
      ["Flap Override · Off", 0.7157, 0.782, 0.8, 0.8861, "do:inhibitSet|Flap Override|0", "inhibitOff|Flap Override"],
    ] },
    '6-130': { owner: "SDU", module: "Inhibits", controls: [
      ["TAWS · Inhibit", 0.7471, 0.2984, 0.8118, 0.4175, "do:inhibitSet|TAWS|1", "inhibitOn|TAWS"],
      ["TAWS · Normal", 0.7471, 0.4175, 0.8118, 0.4817, "do:inhibitSet|TAWS|0", "inhibitOff|TAWS"],
      ["GPWS · Inhibit", 0.8196, 0.2984, 0.8843, 0.4175, "do:inhibitSet|GPWS|1", "inhibitOn|GPWS"],
      ["GPWS · Normal", 0.8196, 0.4175, 0.8843, 0.4817, "do:inhibitSet|GPWS|0", "inhibitOff|GPWS"],
      ["Flap Override · OVRD", 0.7863, 0.4869, 0.8471, 0.6162, "do:inhibitSet|Flap Override|1", "inhibitOn|Flap Override"],
      ["Flap Override · Off", 0.7863, 0.6162, 0.8471, 0.6859, "do:inhibitSet|Flap Override|0", "inhibitOff|Flap Override"],
      ["SurfaceWatch · Inhibit", 0.8157, 0.7277, 0.8863, 0.8571, "do:inhibitSet|SurfaceWatch|1", "inhibitOn|SurfaceWatch"],
      ["SurfaceWatch · Normal", 0.8157, 0.8571, 0.8863, 0.9267, "do:inhibitSet|SurfaceWatch|0", "inhibitOff|SurfaceWatch"],
    ] },
    '6-132': { owner: "SDU", module: "Inhibits", controls: [
      ["GS/GP · Inhibit", 0.7647, 0.5482, 0.851, 0.6599, "do:inhibitSet|GS/GP|1", "inhibitOn|GS/GP"],
      ["GS/GP · Normal", 0.7647, 0.6599, 0.851, 0.7462, "do:inhibitSet|GS/GP|0", "inhibitOff|GS/GP"],
      ["Inhibits", 0.7176, 0.7868, 0.8, 0.9492, "fig:6-117"],
      ["OK", 0.8078, 0.7868, 0.8922, 0.9492, "do:back"],
    ] },
    '6-72': { owner: "MFD", module: "Weather Radar", controls: [
      ["Back", 0.6196, 0.2751, 0.6725, 0.3755, "do:back"],
      ["STBY", 0.6275, 0.5109, 0.7941, 0.6157, "do:radar|standby", "hz|radarMode"],
      ["MAN", 0.7961, 0.5109, 0.9588, 0.6157, "do:radar|activate"],
      ["Radar Controls", 0.6275, 0.6288, 0.9667, 0.7424, "fig:6-66"],
      ["Display Mode", 0.6275, 0.7555, 0.9647, 0.8341, "do:radar|display", "hz|radarMode"],
      ["Map Menu", 0.5451, 0.0262, 0.5784, 0.0917, "fig:6-133"],
      ["Full / Split", 0.5059, 0.0262, 0.5431, 0.0917, "do:toggleSplit", "split"],
      ["Map", 0.0176, 0.8952, 0.0529, 0.9694, "fig:6-133"],
      ["Traffic", 0.0549, 0.8952, 0.0941, 0.9694, "fig:6-138"],
      ["Weather", 0.0961, 0.8952, 0.1373, 0.9694, "do:mfwSub|Weather"],
      ["Charts", 0.1373, 0.8952, 0.1804, 0.9694, "app:Charts"],
      ["Apps", 0.5431, 0.8952, 0.5804, 0.9694, "fig:U54-1"],
    ] },
    '6-100': { owner: "MFD", module: "Weather Radar", face: [0.0478, 0.0224, 0.9522, 0.9748], controls: [
      ["Map Menu", 0.8287, 0.0224, 0.9363, 0.0868, "fig:6-133"],
      ["Full / Split", 0.7131, 0.0224, 0.8207, 0.0868, "do:toggleSplit", "split"],
      ["Map", 0.0677, 0.9048, 0.1633, 0.9692, "fig:6-133"],
      ["Traffic", 0.1873, 0.9048, 0.2869, 0.9692, "fig:6-138"],
      ["Weather", 0.3028, 0.9048, 0.4303, 0.9692, "do:mfwSub|Weather"],
      ["Charts", 0.4343, 0.9048, 0.5618, 0.9692, "app:Charts"],
      ["Apps", 0.8167, 0.9048, 0.9402, 0.9692, "fig:U54-1"],
    ] },
  };
  const entries = {
    "Window Manager": "1-31",
    "PFD Menu": "U56-1",
    "PFD Settings": "2-8",
    "Wind": "2-39",
    "Speed Bugs": "2-5",
    "Aircraft Systems": "3-3",
    "Weather Radar": "6-66",
    "Traffic": "6-138",
    "HSI Settings": "6-144",
    "Inhibits": "6-117",
    "Datalink Weather": "6-2",
    "Lightning": "6-54",
    "AFCS": "7-1",
    "Minimums": "2-52",
    "MFW Apps": "U54-1",
    "PFD Menu · SDU": "U56-2",
    "ACARS Weather": "6-44",
    "Terrain": "6-105",
    "EIS": "3-2",
    "EIS Display Mode": "1-37",
    "System Summary": "3-3",
    "Advanced AFCS": "7-1",
    "Autothrottle": "7-1",
    "ECS": "3-4"
};
  // Entry buffers belong to a display. Aircraft selections and accepted values live in the existing avionics modules.
  const sessions = new Map();
  let initialBugs=null;
  const headingOf = n => (Math.round(n) % 360 + 360) % 360 || 360;
  function context(hooks) {
    const display = hooks.display || 'PPFD';
    if (!sessions.has(display)) sessions.set(display, {
      fields: {}, units: {altitude:'MSL',ias:'IAS'}, bugs:'takeoff',
      hsi:'Off', minimumMode:null, wxRequested:'Weather',
    });
    const target = hooks.pfdTarget || display;
    const seat = ['CPFD','SDU2'].includes(target) ? 'copilot' : 'pilot';
    return {display,seat,session:sessions.get(display),a:globalThis.AvionicsApp?.state,
      cfg:globalThis.DeckPFD?.config(target),windows:globalThis.StudyApps?.windows,
      hz:globalThis.HazardApp?.state,wx:globalThis.MissionApps?.state};
  }
  function selectedDisplay(c) {
    return ['PPFD','CPFD','MFD'].includes(c.display) ? c.display : c.windows?.selected || 'PPFD';
  }
  const receiver = c => c.a.pfds[c.seat].cdi;
  function bugAt(c,index) {
    return (c.session.bugs === 'takeoff' ? ['Vr','Vx','Vy'] : ['Vref','Vapp','Vga'])[Number(index)];
  }
  const tri = state => state ? 'ON' : 'OFF';
  function isMode(a,mode) {
    return {FD:a.fd, AP:a.ap, AT:a.at, YD:a.yd, BANK:a.halfBank, HDG:a.lateral==='HDG',
      NAV:['VOR','LOC','FMS'].includes(a.lateral) && !a.approach, APR:a.approach,
      VNAV:a.vnav, VS:a.vertical==='VS', ALT:a.vertical==='ALT', FLC:a.vertical==='FLC'}[mode];
  }
  function selectedValue(c,name) {
    if(name==='course')return globalThis.AvionicsApp.reference('course',c.seat).value;
    if(name==='ias')return globalThis.AvionicsApp.selectedIAS();
    if(name==='minimum')return c.a.minimums.value;
    return c.a[name];
  }
  function formatted(c,name) {
    const typed=c.session.fields[name];
    const value=typed !== undefined ? typed : selectedValue(c,name);
    if(value == null) return '—';
    if(name==='heading'||name==='course') return String(value).padStart(3,'0')+'°';
    if(name==='altitude' && c.session.units.altitude==='FL') return 'FL '+(typed ?? Math.round(value/100));
    if(name==='ias' && c.session.units.ias==='Mach') return typed===undefined ? 'M '+globalThis.AvionicsApp.speedInUnit(value,'IAS','Mach').toFixed(3) : 'M .'+typed;
    const suffix = {altitude:' FT',minimum:' FT',ias:' KT',vs:' FPM'}[name]||'';
    return String(value)+suffix;
  }
  function read(key,hooks={}) {
    const c=context(hooks), a=c.a;
    if(!a||!key) return '';
    const [cmd,x,y]=key.split('|');
    switch(cmd) {
      case 'cdi':return receiver(c);
      case 'susp':return tri(globalThis.FlightSuite?.state().suspended);
      case 'baroSync':return tri(a.baroSync);
      case 'cdiSync':return tri(c.cfg?.cdiSync);
      case 'std':return a.pfds[c.seat].std ? 'STD' : a.baroUnit==='HPA' ? Math.round(a.pfds[c.seat].baro * 33.86389)+' HPA' : a.pfds[c.seat].baro.toFixed(2)+' IN';
      case 'value':return formatted(c,x);
      case 'mode':return isMode(a,x) ? x : '';
      case 'fdSource':return a.fdSource==='copilot'?'R':'L';
      case 'units':return c.session.units[x]===y ? y : '';
      case 'split':return c.windows?.[x||selectedDisplay(c)]?.split?'Split':'Full';
      case 'appDisplayMode':return c.display==='MFD'?'PFW '+tri(c.windows.MFD.pfwMode):'EIS '+tri(c.windows[c.seat==='copilot'?'CPFD':'PPFD'].eisMode);
      case 'eis':return tri(c.windows?.[c.seat==='copilot'?'CPFD':'PPFD']?.eisMode);
      case 'orientation':return c.cfg?.orientation??'';
      case 'cfg':return tri(c.cfg?.[x]);
      case 'choice':return c.cfg?.[x]===y?y:'';
      case 'wind':return c.cfg?.wind??'';
      case 'hsi':return (c.cfg?.hsiMap?'Map':c.cfg?.hsiTraffic?'Traffic':'Off')===x ? x : '';
      case 'bugtab':if(!initialBugs)initialBugs=structuredClone(a.bugs);return c.session.bugs===x?x==='takeoff'?'Takeoff':'Landing':'';
      case 'bug':{const n=bugAt(c,x);return n+' '+tri(a.bugs[n].enabled);}
      case 'bugspeed':{const v=a.bugs[bugAt(c,x)].speed;return v===null?'— KT':v+' KT';}
      case 'elevMode':return a.systems.elevMode;
      case 'fuelUsed':return a.systems.fuelUsed+' LB';
      case 'propLow':return tri(a.systems.propLowSpeed);
      case 'temp':return globalThis.SystemSummary?.tempLabel(a.systems[x])??a.systems[x]+' °C';
      case 'hz':return c.hz?.[x]===undefined?'':String(c.hz[x]);
      case 'filter':return c.hz?.filter===x?x:'';
      case 'xpdr':return a.xpdrMode===x?x:'';
      case 'ident':return a.ident ? 'IDENT':'';
      case 'inhibit':return globalThis.DeckComms?.state?.inhibits[x]?'Inhibit':'Normal';
      case 'wxSource':return c.wx?.source===x?x:'';
      case 'inhibitOn':return globalThis.DeckComms?.state?.inhibits[x]?(x==='Flap Override'?'OVRD':'Inhibit'):'';
      case 'inhibitOff':return globalThis.DeckComms?.state?.inhibits[x]?'':(x==='Flap Override'?'Off':'Normal');
      case 'acarsProduct':return c.wx?.products[x]?x==='Metro Weather'?'Metro WX':x:'';
      case 'coverage':return c.wx?.coverageSources?.includes(x)?coverageAirport(x)||'':'';
      case 'wxLayer':return tri(c.wx?.layers[x]);
      case 'layer':return tri(globalThis.FlightSuite?.state().layers?.[x]);
      case 'lightMode':return c.wx?.lightMode||'';
      case 'minimumMode':return c.session.minimumMode||a.minimums.mode;
      default:return '';
    }
  }
  function operation(hooks,name,options) {hooks.operate(name,options);return true;}
  function go(hooks,id) {hooks.figure(id);return true;}
  function changed(hooks,msg,announce=true) {hooks.refresh?.();return announce ? msg : true;}
  function avionics(c,action,args) {return globalThis.AvionicsApp.act(action,{seat:c.seat,...args});}
  function enterReference(c,hooks,name,input) {
    let value=Number(input);
    if(!input || input==='-' || !Number.isFinite(value))return 'Digite uma referência antes de tocar em Enter.';
    if(name==='minimum') {
      const mode=c.session.minimumMode || (c.a.minimums.mode==='OFF'?'BARO':c.a.minimums.mode);
      avionics(c,'minimum',{mode,value});
    } else {
      const unit=c.session.units[name];
      if(name==='ias'&&unit==='Mach')value/=1000;
      if(name==='heading'&&value===0)value=360;
      avionics(c,'target',{key:name,value,unit});
    }
    delete c.session.fields[name];
    hooks.refresh?.();
    return 'Referência aplicada · '+formatted(c,name);
  }
  function keypad(c,hooks,name,command) {
    const fields=c.session.fields, old=fields[name]??'';
    if(/^\d$/.test(command)) {
      const max={altitude:5,vs:4,heading:3,ias:3,course:3,minimum:5}[name];
      if(old.replace('-','').length>=max)return 'Limite de dígitos atingido. Use Delete para corrigir.';
      fields[name]=old+command;
    } else if(command==='delete') {
      fields[name]=old.slice(0,-1);
    } else if(command==='sign') {
      fields[name]=old.startsWith('-')?old.slice(1):'-'+old;
    } else if(command==='back') {
      delete fields[name];hooks.back();return true;
    } else if(command==='enter') {
      return enterReference(c,hooks,name,old);
    } else if(command==='sync') {
      if(name==='course') {
        avionics(c,'course-direct',{});delete fields[name];
        return changed(hooks,formatted(c,name));
      }else fields[name]=String(headingOf(c.a.actualHeading));
      return enterReference(c,hooks,name,fields[name]);
    } else if(command!=='current')return false;
    return changed(hooks,formatted(c,name));
  }
  function radar(c,hooks,key,amount) {
    const adapter=globalThis.HazardApp;
    if(!adapter?.setControl||!c.hz)return operation(hooks,'Weather Radar');
    const set=(name,value)=>adapter.setControl(name,value);
    switch(key) {
      case 'standby':set('radarMode','Standby');return changed(hooks,'Radar · Standby');
      case 'activate':
        if(c.hz.radarMode==='Standby'){c.session.wxRequested='Weather';return go(hooks,'6-67');}
        return changed(hooks,'Radar · '+c.hz.radarMode);
      case 'cancel':return go(hooks,'6-66');
      case 'confirm':set('radarMode',c.session.wxRequested);return go(hooks,c.session.wxRequested==='Ground Map'?'6-86':'6-66');
      case 'display':{
        const next=c.hz.radarMode==='Weather'?'Ground Map':'Weather';
        if(c.hz.radarMode==='Standby'){c.session.wxRequested=next;return go(hooks,'6-67');}
        set('radarMode',next);return go(hooks,next==='Ground Map'?'6-86':'6-66');
      }
    }
    if(c.hz.radarMode==='Standby')return 'Selecione MAN para usar os controles do radar.';
    if(key==='sector'){
      const next=c.hz.sector===90?40:90;
      set('sector',next);return changed(hooks,'Setor · '+next+'°');
    }
    if(!['tilt','gain','azimuth'].includes(key))return false;
    const updated=set(key,c.hz[key]+Number(amount));
    return changed(hooks,updated===false?'O controle atingiu o limite.':key+' · '+c.hz[key]);
  }
  function coverageAirport(kind) {
    const route=globalThis.FlightSuite?.state()?.route||[];
    const id=kind==='Origin'?route[0]:route.at(-1);
    // The installed ACARS reports module has local records for these two airports.
    return ['SBBR','SBGO'].includes(id)?id:null;
  }
  function dispatch(key,hooks={},host) {
    const [cmd,x,y,z]=key.split('|'), c=context(hooks), a=c.a;
    if(!a)return false;
    try {
      switch(cmd) {
        case 'back':hooks.back();return true;
        case 'native':return operation(hooks,x);
        case 'key':return keypad(c,hooks,x,y);
        case 'units':c.session.units[x]=y;delete c.session.fields[x];return changed(hooks,formatted(c,x));
        case 'mode':avionics(c,'mode',{value:x});return changed(hooks,x+' · '+tri(isMode(a,x)));
        case 'wheel':
          if(a.vertical!=='VS')return operation(hooks,'Advanced AFCS');
          avionics(c,'target',{key:'vs',value:a.vs+Number(x)});return changed(hooks,a.vs+' FPM');
        case 'fdSource':a.fdSource=a.fdSource==='copilot'?'pilot':'copilot';return changed(hooks,'FD source · '+(a.fdSource==='pilot'?'L':'R'));
        case 'mfwSub':return operation(hooks,'MFW Apps',{sub:x,live:true});
        case 'seatSplit':
        case 'toggleSplit':{
          const id=cmd==='seatSplit'?x:selectedDisplay(c),w=c.windows[id];
          if(!w)return false;
          globalThis.StudyApps.windowManager.setSplit(id,!w.split);
          return changed(hooks,id+' · '+(w.split?'Split':'Full'));
        }
        case 'window':{
          const wm=globalThis.StudyApps.windowManager;
          const pane=y==='right'?'second':y==='pfw'||y==='full'?'pfw':'main';
          wm.select(x,pane);
          return go(hooks,z);
        }
        case 'content':{
          const wm=globalThis.StudyApps.windowManager,{display,pane}=wm.focus();
          if(!wm.setContent(display,pane,y))return false;
          return changed(hooks,display+' · '+y);
        }
        case 'appDisplayMode':{
          if(c.display!=='MFD')return dispatch('eis',hooks,host);
          c.windows.MFD.pfwMode=!c.windows.MFD.pfwMode;
          return changed(hooks,'PFW · '+tri(c.windows.MFD.pfwMode));
        }
        case 'eis':{
          const w=c.windows[c.seat==='copilot'?'CPFD':'PPFD'];w.eisMode=!w.eisMode;
          return changed(hooks,'EIS · '+tri(w.eisMode));
        }
        case 'cdi':{
          avionics(c,'cycle-cdi',{});
          return changed(hooks,'CDI · '+receiver(c));
        }
        case 'susp':globalThis.FlightSuite.setSuspended(!globalThis.FlightSuite.state().suspended);return changed(hooks,'SUSP · '+read('susp',hooks));
        case 'std':avionics(c,'std',{});return changed(hooks,read('std',hooks));
        case 'baroSync':avionics(c,'baro-sync',{});return changed(hooks,'BARO Sync · '+tri(a.baroSync));
        case 'cdiSync':{
          const flag=!c.cfg.cdiSync;
          for(const id of ['PPFD','CPFD'])globalThis.DeckPFD.config(id).cdiSync=flag;
          if(flag)avionics(c,'cdi',{value:receiver(c)});
          return changed(hooks,'CDI Sync · '+tri(flag));
        }
        case 'cfg':if(x==='fdFormat')globalThis.DeckPFD.setFlightDirector(c.seat==='copilot'?'CPFD':'PPFD',y);else c.cfg[x]=y;return changed(hooks,y);
        case 'cfgConditional':
          if(['signs','runwayLocator'].includes(x)&&c.cfg.svt==='Off')return 'A opção fica disponível com Synthetic Vision ligado.';
          if(['speedError','accelCaret'].includes(x)&&!c.cfg.fpm)return 'Ative o Flight Path Marker para ajustar esta indicação.';
          c.cfg[x]=!c.cfg[x];return changed(hooks,x+' · '+tri(c.cfg[x]));
        case 'cfgToggle':c.cfg[x]=!c.cfg[x];return changed(hooks,x+' · '+tri(c.cfg[x]));
        case 'toggleWind':c.cfg.wind=c.cfg.wind==='Off'?'Option 1':'Off';return changed(hooks,'Wind · '+c.cfg.wind);
        case 'orient':c.cfg.orientation=c.cfg.orientation==='Heading'?'Track':'Heading';return changed(hooks,c.cfg.orientation);
        case 'hsi':c.cfg.hsiMap=x==='Map';c.cfg.hsiTraffic=x==='Traffic';hooks.refresh?.();return x==='Off'?'HSI map · Off':go(hooks,x==='Map'?'6-144':'6-143');
        case 'bugs':
          if(['takeoff','landing'].includes(x))c.session.bugs=x;
          else if(x==='default'){
            const configured=initialBugs||a.bugs;
            for(const [name,value] of Object.entries(configured))Object.assign(a.bugs[name],value);
            window.dispatchEvent(new CustomEvent('avionics-change',{detail:{action:'bug-defaults'}}));
            return changed(hooks,'Valores iniciais do exercício restaurados.');
          }else {
            const enabled=x==='on';
            for(let i=0;i<3;i++){const n=bugAt(c,i),v=a.bugs[n];if(v.speed!==null)avionics(c,'bug',{key:n,value:v.speed,enabled});}
            if(enabled&&[0,1,2].every(i=>a.bugs[bugAt(c,i)].speed===null))return 'Introduza as velocidades antes de habilitar os bugs.';
          }
          return changed(hooks,'Speed Bugs · '+c.session.bugs);
        case 'bug':{
          const n=bugAt(c,x);if(a.bugs[n].speed===null)return operation(hooks,'Speed Bugs',{bug:n});
          avionics(c,'toggle-bug',{key:n});return changed(hooks,n+' · '+tri(a.bugs[n].enabled));
        }
        case 'editbug':return operation(hooks,'Speed Bugs',{bug:bugAt(c,x)});
        case 'minimumMode':{
          const m=c.session.minimumMode||a.minimums.mode;c.session.minimumMode=m==='BARO'?'RA':'BARO';
          return changed(hooks,'Minimums · '+c.session.minimumMode);
        }
        case 'minimumOff':c.session.minimumMode=null;delete c.session.fields.minimum;avionics(c,'minimum',{mode:'OFF'});return changed(hooks,'Minimums · OFF');
        case 'propLow':avionics(c,'prop-low',{});return changed(hooks,'Prop Low Speed · '+tri(a.systems.propLowSpeed));
        case 'fuelReset':avionics(c,'fuel-reset',{});return changed(hooks,'Fuel Used · 0 LB');
        case 'temp':avionics(c,'temp',{key:x,value:a.systems[x]+Number(y)});return changed(hooks,read('temp|'+x,hooks));
        case 'elevMode':avionics(c,'elev-mode',{value:a.systems.elevMode==='FMS'?'MAN':'FMS'});return changed(hooks,'ELEV Mode · '+a.systems.elevMode);
        case 'xpdr':avionics(c,'xpdr-mode',{value:x});return changed(hooks,'XPDR · '+a.xpdrMode);
        case 'ident':avionics(c,'ident',{});return changed(hooks,'IDENT');
        case 'radar':return radar(c,hooks,x,y);
        case 'filter':
          if(!globalThis.HazardApp?.setControl)return operation(hooks,'Traffic');
          globalThis.HazardApp.setControl('filter',x);return changed(hooks,'Altitude Range · '+x);
        case 'mapLayer':{
          const f=globalThis.FlightSuite;if(!f?.setMapLayer)return operation(hooks,'Map');
          f.setMapLayer(x,!f.state().layers[x]);return changed(hooks,x+' · '+read('layer|'+x,hooks));
        }
                case 'sourcePick':{
          if(!c.wx)return operation(hooks,x==='ACARS'?'ACARS Weather':'Datalink Weather');
          if(x==='ACARS' && c.wx.source!=='ACARS'){
            c.wx.priorDatalinkLayers={...c.wx.layers};
            c.wx.layers.Precipitation=false;c.wx.layers.Lightning=false;
            c.wx.layers.METAR=Boolean(c.wx.products.METAR);
          }else if(x!=='ACARS' && c.wx.source==='ACARS' && c.wx.priorDatalinkLayers){
            Object.assign(c.wx.layers,c.wx.priorDatalinkLayers);
            delete c.wx.priorDatalinkLayers;
          }
          c.wx.source=x;hooks.refresh?.();return go(hooks,{SiriusXM:'6-5',Connext:'6-7',ACARS:'6-44'}[x]);
        }
        case 'wxInfo':return c.wx?.source==='ACARS'?go(hooks,'6-44'):operation(hooks,'Datalink Weather');
        case 'coverage':{
          if(!c.wx)return operation(hooks,'ACARS Weather');
          const id=coverageAirport(x);
          if(!id)return 'Área sem aeroporto disponível nos relatórios do exercício.';
          if(!Array.isArray(c.wx.coverageSources))c.wx.coverageSources=[];
          const areas=c.wx.coverageSources,idx=areas.indexOf(x);
          if(idx<0){areas.push(x);c.wx.airport=id;}
          else{areas.splice(idx,1);const remaining=areas.map(coverageAirport).find(Boolean);if(remaining)c.wx.airport=remaining;}
          return changed(hooks,x+' · '+id+' · '+tri(idx<0));
        }
        case 'acarsProduct':{
          if(!c.wx||!Object.hasOwn(c.wx.products,x))return operation(hooks,'ACARS Weather');
          c.wx.products[x]=!c.wx.products[x];return changed(hooks,x+' · '+tri(c.wx.products[x]));
        }
        case 'acarsSend':{
          if(!c.wx)return operation(hooks,'ACARS Weather');
          const products=Object.keys(c.wx.products).filter(k=>c.wx.products[k]);
          const airports=Array.isArray(c.wx.coverageSources)?[...new Set(c.wx.coverageSources.map(coverageAirport).filter(Boolean))]:[c.wx.airport];
          if(!products.length||!airports.length)return 'Selecione a cobertura e pelo menos um tipo de relatório.';
          const reports=airports.flatMap(airport=>products.map(type=>({airport,type})));
          c.wx.requests.unshift(...reports);c.wx.requests.splice(50);
          if(c.wx.source==='ACARS')c.wx.layers.METAR=products.includes('METAR');
          return changed(hooks,reports.length+' relatório(s) de exercício · '+airports.join(', '));
        }
        case 'inhibitSet':{
          const target=globalThis.DeckComms?.state?.inhibits;
          if(!target)return operation(hooks,'Inhibits');
          const on=y==='1';
          if(Boolean(target[x])!==on){
            target[x]=on;
            if(on)globalThis.PrimePages?.pushMessage?.(x+' INH','Inhibits');
          }
          return changed(hooks,x+' · '+(on?'Inhibit':'Normal'));
        }
        case 'wxSource':
          if(x==='ACARS')return operation(hooks,'ACARS Weather');
          if(!c.wx)return operation(hooks,'Datalink Weather');
          c.wx.source=x;return changed(hooks,'Source · '+x);
        case 'wxLayer':
          if(!c.wx)return operation(hooks,'Datalink Weather');
          if(c.wx.source==='ACARS'&&x!=='METAR')return 'Essa camada não integra os produtos ACARS disponíveis no exercício.';
          c.wx.layers[x]=!c.wx.layers[x];return changed(hooks,x+' · '+tri(c.wx.layers[x]));
        case 'lightMode':
          if(!c.wx)return operation(hooks,'Lightning');
          c.wx.lightMode=c.wx.lightMode==='Cell'?'Strike':'Cell';return changed(hooks,c.wx.lightMode);
        case 'clearLightning':
          if(!c.wx)return operation(hooks,'Lightning');c.wx.strikes=false;return changed(hooks,'Lightning · Clear');
        case 'inhibit':{
          const s=globalThis.DeckComms?.state?.inhibits;
          if(!s)return operation(hooks,'Inhibits');
          s[x]=!s[x];if(s[x])globalThis.PrimePages?.pushMessage?.(x+' INH','Inhibits');
          return changed(hooks,x+' · '+read('inhibit|'+x,hooks));
        }
        default:return false;
      }
    } catch(error) {return error.message||'A seleção não está disponível na configuração atual.';}
  }
  function readouts(id,hooks) {
    const s=screens[id];if(!s)return [];
    const result=s.controls.filter(row=>row[6]?.startsWith('value|')).map(row=>[read(row[6],hooks),...row.slice(1,5)]);
    if(['1-22','2-1','7-2'].includes(id)) {
      const {a}=context(hooks);
      const refs={'Selected Heading':Math.round(a.heading)+'°','Selected Speed':Math.round(a.ias),'Selected Altitude':Math.round(a.altitude)};
      for(const [label,x0,y0,x1,y1] of s.controls)if(Object.hasOwn(refs,label))result.push([String(refs[label]),x0,y0,x1,y1]);
    }
    if(id==='6-44') {
      const {wx}=context(hooks);
      if(wx) {
        const airports=Array.isArray(wx.coverageSources)?wx.coverageSources.map(coverageAirport).filter(Boolean):[wx.airport];
        const products=Object.keys(wx.products).filter(k=>wx.products[k]);
        result.push([airports.join(' / ')||'None',.064,.282,.492,.329],[products.join(' · ')||'None',.064,.550,.908,.603]);
      }
    }
    if(id==='7-2') {
      const {a}=context(hooks);
      const fma=[a.at?'AT':'',a.fd||a.ap?a.lateral:'',a.ap?'AP':'',a.yd?'YD':'',a.fd||a.ap?a.vertical:''].filter(Boolean).join('   ')||'—';
      result.push([fma,.163,.149,.884,.251],[fma,.367,.405,.641,.442]);
    }
    return result;
  }
  globalThis.FigurePFD = {screens,entries,dispatch,read,readouts};
})();
