/* Zork II (release 63 / serial 860811) room object numbers -> pixel positions on "New Zork Map.jpg"
 * (original size 3856 x 2348). Only rooms that are actually drawn on the map are listed;
 * the beacon hides while the player is anywhere else. Add more in tools/editor.html.
 */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[2] = {
  srcWidth: 3856,
  srcHeight: 2348,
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
  },
};
