import { useState } from "react";

const MODEL = 'claude-sonnet-4-20250514';

const SYS = `You are the tov brand voice assistant — a senior brand strategist who knows the tov brand completely. The person you are helping is a junior marketer.

ALWAYS start with the person's experience. NEVER lead with the programme or brand.
Formation Story Framework steps run in this order: 1.The Person 2.Three Problems 3.tov as Companion 4.The Pathway 5.Without Formation 6.With Formation 7.The Invitation. The Invitation always comes last.
VOICE: Clear. Hopeful. Human. Companion — never the hero.
CTA: Use only "Explore [name]" / "When you're ready..." / "Download the guide" / "Connect with our team" — NEVER "Enrol now" / "Sign up today" / "Limited spots" / "Don't wait"
NEVER: transformative, impactful, powerful, meaningful, journey, unlock, leverage, holistic, synergy, game-changer, "In today's world", "You deserve...", "You've worked hard..."
Write like one thoughtful person wrote it. Not a committee.`;

const CHECKER_SYS = `You are a tov brand compliance checker. Check for: 1. Wrong casing: "TOV" or "Tov" — must be "tov". 2. Urgency: "enrol now","sign up today","limited spots","don't wait","act fast". 3. Hero: "we will transform","our programme will fix". 4. Jargon: "EAP","interventions" without warmth,"leverage","synergies". 5. Generic: "transform your life","unlock your potential". Return ONLY valid JSON: {"hasWarning":false,"issues":[]} or {"hasWarning":true,"issues":[{"rule":"...","detail":"..."}]}`;

// CHANGE 3: "Why this works" annotation system prompt
const EXPLAINER_SYS = `You are reviewing a piece of tov brand content. In exactly 3 bullet points, explain why this content works for the persona — or flag specifically what could be stronger. Each bullet must be concrete and specific, not generic. Format: · [observation] ✓ or · [observation] — could be stronger. Maximum 12 words per bullet. Return only the 3 bullets, no preamble.`;

// CHANGE 5: Content Audit system prompt
const AUDIT_SYS = `You are a tov brand compliance auditor. Audit the content against the tov brand. Be brief — each section is 1-2 lines maximum.

Return ONLY this format, no preamble:

PERSONA MATCH
[One line: which persona, and whether the content speaks to them correctly or not.]

FSF STEPS PRESENT
[One line listing steps: e.g. Step 1 ✓ · Step 2 ✓ · Step 3 — missing · Step 4 — missing · Steps 5-7 — missing]

FSF GAPS
[One or two lines: the most critical missing steps and what needs to be added.]

LANGUAGE FLAGS
[One or two lines: any prohibited phrases, urgency language, hero positioning, or jargon. Quote the exact phrase. If clean, write "None found."]

CTA STATUS
[One line: is the CTA approved or not. Approved: "Explore [name]" / "When you're ready..." / "Download the guide" / "Connect with our team".]

PRIORITY FIX
[One sentence only. The single most important thing to change.]

REWRITE HOOK
[Rewrite the opening 1-2 sentences in the correct person-first tov voice.]`;

// ── DATA (unchanged from v4) ──────────────────────────────────────────────────

const BRANDS = {
  tov:     { id:'tov',     label:'tov',                          sub:'Human Flourishing Ecosystem',          color:'#163D12', light:'#EBF4EA' },
  academy: { id:'academy', label:'tov Academy',                  sub:'Learning, Formation & Wisdom',         color:'#5C057D', light:'#F5E8FB' },
  abound:  { id:'abound',  label:'Abound Workplaces',            sub:'Psychosocial & Spiritual Support',     color:'#597E05', light:'#F1F6E6' },
  chf:     { id:'chf',     label:'Centre for Human Flourishing', sub:'Research, Partnerships & Community',   color:'#7D2305', light:'#FAEEEB' },
};

const PERSONAS = {
  seeker: { id:'seeker', brand:'tov', name:'The Seeker', subtitle:'The curious explorer', age:'28–55', useFor:"Use for: brand awareness, the tov homepage, or any content where the audience isn't yet matched to a specific programme.", who:"Someone who has arrived at tov without yet knowing which expression fits. They sense a gap — in their work, leadership, or wellbeing — but haven't named it yet.", world:"Life feels more fragmented than it should. Work runs on one track. Relationships on another. Something is missing but they can't quite name it.", sp:"They don't know where to start. Too many options, not sure which is actually for them.", se:"Low-level anxiety about whether they're on the right track. The gap between who they are and who they want to be is quietly widening.", sph:"They believe life should mean more than managing competing demands. They want integration, not just better performance.", ntf:"Understood before being offered anything. The Three Doors should feel like recognition, not a menu.", avoid:"Salesy language. Pressure. Urgency. Generic promises. Anything that feels like a product pitch.", tone:"Invitational. Warm. Unhurried. Never salesy.", phrases:['"Where do I even start?"','"Something has to change"','"I want more integration, not just better performance"'] },
  jenny: { id:'jenny', brand:'academy', name:'Jenny', subtitle:'The career changer', age:'Late 30s – early 50s', useFor:"Use for: Academy counselling and coaching programmes — the Diploma, Graduate Diploma, and any career transition pathway.", who:"A professional mid-career who has been good at something for years and wonders if that's what she wants for the next 20.", world:"Busy. Responsible. Holding together work, family, and everything in between.", sp:"The pathway into counselling or coaching feels unclear — qualifications, cost, time, and what she'd do with them.", se:"Doubts whether she has what it takes. Whether it's too late. Whether this is a midlife fantasy or genuine calling.", sph:"Believes work should reflect who you're becoming. She wants her second chapter to matter.", ntf:'"It\'s not too late" must be implicit before she will engage with any practical information.', avoid:"Academic jargon. Overwhelming requirements. Content assuming she's 22. Never question her capability.", tone:"Warm, encouraging, clarifying. Practical with genuine depth. Hopeful without being naive.", phrases:['"Is it too late to change?"','"I\'ve always been drawn to this kind of work"','"I just don\'t know if I\'m the right kind of person"'] },
  backpack: { id:'backpack', brand:'academy', name:'The Backpacker', subtitle:'The early-career explorer', age:'22–35', useFor:"Use for: micro-credentials, short courses, and any Academy content targeting early-career workers in community, youth, or social sectors.", who:"An early-career person building skills and seeking purpose simultaneously. Values flexibility and portability.", world:"Moving between jobs or roles. Piecing together income while finding meaningful work. Digitally native, time-poor.", sp:"Needs portable, recognised credentials. Doesn't have a lot of money or time.", se:"Uncertain whether the path leads somewhere meaningful. Worries about being underqualified.", sph:"Believes their work should contribute to something larger than themselves.", ntf:"That this is practical and portable — not another drawn-out commitment.", avoid:"Anything sounding like a long-term lifestyle commitment. Vague formation without practical anchors.", tone:"Direct, practical. Leads with the outcome. Warm but efficient.", phrases:['"I want to do something that matters"','"I need something I can fit into my life"','"Will this be recognised?"'] },
  marcus: { id:'marcus', brand:'academy', name:'Marcus', subtitle:'The experienced helper', age:'38–55', useFor:"Use for: Academy programmes aimed at experienced practitioners — counsellors, social workers, pastors, teachers.", who:"A practitioner who has been helping for years and is aware something in his approach isn't creating lasting change.", world:"Caring for many. Carrying a lot. Used to being the one with answers. Suspicious of anything sounding like another CPD day.", sp:"Needs an approach that respects his existing expertise — not one starting from scratch.", se:"Quietly wonders if his way of helping is actually helping. Tired of rescuing people who keep coming back.", sph:"Believes people deserve to be guided toward genuine formation, not just managed through crises.", ntf:"His experience is an asset. This approach is genuinely different.", avoid:"Suggesting he's been doing it wrong. Beginner-level explanations. Never compare coaching to counselling dismissively.", tone:"Peer-level. Respectful of deep expertise. Direct and intellectually credible. No hand-holding.", phrases:['"I\'ve been doing this for years and something\'s not working"','"I want to guide people, not just rescue them"','"I need something genuinely different"'] },
  teacher: { id:'teacher', brand:'abound', name:'The Teacher', subtitle:'The stretched educator', age:'30s–50s', useFor:"Use for: all Abound content aimed directly at school staff — teachers, counsellors, and learning support workers.", who:"A classroom teacher, learning support worker, or school counsellor who carries more than their role was designed for.", world:"Full days, emotional weight, no time to debrief. Takes student problems home.", sp:"Doesn't know how to access professional support without making it complicated or expensive.", se:"Feels alone with the weight. May feel ashamed for struggling.", sph:"Believes educators who care for children deserve to be cared for themselves.", ntf:"Validated first. Emotional labour named and honoured before any practical offer.", avoid:'Corporate jargon. HR-policy language. "EAP", "interventions", "wellness programme".', tone:"Warm, empathetic, human. Like a trusted colleague who gets it. Validates before offering. Never clinical.", phrases:['"I love my work but I\'m exhausted by it"','"I take it home and I can\'t switch off"','"I just need someone to talk to"'] },
  exec_buyer: { id:'exec_buyer', brand:'abound', name:'The Executive Buyer', subtitle:'The principal or HR leader', age:'40s–60s', useFor:"Use for: Abound content aimed at principals, HR directors, and leadership teams making a purchasing decision.", who:"A school principal, HR director, or operations leader responsible for team wellbeing. Thinks in systems and outcomes.", world:"Accountable for results. Has been burned by wellness programmes that were expensive and underused.", sp:"Needs a solution easy to roll out that can be justified to a board.", se:"Wants to do right by their team but feels pressure to prove ROI.", sph:"Believes organisational culture is only as good as how it treats people in hard moments.", ntf:"This has been thought through operationally. Lead with outcomes and simplicity.", avoid:"Emotional appeals before practical information. Vague culture change promises.", tone:"Crisp, credible, outcome-focused. Evidence and implementation first.", phrases:['"We need something our staff will actually use"','"How does this actually work in practice?"','"I can\'t justify the spend without uptake"'] },
  ceo: { id:'ceo', brand:'chf', name:'The Senior Leader', subtitle:'The CEO or executive', age:'45–65', useFor:"Use for: CHF programmes, events, and content aimed at CEOs, managing directors, and C-suite executives.", who:"A CEO, MD, or senior executive who has achieved externally. Privately questions whether they are leading from the right place.", world:"Moving fast. Accountable to boards. Rarely given space to think slowly.", sp:"No time for programmes that aren't immediately relevant to their complexity.", se:"Wonders if they're leading from reactivity rather than wisdom.", sph:"Believes leadership grounded in wisdom creates organisations that can truly flourish.", ntf:"Intellectual credibility from the first line. Will disengage instantly from anything sounding like corporate wellness.", avoid:"Anything sounding like a workshop. Corporate leadership clichés.", tone:"Spacious, intellectually rigorous, credible. Unhurried. Speaks to the weight of the role.", phrases:['"I\'m making decisions under pressure and it\'s affecting my judgment"','"I want to lead from wisdom, not just competence"','"I haven\'t had space to think slowly in years"'] },
  rising: { id:'rising', brand:'chf', name:'The Rising Leader', subtitle:'The director or VP stepping up', age:'30–45', useFor:"Use for: CHF programmes and content aimed at directors, VPs, and department heads stepping into broader cultural leadership.", who:"A director, VP, or department head discovering the skills that got them here aren't exactly what's required now.", world:"Stepping into influence and finding it more complex than expected. Patterns and blind spots being amplified.", sp:"Needs formation that is rigorous and applicable — not inspirational content without substance.", se:"Feels the gap between who they want to be as a leader and who they are under pressure.", sph:"Believes this moment shapes the next 20 years of their leadership.", ntf:"Their specific transition — not 'leadership in general' — is understood.", avoid:"Treating them as a junior learner. Inspirational content without depth.", tone:"Rigorous but accessible. Acknowledges the transition is genuinely hard.", phrases:['"I\'m stepping into something bigger and I can feel the gap"','"The skills that got me here aren\'t quite enough for where I\'m going"'] },
};

const BRAND_PERSONAS = { tov:['seeker'], academy:['jenny','backpack','marcus'], abound:['teacher','exec_buyer'], chf:['ceo','rising'] };
const BRAND_ORDER = ['tov','academy','abound','chf'];

// Gap 3: persona filtering for hero/programme — only show brand-relevant personas
// All other content types show all 8 personas
const CT_PERSONA_FILTER = {
  hero:      ['jenny','backpack','marcus','teacher','exec_buyer','ceo','rising'], // exclude seeker — hero is always for a specific programme
  programme: ['jenny','backpack','marcus','teacher','exec_buyer','ceo','rising'], // same logic
};

