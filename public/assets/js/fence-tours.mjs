// Catalog keys stay internal. Each stop explains a decision visible in that view.
export const examples = {
  privacy: ['Standard Privacy 6ft (PT)', 6, 'Privacy', 'The rails are visible on one side. The other shows a continuous row of pickets.'],
  shadow: ['Shadowbox 6ft (PT)', 6, 'Shadowbox', 'Staggered pickets screen the view straight on. At an angle, a little of the yard shows through.'],
  overlap: ['Board on Board 6ft (PT)', 6, 'Board on board', 'A second row of boards covers the seams, even from a side angle.'],
  cedar: ['Full Cedar Privacy 6ft', 6, 'Cedar privacy', 'Each cedar board has its own grain and color. Unfinished cedar gradually turns silver gray.'],
  cedarShadow: ['Full Cedar Shadowbox 6ft', 6, 'Cedar shadowbox', 'Cedar pickets alternate between the two sides of the rails, leaving room for air to pass through.'],
  driven: ["6' No-dig Cedar dog ear privacy", 6, 'No dig', 'The wood trim on the back wraps around a steel post driven into the ground.'],
  vinyl: ['Kingston - White 6ft', 6, 'Solid vinyl', 'The solid panel screens the yard. Narrow gaps at the posts give the gate room to swing.'],
  picket: ['Bedford - White 4ft', 4, 'Vinyl picket', 'The spaces between pickets keep the garden in view from the sidewalk.'],
  three: ['Aluminum 3-Rail 4ft', 4, 'Three rails', 'The two upper rails form a narrow band that continues across the gate.'],
  two: ['Aluminum 2-Rail LifeGard 4ft', 4, 'Two rails', 'With one rail at the top and one at the bottom, the vertical pickets run uninterrupted.'],
  black: ['BLK Chain Link 4ft', 4, 'Black mesh', 'Dark mesh tends to blend into a hedge or tree line.'],
  zinc: ['Galv Chain Link 4ft', 4, 'Galvanized', 'A tension bar and bands hold the mesh against the end post. The gate has its own frame.'],
  split: ['4’ cedar split rail', 4, 'Cedar rails', 'The round gate rails narrow at the ends to fit holes in the uprights. Two peeled poles cross the frame.'],
  square: ["4' P/T Split Rail", 4, 'Treated rails', 'Wood trim covers the edges of the welded wire where it meets the gate frame.']
};

export const tours = {
  wood: ['Privacy from different angles', 'privacy','shadow','overlap'],
  cedar: ['Cedar grain and spacing', 'cedar','cedarShadow'],
  vinyl: ['Solid panels and pickets', 'vinyl','picket'],
  aluminum: ['Two or three rails', 'three','two'],
  chainlink: ['Black and galvanized mesh', 'black','zinc'],
  'split-rail': ['Cedar and treated gates', 'split','square'],
  'no-dig': ['Behind the wood trim', 'driven','cedar'],
  'pet-fencing': ['Space below the gate', 'black','picket','privacy'],
  'pool-fencing': ['The pool entrance', 'two','vinyl'],
  replacement: ['Gate clearance', 'privacy','vinyl','three'],
  compare: ['The same gate in different materials', 'cedar','vinyl','three','black'],
  fences: ['Fence styles and gates', 'cedar','vinyl','three','black','split']
};

export const notes = {
  'pet-fencing': 'A dip in the lawn can leave more room under the gate than the rest of the fence.',
  'pool-fencing': 'These examples do not establish pool compliance. Confirm barrier height, openings, swing direction and self-closing and self-latching hardware locally.',
  replacement: 'The opening between the hinges and latch can be narrower than the gate size. This matters for a mower or cart.'
};

// Related jobs illustrate the installation detail, even when the exact style differs.
export const fieldVisits = {
  privacy:'drive', shadow:'privacy', overlap:'privacy', driven:'privacy',
  cedar:'walk', cedarShadow:'walk', vinyl:'vinyl', picket:'vinyl',
  black:'chain', zinc:'chain', three:'pool', two:'pool', split:'rail', square:'rail'
};
