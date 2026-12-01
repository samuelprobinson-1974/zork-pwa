/* Mainframe Zork room object numbers -> pixel positions on "New Zork Map.jpg"
 * (original size 3856 x 2348). Positions are converted to fractions at load time.
 * Written by tools/editor.html. */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[4] = {
  srcWidth: 3856,
  srcHeight: 2348,
  cropTop: 72,      // rows of the painting cut off the top of map.jpg (the photo's wall and frame)
  rooms: {
    63: [3294, 748],  // West of House
    69: [3155, 480],  // North of House
    70: [3500, 700],  // South of House
    71: [3646, 537],  // Behind House
    73: [3488, 535],  // Kitchen
    79: [3330, 470],  // Attic
    83: [3359, 573],  // Living Room
    93: [3062, 747],  // Forest
    94: [3692, 764],  // Forest
    95: [3190, 349],  // Forest
    97: [3180, 215],  // Up a Tree
    105: [3570, 930],  // Forest
    106: [3516, 801],  // Forest
    107: [3576, 224],  // Clearing
    109: [1488, 1828],  // Cellar
    110: [1551, 1770],  // The Troll Room
    113: [1309, 2124],  // Studio
    114: [1022, 2033],  // Gallery
    116: [1850, 1822],  // Maze (painted "Maze 1")
    117: [1940, 1945],  // Maze (painted "Maze 3")
    118: [2050, 1955],  // Maze (painted "Maze 4")
    119: [1960, 1847],  // Maze (painted "Maze 2")
    120: [2052, 1887],  // Dead End (painted "Dead End by Maze 2 (one-way in)")
    121: [2060, 2065],  // Maze (painted "Maze 5")
    127: [2135, 2050],  // Dead End (painted "Dead End east of Maze 5")
    128: [1870, 2080],  // Maze (painted "Maze 6")
    129: [2225, 1985],  // Maze (painted "Maze 12")
    130: [2307, 1997],  // Maze (painted "Maze 13")
    131: [2229, 1925],  // Dead End (painted "Dead End by Maze 13")
    132: [1712, 2060],  // Maze (painted "Maze 7")
    133: [1595, 1985],  // Maze (painted "Maze 10")
    134: [1540, 2182],  // Maze (painted "Maze 11")
    135: [3600, 330],  // Grating Room
    137: [1752, 2160],  // Maze (painted "Maze 8")
    138: [1800, 2205],  // Dead End (painted "Dead End by Maze 8")
    139: [1555, 2095],  // Maze (painted "Maze 9")
    140: [2335, 1930],  // Maze (painted "Maze 14")
    141: [2420, 1962],  // Maze (painted "Maze 15")
    142: [2381, 1810],  // Cyclops Room
    144: [2270, 1740],  // Strange Passage
    145: [2519, 1711],  // Treasure Room
    147: [1400, 1545],  // Deep Ravine
    148: [805, 1550],  // Rocky Crawl
    149: [1190, 1265],  // Reservoir South
    150: [1150, 1110],  // Reservoir
    152: [1025, 1050],  // Reservoir North
    154: [520, 1494],  // Stream View
    158: [524, 1454],  // Stream
    159: [333, 1599],  // Egyptian Room
    161: [328, 1042],  // Glacier Room
    163: [230, 917],  // Ruby Room
    165: [866, 957],  // Atlantis Room
    167: [1400, 1310],  // Deep Canyon
    168: [1909, 1132],  // Loud Room
    170: [916, 743],  // Mirror Room
    172: [2263, 1515],  // Mirror Room
    174: [971, 875],  // Cave
    175: [2512, 1403],  // Cave
    176: [761, 754],  // Steep Crawlway
    177: [2294, 1411],  // Narrow Crawlway
    178: [765, 864],  // Cold Passage
    179: [2118, 1529],  // Winding Passage
    180: [1433, 524],  // Mine Entrance
    181: [1317, 497],  // Squeaky Room
    182: [1524, 450],  // Shaft Room
    184: [1431, 398],  // Wooden Tunnel
    185: [1137, 517],  // Smelly Room
    186: [1080, 572],  // Gas Room
    188: [1566, 371],  // Ladder Top
    189: [1619, 445],  // Ladder Bottom
    190: [1635, 358],  // Dead end
    192: [1659, 480],  // Timber Room
    194: [1553, 569],  // Lower Shaft
    196: [1756, 582],  // Machine Room
    201: [1235, 566],  // Bat Room
    204: [1280, 420],  // Coal mine
    205: [1225, 390],  // Coal mine
    206: [1140, 335],  // Coal mine
    207: [1055, 265],  // Coal mine
    208: [985, 345],  // Coal mine
    209: [990, 440],  // Coal mine
    210: [1172, 442],  // Coal mine
    211: [1070, 1521],  // Dome Room
    213: [1100, 1635],  // Torch Room
    215: [1195, 2051],  // North-South Crawlway
    216: [1260, 1815],  // West of Chasm
    217: [1628, 1586],  // East-West Passage
    218: [1885, 1438],  // Round room
    221: [1793, 1251],  // North-South Passage
    222: [1565, 1345],  // Chasm
    223: [1720, 990],  // Damp Cave
    224: [1945, 890],  // Ancient Chasm
    225: [1870, 835],  // Dead end
    226: [1880, 960],  // Dead end
    227: [2060, 1700],  // Engravings Cave
    229: [2896, 2132],  // Riddle Room
    231: [3053, 2040],  // Pearl Room
    233: [2646, 1555],  // Entrance to Hades
    240: [2829, 1431],  // Land of the Living Dead
    243: [2128, 1304],  // Grail Room
    245: [2463, 1175],  // Temple
    249: [2650, 1235],  // Altar
    252: [1355, 930],  // Dam
    257: [1239, 842],  // Dam Lobby
    260: [1207, 809],  // Maintenance Room
    271: [1457, 874],  // Dam Base
    277: [1587, 838],  // Frigid River
    279: [1930, 750],  // Frigid River
    280: [2350, 890],  // Frigid River
    281: [2341, 854],  // White Cliffs Beach
    282: [2353, 853],  // White Cliffs Beach
    283: [2770, 900],  // Frigid River
    286: [3090, 990],  // Frigid River
    288: [3070, 1064],  // Shore
    289: [2748, 945],  // Sandy Beach
    292: [2331, 936],  // Rocky Shore
    293: [2153, 940],  // Small Cave
    296: [3274, 1208],  // Aragain Falls
    299: [3370, 1060],  // Rainbow Room
    300: [3469, 1113],  // End of Rainbow
    302: [3541, 1306],  // Canyon Bottom
    304: [3706, 1163],  // Rocky Ledge
    305: [3721, 1029],  // Canyon View
    306: [415, 770],  // Volcano Bottom
    313: [420, 520],  // Volcano Core
    314: [440, 400],  // Volcano near small ledge
    315: [455, 320],  // Volcano near viewing ledge
    316: [455, 210],  // Volcano near wide ledge
    317: [245, 395],  // Narrow Ledge
    320: [680, 440],  // Library
    326: [640, 360],  // Volcano View
    327: [365, 205],  // Wide Ledge
    331: [565, 215],  // Dusty Room
    336: [140, 575],  // Lava Room
    337: [3010, 1800],  // Low Room
    340: [3210, 1640],  // Machine Room
    344: [3470, 1680],  // Dingy Closet
    346: [640, 1080],  // Cage
    349: [3329, 1939],  // Top of Well
    351: [3282, 2223],  // Circular Room
    354: [3440, 1860],  // Tea Room
    360: [3459, 1871],  // Posts Room
    362: [3575, 1757],  // Pool Room
    367: [730, 2090],  // Bank Entrance
    368: [380, 2088],  // West Teller's Room
    369: [749, 1873],  // East Teller's Room
    370: [543, 2060],  // Viewing Room
    371: [696, 1978],  // Viewing Room
    372: [135, 1825],  // Small Room
    373: [270, 1753],  // Vault
    375: [436, 1861],  // Safety Depository
    382: [590, 1985],  // Chairman's Office
    384: [2559, 1877],  // Small Square Room
    386: [2661, 2195],  // Side Room
    388: [2690, 1950],  // Room in a Puzzle
    399: [855, 1692],  // Dreary Room
    408: [954, 1707],  // Tiny Room
    411: [609, 936],  // Slide Room
    412: [561, 1032],  // Slide
    413: [553, 1086],  // Slide
    414: [547, 1145],  // Slide
    415: [605, 1171],  // Slide Ledge
    416: [672, 1203],  // Sooty Room
    462: [3045, 1278],  // Tomb of the Unknown Implementer
    469: [2934, 1206],  // Crypt
  },
};