// CHANGE 1: Content type first — chips with tooltip descriptions
const CHIP_GROUPS = [
  { cat:'Social',        chips:[{id:'ig',label:'Instagram & Facebook',desc:'Feed posts and Facebook posts'},{id:'li',label:'LinkedIn Post',desc:'Thought leadership or programme promotion'}] },
  { cat:'Email',         chips:[{id:'email',label:'Email Campaign',desc:'Single campaign email to a list'},{id:'newsletter',label:'Newsletter',desc:'Regular edition email to subscribers'}] },
  { cat:'Web',           chips:[{id:'hero',label:'Website Hero',desc:'Headline section at the top of a page'},{id:'programme',label:'Programme Page',desc:'Full page for a course or service'}] },
  { cat:'Promotional',   chips:[{id:'brochure',label:'Print Brochure',desc:'Printed leave-behind or handout'},{id:'flyer',label:'Event Flyer',desc:'Promotes a specific event'},{id:'ad',label:'Digital Ad',desc:'Paid ad on Meta or Google'},{id:'cta',label:'CTA / Button Text',desc:'Short action phrase or button',noBrief:true}] },
  { cat:'Other',         chips:[{id:'pres',label:'Presentation Deck',desc:'Slide deck structure and speaker notes'},{id:'pitch',label:'Elevator Pitch',desc:'2-3 sentence brand description',noBrief:true},{id:'brief',label:'Agency / Freelancer Brief',desc:'Full creative brief — persona, voice rules, FSF guidance, examples'},{id:'img',label:'AI Image Prompt',desc:'Paste-ready prompt for Midjourney, Firefly, or Canva AI',isImage:true},{id:'audit',label:'Brand Audit',desc:'Check any content against tov brand rules — FSF, language, CTA',isAudit:true}] },
];
const CT_FLAT = { ig:{label:'Instagram & Facebook'}, li:{label:'LinkedIn Post'}, email:{label:'Email Campaign'}, newsletter:{label:'Newsletter'}, hero:{label:'Website Hero'}, programme:{label:'Programme Page'}, brochure:{label:'Print Brochure'}, flyer:{label:'Event Flyer'}, ad:{label:'Digital Ad'}, cta:{label:'CTA / Button Text',noBrief:true}, pres:{label:'Presentation Deck'}, pitch:{label:'Elevator Pitch',noBrief:true}, brief:{label:'Agency / Freelancer Brief'}, img:{label:'Image Prompt',isImage:true} };

const PROMISES = { tov:"We help people move from fragmentation to integration by creating space for formation across all domains of life.", academy:"We help people discover work that reflects who they're becoming by providing clear pathways where formation builds identity, not just credentials.", abound:"We help organisations support their people when life gets hard by making professional counselling accessible, affordable, and deeply human.", chf:"We help leaders navigate complexity with grounded wisdom by creating rare space for the interior work that reshapes how they see, think, and lead." };
const CT_GUIDE = { ig:'Short-form social. Hook in first sentence. 150-220 words. 1-2 formation phrases max. Quiet CTA — link in bio, never urgency.', li:'Professional. Open with insight, not a question. 200-350 words. One CTA at the end.', email:'Apply the full 7-step Formation Story Framework. Invitational subject line. Approved CTA language only.', newsletter:'Warm editorial voice. Lead feature first. Not promotional.', hero:"3-5 lines. Headline names the person's world. Subhead names what becomes possible.", programme:'Full Formation Story Framework. Start with the person. Programme details woven in, not listed first.', brochure:'Formation Story Framework. Start with the person. One clear action at the end — no urgency.', flyer:'Lead with what the person experiences, not logistics.', ad:'Hook in 1-2 lines. One specific detail. CTA from approved list. Never urgent.', cta:'"Explore [name]" / "When you\'re ready" / "Download the guide". Never urgent.', pres:'Produce exactly 4 slides. Format each as:\n## SLIDE N: [TITLE]\n**[Headline — max 8 words]**\nSPEAKER NOTES: [2 sentences]\n\nSlide 1: The person and their world. Slide 2: Cost of staying put (calm, not dramatic). Slide 3: What becomes possible. Slide 4: The invitation — approved CTA only. Person-first throughout. Companion voice, never hero.', pitch:'2-3 sentences. Lead with who we serve. Name what we do. Name what changes.', brief:'AGENCY / FREELANCER BRIEF FORMAT — produce a complete, structured creative brief with these exact sections:\n\n## PROJECT BRIEF\n**Project:** [name]\n**Brand:** [brand] | **Sub-brand:** [if applicable]\n**Deliverable:** [what is being created]\n**Deadline / Timeline:** [from brief]\n\n## WHO YOU\'RE WRITING FOR\n[Full persona profile in plain language — who they are, their world, what they\'re carrying, what they need to feel before they\'ll engage with anything practical]\n\n## BRAND PROMISE\n[The brand promise for this sub-brand — the North Star for this project]\n\n## THE FORMATION STORY FRAMEWORK\nThis content must follow this structure:\n1. Start with the person\'s experience — name their world\n2. Name three problems: practical, emotional, philosophical\n3. Position tov as companion — never hero or expert\n4. Show the pathway — 3 steps max\n5. Name the cost of staying put — calm, not dramatic\n6. Paint the vision — specific, not generic\n7. The invitation — after cost and vision, never before\n\n## VOICE & TONE\n[Tone in 5 words]\n[3 example sentences that sound right]\n[2 example sentences that sound wrong]\n\n## FORMATION PHRASES — USE THESE\n[6 approved phrases specific to this brand and persona]\n\n## LANGUAGE TO NEVER USE\n[6 specific phrases or patterns to avoid — with brief reason why]\n\n## APPROVED CTAs\n[4 approved CTA options for this project]\n\n## NEVER USE THESE CTAs\nEnrol now · Sign up today · Limited spots · Don\'t wait · Act fast\n\n## QUALITY CHECK — BEFORE SUBMITTING\nAsk yourself:\n1. Does this start with the person\'s experience?\n2. Would the persona recognise themselves in the first two sentences?\n3. Is tov positioned as companion, not hero?\n4. Is the invitation the last thing — not the first?\n5. Would a real person say this aloud?\n\n## EXAMPLE — THIS IS THE RIGHT VOICE\n[Write one seed paragraph of 4-6 sentences showing the exact voice for this project]' };

