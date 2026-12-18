// Coordinates are percentages of the original, uncropped installation photographs.
// Each detail has a stable key so a saved question survives a change in display order.
export const projects = [
  {
    id:'drive', title:'Wood driveway gate', photo:'ffab2a46bddcb681', tour:'wood', example:'privacy',
    alt:'Two wood gates across a concrete driveway with mirrored diagonal braces and a rod at the center.',
    details:[
      ['brace',42,52,'The braces meet at the latch',
        'Each brace runs down to a lower hinge. When the weight of the gate pulls on the latch side, the wood bears against that lower corner.',
        'How will you brace each gate leaf and support its hinge post?'],
      ['rod',52,67,'One side stays put',
        'The drop rod slips into a socket in the driveway. With that side anchored, the other works as a walk gate.',
        'Which leaf will I use daily, and what will hold the other one still?'],
      ['swing',73,78,'Clearance through the swing',
        'A gate can clear the pavement when closed and still catch halfway open. The outside corner follows an arc across the driveway.',
        'Will both leaves clear my driveway and a parked car through the full swing?']
    ]
  },
  {
    id:'privacy', title:'Inside a privacy fence', photo:'3b778757b673ed3d', tour:'wood', example:'privacy',
    alt:'Back of a wood privacy fence with four horizontal rails and exposed wood posts.',
    details:[
      ['span',57,52,'Four rails behind the pickets',
        'Each rail gives the boards another fastening point. The shorter span between rails helps limit bowing.',
        'How many rails support my pickets, and how far apart will they be?'],
      ['posts',78,37,'How the posts carry wind pressure',
        'On a windy day, the boards pass the load to the rails and posts. Soil and exposure help determine how the posts are set.',
        'What post spacing and setting method suit the wind and soil in my yard?'],
      ['grade',29,85,'A little room above the soil',
        'A small gap keeps damp soil off the boards. On uneven ground, the widest gap is often at a dip in the lawn.',
        'How will you handle the gap at dips and raised beds after landscaping?']
    ]
  },
  {
    id:'vinyl', title:'Vinyl side entrance', photo:'77ba5bf6cb447fd0', tour:'vinyl', example:'vinyl',
    alt:'Woodgrain vinyl walk gate with two black hinges and a short panel returning to a garage.',
    details:[
      ['support',17,38,'Behind the hinges',
        'The vinyl hides the connection that carries the gate. The hinge screws need solid support inside the post.',
        'How will the hinge post and its fasteners be reinforced for my gate width?'],
      ['latch',53,51,'Room for a mower',
        'The usable width is the narrowest gap with the gate open. A latch that sticks out can take up a few inches.',
        'What clear width will I actually have with the gate open?'],
      ['return',80,64,'A short panel by the garage',
        'The fixed panel moves the hinge line away from the garage so the gate can swing clear of the trim.',
        'Where can the gate swing without hitting the garage or blocking access?']
    ]
  },
  {
    id:'rail', title:'Split rail side yard', photo:'0ffe64b3c985c992', tour:'split-rail', example:'square',
    alt:'A braced wood walk gate beside a house, with split rails entering the post and utilities beyond.',
    details:[
      ['joint',32,36,'Where the rails meet the post',
        'The narrow ends of the rails slip into slots in the post. At this gate, the slots face the last section of fence.',
        'Where will full rail sections end, and how will the last section meet the gate?'],
      ['service',59,46,'Access to the side yard',
        'A replacement unit needs room through the gate and around the turn beside the house.',
        'Can a service crew reach and replace the equipment behind my gate?'],
      ['water',78,79,'Drainage beside the gate',
        'Runoff from the downspout can wash soil away here. In winter, ice in the same spot can block the gate.',
        'Where will roof runoff go near my gate and posts?']
    ]
  },
  {
    id:'chain', title:'Chain link driveway', photo:'1374a6688ac41e3f', tour:'chainlink', example:'zinc',
    alt:'Galvanized chain link double gate between two buildings with a center latch and tubular frames.',
    details:[
      ['frame',25,48,'The space between open gates',
        'The larger tube holds the hinge. The smaller tube travels with the gate, so the usable width depends on how far each side opens.',
        'How much usable driveway width remains between the open gates?'],
      ['mesh',68,46,'A separate frame for each gate',
        'Each frame holds its own mesh under tension. The fence alongside it stays taut as the gate swings.',
        'How will the mesh edges be secured to the gate frame and end posts?'],
      ['meet',53,63,'Where the driveway slopes',
        'The bottom corners meet over the concrete. A rise in the driveway can catch one corner as it swings.',
        'How will the two leaves meet over my driveway slope?']
    ]
  },
  {
    id:'pool', title:'Pool enclosure', photo:'9581adacdef58450', tour:'aluminum', example:'three',
    alt:'Black ornamental fencing and gates between masonry columns beside a swimming pool.',
    details:[
      ['closure',26,56,'The last few inches of swing',
        'A pool gate can latch from wide open and still stall from a few inches away. Both positions matter. Your local inspector can confirm the pool barrier requirements.',
        'How will we test self-closing and latching from a small opening?'],
      ['column',55,57,'The gap beside the column',
        'Local pool barrier rules can also apply to the space between the last picket and the masonry.',
        'Which local opening limits apply where the fence meets my walls or columns?'],
      ['bottom',71,68,'Clearance below the rail',
        'A dip in the paving can leave a wider opening under the rail. Final grading can change that clearance.',
        'Who will check bottom clearances against local pool rules after final grading?']
    ]
  },
  {
    id:'walk', title:'Wood walk gate', photo:'3a2a2454c8fdb808', tour:'cedar', example:'cedar',
    alt:'Wood walk gate between a brick garage and an angled privacy run at the edge of a slab.',
    details:[
      ['wall',18,40,'The post beside the brickwork',
        'The footing can extend past the face of the brick. Its edge helps determine where the post fits and how wide the gate can be.',
        'Can we place a freestanding gate post here without disturbing the footing?'],
      ['corner',49,49,'A turn at the gate post',
        'The gate follows the path. The next panel turns at the post, keeping the opening square.',
        'Can we align the opening with the path and turn the fence at the post?'],
      ['edge',40,73,'Where pavement meets grass',
        'A small lip at the edge of the slab can catch the far corner of the gate as it swings.',
        'Where should the bottom edge sit as the gate crosses from pavement to lawn?']
    ]
  }
];
