/* Zork II (release 63 / serial 860811) room object numbers -> pixel positions on "New Zork Map.jpg"
 * (original size 3856 x 2348). Rooms the painting does not draw have approximate positions
 * laid out along the Zork II connections; adjust them in tools/editor.html.
 */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[2] = {
  srcWidth: 3856,
  srcHeight: 2348,
  cropTop: 72,      // rows of the painting cut off the top of map.jpg (the photo's wall and frame)
  rooms: {
    // --- Volcano ---
    143: [365, 205],  // Wide Ledge
    177: [455, 210],  // Volcano Near Wide Ledge
    182: [565, 215],  // Dusty Room
    86: [455, 320],  // Volcano by Viewing Ledge
    117: [640, 360],  // Volcano View
    113: [440, 400],  // Volcano Near Small Ledge
    13: [245, 395],  // Narrow Ledge
    136: [680, 440],  // Library
    34: [420, 520],  // Volcano Core
    15: [140, 575],  // Lava Room
    176: [415, 770],  // Volcano Bottom
    161: [300, 1095],  // Ice Room
    // --- Bank of Zork ---
    64: [135, 1825],  // Small Room
    2: [245, 1750],  // Vault
    200: [430, 1830],  // Safety Depository
    49: [590, 1985],  // Chairman's Office
    102: [710, 1990],  // East Viewing Room
    204: [560, 2045],  // West Viewing Room
    243: [845, 1890],  // East Teller's Room
    152: [395, 2120],  // West Teller's Room
    92: [730, 2090],  // Bank Entrance
    // --- Tiny / Dreary rooms, crypt ---
    59: [870, 1700],  // Dreary Room
    46: [985, 1735],  // Tiny Room
    125: [2746, 1300],  // Crypt
    194: [3116, 1345],  // Crypt Anteroom
    // --- Well, tea room, riddle ---
    187: [3010, 1800],  // Low Room
    87: [3210, 1640],  // Machine Room
    54: [3470, 1680],  // Dingy Closet
    82: [3610, 1745],  // Pool Room
    190: [3440, 1860],  // Tea Room
    8: [3285, 1955],  // Top of Well
    119: [3285, 2170],  // Circular Room
    38: [3045, 2065],  // Pearl Room
    238: [2950, 2050],  // Riddle Room
    // --- Start ---
    51: [3110, 815],  // Inside the Barrow
    // --- Not drawn on the painting: approximate positions following the Zork II layout ---
    // entrance, from the barrow down the cliffs to the river
    168: [3020, 900],  // Narrow Tunnel
    21: [2940, 980],  // Foot Bridge
    183: [2830, 1040],  // Great Cavern
    53: [2700, 1070],  // Shallow Ford
    158: [2580, 1120],  // Dark Tunnel
    // garden
    212: [2420, 1160],  // Path Near Stream
    234: [2650, 1190],  // North End of Garden
    16: [2720, 1250],  // Gazebo
    157: [2600, 1300],  // Formal Garden
    218: [2520, 1390],  // Topiary
    // carousel hub (the painted Round Room) and the menhir / stairway below it
    144: [1880, 1410],  // Carousel Room
    207: [1690, 1430],  // Room 8
    159: [1900, 1580],  // Menhir Room
    128: [1760, 1660],  // Kennel
    240: [1900, 1720],  // Stairway
    // oddly-angled rooms: a diamond in the maze area
    19: [1960, 1930],  // Oddly-angled Room (centre)
    121: [1960, 1840],  // Oddly-angled Room (N)
    202: [2060, 1930],  // Oddly-angled Room (E)
    242: [1860, 1930],  // Oddly-angled Room (W)
    75: [1960, 2020],  // Oddly-angled Room (S)
    142: [2040, 1860],  // Oddly-angled Room (NE)
    185: [1880, 1860],  // Oddly-angled Room (NW)
    95: [2040, 2000],  // Oddly-angled Room (SE)
    226: [1880, 2000],  // Oddly-angled Room (SW)
    162: [2150, 2080],  // Cerberus Room
    // bank -> fresco -> dragon -> ledges -> ford -> marble hall -> carousel
    141: [880, 1990],  // Fresco Room
    248: [1060, 1900],  // Dragon Room
    201: [1130, 1790],  // Dragon's Lair
    171: [1230, 1900],  // End of Ledge
    124: [1370, 1850],  // Ledge in Ravine
    231: [1500, 1700],  // Deep Ford
    30: [1680, 1540],  // Marble Hall
    // stone bridge and cool room between the dragon, the ice room and the carousel
    80: [870, 1600],  // Stone Bridge
    172: [900, 1350],  // Cool Room
    // lava tube and the wizard's rooms, in the slide / cold passage region
    184: [560, 700],  // Lava Tube
    206: [720, 880],  // Cobwebby Corridor
    28: [760, 1010],  // Guarded Room
    45: [700, 1130],  // Wizard's Workshop
    106: [640, 1080],  // Cage
    63: [720, 1260],  // Trophy Room
    94: [560, 1150],  // Wizard's Workroom
    91: [560, 1280],  // Pentagram Room
    233: [440, 1220],  // Aquarium Room
    69: [440, 1340],  // Wizard's Quarters
    237: [360, 1270],  // Murky Room
    // well area and the ending
    122: [3740, 1700],  // Posts Room
    230: [2860, 1400],  // Landing
    224: [2820, 1480],  // Room of Red Mist
    227: [2900, 1540],  // Room of Blue Mist
    228: [2980, 1600],  // Room of White Mist
    210: [3060, 1660],  // Room of Black Mist
  },
};