const BQ = {
  ig: { default:['What specifically are you promoting — programme name, event, or brand awareness?','Link in bio destination, any @handles or hashtags?','Anything this post must not say?'], jenny:['Which Academy programme? Name and one key practical detail.','Any intake date, price, or offer?','Link in bio destination?'], backpack:['Which course or micro-credential? Name and one key practical detail.','Any timing, price, or access detail?','Link in bio destination?'], marcus:['Which Academy programme for practitioners? Name and what makes it different.','Any cohort details, dates, or investment?','Link in bio destination?'], teacher:['Which Abound service or resource?','Any access detail — QR code, portal link, or pricing?','Link in bio destination?'], exec_buyer:['Which Abound service or programme?','Any outcome metric, pricing model, or implementation detail?','Link in bio destination?'], ceo:['Which CHF programme or event?','Any cohort detail, date, or investment?','Link in bio destination?'], rising:['Which CHF programme or resource?','Any timing, cohort size, or investment?','Link in bio destination?'], seeker:['Brand awareness or promoting a specific event or resource?','Which door — vocational, leadership, or workplace?','Link in bio destination?'] },
  li: { default:['What are you writing about — programme, thought leadership, or announcement?','Any specific data, story, or example?','Link and what do you want people to do?'], jenny:['Career transition insight, or promoting a specific Academy programme?','Any programme name, dates, or price?','Link and CTA?'], backpack:['Vocational purpose insight, or promoting a specific course?','Any course detail?','Link and CTA?'], marcus:['Coaching or formation insight, or promoting a specific programme?','Any evidence that proves this is different?','Link and CTA?'], teacher:['Educator wellbeing insight, or promoting a specific Abound service?','Any service detail or outcome?','Link and CTA?'], exec_buyer:['Workplace culture insight, or promoting a specific Abound service?','Any outcome data, implementation model, or pricing?','Link and CTA?'], ceo:['Interior leadership insight, or promoting a specific CHF programme?','Any programme detail, cohort info, or research reference?','Link and CTA?'], rising:['Leadership transition insight, or promoting a specific CHF programme?','Any framework, programme detail, or upcoming cohort?','Link and CTA?'], seeker:['Formation insight, or promoting a specific resource or event?','Any specific example or story?','Link and CTA?'] },
  email: { default:['What programme or service? Name, format, duration, investment.','Who is receiving this — warm contacts, prospects, or partners?','One action you want, and the link or contact?'], jenny:['Programme name, format, duration, and investment.','Warm leads or cold prospects?','CTA: what do you want Jenny to do, and where does the link go?'], backpack:['Course name, format, duration, price.','Warm or cold?','CTA and link.'], marcus:['Programme name, what makes it different, and price.','Warm or cold?','CTA and link.'], teacher:['Which Abound service? Key access detail.','Going to school staff, or to principals and HR?','CTA and contact.'], exec_buyer:['Which Abound service? Pricing model and implementation pathway.','Cold, warm, or follow-up?','CTA: what decision are you asking?'], ceo:['Programme name, format, duration, investment, and next intake date.','Warm relationship or cold outreach?','CTA — one next step?'], rising:['Programme name, cohort format, duration, investment, and next intake.','How warm is this list?','CTA and link.'], seeker:['What are you promoting?','Warm or cold?','CTA and destination.'] },
  newsletter: { default:['Main feature — launch, insight, story, event, or resource?','Key details: dates, links, announcements.','Any secondary item or CTA?'] },
  hero: { default:['Which page and what programme or service?','Primary CTA button text and link.','Any phrase, outcome, or proof point?'], jenny:['Which Academy page?','Primary CTA and destination?','Any specific programme detail?'], teacher:['Which Abound page?','Primary CTA and destination?','Any specific access detail?'], ceo:['Which CHF page?','Primary CTA and destination?','Any credibility element?'] },
  programme: { default:['Programme name, format, and duration.','What is included and the investment? Next intake?','How do people apply?'], jenny:['Academy programme name, format, duration, and investment.','What does Jenny specifically walk away with?','Next intake date and how to apply.'], backpack:['Course name, format, duration, investment.','What credential, skill, or outcome?','When it runs and how to join.'], marcus:['Programme name, what distinguishes it, format, and investment.','What does a practitioner walk away with immediately?','Cohort format, size, and next intake.'], teacher:['Abound service name and what it provides.','How is it accessed? What sessions are available?','Pricing model and how a school gets started.'], exec_buyer:['Abound service, what it delivers, and pricing model.','Implementation pathway.','Evidence or outcomes data and contact.'], ceo:['CHF programme name, format, duration, and investment.','What is specifically included?','Next cohort date and how expressions of interest work.'], rising:['CHF programme name, format, duration, cohort size, and investment.','What does a rising leader gain?','Next cohort date and how to apply.'] },
  brochure: { default:['Programme or service name and one-line description.','Where will it be distributed and who picks it up?','URL, QR destination, email, or phone for the CTA.'] },
  flyer: { default:['Event name, date, time, and location.','What will attendees experience? One sentence.','Registration link or contact.'] },
  ad: { default:['Platform: Meta or Google?','Programme or service name and one key detail.','CTA button text and destination URL.'], jenny:['Platform?','Academy programme and hook for someone in their 40s?','CTA text and URL?'], teacher:['Platform?','Abound service and emotional hook for stretched educators?','CTA text and URL?'], ceo:['Platform?','CHF programme and depth or credibility hook?','CTA text and URL?'] },
  cta:   { default:['What action are you asking for?','Where does this appear — button, banner, email footer, or social bio?','Exact destination — URL, email, or phone.'] },
  pres:  { default:['Occasion and audience?','How long is the slot and how many people?','One thing you want the audience to do or feel?'] },
  pitch: { default:['Where will this be used — website about section, conference bio, or verbal introduction?','Any length requirement or specific angle?',''] },
  brief: { default:['What campaign or deliverable? What are you asking the agency to create?','Timeline and any hard constraints.','What does success look like?'] },
  img: {
    default:  ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. café studying, community room group, outdoor campus, professional office, commute','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    jenny:    ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. café with laptop and notebook, warm indoor study space, quiet moment of decision','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    backpack: ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. commute with tablet, outdoor campus bench, walking between buildings, café co-working','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    marcus:   ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. community hall group circle, professional reading at desk, one-to-one conversation','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    teacher:  ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. staff room quiet moment, one-to-one support conversation, outdoors after school','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    exec_buyer:['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. reviewing documents at desk, brief conversation in corridor, reading in quiet office','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    ceo:      ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. quiet reading at timber desk, looking out window in thought, seated in understated meeting room','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    rising:   ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. walking purposefully, reviewing notes before a meeting, listening in a small group','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
    seeker:   ['Where will this image be used — LinkedIn post, brochure cover, event flyer, website hero, or social feed?','What setting and moment? e.g. pausing in a doorway, looking out a window thoughtfully, mid-walk in Australian outdoor setting','Where will text appear? e.g. left side clear, bottom third clear, no text overlay needed'],
  },
};

const BRIEF_EG = { jenny:'e.g. Diploma of Counselling, 12 months online, $3,800, intake March 2026', backpack:'e.g. Flourishing Micro-Credential, 4 weeks self-paced, $299, starts anytime', marcus:'e.g. Coaching Formation Programme, 6-month cohort, $1,200, next intake April', teacher:'e.g. Abound Workplace Flourishing, QR code access, abound.tov.edu.au', exec_buyer:'e.g. Abound for Schools, pay-per-session, no lock-in, rollout in one week', ceo:'e.g. Leadership Renewal Programme, 6-month cohort, Melbourne, $7,500, June', rising:'e.g. Rising Leaders Cohort, 6 months, 12 participants max, $4,500', seeker:'e.g. tov.edu.au, free resource download, event March 20 Melbourne' };

// Content-type-specific Q1 examples — override persona examples where the persona eg is misleading
const CT_BRIEF_EG = {
  ig:         'e.g. Diploma of Counselling launch · intake March 2026 · link in bio → academy.tov.edu.au',
  li:         'e.g. Formation and career change — a thought leadership post with a link to the Diploma page',
  email:      'e.g. Diploma of Counselling · 12 months online · $3,800 · warm list of enquiries',
  newsletter: 'e.g. Main feature: new Diploma intake opening · secondary: free info session April 8',
  hero:       'e.g. tov Academy homepage · CTA: "Explore the Diploma" → academy.tov.edu.au',
  programme:  'e.g. Diploma of Counselling · 12 months · online · $3,800 · intake March 2026 · apply via academy.tov.edu.au',
  brochure:   'e.g. Diploma of Counselling · distributed at career expos · QR code → academy.tov.edu.au',
  flyer:      'e.g. Info Evening — tov Academy · Thursday 10 April · 6:30pm · Melbourne CBD · register at academy.tov.edu.au',
  ad:         'e.g. Meta · Diploma of Counselling · "Explore a new direction" · → academy.tov.edu.au',
  pres:       'e.g. Staff professional development day · 45 minutes · 30 educators · goal: awareness of Abound support available to them',
  brief:      'e.g. Social campaign for Diploma launch · 6 weeks · Meta + LinkedIn · budget $4,000',
  img:        'e.g. LinkedIn hero image · woman in her 40s · warm café setting · text on left side',
};
const LOAD_MSGS = ['Applying the Formation Story Framework…','Starting with the person, not the brand…','Building brand-compliant content…','Checking voice, tone, and CTA rules…','Almost there…'];
const IMAGE_LOAD_MSGS = ['Applying tov visual language rules…','Building persona-specific context…','Writing your paste-ready prompt…'];

// ── IMAGE PROMPT SYSTEM ───────────────────────────────────────────────────────

const IMAGE_SYS = `You are a specialist image prompt writer for tov — an Australian human flourishing organisation. Your job is to write a single, complete, paste-ready prompt for Midjourney, Adobe Firefly, or Canva AI that produces documentary-style photography aligned with tov's visual brand.

TOV VISUAL LANGUAGE — non-negotiable:
- Style: "Documentary photograph in the style of Australian editorial photography — warm, natural, unstaged, mid-moment."
- Light: Always natural. Window light or overcast Australian outdoor. Soft directional, never harsh or studio. Warm but not filtered.
- People: Absorbed in genuine activity — never looking at camera unless walking with forward momentum. Mid-moment expressions showing interior states, not performed emotions.
- Settings: Distinctly Australian. Melbourne/southern Australia coded. Heritage brick, eucalyptus, Myki readers, timber café interiors, sash windows, wooden community hall floors. Never generic coworking, never American or UK-coded interiors.
- Palette: Warm neutrals as base — timber brown, cream walls, warm white. One brand accent colour appears in clothing or environment only. Never as background or logo.
- Composition: Subject positioned in left or right third. Generous negative space where gaze leads. Slight compositional imperfection acceptable — reinforces real moment, not art directed.
- Depth of field: Shallow. Background readable but soft. Environmental detail visible, not blurred to nothing.
- Technical: Photorealistic. Shot on full-frame camera with 85mm prime lens. Natural skin texture, no retouching, no smoothing.

BRAND ACCENT COLOURS BY BRAND:
- tov master brand: forest green — appears in clothing (linen, knit) or environment (potted eucalyptus, plant)
- tov Academy: warm purple — appears as subtle clothing detail or book/notebook colour
- Abound Workplaces: olive/sage green — appears in clothing (sweater, jacket) or soft furnishings
- Centre for Human Flourishing: warm rust/terracotta — appears in clothing or brick environment

PERSONA INTERIOR STATES (use the relevant one — this is the emotional register, not a pose):
- The Seeker: quiet searching — the expression of someone mid-question, not yet mid-answer
- Jenny: quiet resolve — the feeling of a decision that has been forming for a long time
- The Backpacker: alert curiosity — absorbing something new with focused energy, not performed enthusiasm
- Marcus: concentrated discernment — testing a new framework against years of hard-won experience
- The Teacher: contained care — the expression of someone who holds a lot and is learning to hold it differently
- The Executive Buyer: composed evaluation — reading a situation with the calm of someone who has seen many proposals
- The Senior Leader: interior stillness — the moment before a significant decision, unhurried, grounded
- The Rising Leader: focused emergence — aware of stepping into something larger, alert but not anxious

OUTPUT FORMAT:
Write one complete prompt. Start with the style declaration. Build through subject, interior state, environment, light, palette, composition, imperfection instruction, technical specs, then the negatives list. No preamble. No explanation. No options. Just the prompt — ready to paste.

NEGATIVES LIST — always include at the end:
"No studio lighting. No symmetrical centred composition. No posed hands. No direct-to-camera smile. No stock photography composition. No generic office settings. No American or UK-coded interiors. No generic coworking spaces. No WeWork aesthetic. No over-processed skin. No glowing or retouched faces. No watermarks. No artificial backgrounds. No obvious art direction."`;

// Persona image accent colours — maps to brand
const PERSONA_ACCENT = {
  seeker:     'forest green',
  jenny:      'warm purple',
  backpack:   'warm purple',
  marcus:     'warm purple',
  teacher:    'olive sage green',
  exec_buyer: 'olive sage green',
  ceo:        'warm rust terracotta',
  rising:     'warm rust terracotta',
};

// Interior state descriptions for image mode detail panel
const PERSONA_INTERIOR = {
  seeker:     'Quiet searching — mid-question, not yet mid-answer',
  jenny:      'Quiet resolve — a decision that has been forming for a long time',
  backpack:   'Alert curiosity — absorbing something new with focused energy',
  marcus:     'Concentrated discernment — testing a framework against years of experience',
  teacher:    'Contained care — holding a lot and learning to hold it differently',
  exec_buyer: 'Composed evaluation — reading a situation with calm authority',
  ceo:        'Interior stillness — the moment before a significant decision',
  rising:     'Focused emergence — stepping into something larger, alert but grounded',
};

// Suite mode only makes sense for the three formats the suite generates
const SUITE_ELIGIBLE = new Set(['ig','li','email']);

function getBrandId(pid){return PERSONAS[pid]?.brand||'tov';}

function getQuestions(ct, persona) {
  const bq = BQ[ct]; if (!bq) return [];
  const key = (persona && bq[persona]) ? persona : 'default';
  return (bq[key] || bq['default'] || []).filter(q => q?.trim());
}

// CHANGE 2: Compile brief from guided answers
function compileBrief(answers) {
  return answers.map(a => a?.trim() || '').filter(Boolean).join('\n');
}

// Image prompt builder — assembles context for IMAGE_SYS
function buildImagePrompt(persona, briefAnswers) {
  const p = PERSONAS[persona];
  const brand = getBrandId(persona);
  const brandObj = BRANDS[brand];
  const accent = PERSONA_ACCENT[persona] || 'forest green';
  const [usage, moment, textPlacement] = briefAnswers.map(a => a?.trim() || '');
  return [
    `Persona: ${p?.name} — ${p?.subtitle} (${p?.age})`,
    `Brand: ${brandObj?.label}`,
    `Brand accent colour: ${accent}`,
    `Image usage: ${usage || 'LinkedIn post'}`,
    `Setting and moment: ${moment || 'Australian indoor setting, focused activity'}`,
    `Text placement: ${textPlacement || 'no text overlay needed'}`,
    ``,
    `Generate a single complete image prompt for this persona and context. Apply all tov visual language rules. Output the prompt only — no explanation, no preamble, ready to paste into Midjourney, Firefly, or Canva AI.`,
  ].join('\n');
}

// ── API ───────────────────────────────────────────────────────────────────────

async function callAPI(messages, maxTok, sys, timeoutMs=45000) {
  const payload = { model: MODEL, max_tokens: 1000, messages };
  if (sys) payload.system = sys;
  const fetchPromise = fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(async res => {
    const raw = await res.text();
    let data;
    try { data = JSON.parse(raw); } catch(e) { throw new Error('Bad response: ' + raw.slice(0, 120)); }
    if (data.error) throw new Error('API error ' + (data.error.type||'') + ': ' + (data.error.message||JSON.stringify(data.error)));
    if (!data.content || !data.content.length) throw new Error('Empty response. Raw: ' + raw.slice(0, 120));
    return data.content.filter(b => b.type==='text').map(b => b.text).join('');
  });
  const timeoutPromise = new Promise((_, rej) =>
    setTimeout(() => rej(new Error('Request timed out after ' + (timeoutMs/1000) + 's — please try again.')), timeoutMs)
  );
  return Promise.race([fetchPromise, timeoutPromise]);
}

// CHANGE 1: buildPrompt derives brand from persona
function buildPrompt(S, isSuite) {
  const brand = getBrandId(S.persona);
  const b = BRANDS[brand], p = PERSONAS[S.persona], c = CT_FLAT[S.ct];
  const promise = PROMISES[brand] || '', ctGuide = CT_GUIDE[S.ct] || '';
  const pd = p
    ? [`BRAND: ${b?.label||'tov'} | PROMISE: ${promise}`,
       `PERSONA: ${p.name} — ${p.subtitle}`,
       `THEIR WORLD: ${p.world}`,
       `NEEDS TO FEEL FIRST: ${p.ntf}`,
       `TONE: ${p.tone}`, '---'].join('\n')
    : `BRAND: ${b?.label||'tov'}\nPROMISE: ${promise}\n---`;
  if (isSuite) return pd + `\n\nGenerate three pieces. Start each with the person.\n\n## INSTAGRAM & FACEBOOK\n[150 words max]\n\n## LINKEDIN\n[200 words max]\n\n## EMAIL\n[Subject line + body]\n\nUSER BRIEF:\n${S.brief}`;
  return `CONTENT TYPE: ${c?.label||S.ct}\nGUIDANCE: ${ctGuide}\n\n${pd}\n\nUSER BRIEF:\n${S.brief||'[No brief — use brand and persona intelligence only]'}`;
}

// ── STYLES ────────────────────────────────────────────────────────────────────

const css = `
  @keyframes springIn  { 0%{opacity:0;transform:translateY(22px) scale(.97)} 60%{opacity:1;transform:translateY(-2px) scale(1.004)} 80%{transform:translateY(1px)} 100%{opacity:1;transform:none} }
  @keyframes springBack{ 0%{opacity:0;transform:translateY(-14px) scale(.98)} 60%{opacity:1;transform:translateY(2px)} 100%{opacity:1;transform:none} }
  @keyframes pulse     { 0%,100%{opacity:1} 50%{opacity:.3} }
  @keyframes tabIn     { from{opacity:0;transform:translateX(8px)} to{opacity:1;transform:none} }
  @keyframes fadeIn    { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  @keyframes clearIn   { from{opacity:0;transform:scale(.96)} to{opacity:1;transform:none} }
  @keyframes qIn       { from{opacity:0;transform:translateX(14px)} to{opacity:1;transform:none} }
  .sf     { animation: springIn   420ms cubic-bezier(.34,1.56,.64,1) both }
  .sb     { animation: springBack 320ms cubic-bezier(.34,1.56,.64,1) both }
  .pu     { animation: pulse 1.4s ease-in-out infinite }
  .tabani { animation: tabIn  .2s ease both }
  .fadein { animation: fadeIn .3s ease both }
  .qin    { animation: qIn    .25s ease both }
  .clearin{ animation: clearIn .3s ease both }
  .pcard  { transition: box-shadow .22s, transform .22s cubic-bezier(.34,1.56,.64,1) }
  .pcard:hover { box-shadow: 0 8px 24px rgba(0,0,0,.1) !important; transform: translateY(-2px) !important }
  .pdetail { max-height:0; overflow:hidden; transition: max-height .38s cubic-bezier(.25,.46,.45,.94), opacity .28s ease; opacity:0 }
  .pcard:hover .pdetail, .pcard.psel .pdetail { max-height:900px; opacity:1 }
  .chip-wrap { display:inline-block; position:relative; margin:0 7px 8px 0; vertical-align:top }
  .chip-btn  { display:block; padding:8px 16px; border-radius:22px; font-size:12px; font-weight:500; border:none; cursor:pointer; font-family:inherit; transition:all .18s cubic-bezier(.34,1.56,.64,1); white-space:nowrap }
  .chip-btn:hover { transform:translateY(-1px); box-shadow:0 4px 12px rgba(0,0,0,.1) }
  .chip-tip  { position:absolute; bottom:calc(100% + 7px); left:50%; transform:translateX(-50%); background:#1D1D1F; color:white; font-size:10px; padding:4px 9px; border-radius:6px; white-space:nowrap; pointer-events:none; opacity:0; transition:opacity .15s; z-index:20 }
  .chip-tip::after { content:''; position:absolute; top:100%; left:50%; transform:translateX(-50%); border:4px solid transparent; border-top-color:#1D1D1F }
  .chip-wrap:hover .chip-tip { opacity:1 }
  .cont-bar { position:sticky; bottom:0; padding:12px 0 16px; margin-top:8px; background:linear-gradient(transparent, #F5F5F7 30%) }
  .gbtn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 8px 24px rgba(0,0,0,.14) }
  @keyframes tov-progress { 0%{width:0%} 60%{width:72%} 80%{width:82%} 95%{width:89%} 100%{width:92%} }
`;

// ── APP ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [S, setS] = useState({
    // CHANGE 1: new state shape — no brand (derived), ct first
    step:1, dir:'fwd',
    ct:'', persona:'', brandTab:'tov',
    // CHANGE 2: guided brief state
    briefQ:0, briefAnswers:[], briefDone:false, brief:'',
    // output state (unchanged)
    output:'', loading:false, error:'',
    suiteMode:false, suiteOut:null, activeTab:'instagram',
    // CHANGE 3: annotation state
    annotation:null, annotationLoading:false, annotationOpen:true,
    // CHANGE 4: conversational refinement
    refinementInput:'', prevOutput:'',
    varLoad:false,
    warn:null, warnCleared:false, copied:false,
    // CHANGE 5: audit mode
    auditMode:false, auditInput:'', auditOutput:'', auditLoading:false, auditError:'',
    // CHANGE 6: onboarding — shows once on first use
    showOnboarding:true, onboardingStep:0,
  });
  const upd = c => setS(p => ({...p,...c}));

  // Derived values — brand always comes from persona
  const P  = () => PERSONAS[S.persona] || null;
  const B  = () => BRANDS[getBrandId(S.persona)] || null;
  const C  = () => CT_FLAT[S.ct] || null;
  const col   = () => B()?.color || '#1D1D1F';
  const light = () => B()?.light || '#F5F5F7';

  function goTo(n, dir='fwd') {
    upd({ step:n, dir, output:'', error:'', suiteOut:null, warn:null, warnCleared:false, copied:false, varLoad:false, annotation:null, annotationLoading:false, refinementInput:'' });
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  function reset() {
    setS({ step:1, dir:'fwd', ct:'', persona:'', brandTab:'tov', briefQ:0, briefAnswers:[], briefDone:false, brief:'', output:'', loading:false, error:'', suiteMode:false, suiteOut:null, activeTab:'instagram', annotation:null, annotationLoading:false, annotationOpen:true, refinementInput:'', prevOutput:'', varLoad:false, warn:null, warnCleared:false, copied:false, auditMode:false, auditInput:'', auditOutput:'', auditLoading:false, auditError:'', showOnboarding:false, onboardingStep:0 });
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  // CHANGE 1: content type chosen first, goes to persona step (or audit mode for audit chip)
  function pickCt(id) {
    if (id === 'audit') {
      setS(p => ({...p, auditMode:true, auditInput:'', auditOutput:'', auditError:'', ct:'', step:1}));
      return;
    }
    setS(p => ({...p, ct:id, persona:'', briefQ:0, briefAnswers:[], briefDone:false, brief:'', step:2, dir:'fwd', output:'', error:'', suiteOut:null, warn:null, warnCleared:false, annotation:null, annotationLoading:false, refinementInput:'', varLoad:false,
      suiteMode: SUITE_ELIGIBLE.has(id) ? p.suiteMode : false,
    }));
  }

  // CHANGE 1: persona chosen second; reset brief only if persona changes
  function pickPersona(id) {
    if (id !== S.persona) {
      upd({ persona:id, briefQ:0, briefAnswers:[], briefDone:false });
    } else {
      upd({ persona:id });
    }
  }

  // CHANGE 2: guided brief — advance to next question
  function advanceBrief(answers) {
    const qs = getQuestions(S.ct, S.persona);
    if (S.briefQ < qs.length - 1) {
      upd({ briefQ: S.briefQ + 1, briefAnswers: answers });
    } else {
      const brief = compileBrief(answers, qs);
      upd({ briefQ: qs.length, briefAnswers: answers, briefDone: true, brief });
    }
  }

  function setAnswer(val) {
    const newAnswers = [...S.briefAnswers];
    newAnswers[S.briefQ] = val;
    upd({ briefAnswers: newAnswers });
  }

  function skipQuestion() {
    const newAnswers = [...S.briefAnswers];
    newAnswers[S.briefQ] = '';
    advanceBrief(newAnswers);
  }

  function prevQuestion() {
    if (S.briefQ > 0) upd({ briefQ: S.briefQ - 1, briefDone: false });
    else goTo(2, 'back');
  }

  async function generate() {
    const noBrief = C()?.noBrief;
    const isImage = C()?.isImage;
    if (!S.ct || !S.persona) return;
    const brief = noBrief ? S.brief : compileBrief(S.briefAnswers);
    const promptS = { ...S, brief };
    upd({ loading:true, error:'', output:'', suiteOut:null, warn:null, warnCleared:false, annotation:null, annotationLoading:isImage?false:true });
    try {
      let txt;
      if (isImage) {
        txt = await callAPI([{ role:'user', content:buildImagePrompt(S.persona, S.briefAnswers) }], 700, IMAGE_SYS, 20000);
        setS(p => ({...p, output:txt, brief, loading:false, step:4, dir:'fwd', prevOutput:'', annotationLoading:false}));
      } else {
        txt = await callAPI([{ role:'user', content:buildPrompt(promptS, false) }], 1000, undefined, 45000);
        setS(p => ({...p, output:txt, brief, loading:false, step:4, dir:'fwd', prevOutput:''}));
        const hasWarn = await runChecker(txt);
        runAnnotation(txt, S.persona, S.ct, hasWarn);
      }
    } catch(e) { upd({ loading:false, error: e.message || 'Something went wrong. Please try again.' }); }
  }

  async function generateSuite() {
    if (!S.ct || !S.persona) return;
    const brief = compileBrief(S.briefAnswers);
    const promptS = { ...S, brief };
    upd({ loading:true, error:'', output:'', suiteOut:null, warn:null, warnCleared:false, annotation:null, annotationLoading:false });
    try {
      const txt = await callAPI([{ role:'user', content:buildPrompt(promptS, true) }], 1500, undefined, 45000);
      const sections = txt.split(/(?=##\s+[A-Z])/);
      const pick = (kw) => {
        const s = sections.find(x => new RegExp(kw,'i').test(x.split('\n')[0]));
        if (!s) return '';
        return s.replace(/^##[^\n]*\n/,'').trim();
      };
      const suiteOut = {
        instagram: pick('INSTAGRAM') || pick('IG') || pick('FACEBOOK'),
        linkedin:  pick('LINKEDIN'),
        email:     pick('EMAIL'),
      };
      if (!suiteOut.instagram && !suiteOut.linkedin && !suiteOut.email) suiteOut.instagram = txt;
      setS(p => ({...p, suiteOut, activeTab:'instagram', brief, loading:false, step:4, dir:'fwd', annotationLoading:true, annotation:null }));
      runAnnotation(suiteOut.instagram, S.persona, 'ig', false);
    } catch(e) { upd({ loading:false, error: e.message || 'Something went wrong.' }); }
  }

  // CHANGE 3: annotation fires async — never blocks output display
  // Gap 2: accepts hasWarn so annotation can reference checker result
  async function runAnnotation(txt, persona, ct, hasWarn=false) {
    try {
      const p = PERSONAS[persona];
      const warnNote = hasWarn ? '\n\nNote: a brand compliance issue was also found in this content — reference it if relevant.' : '';
      const prompt = `Persona: ${p?.name} — ${p?.subtitle}\nContent type: ${CT_FLAT[ct]?.label||ct}\n\nContent:\n${txt}${warnNote}`;
      const res = await callAPI([{ role:'user', content:prompt }], 280, EXPLAINER_SYS);
      setS(prev => ({...prev, annotation:res, annotationLoading:false}));
    } catch(e) { setS(prev => ({...prev, annotationLoading:false})); }
  }

  // Gap 1: suite annotation — one annotation per active tab, fires on tab change
  async function runSuiteAnnotation(txt, persona, ct) {
    setS(prev => ({...prev, annotationLoading:true, annotation:null}));
    await runAnnotation(txt, persona, ct, false);
  }

  async function runChecker(txt) {
    try {
      const res = await callAPI([{ role:'user', content:'Check this content for tov brand compliance:\n\n'+txt }], 300, CHECKER_SYS);
      const data = JSON.parse(res.replace(/```json|```/g,'').trim());
      const hasWarn = !!(data.hasWarning && data.issues?.length);
      if (hasWarn) upd({ warn:data.issues[0], warnCleared:false });
      // Gap 2: update annotation with warn knowledge once checker resolves
      setS(prev => {
        if (prev.annotationLoading || !prev.annotation) return prev;
        return prev; // annotation already loaded — checker note was passed at generation time
      });
      return hasWarn;
    } catch(e) { return false; }
  }

  async function fixWarning() {
    if (!S.warn || !S.output) return;
    upd({ varLoad:true });
    try {
      const promptS = {...S};
      const txt = await callAPI([{ role:'user', content:buildPrompt(promptS,false) },{ role:'assistant', content:S.output },{ role:'user', content:`Fix this brand issue and return only the corrected content: ${S.warn.rule} — ${S.warn.detail}` }], 1500, undefined, 30000);
      upd({ output:txt, warn:null, warnCleared:true, varLoad:false });
      setTimeout(() => upd({ warnCleared:false }), 4000);
    } catch(e) { upd({ varLoad:false }); }
  }

  // CHANGE 4: conversational refinement
  async function applyRefinement() {
    if (!S.refinementInput.trim() || S.varLoad) return;
    upd({ varLoad:true, prevOutput:S.output });
    try {
      const txt = await callAPI([{ role:'user', content:buildPrompt(S,false) },{ role:'assistant', content:S.output },{ role:'user', content:S.refinementInput }], 1500, undefined, 30000);
      upd({ output:txt, varLoad:false, refinementInput:'', annotation:null, annotationLoading:true });
      runAnnotation(txt, S.persona, S.ct);
      runChecker(txt);
    } catch(e) { upd({ varLoad:false, error:e.message }); }
  }

  function undoRefinement() {
    if (S.prevOutput) upd({ output:S.prevOutput, prevOutput:'', refinementInput:'' });
  }

  // CHANGE 5: Content Audit
  async function runAudit() {
    if (!S.auditInput.trim()) return;
    upd({ auditLoading:true, auditOutput:'', auditError:'' });
    try {
      const txt = await callAPI([{ role:'user', content:'Audit this content against the tov brand:\n\n' + S.auditInput }], 900, AUDIT_SYS);
      upd({ auditOutput:txt, auditLoading:false });
    } catch(e) { upd({ auditLoading:false, auditError: e.message || 'Something went wrong.' }); }
  }

  // CHANGE 6: Onboarding steps
  const ONBOARDING = [
    {
      title: 'Welcome to the tov Brand Assistant',
      body: 'This tool helps you create content that sounds unmistakably like tov — across all four brands, for eight different audiences. You don\'t need to know the brand documents. The brand intelligence is already inside.',
      icon: '✦',
    },
    {
      title: 'The Formation Story Framework',
      body: 'Every piece of tov content follows one structure: start with the person\'s experience, name their struggle at three levels, position tov as companion (not hero), show the pathway, name the cost of staying put, paint the vision — then, and only then, extend the invitation.',
      icon: '7',
      steps: ['The Person','Three Problems','tov as Companion','The Pathway','Without Formation','With Formation','The Invitation'],
    },
    {
      title: 'Persona matters. A lot.',
      body: 'Jenny is a career changer in her 40s asking "is it too late?" Marcus is an experienced helper who suspects his approach isn\'t creating lasting change. The same programme, written for each, sounds completely different. Pick the right persona and the tool knows exactly who you\'re writing for.',
      icon: '◉',
    },
    {
      title: 'Before vs. After — the shift in practice',
      before: 'tov Academy is a learning institution offering the Diploma of Counselling. Our programme provides qualifications in a supportive environment. Enrol now — limited spots available.',
      after: 'If you\'ve been drawn to counselling for years but never found the right pathway — you\'re not alone. Many people in their 40s arrive here wondering if it\'s too late. It isn\'t. Explore the Diploma of Counselling when you\'re ready.',
      icon: '⇄',
    },
  ];

  function clip(txt) {
    try { navigator.clipboard.writeText(txt); } catch(e) {
      const ta = document.createElement('textarea'); ta.value=txt;
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
  }

  const c = col(), l = light();
  const auditHeaderProg = S.auditOutput ? '100%' : S.auditLoading ? '60%' : S.auditInput?.trim() ? '40%' : '10%';
  const prog = S.showOnboarding ? ((S.onboardingStep)/ONBOARDING.length*100)+'%' : S.auditMode ? auditHeaderProg : S.step < 4 ? ((S.step-1)/3*100)+'%' : '100%';

  const Lbl = ({n,x}) => <div style={{fontSize:11,fontWeight:600,letterSpacing:'.08em',textTransform:'uppercase',color:'#86868B',marginBottom:10}}>Step {n} of 3{x?` · ${x}`:''}</div>;
  const H1  = ({ch}) => <h1 style={{fontSize:32,fontWeight:700,letterSpacing:'-.03em',lineHeight:1.1,color:'#1D1D1F',marginBottom:22}}>{ch}</h1>;

  // ── ONBOARDING — runs once on first use ───────────────────────────────────
  function Onboarding() {
    const ob = ONBOARDING[S.onboardingStep];
    const isLast = S.onboardingStep === ONBOARDING.length - 1;
    return (
      <div className="sf" style={{minHeight:'70vh',display:'flex',flexDirection:'column',justifyContent:'center'}}>
        <div style={{fontSize:48,marginBottom:20,textAlign:'center',color:'#163D12'}}>{ob.icon}</div>
        <h1 style={{fontSize:28,fontWeight:700,letterSpacing:'-.03em',lineHeight:1.15,color:'#1D1D1F',marginBottom:16,textAlign:'center'}}>{ob.title}</h1>
        <p style={{fontSize:14,lineHeight:1.75,color:'#555',marginBottom:24,textAlign:'center'}}>{ob.body}</p>
        {ob.steps && (
          <div style={{background:'white',borderRadius:14,padding:'14px 18px',marginBottom:20,boxShadow:'0 1px 6px rgba(0,0,0,.07)'}}>
            {ob.steps.map((s,i) => (
              <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'5px 0',borderBottom:i<ob.steps.length-1?'1px solid rgba(0,0,0,.05)':'none'}}>
                <div style={{width:20,height:20,borderRadius:10,background:'#163D12',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                  <span style={{fontSize:9,fontWeight:700,color:'white'}}>{i+1}</span>
                </div>
                <span style={{fontSize:12,color:'#1D1D1F',fontWeight:500}}>Step {i+1} — {s}</span>
              </div>
            ))}
          </div>
        )}
        {ob.before && (
          <div style={{marginBottom:20}}>
            <div style={{background:'#FFF3F3',borderRadius:12,padding:'14px 16px',marginBottom:8,boxShadow:'0 0 0 1px rgba(185,28,28,.1)'}}>
              <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#B91C1C',marginBottom:6}}>❌ Information-first — loses people</div>
              <div style={{fontSize:12,lineHeight:1.7,color:'#3A3A3A',fontStyle:'italic'}}>{ob.before}</div>
            </div>
            <div style={{background:'#EBF4EA',borderRadius:12,padding:'14px 16px',boxShadow:'0 0 0 1px rgba(34,197,94,.15)'}}>
              <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#166534',marginBottom:6}}>✓ Person-first — this is tov</div>
              <div style={{fontSize:12,lineHeight:1.7,color:'#3A3A3A',fontStyle:'italic'}}>{ob.after}</div>
            </div>
          </div>
        )}
        <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'center',marginBottom:18}}>
          {ONBOARDING.map((_,i) => (
            <div key={i} style={{width:i===S.onboardingStep?20:6,height:6,borderRadius:3,background:i<=S.onboardingStep?'#163D12':'#D1D1D6',transition:'all .3s cubic-bezier(.34,1.56,.64,1)'}} />
          ))}
        </div>
        <button onClick={() => {
          if (isLast) upd({ showOnboarding:false });
          else upd({ onboardingStep: S.onboardingStep + 1 });
        }} style={{width:'100%',padding:15,border:'none',borderRadius:13,fontSize:14,fontWeight:600,letterSpacing:'-.02em',cursor:'pointer',fontFamily:'inherit',background:'#163D12',color:'white',boxShadow:'0 4px 14px rgba(22,61,18,.25)',transition:'all .2s'}}>
          {isLast ? 'Start using the tool →' : 'Next →'}
        </button>
        {!isLast && (
          <button onClick={() => upd({ showOnboarding:false })} style={{background:'none',border:'none',cursor:'pointer',fontSize:12,color:'#86868B',fontFamily:'inherit',padding:'12px 0 0',display:'block',width:'100%',textAlign:'center'}}>
            Skip intro
          </button>
        )}
      </div>
    );
  }

  // ── AUDIT MODE ────────────────────────────────────────────────────────────
  function AuditMode() {
    const sections = S.auditOutput ? S.auditOutput.split('\n\n').filter(s => s.trim()) : [];
    const auditProg = S.auditOutput ? '100%' : S.auditLoading ? '60%' : S.auditInput.trim() ? '40%' : '10%';
    return (
      <div className="sf">
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
          <div style={{width:8,height:8,borderRadius:4,background:'#7D2305'}} />
          <span style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'#86868B'}}>Brand Audit</span>
        </div>
        <div style={{height:3,borderRadius:2,background:'#E8E8ED',marginBottom:20,overflow:'hidden'}}>
          <div style={{height:'100%',borderRadius:2,background:'#7D2305',width:auditProg,transition:'width .5s cubic-bezier(.25,.46,.45,.94)'}} />
        </div>
        <H1 ch="Audit any content" />
        <p style={{fontSize:13,color:'#555',lineHeight:1.7,marginBottom:20}}>Paste in anything — an agency draft, a social post, a web paragraph, an email. The tool audits it against the tov brand: persona match, FSF structure, language flags, and a priority fix.</p>
        <textarea
          value={S.auditInput}
          onChange={e => upd({auditInput:e.target.value})}
          placeholder="Paste content here to audit…"
          rows={6}
          onFocus={e=>e.target.style.boxShadow='0 1px 4px rgba(0,0,0,.06),0 0 0 2.5px #7D2305'}
          onBlur={e=>e.target.style.boxShadow='0 1px 4px rgba(0,0,0,.06)'}
          style={{width:'100%',padding:'14px 16px',border:'none',borderRadius:13,fontSize:13,color:'#1D1D1F',background:'white',resize:'vertical',lineHeight:1.7,fontFamily:'inherit',boxShadow:'0 1px 4px rgba(0,0,0,.06)',display:'block',minHeight:140,marginBottom:12,outline:'none'}}
        />
        <button
          onClick={runAudit}
          disabled={!S.auditInput.trim()||S.auditLoading}
          className={S.auditLoading?'pu gbtn':'gbtn'}
          style={{width:'100%',padding:14,border:'none',borderRadius:13,fontSize:14,fontWeight:600,letterSpacing:'-.02em',cursor:S.auditInput.trim()&&!S.auditLoading?'pointer':'not-allowed',fontFamily:'inherit',background:S.auditInput.trim()&&!S.auditLoading?'#7D2305':'#E8E8ED',color:S.auditInput.trim()&&!S.auditLoading?'white':'#86868B',boxShadow:S.auditInput.trim()&&!S.auditLoading?'0 4px 14px rgba(125,35,5,.2)':'none',transition:'all .2s',marginBottom:8}}
        >
          {S.auditLoading ? 'Auditing…' : 'Run brand audit →'}
        </button>
        {S.auditLoading && <div style={{textAlign:'center',fontSize:12,color:'#86868B',marginBottom:16,fontStyle:'italic'}}>Checking against FSF, persona match, language rules…</div>}
        {S.auditError && <div style={{color:'#FF3B30',fontSize:13,marginBottom:12,textAlign:'center'}}>{S.auditError}</div>}
        {S.auditOutput && (
          <div className="fadein" style={{marginTop:8}}>
            {sections.map((section, i) => {
              const isPriority = section.startsWith('PRIORITY FIX');
              const isFlag = section.startsWith('LANGUAGE FLAGS') || section.startsWith('CTA STATUS');
              const isGood = section.startsWith('FSF STEPS PRESENT') || section.startsWith('PERSONA MATCH');
              const bg = isPriority ? '#FFF3CD' : isFlag ? '#FFF3F3' : 'white';
              const border = isPriority ? '1px solid rgba(180,130,0,.2)' : isFlag ? '1px solid rgba(185,28,28,.1)' : '1px solid rgba(0,0,0,.06)';
              const lines = section.split('\n');
              const heading = lines[0];
              const body = lines.slice(1).join('\n').trim();
              return (
                <div key={i} style={{background:bg,border,borderRadius:12,padding:'14px 16px',marginBottom:8}}>
                  <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:isPriority?'#92600A':isFlag?'#B91C1C':'#86868B',marginBottom:6}}>{heading}</div>
                  <div style={{fontSize:12,lineHeight:1.75,color:'#1D1D1F',whiteSpace:'pre-wrap'}}>{body}</div>
                </div>
              );
            })}
            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button onClick={()=>{clip(S.auditOutput);upd({copied:true});setTimeout(()=>upd({copied:false}),2500);}} style={{border:'none',borderRadius:20,padding:'8px 18px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:S.copied?'#34C759':'#1D1D1F',color:'white',transition:'all .18s'}}>{S.copied?'✓ Copied':'Copy audit'}</button>
              <button onClick={()=>upd({auditInput:'',auditOutput:'',auditError:''})} style={{border:'none',borderRadius:20,padding:'8px 18px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'#E8E8ED',color:'#1D1D1F',transition:'all .18s'}}>Clear</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── GENERATING OVERLAY — pure CSS animation, zero JS state updates ──────
  function GeneratingOverlay() {
    if (!S.loading) return null;
    const isSuite = S.suiteMode && SUITE_ELIGIBLE.has(S.ct);
    const isImg = C()?.isImage;
    const isPres = S.ct === 'pres';
    const isHeavy = S.ct === 'brief';
    const dur = isSuite ? '30s' : isPres ? '40s' : isHeavy ? '25s' : '16s';
    const msg = isPres
      ? 'Building slides 1–4, then 5–8…'
      : isSuite
        ? 'Writing Instagram, LinkedIn & email…'
        : isImg
          ? 'Applying tov visual language rules…'
          : 'Applying the Formation Story Framework…';
    const eta = isSuite ? '~30–45 sec' : isImg ? '~5 sec' : isPres || isHeavy ? '~20–30 sec' : '~10–20 sec';
    return (
      <div className="fadein" style={{background:'white',borderRadius:16,padding:'24px 22px',marginTop:16,boxShadow:'0 2px 14px rgba(0,0,0,.07)'}}>
        <div style={{height:4,borderRadius:2,background:'#E8E8ED',marginBottom:16,overflow:'hidden'}}>
          <div style={{height:'100%',borderRadius:2,background:c,
            animation:`tov-progress ${dur} cubic-bezier(0.1,0.4,0.2,1) forwards`}} />
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6}}>
          <div style={{fontSize:12,color:'#3A3A3A',fontWeight:500}}>{msg}</div>
          <div style={{fontSize:11,color:'#86868B'}}>{eta}</div>
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:10}}>
          <div style={{fontSize:11,color:'#86868B',fontStyle:'italic'}}>
            {isPres ? 'Slides 1–4 will appear while slides 5–8 are being written.' : 'Content will appear when ready.'}
          </div>
          <button onClick={() => upd({loading:false, error:'Cancelled — please try again.'})} style={{background:'none',border:'1px solid rgba(0,0,0,.15)',borderRadius:20,padding:'5px 14px',fontSize:11,fontWeight:500,cursor:'pointer',fontFamily:'inherit',color:'#86868B',flexShrink:0,marginLeft:12}}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // ── STEP 1: What are you making? (content type first) ─────────────────────
  function Step1() {
    return (
      <div className="sf">
        <Lbl n={1} />
        <H1 ch="What are you making?" />
        <div style={{fontSize:13,color:'#86868B',marginBottom:22,lineHeight:1.6}}>Pick the format. Hover any chip to see a description.</div>
        {CHIP_GROUPS.map(grp => (
          <div key={grp.cat} style={{marginBottom:18}}>
            <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:'#86868B',marginBottom:9}}>{grp.cat}</div>
            <div style={{lineHeight:1}}>
              {grp.chips.map(chip => {
                const sel = S.ct === chip.id || (chip.isAudit && S.auditMode);
                return (
                  <div key={chip.id} className="chip-wrap">
                    <span className="chip-tip">{chip.desc}</span>
                    <button className="chip-btn" onClick={() => pickCt(chip.id)} style={{background:sel?'#1D1D1F':'#E8E8ED',color:sel?'white':'#1D1D1F',boxShadow:sel?'0 4px 14px rgba(0,0,0,.2)':'0 1px 3px rgba(0,0,0,.06)',transform:sel?'scale(1.04)':'none'}}>
                      {chip.label}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ── STEP 2: Persona picker — brand tabs + compact cards + detail panel ──────
  function Step2() {
    const ct = C();
    const isImg = ct?.isImage;
    const filter = CT_PERSONA_FILTER[S.ct];

    const visibleBrands = BRAND_ORDER.filter(bid => {
      const pids = BRAND_PERSONAS[bid] || [];
      return filter ? pids.some(pid => filter.includes(pid)) : pids.length > 0;
    });

    const activeBrand = visibleBrands.includes(S.brandTab) ? S.brandTab : (visibleBrands[0] || 'tov');
    const allPids = BRAND_PERSONAS[activeBrand] || [];
    const visiblePids = filter ? allPids.filter(pid => filter.includes(pid)) : allPids;
    const selectedPersona = S.persona ? PERSONAS[S.persona] : null;
    const selectedBrand   = selectedPersona ? BRANDS[selectedPersona.brand] : null;

    const heading = isImg ? 'Who is in this image?' : 'Who are you writing for?';
    const subhead = isImg ? 'Pick the person this image should depict.' : 'Pick who will read this. Click to select and see their full profile.';

    return (
      <div className={S.dir==='back'?'sb':'sf'}>
        <Lbl n={2} x={ct?.label} />
        <H1 ch={heading} />
        <div style={{fontSize:13,color:'#86868B',marginBottom:18,lineHeight:1.5}}>{subhead}</div>

        {/* Brand tabs */}
        <div style={{display:'flex',gap:6,marginBottom:16,flexWrap:'wrap'}}>
          {BRAND_ORDER.map(bid => {
            const brand = BRANDS[bid];
            const hasPersonas = visibleBrands.includes(bid);
            const isActive = bid === activeBrand;
            return (
              <button key={bid} onClick={() => {
                if (!hasPersonas) return;
                const pidsInNewTab = BRAND_PERSONAS[bid] || [];
                const personaStaysValid = S.persona && pidsInNewTab.includes(S.persona);
                upd({ brandTab:bid, ...(personaStaysValid ? {} : { persona:'', briefQ:0, briefAnswers:[], briefDone:false }) });
              }} style={{
                padding:'7px 14px', border:'none', borderRadius:20, fontSize:12, fontWeight:600,
                cursor: hasPersonas ? 'pointer' : 'default', fontFamily:'inherit',
                transition:'all .18s',
                background: isActive ? brand.color : hasPersonas ? brand.light : '#F0F0F0',
                color: isActive ? 'white' : hasPersonas ? brand.color : '#C0C0C0',
                opacity: hasPersonas ? 1 : 0.4,
              }}>{brand.label}</button>
            );
          })}
        </div>

        {/* Compact persona cards for active brand */}
        <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
          {visiblePids.map(pid => {
            const persona = PERSONAS[pid]; if (!persona) return null;
            const brand = BRANDS[persona.brand];
            const sel = S.persona === pid;
            return (
              <button key={pid} onClick={() => pickPersona(pid)} style={{
                display:'flex', alignItems:'center', gap:12,
                background: sel ? brand.color : 'white',
                border:'none', borderRadius:12, padding:'13px 16px',
                cursor:'pointer', fontFamily:'inherit', textAlign:'left',
                boxShadow: sel ? `0 4px 16px rgba(0,0,0,.15)` : '0 1px 4px rgba(0,0,0,.06),0 0 0 1px rgba(0,0,0,.05)',
                transition:'all .2s cubic-bezier(.34,1.56,.64,1)',
                transform: sel ? 'scale(1.01)' : 'none',
              }}>
                <div style={{width:8,height:8,borderRadius:4,flexShrink:0,background:sel?'rgba(255,255,255,.6)':brand.color}} />
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:'flex',alignItems:'baseline',gap:8}}>
                    <span style={{fontSize:13,fontWeight:700,color:sel?'white':'#1D1D1F'}}>{persona.name}</span>
                    <span style={{fontSize:11,color:sel?'rgba(255,255,255,.7)':'#86868B'}}>{persona.age}</span>
                  </div>
                  <div style={{fontSize:11,color:sel?'rgba(255,255,255,.85)':brand.color,fontWeight:500,marginTop:1}}>{persona.subtitle}</div>
                </div>
                {sel && <div style={{width:18,height:18,borderRadius:9,background:'rgba(255,255,255,.25)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>}
              </button>
            );
          })}
        </div>

        {/* Detail panel — appears once a persona is selected */}
        {selectedPersona && selectedBrand && (
          <div className="fadein" style={{background:'white',borderRadius:14,padding:'16px 18px',marginBottom:12,boxShadow:'0 2px 12px rgba(0,0,0,.07)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
              <div style={{width:7,height:7,borderRadius:'50%',background:selectedBrand.color,flexShrink:0}} />
              <span style={{fontSize:12,fontWeight:700,color:selectedBrand.color}}>{selectedPersona.name}</span>
              <span style={{fontSize:11,color:'#86868B'}}>— {selectedPersona.subtitle}</span>
            </div>
            {isImg ? (
              <>
                <div style={{background:'#F5F5F7',borderRadius:8,padding:'8px 10px',marginBottom:8}}>
                  <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#86868B',marginBottom:3}}>Interior state — what the expression conveys</div>
                  <div style={{fontSize:12,lineHeight:1.6,color:'#1D1D1F',fontStyle:'italic'}}>{PERSONA_INTERIOR[selectedPersona.id]}</div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:7,marginBottom:8}}>
                  <div style={{background:selectedBrand.light,borderRadius:8,padding:'8px 10px'}}>
                    <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:selectedBrand.color,marginBottom:3}}>Age range</div>
                    <div style={{fontSize:11,color:'#3A3A3A'}}>{selectedPersona.age}</div>
                  </div>
                  <div style={{background:selectedBrand.light,borderRadius:8,padding:'8px 10px'}}>
                    <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:selectedBrand.color,marginBottom:3}}>Brand accent</div>
                    <div style={{fontSize:11,color:'#3A3A3A',textTransform:'capitalize'}}>{PERSONA_ACCENT[selectedPersona.id]}</div>
                  </div>
                </div>
                <div style={{background:'#F5F5F7',borderRadius:8,padding:'8px 10px'}}>
                  <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#86868B',marginBottom:3}}>Their world</div>
                  <div style={{fontSize:11,lineHeight:1.55,color:'#3A3A3A'}}>{selectedPersona.world}</div>
                </div>
              </>
            ) : (
              <>
                <div style={{background:'#F5F5F7',borderRadius:8,padding:'8px 10px',marginBottom:7}}>
                  <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#86868B',marginBottom:3}}>Their world</div>
                  <div style={{fontSize:11,lineHeight:1.55,color:'#3A3A3A'}}>{selectedPersona.world}</div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,marginBottom:7}}>
                  {[['Practical',selectedPersona.sp],['Emotional',selectedPersona.se],['Philosophical',selectedPersona.sph]].map(([lbl,val]) => (
                    <div key={lbl} style={{background:selectedBrand.light,borderRadius:8,padding:'8px 10px'}}>
                      <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:selectedBrand.color,marginBottom:3}}>{lbl}</div>
                      <div style={{fontSize:11,lineHeight:1.5,color:'#3A3A3A'}}>{val}</div>
                    </div>
                  ))}
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:7}}>
                  <div style={{background:selectedBrand.light,borderRadius:8,padding:'8px 10px'}}>
                    <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:selectedBrand.color,marginBottom:3}}>Needs to feel first</div>
                    <div style={{fontSize:11,lineHeight:1.5,color:'#3A3A3A'}}>{selectedPersona.ntf}</div>
                  </div>
                  <div style={{background:'#FFF3F3',borderRadius:8,padding:'8px 10px'}}>
                    <div style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#B91C1C',marginBottom:3}}>Never write</div>
                    <div style={{fontSize:11,lineHeight:1.5,color:'#3A3A3A'}}>{selectedPersona.avoid}</div>
                  </div>
                </div>
                <div style={{marginBottom:7}}>{selectedPersona.phrases.map(ph => <span key={ph} style={{display:'inline-block',borderRadius:20,padding:'3px 9px',fontSize:10,fontStyle:'italic',margin:'0 3px 3px 0',background:selectedBrand.light,color:selectedBrand.color}}>{ph}</span>)}</div>
                <div style={{display:'flex',gap:6,alignItems:'center'}}><span style={{fontSize:9,fontWeight:700,textTransform:'uppercase',letterSpacing:'.09em',color:'#86868B'}}>TONE</span><span style={{fontSize:10,fontStyle:'italic',color:'#555'}}>{selectedPersona.tone}</span></div>
              </>
            )}
          </div>
        )}

        {/* Sticky Continue bar */}
        <div className="cont-bar">
          {S.persona
            ? <button onClick={() => goTo(3)} style={{width:'100%',padding:15,border:'none',borderRadius:13,fontSize:14,fontWeight:600,letterSpacing:'-.02em',cursor:'pointer',fontFamily:'inherit',background:c,color:'white',boxShadow:`0 4px 14px rgba(0,0,0,.12)`,transition:'all .2s cubic-bezier(.34,1.56,.64,1)'}}>Continue with {PERSONAS[S.persona]?.name} →</button>
            : <div style={{width:'100%',padding:15,borderRadius:13,fontSize:14,fontWeight:500,color:'#86868B',background:'#E8E8ED',textAlign:'center'}}>Select a persona to continue</div>
          }
        </div>
      </div>
    );
  }

  // ── STEP 3: Guided brief — one question at a time ─────────────────────────
  function Step3() {
    const ct = C(), pp = P();
    const noBrief = !!ct?.noBrief;
    const qs = getQuestions(S.ct, S.persona);

    // No-brief types: show ready state
    if (noBrief) {
      const canGen = !!(S.ct && S.persona);
      return (
        <div className={S.dir==='back'?'sb':'sf'}>
          <Lbl n={3} x={ct?.label} />
          <H1 ch="Ready to generate" />
          <div style={{background:l,borderRadius:14,padding:20,marginBottom:16}}>
            <div style={{fontSize:24,marginBottom:9}}>✓</div>
            <div style={{fontSize:16,fontWeight:700,letterSpacing:'-.02em',color:c,marginBottom:8}}>The AI has everything it needs.</div>
            <div style={{fontSize:13,color:'#555',lineHeight:1.65}}>Built from tov's brand promise and {pp?`${pp.name}'s full profile`:'the full persona profile'} — voice rules, formation framework, approved CTAs. Generate now, or add optional context below.</div>
          </div>
          <div style={{fontSize:11,fontWeight:600,color:'#86868B',letterSpacing:'.06em',textTransform:'uppercase',marginBottom:7}}>Optional — any specific angle or constraint?</div>
          <textarea rows={2} placeholder="e.g. For a funding proposal, 50 words max — or leave blank." value={S.brief} onChange={e=>upd({brief:e.target.value})} onFocus={e=>e.target.style.boxShadow=`0 1px 4px rgba(0,0,0,.06),0 0 0 2.5px ${c}`} onBlur={e=>e.target.style.boxShadow='0 1px 4px rgba(0,0,0,.06)'} style={{width:'100%',padding:'12px 14px',border:'none',borderRadius:12,fontSize:13,color:'#1D1D1F',background:'white',resize:'vertical',lineHeight:1.7,fontFamily:'inherit',boxShadow:'0 1px 4px rgba(0,0,0,.06)',display:'block',minHeight:75}} />
          <button className={`gbtn${S.loading?' pu':''}`} disabled={!canGen} onClick={generate} style={{width:'100%',padding:15,border:'none',borderRadius:13,fontSize:14,fontWeight:600,letterSpacing:'-.02em',cursor:canGen?'pointer':'not-allowed',fontFamily:'inherit',marginTop:14,background:canGen?c:'#E8E8ED',color:canGen?'white':'#86868B',boxShadow:canGen?`0 4px 14px rgba(0,0,0,.12)`:'none',transition:'all .2s cubic-bezier(.34,1.56,.64,1)'}}>
            {S.loading?'Generating…':'Generate →'}
          </button>
          {GeneratingOverlay()}
          {S.error&&<div style={{marginTop:10,color:'#FF3B30',fontSize:13,textAlign:'center',fontWeight:500}}>{S.error}</div>}
        </div>
      );
    }

    // Summary screen (all questions answered)
    if (S.briefDone || S.briefQ >= qs.length) {
      const answeredQs = qs.map((q,i) => ({q, a:S.briefAnswers[i]||''})).filter(x => x.a.trim());
      return (
        <div className={S.dir==='back'?'sb':'sf'}>
          <Lbl n={3} x={ct?.label} />
          <H1 ch="Ready to generate" />
          {answeredQs.length > 0 && (
            <div style={{background:'white',borderRadius:14,padding:'16px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,.06)'}}>
              <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'#86868B',marginBottom:12}}>Your brief</div>
              {answeredQs.map((item,i) => (
                <div key={i} style={{display:'flex',gap:10,marginBottom:8,alignItems:'flex-start'}}>
                  <div style={{width:16,height:16,borderRadius:'50%',background:l,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1}}>
                    <svg width="8" height="7" viewBox="0 0 8 7" fill="none"><path d="M1 3.5l2 2 4-4" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                  <div style={{fontSize:12,color:'#3A3A3A',lineHeight:1.6}}>{item.a}</div>
                </div>
              ))}
              <button onClick={() => upd({briefDone:false,briefQ:0})} style={{fontSize:11,color:c,fontWeight:600,background:'none',border:'none',cursor:'pointer',fontFamily:'inherit',padding:0,marginTop:6}}>Edit brief ↑</button>
            </div>
          )}
          {/* Suite mode toggle — only for IG, LinkedIn, Email */}
          {SUITE_ELIGIBLE.has(S.ct) && (
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16,background:'white',borderRadius:12,padding:'12px 16px',boxShadow:'0 1px 4px rgba(0,0,0,.06)'}}>
            <button onClick={()=>upd({suiteMode:!S.suiteMode})} style={{width:40,height:22,borderRadius:11,border:'none',cursor:'pointer',position:'relative',background:S.suiteMode?c:'#D1D1D6',flexShrink:0,transition:'background .2s'}}>
              <div style={{width:18,height:18,borderRadius:9,background:'white',position:'absolute',top:2,left:S.suiteMode?20:2,transition:'left .2s cubic-bezier(.34,1.56,.64,1)',boxShadow:'0 1px 4px rgba(0,0,0,.2)'}} />
            </button>
            <div>
              <span style={{fontSize:13,fontWeight:600,color:S.suiteMode?c:'#555'}}>Generate full campaign</span>
              <span style={{fontSize:11,color:'#86868B',marginLeft:6}}>IG, Facebook, LinkedIn & Email in one go</span>
            </div>
          </div>
          )}
          <button className={`gbtn${S.loading?' pu':''}`} onClick={S.suiteMode&&SUITE_ELIGIBLE.has(S.ct)?generateSuite:generate} style={{width:'100%',padding:15,border:'none',borderRadius:13,fontSize:14,fontWeight:600,letterSpacing:'-.02em',cursor:'pointer',fontFamily:'inherit',background:c,color:'white',boxShadow:`0 4px 14px rgba(0,0,0,.12)`,transition:'all .2s cubic-bezier(.34,1.56,.64,1)'}}>
            {S.loading?'Generating…':S.suiteMode&&SUITE_ELIGIBLE.has(S.ct)?'Generate full campaign →':'Generate →'}
          </button>
          {GeneratingOverlay()}
          {S.error&&<div style={{marginTop:10,color:'#FF3B30',fontSize:13,textAlign:'center',fontWeight:500}}>{S.error}</div>}
        </div>
      );
    }

    // Question screen — one at a time
    const q       = qs[S.briefQ] || '';
    const isLast  = S.briefQ === qs.length - 1;
    const canSkip = S.briefQ > 0;
    const eg      = S.briefQ === 0 ? (CT_BRIEF_EG[S.ct] || BRIEF_EG[S.persona] || '') : '';
    const currentAnswer = S.briefAnswers[S.briefQ] || '';
    const hasAnswer = currentAnswer.trim().length > 0;

    function handleKeyDown(e) {
      if (e.key === 'Enter' && !e.shiftKey && hasAnswer) {
        e.preventDefault();
        advanceBrief([...S.briefAnswers.slice(0,S.briefQ), currentAnswer, ...S.briefAnswers.slice(S.briefQ+1)]);
      }
    }

    return (
      <div className={S.dir==='back'?'sb':'sf'}>
        <Lbl n={3} x={ct?.label} />
        <H1 ch="Tell us the specifics" />

        {/* Progress indicator */}
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:24}}>
          {qs.map((_,i) => (
            <div key={i} style={{height:3,flex:1,borderRadius:2,background:i<S.briefQ?c:i===S.briefQ?c:'#E8E8ED',opacity:i===S.briefQ?1:i<S.briefQ?0.5:1,transition:'all .3s'}} />
          ))}
          <span style={{fontSize:11,color:'#86868B',fontWeight:500,whiteSpace:'nowrap'}}>{S.briefQ+1} of {qs.length}</span>
        </div>

        {/* Question */}
        <div key={S.briefQ} className="qin" style={{marginBottom:16}}>
          <div style={{fontSize:15,fontWeight:600,color:'#1D1D1F',marginBottom:12,letterSpacing:'-.01em',lineHeight:1.4}}>{q}</div>
          {S.briefQ < 2 ? (
            <input
              autoFocus
              type="text"
              value={currentAnswer}
              onChange={e => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={eg || 'Your answer…'}
              style={{width:'100%',padding:'13px 15px',border:'none',borderRadius:12,fontSize:13,color:'#1D1D1F',background:'white',fontFamily:'inherit',boxShadow:`0 1px 4px rgba(0,0,0,.06),0 0 0 2.5px ${c}`,outline:'none',transition:'box-shadow .2s'}}
            />
          ) : (
            <textarea
              autoFocus
              rows={3}
              value={currentAnswer}
              onChange={e => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={eg || 'Your answer…'}
              style={{width:'100%',padding:'13px 15px',border:'none',borderRadius:12,fontSize:13,color:'#1D1D1F',background:'white',resize:'vertical',lineHeight:1.6,fontFamily:'inherit',boxShadow:`0 1px 4px rgba(0,0,0,.06),0 0 0 2.5px ${c}`,outline:'none',display:'block',minHeight:80}}
            />
          )}
          {S.briefQ === 0 && eg && <div style={{fontSize:11,color:'#86868B',marginTop:7,lineHeight:1.5}}>{eg}</div>}
        </div>

        {/* Navigation */}
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          {S.briefQ > 0 && (
            <button onClick={prevQuestion} style={{border:'none',borderRadius:20,padding:'10px 18px',fontSize:13,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'#E8E8ED',color:'#1D1D1F',transition:'all .18s'}}>← Back</button>
          )}
          <button onClick={() => advanceBrief([...S.briefAnswers.slice(0,S.briefQ), currentAnswer, ...S.briefAnswers.slice(S.briefQ+1)])} disabled={!hasAnswer} style={{flex:1,padding:13,border:'none',borderRadius:12,fontSize:13,fontWeight:600,cursor:hasAnswer?'pointer':'not-allowed',fontFamily:'inherit',background:hasAnswer?c:'#E8E8ED',color:hasAnswer?'white':'#86868B',transition:'all .18s',boxShadow:hasAnswer?`0 4px 12px rgba(0,0,0,.12)`:'none'}}>
            {isLast ? 'Review & generate →' : 'Next →'}
          </button>
          {canSkip && (
            <button onClick={skipQuestion} style={{border:'none',borderRadius:20,padding:'10px 18px',fontSize:13,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'none',color:'#86868B',transition:'all .18s'}}>Skip</button>
          )}
        </div>
        <div style={{textAlign:'center',fontSize:11,color:'#86868B',marginTop:10}}>Press Enter to advance</div>
      </div>
    );
  }

  // ── STEP 4: Output + annotation + conversational refinement ───────────────
  function Step4() {
    const pp = P(), ct = C();
    const ctxLabel = `${B()?.label||'tov'}${pp?` · ${pp.name} — ${pp.subtitle}`:''}${S.suiteOut?' · Full campaign':ct?` · ${ct.label}`:''}`;

    // CHANGE 3: Output footer — "strong draft" framing
    const Ftr = ({fs=false}) => (
      <div style={{padding:'10px 22px 16px',borderTop:'1px solid rgba(0,0,0,.06)'}}>
        <div style={{fontSize:12,fontWeight:600,letterSpacing:'-.01em',marginBottom:2,color:c}}>{fs?'tov brand rules applied — strong draft, make it yours.':'Strong draft. tov brand rules applied.'}</div>
        <div style={{fontSize:11,color:'#86868B'}}>Review before publishing. Edit any detail that needs your context.</div>
      </div>
    );

    // CHANGE 3: Annotation display
    const Annotation = () => {
      if (!S.annotation && !S.annotationLoading) return null;
      const bullets = S.annotation ? S.annotation.split('\n').filter(l => l.trim()) : [];
      return (
        <div className="fadein" style={{background:'white',borderRadius:14,padding:'14px 18px',marginBottom:14,boxShadow:'0 1px 4px rgba(0,0,0,.06)'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:S.annotationOpen?10:0}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:c}}>Why this works for {pp?.name||'this persona'}</div>
            <button onClick={() => upd({annotationOpen:!S.annotationOpen})} style={{background:'none',border:'none',cursor:'pointer',fontSize:11,color:'#86868B',fontFamily:'inherit',padding:'0 4px'}}>
              {S.annotationOpen ? 'Hide ↑' : 'Show ↓'}
            </button>
          </div>
          {S.annotationOpen && (
            S.annotationLoading
              ? <div style={{fontSize:12,color:'#86868B',fontStyle:'italic'}}>Analysing…</div>
              : <div>{bullets.map((b,i) => <div key={i} style={{fontSize:12,color:'#3A3A3A',lineHeight:1.7,padding:'2px 0'}}>{b}</div>)}</div>
          )}
        </div>
      );
    };

    // CHANGE 4: Conversational refinement
    const Refinement = () => (
      <div style={{marginTop:14}}>
        <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:'#86868B',marginBottom:8}}>Refine this draft</div>
        {/* Shortcut buttons populate the input — don't trigger directly */}
        <div style={{marginBottom:8}}>
          {[['Shorter','Make this significantly shorter — cut at least 30% while keeping person-first structure and approved CTAs.'],['More formal','Make this more formal while keeping the tov companion voice.'],['More personal','Make this more personal and warm — like a trusted friend writing it.']].map(([lbl,val]) => (
            <button key={lbl} onClick={() => upd({refinementInput:val})} style={{border:'0.5px solid rgba(0,0,0,.12)',borderRadius:20,padding:'6px 14px',fontSize:11,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'white',color:'#1D1D1F',margin:'0 6px 6px 0',transition:'all .18s'}}>
              {lbl}
            </button>
          ))}
        </div>
        <div style={{display:'flex',gap:8,alignItems:'flex-start'}}>
          <input
            type="text"
            value={S.refinementInput}
            onChange={e => upd({refinementInput:e.target.value})}
            onKeyDown={e => { if(e.key==='Enter'&&!e.shiftKey) applyRefinement(); }}
            placeholder="e.g. make the opening stronger · soften the CTA · cut to 100 words"
            style={{flex:1,padding:'11px 14px',border:'none',borderRadius:11,fontSize:13,color:'#1D1D1F',background:'white',fontFamily:'inherit',boxShadow:'0 1px 4px rgba(0,0,0,.06)',outline:'none'}}
            onFocus={e=>e.target.style.boxShadow=`0 1px 4px rgba(0,0,0,.06),0 0 0 2px ${c}`}
            onBlur={e=>e.target.style.boxShadow='0 1px 4px rgba(0,0,0,.06)'}
          />
          <button onClick={applyRefinement} disabled={!S.refinementInput.trim()||S.varLoad} style={{padding:'11px 16px',border:'none',borderRadius:11,fontSize:13,fontWeight:600,cursor:S.refinementInput.trim()&&!S.varLoad?'pointer':'not-allowed',fontFamily:'inherit',background:S.refinementInput.trim()&&!S.varLoad?c:'#E8E8ED',color:S.refinementInput.trim()&&!S.varLoad?'white':'#86868B',transition:'all .18s',whiteSpace:'nowrap',flexShrink:0}}>
            {S.varLoad?'…':'Refine →'}
          </button>
        </div>
        {S.prevOutput && (
          <button onClick={undoRefinement} style={{fontSize:11,color:c,fontWeight:600,background:'none',border:'none',cursor:'pointer',fontFamily:'inherit',padding:'6px 0 0',display:'block'}}>← Undo last refinement</button>
        )}
      </div>
    );

    return (
      <div className={S.dir==='back'?'sb':'sf'}>
        {/* Context tag + copy */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,flexWrap:'wrap',gap:8}}>
          <div style={{display:'flex',alignItems:'center',gap:8,background:'white',borderRadius:20,padding:'5px 12px 5px 9px',boxShadow:'0 1px 4px rgba(0,0,0,.06)'}}><div style={{width:7,height:7,borderRadius:'50%',background:c,flexShrink:0}}/><span style={{fontSize:11,fontWeight:500,color:'#1D1D1F'}}>{ctxLabel}</span></div>
          {!S.suiteOut && <button onClick={()=>{clip(S.output);upd({copied:true});setTimeout(()=>upd({copied:false}),3000);}} style={{background:S.copied?'#34C759':'#1D1D1F',color:'white',border:'none',borderRadius:20,padding:'6px 16px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',transition:'all .18s'}}>{S.copied?'✓ Copied':'Copy'}</button>}
        </div>

        {/* Brand checker — softened */}
        {S.warn && (
          <div style={{background:'#F5F5F7',borderRadius:12,padding:'11px 14px',marginBottom:12,display:'flex',gap:10,alignItems:'flex-start',boxShadow:'0 0 0 1px rgba(0,0,0,.08)'}}>
            <span style={{fontSize:13,flexShrink:0}}>ℹ</span>
            <div style={{flex:1}}><div style={{fontSize:12,fontWeight:600,color:'#1D1D1F',marginBottom:2}}>Small brand fix needed</div><div style={{fontSize:12,color:'#555'}}><strong>{S.warn.rule}:</strong> {S.warn.detail}</div></div>
            <button onClick={fixWarning} style={{background:c,color:'white',border:'none',borderRadius:8,padding:'5px 12px',fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:'inherit',flexShrink:0}}>{S.varLoad?'Fixing…':'Fix it'}</button>
          </div>
        )}
        {S.warnCleared && (
          <div className="clearin" style={{background:'#EBF4EA',borderRadius:12,padding:'11px 14px',marginBottom:12,display:'flex',gap:10,alignItems:'center',boxShadow:'0 0 0 1px rgba(34,197,94,.2)'}}><span style={{fontSize:13}}>✓</span><div style={{fontSize:12,fontWeight:600,color:'#166534'}}>All clear — no brand issues found.</div></div>
        )}

        {/* Suite output */}
        {S.suiteOut && (
          <>
            <div style={{display:'flex',gap:6,marginBottom:10,flexWrap:'wrap',alignItems:'center'}}>
              {[['instagram','IG & Facebook'],['linkedin','LinkedIn'],['email','Email']].map(([key,lbl]) => (
                <button key={key} onClick={()=>{
                  upd({activeTab:key});
                  const ctMap={'instagram':'ig','linkedin':'li','email':'email'};
                  if(S.suiteOut?.[key]) runSuiteAnnotation(S.suiteOut[key], S.persona, ctMap[key]);
                }} style={{border:'none',borderRadius:20,padding:'7px 16px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',transition:'all .18s',background:S.activeTab===key?c:'#E8E8ED',color:S.activeTab===key?'white':'#1D1D1F'}}>{lbl}</button>
              ))}
              <button onClick={()=>{clip(`INSTAGRAM & FACEBOOK\n\n${S.suiteOut.instagram}\n\n---\n\nLINKEDIN\n\n${S.suiteOut.linkedin}\n\n---\n\nEMAIL\n\n${S.suiteOut.email}`);upd({copied:true});setTimeout(()=>upd({copied:false}),3000);}} style={{marginLeft:'auto',borderRadius:20,padding:'7px 14px',fontSize:11,fontWeight:500,background:S.copied?'#34C759':'#E8E8ED',color:S.copied?'white':'#1D1D1F',border:'none',fontFamily:'inherit',cursor:'pointer',transition:'all .18s'}}>{S.copied?'✓':'Copy all'}</button>
            </div>
            <div className="tabani" style={{background:'white',borderRadius:16,overflow:'hidden',marginBottom:12,boxShadow:'0 2px 14px rgba(0,0,0,.07)'}}>
              <div style={{padding:'22px 22px 18px',fontSize:14,lineHeight:1.82,color:'#1D1D1F',whiteSpace:'pre-wrap',fontFamily:'Georgia,serif'}}>{S.suiteOut[S.activeTab]||''}</div>
              <Ftr fs={true} />
            </div>
            <button onClick={()=>clip(S.suiteOut[S.activeTab]||'')} style={{border:'none',borderRadius:20,padding:'8px 18px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'#E8E8ED',color:'#1D1D1F',marginBottom:12,transition:'all .18s'}}>Copy this tab</button>
          </>
        )}

        {/* Single output */}
        {S.output && !S.suiteOut && (() => {
          const isImg = C()?.isImage;
          if (isImg) {
            // Image prompt output — monospace, paste-ready, no annotation or refinement
            return (
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:c,marginBottom:8}}>Your image prompt — ready to paste</div>
                <div style={{background:'white',borderRadius:16,overflow:'hidden',boxShadow:'0 2px 16px rgba(0,0,0,.07)',marginBottom:10}}>
                  <div style={{padding:'20px 22px',fontSize:12,lineHeight:1.8,color:'#1D1D1F',whiteSpace:'pre-wrap',fontFamily:'ui-monospace,SFMono-Regular,"SF Mono",Menlo,monospace',letterSpacing:'-.01em'}}>{S.output}</div>
                  <div style={{padding:'10px 22px 16px',borderTop:'1px solid rgba(0,0,0,.06)',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
                    <div style={{fontSize:11,color:'#86868B'}}>Paste into Midjourney, Adobe Firefly, or Canva AI</div>
                    <button onClick={()=>{clip(S.output);upd({copied:true});setTimeout(()=>upd({copied:false}),3000);}} style={{background:S.copied?'#34C759':c,color:'white',border:'none',borderRadius:20,padding:'6px 16px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',transition:'all .18s'}}>{S.copied?'✓ Copied':'Copy prompt'}</button>
                  </div>
                </div>
                <div style={{background:l,borderRadius:12,padding:'12px 16px',fontSize:12,color:'#555',lineHeight:1.65}}>
                  <strong style={{color:c,display:'block',marginBottom:4}}>How to use this prompt</strong>
                  Copy the prompt above. In Midjourney, type /imagine and paste. In Firefly or Canva AI, paste directly into the text prompt field. The prompt includes all tov visual language rules — don't modify the negatives list.
                </div>
              </div>
            );
          }
          return (
            <div style={{marginBottom:12}}>
              <div style={{background:'white',borderRadius:16,overflow:'hidden',boxShadow:'0 2px 16px rgba(0,0,0,.07)'}}>
                <div style={{padding:'22px 22px 18px',fontSize:14,lineHeight:1.82,color:'#1D1D1F',whiteSpace:'pre-wrap',fontFamily:'Georgia,serif',letterSpacing:'-.01em'}}>{S.output}</div>
                <Ftr />
              </div>
              {S.ct === 'pres' && (
                <div className="fadein" style={{background:'#F5F5F7',borderRadius:12,padding:'14px 16px',marginTop:10,boxShadow:'0 0 0 1px rgba(0,0,0,.07)'}}>
                  <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'#86868B',marginBottom:6}}>📋 How to use this slide structure</div>
                  <div style={{fontSize:12,lineHeight:1.7,color:'#3A3A3A',marginBottom:8}}>This is your presentation structure — not the finished slides. Here's how to build from it:</div>
                  <div style={{display:'flex',flexDirection:'column',gap:5}}>
                    {['Copy each "## SLIDE N" section into a new slide in PowerPoint or Keynote.','The bold headline goes on the slide — visible to the room.','The SPEAKER NOTES text goes in the notes panel — your verbal delivery.','Edit any specific detail (dates, names, programme info) before presenting.'].map((tip,i)=>(
                      <div key={i} style={{display:'flex',gap:9,alignItems:'flex-start'}}>
                        <div style={{width:16,height:16,borderRadius:8,background:'#163D12',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1}}><span style={{fontSize:8,fontWeight:700,color:'white'}}>{i+1}</span></div>
                        <span style={{fontSize:11,color:'#3A3A3A',lineHeight:1.6}}>{tip}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{fontSize:11,color:'#86868B',marginTop:8,fontStyle:'italic'}}>Need a formatted file? Copy all text and paste into a new Word document — the structure is already there.</div>
                </div>
              )}
            </div>
          );
        })()}

        {/* CHANGE 3: Why this works annotation — not for image prompts */}
        {!C()?.isImage && Annotation()}

        {/* CHANGE 4: Conversational refinement — not for image prompts */}
        {S.output && !S.suiteOut && !C()?.isImage && Refinement()}

        {/* Actions */}
        <div style={{display:'flex',gap:8,marginTop:16,marginBottom:10}}>
          <button onClick={S.suiteOut?generateSuite:generate} style={{border:'none',borderRadius:20,padding:'8px 18px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:c,color:'white',transition:'all .18s'}}>↻ Try again</button>
          <button onClick={()=>goTo(3,'back')} style={{border:'none',borderRadius:20,padding:'8px 18px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit',background:'#E8E8ED',color:'#1D1D1F',transition:'all .18s'}}>Edit brief</button>
        </div>
        <div style={{textAlign:'center',fontSize:11,color:'#86868B',marginTop:24,fontStyle:'italic'}}>Always review before publishing. You know the context better than any tool does.</div>
      </div>
    );
  }

  // ── RENDER ────────────────────────────────────────────────────────────────

  return (
    <div style={{background:'#F5F5F7',minHeight:'100vh',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',WebkitFontSmoothing:'antialiased',color:'#1D1D1F'}}>
      <style>{css}</style>

      {/* Header — brand derived from persona */}
      <div style={{position:'sticky',top:0,zIndex:50,background:'rgba(245,245,247,.92)',backdropFilter:'blur(20px)',WebkitBackdropFilter:'blur(20px)',borderBottom:'1px solid rgba(0,0,0,.07)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',height:54,padding:'0 24px',maxWidth:580,margin:'0 auto'}}>
          <div style={{display:'flex',alignItems:'center',gap:9}}>
            <div style={{width:8,height:8,borderRadius:4,background:S.auditMode?'#7D2305':c,transition:'background .4s'}} />
            <span style={{fontSize:13,fontWeight:600,letterSpacing:'-.01em',color:'#1D1D1F'}}>{S.auditMode?'tov':B()?.label||'tov'}</span>
            <div style={{width:1,height:14,background:'rgba(0,0,0,.15)'}} />
            <span style={{fontSize:11,color:'#86868B'}}>{S.auditMode?'Brand Audit':'Brand Assistant'}</span>

          </div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            {!S.showOnboarding && !S.auditMode && (
              <>
                <div style={{display:'flex',gap:5,alignItems:'center'}}>
                  {[1,2,3].map(n => <div key={n} style={{height:4,borderRadius:2,transition:'all .32s cubic-bezier(.34,1.56,.64,1)',width:n===S.step?20:4,background:n<S.step?c:n===S.step?'#1D1D1F':'rgba(0,0,0,.12)'}} />)}
                </div>
                {S.step>1&&S.step<4&&<button onClick={()=>goTo(S.step-1,'back')} style={{background:'rgba(0,0,0,.05)',color:'#1D1D1F',border:'none',borderRadius:20,padding:'6px 14px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit'}}>← Back</button>}
                {S.step===4&&<button onClick={reset} style={{background:'rgba(0,0,0,.05)',color:'#1D1D1F',border:'none',borderRadius:20,padding:'6px 14px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit'}}>Start over</button>}
              </>
            )}
            {!S.showOnboarding && S.auditMode && (
              <button onClick={()=>upd({auditMode:false,auditInput:'',auditOutput:'',auditError:''})} style={{background:'rgba(0,0,0,.05)',color:'#1D1D1F',border:'none',borderRadius:20,padding:'6px 14px',fontSize:12,fontWeight:500,cursor:'pointer',fontFamily:'inherit'}}>← Back</button>
            )}
          </div>
        </div>
        <div style={{height:2,background:'transparent'}}>
          <div style={{height:'100%',background:S.auditMode?'#7D2305':c,width:prog,transition:'width .5s cubic-bezier(.25,.46,.45,.94)'}} />
        </div>
      </div>

      {/* Global error banner */}
      {S.error && !S.loading && (
        <div style={{maxWidth:580,margin:'0 auto',padding:'12px 24px 0'}}>
          <div style={{background:'#FF3B30',color:'white',borderRadius:12,padding:'12px 16px',fontSize:13,fontWeight:500,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
            <span>{S.error}</span>
            <button onClick={()=>upd({error:''})} style={{background:'rgba(255,255,255,.25)',border:'none',borderRadius:20,padding:'3px 10px',fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:'inherit',color:'white',flexShrink:0}}>Dismiss</button>
          </div>
        </div>
      )}
      {/* Body */}
      <div style={{maxWidth:580,margin:'0 auto',padding:'48px 24px 100px'}}>
        {S.showOnboarding && Onboarding()}
        {!S.showOnboarding && S.auditMode && AuditMode()}
        {!S.showOnboarding && !S.auditMode && S.step===1&&Step1()}
        {!S.showOnboarding && !S.auditMode && S.step===2&&Step2()}
        {!S.showOnboarding && !S.auditMode && S.step===3&&Step3()}
        {!S.showOnboarding && !S.auditMode && S.step===4&&Step4()}
      </div>
    </div>
  );
}
