// SPDX-License-Identifier: MIT
// The words that give a page away, and how the words of a page are read out of its source. One list for the two tools that
// use it: copy.mjs, which reads a draft before there is any markup, and slop_scan.mjs, which reads the finished source. A
// library: it has no command of its own.

// ---- the register ---------------------------------------------------------------
export const COPY_CLICHES = /\b(unlock (?:your|the|new)|unleash|supercharg\w*|revolutioni[sz]\w*|game[- ]chang\w*|cutting[- ]edge|next[- ]gen(?:eration)?\b|seamless(?:ly)?|effortless(?:ly)?|elevate your|empower(?:s|ing)? (?:you|your|teams)|transform (?:your|the way)|take (?:\w+ )?to the next level|redefin\w+ (?:the|how)|harness the power|in today'?s (?:fast[- ]paced|digital)|world[- ]class|best[- ]in[- ]class|all[- ]in[- ]one (?:platform|solution)|everything you need|built for the future|the future of \w+|lightning[- ]fast|blazing(?:ly)?[- ]fast|reimagin\w+|unparalleled|state[- ]of[- ]the[- ]art|one[- ]stop[- ]shop|streamline your|whether you'?re an? |more than just an? |look no further|in a world where|it'?s not just about|your (?:one|go)[- ]stop|the ever[- ]evolving|where \w+ meets \w+|at the intersection of)\b/i;
export const RESIDUE = /\bAs an AI\b|\bI hope this helps\b|\bas of my (?:last|knowledge) (?:update|cutoff)\b|\bCertainly!? Here(?:'s| is)\b|\[(?:Your|Company|Client|Product|Brand|Insert|Add|Placeholder|Headline|Tagline|Name of)\b[^\]\n]{0,40}\]|\b(?:Insert|Add|Put) (?:your |the |a )?(?:copy|text|headline|tagline|image|logo|content|testimonial|quote) here\b|\((?:sample|samples)\)|\bReplace (?:this|it) (?:sample|with the)\b|\bSample (?:project|picture|caption|paragraph|body text|entries|content)\b/i;
export const SLOP_WORDS = /\b(?:delve[sd]?|delving|tapestry|elevat(?:e|es|ed|ing)|unlock(?:s|ed|ing)?|seamless(?:ly)?|cutting[- ]edge|world[- ]class|bespoke|leverag(?:e|es|ed|ing)|robust|holistic|synerg(?:y|ies)|empower(?:s|ed|ing)?|harness(?:es|ed|ing)?|meticulous(?:ly)?|unparalleled|game[- ]chang(?:er|ing)|revolutioni[sz](?:e|es|ed|ing)|transformative|testament to|realm of|embark(?:s|ed|ing)? on|effortless(?:ly)?|supercharg(?:e|es|ed|ing)|next[- ]level|ever[- ]evolving|pivotal|paramount|nestled|boasts?|vibrant|in the heart of|crafted with (?:care|passion|love))\b/gi;
export const GENERIC_HEADINGS = new Set(['our services', 'services', 'what we do', 'features', 'key features', 'why choose us', 'why us', 'about us', 'who we are', 'our story', 'our mission', 'our team', 'meet the team', 'testimonials', 'what our clients say', 'what people say', 'our work', 'selected work', 'recent work', 'featured work', 'featured projects', 'our projects', 'get in touch', 'contact us', "let's talk", 'lets talk', 'how it works', 'our process', 'our values', 'faq', 'faqs', 'frequently asked questions', 'ready to get started', 'pricing plans']);
export const DEFAULT_CAST = /\b(?:Sarah (?:Chen|Johnson|Mitchell|Kim)|Alex (?:Rivera|Chen|Morgan|Thompson)|Marcus (?:Chen|Johnson|Thompson|Webb)|Emily (?:Rodriguez|Chen|Carter|Watson)|Jordan (?:Lee|Blake|Rivera)|Priya (?:Patel|Sharma)|David (?:Kim|Chen|Park)|Michael (?:Chen|Torres)|Jessica (?:Martinez|Lee)|Maya (?:Patel|Rodriguez|Chen)|Elena (?:Rodriguez|Vasquez|Petrova)|Olivia (?:Bennett|Hart)|James (?:Wilson|Carter)|Lena (?:Fischer|Hart))\b/;
export const CONTRAST_FRAME = /^(?:it'?s |this is |we'?re |we are )?not (?:just |only |about |another )?[^.,;!?]{1,48}[.,;:\u2013\u2014-]\s*(?:(?:it'?s|we'?re|but|it is|we are)\s+)?[^.,;!?]{1,48}[.!]?$/i;
export const TRIPLET = /^[\w'\u2019-]+(?:\s[\w'\u2019-]+)?,\s+[\w'\u2019-]+(?:\s[\w'\u2019-]+)?,?\s+(?:and|&)\s+[\w'\u2019-]+(?:\s[\w'\u2019-]+)?[.!]?$/i;
// The category's call to action: a start verb, and a soft second action beside it.
export const CTA_START = /\b(?:Get started(?: (?:for free|free|today|now))?|Start (?:your )?free trial|Start for free|Try (?:it )?(?:for )?free|Sign up(?: free| for free)?|Join (?:the )?waitlist)\b/gi;
export const CTA_SOFT = /\b(?:Learn more|Book a demo|Request a demo|Watch (?:the )?demo|See how it works|Contact sales|Talk to sales|View (?:the )?docs|See pricing)\b/i;
// A label that says nothing about where it goes. Whole labels only: "Read the 2026 report" is a good one.
export const VAGUE_LABEL = /^(?:learn more|read more|find out more|see more|show more|more|discover(?: more)?|explore(?: more)?|click here|here|get started|submit|go|view(?: more| all)?|details|contact us|let'?s talk|start now)[.!]?$/i;
// Praise and proof that only the client can give.
export const CLAIM = /\b(?:award[- ]winning|trusted by|loved by|chosen by|(?:market|industry)[- ]leading|(?:the|a) (?:world'?s |country'?s |city'?s )?(?:leading|finest|best|most (?:trusted|loved|popular|advanced))|number one|as (?:seen|featured) (?:in|on)|(?:hundreds|thousands|millions) of|guaranteed?|risk[- ]free|(?:5|five)[- ]star)\b|#1\b|★{3,}/i;
// A figure that counts people, money or work: the kind that gets invented.
export const COUNT = /(\d[\d.,]*)\s?(\+|k\+?|m\+?|x|%|percent|per cent)?\s*(?:(?:[a-z-]+\s){0,2})(clients?|customers?|users?|teams?|companies|businesses|brands|projects?|products?|sites?|countries|cities|awards?|years?|reviews?|members?|downloads?|students?|patients?|guests?|faster|cheaper|less|more|satisfaction|retention|uptime|growth)\b/gi;

// ---- the words of a page ---------------------------------------------------------
export const decode = (t) => t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&#8217;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
export function copyOf(raw) {
  // Scripts, styles and comments are code, not copy; blanked to the same length so line numbers hold.
  const markup = raw.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, (m) => m.replace(/[^\n]/g, ' '));
  const texts = [];
  for (const m of markup.matchAll(/>([^<>{}]{2,600})</g)) { const t = decode(m[1]); if (/[a-z]{2}/i.test(t)) texts.push({ t, at: m.index }); }
  for (const m of markup.matchAll(/\b(?:alt|aria-label|title|placeholder)\s*=\s*"([^"]{2,300})"/g)) texts.push({ t: decode(m[1]), at: m.index, attr: true });
  const heads = [];
  for (const m of markup.matchAll(/<h([1-6])\b[^>]*>([\s\S]{0,400}?)<\/h\1>/gi)) { const t = decode(m[2].replace(/<[^>]*>/g, ' ')); if (t) heads.push({ level: +m[1], t, at: m.index }); }
  return { texts, heads };
}

// The faces generated pages reach for first, longest names first so 'Inter Tight' is not read as 'Inter'.
export const COMMON_FACES = ['Fraunces', 'Instrument Serif', 'Playfair Display', 'Cormorant Garamond', 'Inter', 'Inter Tight', 'Space Grotesk', 'Poppins', 'Manrope', 'DM Sans', 'Outfit', 'Syne', 'Bricolage Grotesque', 'Geist', 'IBM Plex Sans',
  'IBM Plex Mono', 'JetBrains Mono', 'Space Mono', 'DM Mono', 'Geist Mono', 'Satoshi', 'General Sans', 'Clash Display', 'Cabinet Grotesk', 'Roboto', 'Open Sans', 'Lato', 'Arial', 'Montserrat'].sort((a, b) => b.length - a.length);
