// Corrections to the published copy on the archived site templates.
// Keep shared call-to-action labels consistent without changing their links.
const replacements = {
  "contact/index.html": [
    [
      "send our team a message — we respond within 24 hours.",
      "send our team your fence questions."
    ],
    [
      "Most quote requests get a callback within 24 hours, often the same day. If you're calling during business hours we usually answer in person.",
      "We review requests during business hours, Monday through Saturday, 8 AM to 6 PM. Call the office if your question is time-sensitive."
    ],
  ],
  "about/index.html": [
    [
      "Meet Nick Ghareeb, the owner who personally supervises every fence install. The story, the philosophy, and why we do things differently.",
      "Meet Nick Ghareeb and the Toledo fence company he founded in 2022. Learn how our crew plans and builds a fence."
    ],
    [
      "Better Business Bureau accredited with no complaints on file.",
      "Visit our BBB profile for the current record."
    ],
    [
      "Every review verified and visible — not curated.",
      "Read customer feedback on our Google profile."
    ],
  ],
  "why-us/index.html": [
    [
      "Franchise vs established fence company vs owner-operator in Toledo — who measures, who builds, who answers in year three, and when each is the right choice.",
      "Compare written fence estimates in Toledo. See what to ask about site measurements, post installation, cleanup and warranty coverage."
    ],
    [
      "Meet Nick Ghareeb, the owner who personally supervises every fence install. The story, the philosophy, and why we do things differently.",
      "Compare written fence estimates in Toledo. See what to ask about site measurements, post installation, cleanup and warranty coverage."
    ],
  ],
  "guides/open-style-fences/index.html": [
    [
      "highest cost of the three, and it's an open fence. It won't give you privacy. It'll give you a fence you install once.",
      "Aluminum keeps the view open. Compare the installed price and written warranty for the style you’re considering."
    ],
  ],
  "guides/index.html": [
    [
      "Why most Toledo contractors shut down for winter, why driven posts do not care, and why the months with no queue are the months to build.",
      "How soil, weather and the type of post affect winter installation."
    ],
  ],
  "guides/what-fails-first/index.html": [
    [
      "Why the months with no queue are the months to build.",
      "How soil and weather affect winter installation."
    ],
  ],
  "guides/winter-fence-installation/index.html": [
    [
      "Yes, and in clay it is often the better time. Why driven posts work in frozen ground, what concrete cannot do below 40 degrees, and why January has no queue.",
      "Can we install your fence in winter? See how soil, snow, site access and the type of post affect scheduling in Toledo."
    ],
    [
      "works every month &#8212; no concrete, nothing to cure",
      "year-round where ground conditions allow"
    ],
    [
      "The fencing year in Toledo. The band nobody else works is the band with no queue.",
      "Typical ground conditions through the year in Toledo. We check the site and the forecast before scheduling."
    ],
  ],
};

// Each field is identified by its editor key and its former opening words.
const fields = {
  "contact/index.html": {
    "contact.lede": [
      "We'd love to hear from you. Get in touch",
      "Tell us where you’re building and what you have in mind. Our office is open Monday through Saturday, 8 AM to 6 PM."
    ],
    "contact.form.lede": [
      "Fill out the form below and we'll get back",
      "Leave a message and tell us how to reach you."
    ],
  },
  "why-us/index.html": {
    "whyus.eyebrow": [
      "An Honest Comparison",
      "Choosing a fence company"
    ],
    "whyus.title": [
      "Three ways to buy a fence <span",
      "How to compare <span class=\"italic-accent\">fence estimates.</span>"
    ],
    "whyus.lede": [
      "National franchises, established fence",
      "Two estimates can cover different work. Ask who will measure the yard, how the posts will be set and who handles repairs after installation."
    ],
    "whyus.h2": [
      "When we're honestly not the fit",
      "Materials and scheduling"
    ],
    "whyus.p2": [
      "If you've set your heart on a composite",
      "We build wood, vinyl, aluminum, chain link and split rail fences. If you need a specific material or completion date, ask about it before scheduling a measure."
    ],
    "whyus.h3": [
      "Why structure matters more than the pitch",
      "Comparing the scope of work"
    ],
    "whyus.p3": [
      "Every fence company in Toledo will tell you",
      "Check that each quote uses the same fence length, material, gate sizes and removal work. A difference in any of those can change the price."
    ],
    "whyus.tip": [
      "Whatever you decide — get every bid in",
      "Ask for the post depth, installation method, cleanup and warranty terms in writing."
    ],
  },
  "guides/winter-fence-installation/index.html": {
    "wi.lede": [
      "Most Toledo fence companies stop taking work",
      "We install fences through the winter when ground conditions allow. Soil, access and the kind of fence you choose help determine the schedule."
    ],
    "wi.h1": [
      "Why winter stops most contractors",
      "When the plan calls for concrete"
    ],
    "wi.p1": [
      "It is not the cold. It is the concrete.",
      "Cold weather matters when posts need concrete footings."
    ],
    "wi.p2": [
      "A fence set the conventional way needs a",
      "Concrete gains strength more slowly in the cold. Before scheduling the pour, we check the ground, the forecast and the protection the mix needs as it sets."
    ],
    "wi.p3": [
      "Add the digging. Frozen clay behaves like",
      "Frozen ground also takes more work to dig. We check whether equipment can reach the fence line before setting a date."
    ],
    "wi.h2": [
      "Why it does not stop us",
      "Driven posts in clay"
    ],
    "wi.p4": [
      "In clay we do not pour footings. We drive an",
      "For a wood fence in suitable clay, we drive galvanized steel posts and box them in wood. The driven posts do not need concrete footings."
    ],
    "wi.p5": [
      "Take the concrete out and every winter",
      "Once a driven post is set, the crew can attach the rails. Snow, ground conditions and safe access still affect when we can work."
    ],
    "wi.p6": [
      "Frozen ground is also not the enemy people",
      "We check conditions along the planned fence line. Two yards on the same street can drain differently."
    ],
    "wi.h3": [
      "What you actually get out of it",
      "Planning your winter project"
    ],
    "wi.l1": [
      "<strong>No queue.</strong> In June you are",
      "<strong>Schedule.</strong> Ask about our next opening and tell us about any deadline."
    ],
    "wi.l2": [
      "<strong>Less damage to your yard.</strong>",
      "<strong>Access.</strong> Show us soft areas and narrow gates so we can plan how to bring equipment in."
    ],
    "wi.l3": [
      "<strong>The fence is up before you want",
      "<strong>Snow.</strong> The crew needs to see the fence line and gate locations."
    ],
    "wi.l4": [
      "<strong>Prices are what they are.</strong>",
      "<strong>Price.</strong> Ask for a written estimate for the material and layout you choose."
    ],
  },
};

