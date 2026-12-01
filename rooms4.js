/* Mainframe Zork (ZDungeon release 13, Ethan Dicks' Inform port of the MIT original): room object
 * numbers -> pixel positions on "New Zork Map.jpg" (original size 3856 x 2348), which is the map of this
 * very game. Positions were taken from the Zork I-III placements of the same rooms and, for the rooms
 * only mainframe Zork has, read off the painting. Edit in tools/editor.html. */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[4] = {
  srcWidth: 3856,
  srcHeight: 2348,
  cropTop: 72,      // rows of the painting cut off the top of map.jpg (the photo's wall and frame)
  rooms: {
    63: [3195, 735],  // West of House (from Zork I obj 64)
    69: [3155, 480],  // North of House (from Zork I obj 137)
    70: [3500, 700],  // South of House (from Zork I obj 209)
    71: [3646, 537],  // Behind House (from Zork I obj 85)
    73: [3515, 520],  // Kitchen (from Zork I obj 27)
    79: [3315, 430],  // Attic (from Zork I obj 187)
    83: [3310, 550],  // Living Room (from Zork I obj 75)
    93: [3025, 745],  // Forest (from Zork I obj 87)
    94: [3525, 787],  // Forest (from Zork I obj 221)
    95: [3687, 758],  // Forest (from Zork I obj 32)
    97: [3180, 215],  // Up a Tree (from Zork I obj 5)
    105: [3570, 930],  // Forest (by Canyon View, "Forest 5")
    106: [3687, 758],  // Forest (north-east)
    107: [3745, 640],  // Clearing (from Zork I obj 128)
    109: [1420, 1860],  // Cellar (from Zork I obj 33)
    110: [1600, 1800],  // The Troll Room (from Zork I obj 127)
    113: [1340, 2150],  // Studio (from Zork I obj 220)
    114: [1020, 2050],  // Gallery (from Zork I obj 122)
    116: [1843, 1832],  // Maze (from Zork I obj 104)
    117: [1961, 1850],  // Maze (from Zork I obj 19)
    118: [1936, 1946],  // Maze (from Zork I obj 54)
    119: [2046, 1961],  // Maze (from Zork I obj 193)
    120: [2050, 1889],  // Dead End (from Zork I obj 147)
    121: [2057, 2075],  // Maze (from Zork I obj 218)
    127: [2140, 2095],  // Dead End (from Zork I obj 141)
    128: [1867, 2080],  // Maze (from Zork I obj 134)
    129: [1710, 2057],  // Maze (from Zork I obj 158)
    130: [1750, 2164],  // Maze (from Zork I obj 50)
    131: [1800, 2205],  // Dead End (from Zork I obj 143)
    132: [1553, 2100],  // Maze (from Zork I obj 81)
    133: [1597, 1987],  // Maze (from Zork I obj 34)
    134: [1539, 2182],  // Maze (from Zork I obj 152)
    135: [3600, 330],  // Grating Room (from Zork I obj 216)
    137: [2229, 1982],  // Maze (from Zork I obj 42)
    138: [2229, 1925],  // Dead End (from Zork I obj 153)
    139: [2314, 1996],  // Maze (from Zork I obj 161)
    140: [2343, 1936],  // Maze (from Zork I obj 51)
    141: [2421, 1964],  // Maze (from Zork I obj 170)
    142: [2420, 1830],  // Cyclops Room (from Zork I obj 78)
    144: [2270, 1740],  // Strange Passage (from Zork I obj 117)
    145: [2540, 1660],  // Treasure Room (from Zork I obj 82)
    147: [1400, 1545],  // Deep Ravine
    148: [1190, 1660],  // Rocky Crawl
    149: [1190, 1265],  // Reservoir South (from Zork I obj 123)
    150: [1150, 1110],  // Reservoir (from Zork I obj 95)
    152: [1040, 1035],  // Reservoir North (from Zork I obj 191)
    154: [560, 1480],  // Stream View (from Zork I obj 67)
    158: [470, 1420],  // Stream (from Zork I obj 86)
    159: [380, 1580],  // Egyptian Room (from Zork I obj 241)
    161: [350, 1095],  // Glacier Room
    163: [300, 860],  // Ruby Room
    165: [800, 965],  // Atlantis Room (from Zork I obj 4)
    167: [1400, 1310],  // Deep Canyon (from Zork I obj 162)
    168: [1960, 1180],  // Loud Room (from Zork I obj 205)
    170: [935, 680],  // Mirror Room (from Zork I obj 110)
    172: [2240, 1610],  // Mirror Room (from Zork I obj 52)
    174: [1000, 895],  // Cave (from Zork I obj 62)
    175: [2500, 1352],  // Cave (from Zork I obj 176)
    176: [735, 730],  // Steep Crawlway ("Steep Hallway" on the painting)
    177: [2310, 1395],  // Narrow Crawlway
    178: [790, 905],  // Cold Passage (from Zork I obj 139)
    179: [2080, 1570],  // Winding Passage (from Zork I obj 145)
    180: [1420, 490],  // Mine Entrance (from Zork I obj 188)
    181: [1360, 475],  // Squeaky Room
    182: [1555, 470],  // Shaft Room (from Zork I obj 245)
    184: [1445, 370],  // Wooden Tunnel
    185: [1110, 500],  // Smelly Room (from Zork I obj 93)
    186: [1045, 560],  // Gas Room (from Zork I obj 46)
    188: [1585, 345],  // Ladder Top (from Zork I obj 16)
    189: [1600, 440],  // Ladder Bottom (from Zork I obj 72)
    190: [1660, 345],  // Dead end (from Zork I obj 156)
    192: [1700, 520],  // Timber Room (from Zork I obj 8)
    194: [1570, 612],  // Lower Shaft
    196: [1810, 600],  // Machine Room (mine)
    201: [1180, 570],  // Bat Room (from Zork I obj 235)
    204: [1280, 420],  // Mine 1
    205: [1225, 390],  // Mine 2
    206: [1140, 335],  // Mine 3
    207: [1055, 265],  // Mine 4
    208: [985, 345],  // Mine 5
    209: [990, 440],  // Mine 6
    210: [1165, 450],  // Mine 7
    211: [1055, 1490],  // Dome Room (from Zork I obj 11)
    213: [1080, 1640],  // Torch Room (from Zork I obj 18)
    215: [1165, 2085],  // North-South Crawlway
    216: [1205, 1825],  // West of Chasm
    217: [1650, 1600],  // East-West Passage (from Zork I obj 130)
    218: [1880, 1410],  // Round room (from Zork I obj 15)
    221: [1760, 1290],  // North-South Passage (from Zork I obj 175)
    222: [1565, 1345],  // Chasm (from Zork I obj 106)
    223: [1720, 990],  // Damp Cave (from Zork I obj 25)
    224: [1945, 890],  // Ancient Chasm
    225: [1870, 835],  // Dead end (north of Ancient Chasm)
    226: [1880, 960],  // Dead end (west of Ancient Chasm)
    227: [2060, 1700],  // Engravings Cave (from Zork I obj 69)
    229: [2950, 2050],  // Riddle Room (from Zork II obj 238)
    231: [3045, 2065],  // Pearl Room (from Zork II obj 38)
    233: [2730, 1612],  // Entrance to Hades (from Zork I obj 38)
    240: [2900, 1520],  // Land of the Living Dead (from Zork I obj 13)
    243: [2120, 1375],  // Grail Room
    245: [2470, 1265],  // Temple (from Zork I obj 2)
    249: [2650, 1235],  // Altar (from Zork I obj 129)
    252: [1330, 950],  // Dam (from Zork I obj 178)
    257: [1240, 855],  // Dam Lobby (from Zork I obj 120)
    260: [1190, 730],  // Maintenance Room (from Zork I obj 224)
    271: [1470, 860],  // Dam Base (from Zork I obj 111)
    277: [1590, 850],  // Frigid River 1
    279: [1930, 750],  // Frigid River 2
    280: [2350, 890],  // Frigid River 3
    281: [2330, 830],  // White Cliffs Beach (north)
    282: [2370, 965],  // White Cliffs Beach (south)
    283: [2740, 885],  // Frigid River 4
    286: [3090, 990],  // Frigid River 5
    288: [3000, 1075],  // Shore (from Zork I obj 40)
    289: [2670, 965],  // Sandy Beach (from Zork I obj 30)
    292: [2375, 965],  // Rocky Shore
    293: [2140, 960],  // Small Cave
    296: [3215, 1225],  // Aragain Falls (from Zork I obj 47)
    299: [3370, 1060],  // Rainbow Room
    300: [3487, 1083],  // End of Rainbow (from Zork I obj 125)
    302: [3521, 1254],  // Canyon Bottom (from Zork I obj 74)
    304: [3708, 1179],  // Rocky Ledge (from Zork I obj 21)
    305: [3675, 1033],  // Canyon View (from Zork I obj 22)
    306: [415, 770],  // Volcano Bottom (from Zork II obj 176)
    313: [420, 520],  // Volcano Core (balloon only; Zork II obj 34)
    314: [440, 400],  // Volcano near small ledge (from Zork II obj 113)
    315: [455, 320],  // Volcano near viewing ledge (balloon only; Zork II obj 86)
    316: [455, 210],  // Volcano near wide ledge (from Zork II obj 177)
    317: [245, 395],  // Narrow Ledge (from Zork II obj 13)
    320: [680, 440],  // Library (from Zork II obj 136)
    326: [640, 360],  // Volcano View (from Zork II obj 117)
    327: [365, 205],  // Wide Ledge (from Zork II obj 143)
    331: [565, 215],  // Dusty Room (from Zork II obj 182)
    336: [140, 575],  // Lava Room (from Zork II obj 15)
    337: [3010, 1800],  // Low Room (from Zork II obj 187)
    340: [3210, 1640],  // Machine Room (from Zork II obj 87)
    344: [3470, 1680],  // Dingy Closet (from Zork II obj 54)
    346: [640, 1080],  // Cage (from Zork II obj 106)
    349: [3285, 1955],  // Top of Well (from Zork II obj 8)
    351: [3285, 2170],  // Circular Room (from Zork II obj 119)
    354: [3440, 1860],  // Tea Room (from Zork II obj 190)
    360: [3740, 1700],  // Posts Room (from Zork II obj 122)
    362: [3610, 1745],  // Pool Room (from Zork II obj 82)
    367: [730, 2090],  // Bank Entrance (from Zork II obj 92)
    368: [395, 2120],  // West Teller's Room (from Zork II obj 152)
    369: [845, 1890],  // East Teller's Room (from Zork II obj 243)
    372: [135, 1825],  // Small Room (the bare room beyond the Bank's curtain of light; Zork II obj 64)
    373: [245, 1750],  // Vault (Zork II obj 2)
    370: [560, 2045],  // Viewing Room (west, off the West Teller's Room)
    371: [710, 1990],  // Viewing Room (east, off the East Teller's Room)
    375: [430, 1830],  // Safety Depository (from Zork II obj 200)
    382: [590, 1985],  // Chairman's Office (from Zork II obj 49)
    384: [2580, 1835],  // Small Square Room
    386: [2661, 2195],  // Side Room
    388: [2690, 1950],  // Room in a Puzzle (from Zork III obj 194)
    399: [870, 1700],  // Dreary Room (from Zork II obj 59)
    408: [985, 1735],  // Tiny Room (from Zork II obj 46)
    411: [665, 985],  // Slide Room (from Zork I obj 31)
    412: [540, 1020],  // Slide 1
    413: [530, 1085],  // Slide 2
    414: [520, 1165],  // Slide 3
    415: [610, 1140],  // Slide Ledge
    416: [700, 1245],  // Sooty Room
    462: [3120, 1340],  // Tomb of the Unknown Implementer
    469: [2746, 1300],  // Crypt (from Zork II obj 125)
  },
};
