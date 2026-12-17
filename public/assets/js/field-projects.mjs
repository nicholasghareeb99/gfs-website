// Coordinates are percentages of the original, uncropped installation photographs.
// Each detail has a stable key so a saved question survives a change in display order.
export const projects = [
  {
    id:'drive', title:'Wood driveway gate', photo:'ffab2a46bddcb681', tour:'wood', example:'privacy',
    alt:'Two wood gates across a concrete driveway with mirrored diagonal braces and a rod at the center.',
    details:[
      ['brace',42,52,'What keeps a wide gate from sagging?',
        'The braces meet high in the middle. As the latch side settles, each brace pushes down into the bottom hinge corner. A tension cable would run the other way.',
        'How will you brace each gate leaf and support its hinge post?'],
      ['rod',52,67,'Why is there a rod in the middle?',
        'The drop rod slips into a socket in the concrete. It holds one side still, so you can walk through the other without opening both gates.',
        'Which leaf will I use daily, and what will hold the other one still?'],
      ['swing',73,78,'Will the gate clear the driveway?',
        'The bottom corner travels in an arc. Even a gentle rise toward the garage can catch it halfway through the swing.',
        'Will both leaves clear my driveway and a parked car through the full swing?']
    ]
  },
  {
    id:'privacy', title:'Inside a privacy fence', photo:'3b778757b673ed3d', tour:'wood', example:'privacy',
    alt:'Back of a wood privacy fence with four horizontal rails and exposed wood posts.',
    details:[
      ['span',57,52,'Why four rails on this fence?',
        'Each rail gives the boards another place to fasten. Shorter spans between rails help limit bowing, especially on tall pickets.',
        'How many rails support my pickets, and how far apart will they be?'],
      ['posts',78,37,'Where does the wind load go?',
        'A solid fence catches wind like a sail. The rails transfer that force to the posts, so exposure and soil conditions matter when choosing how to set them.',
        'What post spacing and setting method suit the wind and soil in my yard?'],
      ['grade',29,85,'How much room is under the fence?',
        'A little space keeps wet soil off the boards. If you have a small dog, check the deepest dip along the run after the final grading.',
        'How will you handle the gap at dips and raised beds after landscaping?']
    ]
  },
  {
    id:'vinyl', title:'Vinyl side entrance', photo:'77ba5bf6cb447fd0', tour:'vinyl', example:'vinyl',
    alt:'Woodgrain vinyl walk gate with two black hinges and a short panel returning to a garage.',
    details:[
      ['support',17,38,'What supports a solid vinyl gate?',
        'The two hinges carry the entire panel. The vinyl hides a key detail worth asking about — what the hinge screws fasten into inside the post.',
        'How will the hinge post and its fasteners be reinforced for my gate width?'],
      ['latch',53,51,'Will the mower fit?',
        'Measure the narrowest point with the gate open. A projecting latch or a gate that stops short of a full swing can cost a few useful inches.',
        'What clear width will I actually have with the gate open?'],
      ['return',80,64,'Why leave a short panel here?',
        'The fixed panel sets the gate away from the garage. That leaves room for the leaf to swing clear of the trim.',
        'Where can the gate swing without hitting the garage or blocking access?']
    ]
  },
  {
    id:'rail', title:'Split rail side yard', photo:'0ffe64b3c985c992', tour:'split-rail', example:'square',
    alt:'A braced wood walk gate beside a house, with split rails entering the post and utilities beyond.',
    details:[
      ['joint',32,36,'How do split rails meet the post?',
        'The narrow rail ends slip into openings cut into the post. At the gate, the openings face the last section of fence.',
        'Where will full rail sections end, and how will the last section meet the gate?'],
      ['service',59,46,'Can someone get to the equipment?',
        'The tightest turn on this path matters as much as gate width. Leave room for a crew to carry a replacement unit through.',
        'Can a service crew reach and replace the equipment behind my gate?'],
      ['water',78,79,'Where does the downspout drain?',
        'Rainwater can wash soil out from under a gate. In winter, ice in the same spot can stop it from swinging.',
        'Where will roof runoff go near my gate and posts?']
    ]
  },
  {
    id:'chain', title:'Chain link driveway', photo:'1374a6688ac41e3f', tour:'chainlink', example:'zinc',
    alt:'Galvanized chain link double gate between two buildings with a center latch and tubular frames.',
    details:[
      ['frame',25,48,'How wide is the actual opening?',
        'The larger tube holds the hinge. The smaller one swings with the gate. Measure between the open leaves to find the usable driveway width.',
        'How much usable driveway width remains between the open gates?'],
      ['mesh',68,46,'How does the wire stay tight?',
        'Each gate has its own frame and stretched mesh. Opening one side leaves the tension in the adjoining fence undisturbed.',
        'How will the mesh edges be secured to the gate frame and end posts?'],
      ['meet',53,63,'Will the bottom corners drag?',
        'On a sloped driveway, the two corners can line up when closed and still catch the concrete as they swing. Check the full arc on both sides.',
        'How will the two leaves meet over my driveway slope?']
    ]
  },
  {
    id:'pool', title:'Pool enclosure', photo:'9581adacdef58450', tour:'aluminum', example:'three',
    alt:'Black ornamental fencing and gates between masonry columns beside a swimming pool.',
    details:[
      ['closure',26,56,'Will the pool gate latch from a few inches open?',
        'Try a short swing and a full swing without a push. A closer can handle one and stall on the other. Confirm local pool barrier requirements with your inspector.',
        'How will we test self-closing and latching from a small opening?'],
      ['column',55,57,'What about the gap by the column?',
        'Check the spaces where metal meets masonry as well as the gaps between pickets. Your local inspector can confirm the limits for a pool barrier.',
        'Which local opening limits apply where the fence meets my walls or columns?'],
      ['bottom',71,68,'Where is the widest gap below the rail?',
        'Check where the paving dips. A small change in height can create the largest opening on the run. Measure again after landscaping.',
        'Who will check bottom clearances against local pool rules after final grading?']
    ]
  },
  {
    id:'walk', title:'Wood walk gate', photo:'3a2a2454c8fdb808', tour:'cedar', example:'cedar',
    alt:'Wood walk gate between a brick garage and an angled privacy run at the edge of a slab.',
    details:[
      ['wall',18,40,'How close can a gate sit to brick?',
        'The footing can extend beyond the face of the wall. Its edge can determine where the gate post fits and how much opening remains.',
        'Can we place a freestanding gate post here without disturbing the footing?'],
      ['corner',49,49,'Why does the fence turn here?',
        'The gate lines up with the path. The fixed panel takes the turn at the post so the opening stays square.',
        'Can we align the opening with the path and turn the fence at the post?'],
      ['edge',40,73,'Will the gate catch the slab?',
        'Check where the concrete meets the lawn. A slight lip underfoot can be enough to catch the far corner of a swinging gate.',
        'Where should the bottom edge sit as the gate crosses from pavement to lawn?']
    ]
  }
];