const contractorTable = `    <thead><tr><th scope="col">What to ask</th><th scope="col">What to expect from GFS</th></tr></thead>
    <tbody>
      <tr><th scope="row">How do I get a price?</th><td>Trace the layout for a ballpark estimate, or ask us to measure the yard for a written quote.</td></tr>
      <tr><th scope="row">Who will do the work?</th><td>GFS is owner-operated. Ask Nick about the crew and the plan for your yard.</td></tr>
      <tr><th scope="row">How will the posts be set?</th><td>We choose the post and installation method to suit the fence and the soil. Ask for the post size and depth in the quote.</td></tr>
      <tr><th scope="row">What happens at the end?</th><td>We clean up and walk the fence line with you.</td></tr>
      <tr><th scope="row">Who handles warranty questions?</th><td>Our written workmanship warranty covers three years. Call our office with questions about your installation.</td></tr>
    </tbody>`;

export function applyPublicCopy(html, relativePath) {
  const newline = html.includes('\r\n') ? '\r\n' : '\n';
  let out = html
    .replaceAll('>Get My 60-Second Price →</a>', '>Start a fence estimate →</a>')
    .replaceAll('>Get 60-Sec Price →</a>', '>Start estimate →</a>');

  for (const [before, after] of replacements[relativePath] || []) {
    out = out.replaceAll(before, after);
  }
  const pageFields = fields[relativePath];
  if (pageFields) {
    const editable = /(<(h1|h2|p|div|li)\b[^<>\r\n]*\bdata-editable="([^"]+)"[^<>\r\n]*>)([^\r\n]*?)(<\/\2>)/g;
    out = out.replace(editable, (whole, start, tag, key, value, end) => {
      const field = pageFields[key];
      return field && value.startsWith(field[0]) ? start + field[1] + end : whole;
    });
  }

  if (relativePath === 'why-us/index.html') {
    const oldTable = /    <thead><tr><th style="width:22%;"><\/th><th>National franchise<\/th>[\s\S]*?    <\/tbody>/;
    out = out.replace(oldTable, contractorTable.replaceAll('\n', newline));
  }
  if (relativePath === 'guides/winter-fence-installation/index.html') {
    // Keep the seasonal ground diagram. Remove the row guessing other companies' schedules.
    out = out
      .replace('viewBox="0 0 820 460"', 'viewBox="0 0 820 320"')
      .replace('<rect width="820" height="460"', '<rect width="820" height="320"')
      .replace(/<desc id="yr-d">A twelve-month strip[\s\S]*?<\/desc>/,
        '<desc id="yr-d">Typical seasonal ground conditions in Toledo and how they affect driven steel posts and concrete footings. Conditions vary by site.</desc>')
      .replace(/      <!-- ── WHO IS BOOKING[\s\S]*?(?=    <\/svg>)/, '')
      .replace(/  <div class="owner-tip"[^>]*>\s*<div[^>]*data-editable="wi\.tip\.k"[\s\S]*?<span class="owner-sig">[^<]*<\/span>\s*<\/div>\r?\n/, '');
  }
  return out;
}
