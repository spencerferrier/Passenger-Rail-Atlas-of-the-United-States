// The one file to edit: eras, timings, captions, camera, colors and voiceover.
// Times are seconds from the start of the video. After a change, open video/index.html to check it, then render.
window.CONFIG = {
  fps: 30,
  length: 60,
  title: 'Passenger Rail Atlas of the United States',
  span: '1830 to 2026',

  end: {
    from: 56,
    address: ['spencerferrier.github.io/', 'Passenger-Rail-Atlas-of-the-United-States'],
    credit: 'Created by Spencer Ferrier',
    note: 'Line dates are approximate.'
  },

  // Put a recording here and render again. It starts at 0:00 and is cut at the end of the video.
  // If the file is not there, the video is silent.
  audio: 'audio/voiceover.mp3',

  // Vertical and wide versions share everything in this file.
  formats: { vertical: [1080, 1920], wide: [1920, 1080] },

  // The year on the counter: [second, year]. It runs smoothly between these points.
  years: [
    [0, 2026.5], [2.5, 2026.5], [4.8, 1830], [5.6, 1830],                             // hook, then rewind
    [8.6, 1850], [11, 1865.4], [12.9, 1869.36], [13.99, 1869.9],                      // era 1: rails meet at 12.9
    [14, 1870], [20.5, 1916], [21.99, 1916.9],                                        // era 2
    [22, 1917], [24, 1938], [27.4, 1938.95], [28.99, 1945.9],            // era 3: slows for 1938
    [29, 1946], [34.4, 1970], [35.99, 1970.9],                                        // era 4
    [36, 1971], [37.6, 1973], [39, 1979], [40.4, 1979.95], [43.49, 2008.9],           // era 5: slows for 1979
    [43.5, 2009], [44.6, 2011], [45.6, 2011.95], [47, 2018], [48.4, 2023], [49.3, 2023.95], [50.4, 2026], [60, 2026.5]
  ],

  // Camera: [second, x, y, width]. x, y and width are in the atlas map frame, 1000 across by 628 down.
  camera: [
    [0, 500, 314, 1085], [2.6, 500, 314, 1050], [4.3, 520, 312, 960],                 // whole country
    [5.7, 845, 262, 240], [6.9, 836, 260, 235],                                       // Baltimore
    [8.6, 740, 250, 380], [10.1, 632, 248, 400], [11.3, 500, 246, 360], [12.1, 385, 238, 330],   // Chicago, Omaha, Cheyenne
    [13, 238, 222, 250], [14, 238, 223, 245],                                         // Promontory Summit
    [16, 420, 240, 470], [18.2, 645, 236, 380], [20.8, 862, 222, 290], [22, 872, 219, 270],   // Chicago, New York
    [23.9, 862, 212, 262], [27.2, 672, 226, 270], [29, 660, 236, 250],                // back to Chicago
    [31.4, 672, 280, 235], [34.4, 682, 345, 230], [36, 680, 358, 238],                // Louisville, Nashville
    [38.4, 680, 362, 275], [40, 684, 374, 290], [41.4, 712, 436, 300], [43.2, 814, 552, 165],  // Birmingham, Miami
    [44.4, 811, 549, 146], [48.8, 811, 546, 150], [50, 800, 530, 185],                // Florida
    [54, 500, 314, 1050], [60, 500, 314, 1075]                                        // whole country
  ],

  // Eras. caption: keep it to about 12 words. say: the voiceover for that stretch.
  scenes: [
    { from: 0, to: 5, say: 'This is American rail, from 1830 to today.' },
    { from: 5, to: 14, era: 'Merchant Build-Out', first: 1830, last: 1869, color: 'past',
      caption: '23 miles of track in 1830. A line to the Pacific by 1869.',
      say: 'It starts with 23 miles of track. Lines run inland from the Atlantic ports, and in 1869 the rails meet at Promontory Summit.' },
    { from: 14, to: 22, era: 'The Corporate Network at Its Peak', first: 1870, last: 1916, color: 'past',
      caption: '254,037 miles by 1916, the most ever.',
      say: 'Then the railroads overbuild. By 1916 there are 254,000 miles of line, the most ever.' },
    { from: 22, to: 29, era: 'Regulation, Depression, and War', first: 1917, last: 1945, color: 'past',
      caption: '1938: New York to Chicago in 16 hours.',
      say: 'In 1938, the 20th Century Limited runs from New York to Chicago in 16 hours.' },
    { from: 29, to: 36, era: 'The Highway Age Hollowing', first: 1946, last: 1970, color: 'past',
      caption: 'Train miles per person: 177 in 1950, 30 in 1970.',
      say: 'Public money moves to highways. By 1970, train travel per person is down to 30 miles a year.' },
    { from: 36, to: 43.5, era: 'Amtrak and Restructuring', first: 1971, last: 2008, color: 'now',
      caption: 'Amtrak starts in 1971. By 1979, Nashville has lost it.',
      say: 'Amtrak takes over in 1971 with fewer than half the trains. In 1979, Nashville loses Amtrak.' },
    { from: 43.5, to: 50, era: 'Reinvestment and Contest', first: 2009, last: 2026, color: 'now',
      caption: 'Florida turns down a fast line in 2011. A private one reaches Orlando in 2023.',
      say: 'Florida turns down a fast line in 2011. A private one reaches Orlando in 2023.' },
    { from: 50, to: 56, era: 'The network today', color: 'now',
      caption: 'A record 34.5 million Amtrak trips in fiscal 2025.',
      say: 'Amtrak now carries a record 34.5 million trips a year. See where the trains go, and where they don\u2019t.', sayTo: 60 }
  ],

  // City names: [name, x, y, from, to, side]. side is where the name sits: r, l, t (above) or b (below).
  places: [
    ['Baltimore', 846.8, 262.2, 5.4, 8.2, 'l'], ['New York', 883.9, 220.1, 6, 8.4, 'l'], ['Boston', 923.1, 172.2, 6, 8.2, 'l'],
    ['Chicago', 650.9, 231.5, 8.8, 11, 'l'], ['Omaha', 511.3, 252, 10.2, 12.2, 'b'], ['Cheyenne', 360, 247.9, 11.6, 12.9, 'b'],
    ['Promontory Summit', 231.2, 219.3, 11.9, 15, 't'],
    ['Omaha', 511.3, 252, 15.6, 17.8, 'b'], ['Chicago', 650.9, 231.5, 16.8, 20.4, 'l'], ['New York', 883.9, 220.1, 19.4, 24.8, 'b'],
    ['Chicago', 650.9, 231.5, 25.6, 33, 'l'], ['Louisville', 691.2, 311.1, 30.6, 35.2, 'r'], ['Nashville', 678, 360.8, 32.4, 41.6, 'r'],
    ['Birmingham', 683.4, 421.1, 38.6, 42.2, 'l'], ['Miami', 834.7, 576.4, 42.4, 50.6, 'l'], ['Tampa', 783.1, 535.4, 43.4, 50.4, 'b'],
    ['Orlando', 802.5, 520.4, 43.4, 50.4, 'r']
  ],

  // The line the camera follows from New York to Chicago in 1938: start and end of the run, then when it fades.
  century: { from: 23.9, to: 27.2, fade: 29.5 },

  colors: {
    night: '#10161e', land: '#1e2833', neighbor: '#161d26', border: '#33404d',
    past: '#e0a64a', now: '#62a9f2', fresh: '#ffe6b0', gone: '#c4572e', dropped: '#f08c45', road: '#aeb8c4',
    title: '#f6f0e2', text: '#ffffff', soft: '#b3bdc8'
  }
};
