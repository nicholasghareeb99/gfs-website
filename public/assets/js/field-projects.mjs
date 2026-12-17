// Coordinates are percentages of the original, uncropped installation photographs.
// Each detail has a stable key so a saved question survives a change in display order.
export const projects = [
  {
    id:'drive', title:'Wood driveway gate', photo:'ffab2a46bddcb681', tour:'wood', example:'privacy',
    alt:'Two wood gates across a concrete driveway with mirrored diagonal braces and a rod at the center.',
    details:[
      ['brace',42,52,'Which way should the brace run?',
        'Follow the left diagonal down to the outside corner. A wood brace works in compression. As the free end tries to sag, the brace pushes into the lower hinge corner. A tension cable would run the opposite way.',
        'How will you brace each gate leaf and support its hinge post?'],
      ['rod',52,67,'Why a rod at the center?',
        'One half can stay put while you walk through the other. The drop rod slides into a receiver in the driveway, giving the latch a steady target. On gravel or soil, the receiver needs its own stable base.',
        'Which leaf will I use daily, and what will hold the other one still?'],
      ['swing',73,78,'Will it clear the driveway?',
        'The bottom corner sweeps an arc. A driveway that rises toward the garage can stop a gate halfway open, even if the gap looks generous when closed. Check the high spot across the entire swing.',
        'Will both leaves clear my driveway and a parked car through the full swing?']
    ]
  },
  {
    id:'privacy', title:'Inside a privacy fence', photo:'3b778757b673ed3d', tour:'wood', example:'privacy',
    alt:'Back of a wood privacy fence with four horizontal rails and exposed wood posts.',
    details:[
      ['span',57,52,'Count the four rails',
        'Each rail gives the pickets another fastening line. The shorter the stretch of board between rails, the less room it has to bow. Compare rail spacing along with picket thickness when you read two quotes.',
        'How many rails support my pickets, and how far apart will they be?'],
      ['posts',78,37,'Where does the wind load go?',
        'A solid panel catches wind like a sail. Pickets pass that force to the rails, then into the posts and soil. The visible post is only part of the story. Soil, exposure and panel height all affect the support below grade.',
        'What post spacing and setting method suit the wind and soil in my yard?'],
      ['grade',29,85,'Follow the soil line',
        'Soil piled against pickets holds moisture. Look for clearance along the bottom, especially where mulch or new grading will raise the surface. A pet enclosure also needs a check at the lowest dip.',
        'How will you handle the gap at dips and raised beds after landscaping?']
    ]
  },
  {
    id:'vinyl', title:'Vinyl side entrance', photo:'77ba5bf6cb447fd0', tour:'vinyl', example:'vinyl',
    alt:'Woodgrain vinyl walk gate with two black hinges and a short panel returning to a garage.',
    details:[
      ['support',17,38,'What holds up a solid gate?',
        'Those two hinges carry the whole moving panel. A wide, solid leaf also catches wind. Ask what reinforcement is inside the hinge post and how the fasteners engage it. The outer vinyl hides that connection.',
        'How will the hinge post and its fasteners be reinforced for my gate width?'],
      ['latch',53,51,'Leave room for the latch',
        'The seam beside the latch is deliberate. The gate needs room to swing and the striker needs to meet the catch. Deduct hardware and swing limits before counting on a particular mower opening.',
        'What clear width will I actually have with the gate open?'],
      ['return',80,64,'Look beside the garage',
        'A short fixed panel closes the last stretch. Its position lets the moving gate sit away from the wall. Check the downspout, exterior lights and garage trim before choosing the hinge side.',
        'Where can the gate swing without hitting the garage or blocking access?']
    ]
  },
  {
    id:'rail', title:'Split rail side yard', photo:'0ffe64b3c985c992', tour:'split-rail', example:'square',
    alt:'A braced wood walk gate beside a house, with split rails entering the post and utilities beyond.',
    details:[
      ['joint',32,36,'See where the rail ends disappear',
        'The tapered rail ends fit into openings in the post. At a gate, those openings face the incoming fence run. Moving the opening can change the last rail length and the post needed at the turn.',
        'Where will full rail sections end, and how will the last section meet the gate?'],
      ['service',59,46,'Plan a route to the utilities',
        'The equipment beyond this gate still needs service. Walk the route from the street and check the tightest turn. Include the space to bring a replacement unit through, plus any required working clearance.',
        'Can a service crew reach and replace the equipment behind my gate?'],
      ['water',78,79,'Check the downspout',
        'Roof runoff lands close to this opening. Watch where water travels in a heavy rain. Erosion can change the bottom gap and winter ice can stop a low gate from opening.',
        'Where will roof runoff go near my gate and posts?']
    ]
  },
  {
    id:'chain', title:'Chain link driveway', photo:'1374a6688ac41e3f', tour:'chainlink', example:'zinc',
    alt:'Galvanized chain link double gate between two buildings with a center latch and tubular frames.',
    details:[
      ['frame',25,48,'Look for two separate uprights',
        'The larger fixed post supports the hinge. The narrower tube beside it belongs to the moving frame. Together they take up part of the driveway width, even with both gates open.',
        'How much usable driveway width remains between the open gates?'],
      ['mesh',68,46,'Why frame the mesh?',
        'Trace the diamond wire to the metal rectangle around it. Each leaf carries its own fabric tension so opening the gate leaves the adjacent fence undisturbed. Check how the fabric ends attach to the frame.',
        'How will the mesh edges be secured to the gate frame and end posts?'],
      ['meet',53,63,'Check the slope at the center',
        'The two bottom corners meet over the concrete. A change in slope can leave one corner dragging or create a gap under the other. Check both directions before setting hinge heights.',
        'How will the two leaves meet over my driveway slope?']
    ]
  },
  {
    id:'pool', title:'Pool enclosure', photo:'9581adacdef58450', tour:'aluminum', example:'three',
    alt:'Black ornamental fencing and gates between masonry columns beside a swimming pool.',
    details:[
      ['closure',26,56,'Test the last few inches',
        'A pool gate may latch from fully open but stall from a narrow opening. Test both positions without a push. Confirm the required swing direction, self-closing action and latch location with your local inspector.',
        'How will we test self-closing and latching from a small opening?'],
      ['column',55,57,'Check every transition',
        'Look at the narrow spaces where metal meets masonry. A barrier check includes gaps beside columns and walls, along with the spaces between pickets. A photograph alone cannot establish pool compliance.',
        'Which local opening limits apply where the fence meets my walls or columns?'],
      ['bottom',71,68,'Measure at the lowest point',
        'Follow the bottom rail across the paving. A dip underneath can create the largest opening on the whole run. Check again after the final deck, soil or landscaping is in place.',
        'Who will check bottom clearances against local pool rules after final grading?']
    ]
  },
  {
    id:'walk', title:'Wood walk gate', photo:'3a2a2454c8fdb808', tour:'cedar', example:'cedar',
    alt:'Wood walk gate between a brick garage and an angled privacy run at the edge of a slab.',
    details:[
      ['wall',18,40,'Allow space at the brick',
        'Look at the post beside the wall. Where a gate ends next to a building, account for the footing below the surface as well as the brick above it. Both can limit the post location.',
        'Can we place a freestanding gate post here without disturbing the footing?'],
      ['corner',49,49,'Find the change of direction',
        'The gate follows the concrete and the next section turns along the lawn. Laying out the opening first helps keep the gate square while the fixed fence takes the angle.',
        'Can we align the opening with the path and turn the fence at the post?'],
      ['edge',40,73,'Watch the slab edge',
        'Here the walking surface changes from concrete to grass. Check both heights along the swing. A lip that looks small underfoot can catch the bottom of a wide gate.',
        'Where should the bottom edge sit as the gate crosses from pavement to lawn?']
    ]
  }
];
