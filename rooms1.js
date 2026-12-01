/* Zork I (release 119 / serial 880429) room object numbers -> pixel positions on
 * "New Zork Map.jpg" (original size 3856 x 2348). Positions are converted to
 * fractions at load time so any resized copy of the map works.
 */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[1] = {
  srcWidth: 3856,
  srcHeight: 2348,
  cropTop: 72,      // rows of the painting cut off the top of map.jpg (the photo's wall and frame)
  rooms: {
    // --- Above ground ---
    64: [3195, 735],   // West of House
    244: [3110, 815],  // Stone Barrow
    137: [3155, 480],  // North of House
    209: [3500, 700],  // South of House
    85: [3646, 537],   // Behind House
    27: [3515, 520],   // Kitchen
    187: [3315, 430],  // Attic
    75: [3310, 550],   // Living Room
    238: [3190, 350],  // Forest Path
    5: [3180, 215],    // Up a Tree
    87: [3025, 745],   // Forest (west)
    32: [3687, 758],   // Forest (north-east)
    221: [3525, 787],  // Forest (south)
    167: [3570, 930],  // Forest (mountains)
    128: [3745, 640],  // Clearing (east)
    160: [3560, 225],  // Clearing (grating)
    216: [3600, 330],  // Grating Room
    22: [3675, 1033],  // Canyon View
    21: [3708, 1179],  // Rocky Ledge
    74: [3521, 1254],  // Canyon Bottom
    125: [3487, 1083], // End of Rainbow
    202: [3350, 1045], // On the Rainbow
    47: [3215, 1225],  // Aragain Falls
    40: [3000, 1075],  // Shore
    30: [2670, 965],   // Sandy Beach
    155: [2600, 925],  // Sandy Cave
    // --- River ---
    37: [1590, 850],   // Frigid River 1
    174: [1930, 750],  // Frigid River 2
    45: [2350, 890],   // Frigid River 3
    182: [2740, 885],  // Frigid River 4
    53: [3090, 990],   // Frigid River 5
    184: [2330, 830],  // White Cliffs Beach (north)
    166: [2370, 965],  // White Cliffs Beach (south)
    // --- Dam / reservoir ---
    111: [1470, 860],  // Dam Base
    178: [1330, 950],  // Dam
    120: [1240, 855],  // Dam Lobby
    224: [1190, 730],  // Maintenance Room
    191: [1040, 1035], // Reservoir North
    95: [1150, 1110],  // Reservoir
    123: [1190, 1265], // Reservoir South
    67: [560, 1480],   // Stream View
    86: [470, 1420],   // Stream
    4: [800, 965],     // Atlantis Room
    // --- Central caverns ---
    25: [1720, 990],   // Damp Cave
    205: [1960, 1180], // Loud Room
    162: [1400, 1310], // Deep Canyon
    106: [1565, 1345], // Chasm
    175: [1760, 1290], // North-South Passage
    15: [1880, 1410],  // Round Room
    69: [2060, 1700],  // Engravings Cave
    11: [1055, 1490],  // Dome Room
    18: [1080, 1640],  // Torch Room
    2: [2470, 1265],   // Temple
    129: [2650, 1235], // Altar
    241: [380, 1580],  // Egyptian Room
    176: [2500, 1352], // Cave (near Altar / Hades)
    228: [2320, 1385], // Narrow Passage
    52: [2240, 1610],  // Mirror Room (south)
    145: [2080, 1570], // Winding Passage
    38: [2730, 1612],  // Entrance to Hades
    13: [2900, 1520],  // Land of the Dead
    110: [935, 680],   // Mirror Room (north)
    139: [790, 905],   // Cold Passage
    31: [665, 985],    // Slide Room
    102: [745, 740],   // Twisting Passage
    62: [1000, 895],   // Cave (near Atlantis)
    130: [1650, 1600], // East-West Passage
    // --- Coal mine ---
    188: [1420, 490],  // Mine Entrance
    171: [1360, 465],  // Squeaky Room
    235: [1180, 570],  // Bat Room
    245: [1555, 470],  // Shaft Room
    93: [1110, 500],   // Smelly Room
    46: [1045, 560],   // Gas Room
    173: [985, 445],   // Coal Mine
    90: [985, 345],    // Coal Mine
    112: [1140, 335],  // Coal Mine
    3: [1225, 390],    // Coal Mine
    16: [1585, 345],   // Ladder Top
    72: [1600, 440],   // Ladder Bottom
    156: [1660, 345],  // Dead End (mine)
    8: [1700, 520],    // Timber Room
    249: [1570, 615],  // Drafty Room
    89: [1810, 600],   // Machine Room
    // --- Cellar / maze ---
    33: [1420, 1860],  // Cellar
    127: [1600, 1800], // The Troll Room
    247: [1190, 1810], // East of Chasm
    122: [1020, 2050], // Gallery
    220: [1340, 2150], // Studio
    78: [2420, 1830],  // Cyclops Room
    117: [2270, 1740], // Strange Passage
    82: [2540, 1660],  // Treasure Room
    104: [1843, 1832], // Maze 1
    19: [1961, 1850],  // Maze 2
    54: [1936, 1946],  // Maze 3
    193: [2046, 1961], // Maze 4
    218: [2057, 2075], // Maze 5
    134: [1867, 2080], // Maze 6
    158: [1710, 2057], // Maze 7
    50: [1750, 2164],  // Maze 8
    81: [1553, 2100],  // Maze 9
    34: [1597, 1987],  // Maze 10
    152: [1539, 2182], // Maze 11
    42: [2229, 1982],  // Maze 12
    161: [2314, 1996], // Maze 13
    51: [2343, 1936],  // Maze 14
    170: [2421, 1964], // Maze 15
    147: [2050, 1889], // Dead End (off Maze 4)
    141: [2140, 2095], // Dead End (off Maze 5)
    143: [1800, 2205], // Dead End (off Maze 8)
    153: [2229, 1925], // Dead End (off Maze 12)
  },
};
