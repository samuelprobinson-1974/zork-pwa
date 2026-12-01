/* Zork III (release 25 / serial 860811) room object numbers -> pixel positions on "New Zork Map.jpg"
 * (original size 3856 x 2348). Only rooms that are actually drawn on the map are listed;
 * the beacon hides while the player is anywhere else. Add more in tools/editor.html.
 */
window.ZORK_ROOMS = window.ZORK_ROOMS || {};
window.ZORK_ROOMS[3] = {
  srcWidth: 3856,
  srcHeight: 2348,
  cropTop: 72,      // rows of the painting cut off the top of map.jpg (the photo's wall and frame)
  rooms: {
    // --- Royal Puzzle ---
    143: [2580, 1835],  // Royal Puzzle Entrance
    84: [2580, 1835],  // Royal Puzzle Entrance
    194: [2690, 1950],  // Room in a Puzzle
    188: [2661, 2195],  // Side Room
    130: [2661, 2195],  // Side Room
    // --- Coal mine ---
    20: [1585, 345],  // Ladder Top
    138: [1660, 345],  // Dead End
    57: [1600, 440],  // Ladder Bottom
    15: [1700, 520],  // Timber Room
    228: [1570, 615],  // Drafty Room
    70: [1810, 600],  // Machine Room
    // --- Slide ---
    163: [525, 1085],  // Water Slide
  },
};
