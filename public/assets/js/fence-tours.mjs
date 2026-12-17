// Catalog keys stay internal. Each stop explains a decision visible in that view.
export const examples = {
  privacy: ['Standard Privacy 6ft (PT)', 6, 'Privacy', 'Turn the fence around to see the horizontal rails that support the pickets. Decide which side you want facing the yard.'],
  shadow: ['Shadowbox 6ft (PT)', 6, 'Shadowbox', 'Look straight on, then rotate toward the end. Staggered boards screen the view head-on but leave sightlines at an angle.'],
  overlap: ['Board on Board 6ft (PT)', 6, 'Board on board', 'One row overlaps the gaps in the other. Look down the fence to see the extra layer that helps screen angled views.'],
  cedar: ['Full Cedar Privacy 6ft', 6, 'Cedar privacy', 'Look across the board faces, then turn to the rails. Natural cedar varies from board to board and changes color as it weathers.'],
  cedarShadow: ['Full Cedar Shadowbox 6ft', 6, 'Cedar shadowbox', 'View the staggered pickets from both sides. The alternating boards let air through, with less privacy at an angle.'],
  driven: ["6' No-dig Cedar dog ear privacy", 6, 'No dig', 'Turn to the back of the fence. A wood cover conceals the driven steel support. The cover is what you see above ground.'],
  vinyl: ['Kingston - White 6ft', 6, 'Solid vinyl', 'Check the solid panel between the rails. Open the gate to see why the moving leaf needs clearance at both posts.'],
  picket: ['Bedford - White 4ft', 4, 'Vinyl picket', 'Rotate toward the end to see the space between pickets. The open design keeps more of the yard in view.'],
  three: ['Aluminum 3-Rail 4ft', 4, 'Three rails', 'Trace the three horizontal rails across the gate. The upper pair changes the outline without blocking the view through the pickets.'],
  two: ['Aluminum 2-Rail LifeGard 4ft', 4, 'Two rails', 'Compare the open space under the top rail. Check the actual height, picket spacing and latch requirements for your site.'],
  black: ['BLK Chain Link 4ft', 4, 'Black mesh', 'Look through the mesh and along the top rail. Dark coating can make the wire less noticeable against trees and shrubs.'],
  zinc: ['Galv Chain Link 4ft', 4, 'Galvanized', 'Follow the mesh to the end post. The tension bar and bands hold the fabric taut, while the gate swings on a separate frame.'],
  split: ['4’ cedar split rail', 4, 'Cedar rails', 'Look at the rounded rails where they enter the posts. Open the gate to see how the diagonal poles brace its frame.'],
  square: ["4' P/T Split Rail", 4, 'Treated rails', 'Compare the square-cut rails and framed gate. Look closely at where the wood trim covers the edges of the welded wire.']
};

export const tours = {
  wood: ['How much can you see through?', 'privacy','shadow','overlap'],
  cedar: ['See cedar from both sides', 'cedar','cedarShadow'],
  vinyl: ['Privacy or an open view?', 'vinyl','picket'],
  aluminum: ['Count the rails', 'three','two'],
  chainlink: ['Compare the mesh finishes', 'black','zinc'],
  'split-rail': ['Two ways to build a rail gate', 'split','square'],
  'no-dig': ['What covers the steel post?', 'driven','cedar'],
  'pet-fencing': ['Check the gaps a pet could find', 'black','picket','privacy'],
  'pool-fencing': ['Trace the path to the pool', 'two','vinyl'],
  replacement: ['Plan your new gate opening', 'privacy','vinyl','three'],
  compare: ['Compare a single gate across materials', 'cedar','vinyl','three','black'],
  fences: ['See how a fence fits together', 'cedar','vinyl','three','black','split']
};

export const notes = {
  'pet-fencing': 'Check the space below the gate and between uprights against your pet’s size. Slopes can leave a larger gap.',
  'pool-fencing': 'These examples do not establish pool compliance. Confirm barrier height, openings, swing direction and self-closing and self-latching hardware locally.',
  replacement: 'Measure your widest mower or cart. A nominal gate size may leave less usable space between the hinges and latch.'
};

// Related jobs illustrate the installation detail, even when the exact style differs.
export const fieldVisits = {
  privacy:'drive', shadow:'privacy', overlap:'privacy', driven:'privacy',
  cedar:'walk', cedarShadow:'walk', vinyl:'vinyl', picket:'vinyl',
  black:'chain', zinc:'chain', three:'pool', two:'pool', split:'rail', square:'rail'
};
