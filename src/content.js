// All site copy lives here. Edit, commit and push: the site rebuilds itself.

export const HOME_TITLE = "EMY. — Lifestyle Membership Antwerp";
export const HOME_DESC  = "A discreet, personal lifestyle membership for entrepreneurs, families and individuals. One dedicated point of contact. Based in Antwerp, connected globally.";

export const CONTACT = {
  whatsapp: "https://wa.me/32471481010",
  phone: "+32 471 48 10 10",
  phoneHref: "tel:+32471481010",
  email: "emy@ask-emy.com",
  company: "EMY BV",
  vat: "BE 1040.188.705",
};

export const FOR_WHOM = [
  { title:"Entrepreneurs & executives", desc:"Your time is your most valuable asset. Let me protect it." },
  { title:"Frequent travellers", desc:"From private aviation to hotel suites, every detail arranged before you ask." },
  { title:"Families", desc:"Complex schedules, multiple properties, children. All of it looked after." },
  { title:"Expats in Antwerp", desc:"New to Belgium and Antwerp? Everything arranged, from opening a bank account to finding the best table in town." },
];

export const MEMBERSHIPS = [
  { title:"Solo", price:"€ 175", unit:"per month, excl. VAT", sub:"For individuals who want their time back.", desc:"Personal support, available when you need it." },
  { title:"Family", price:"On request", sub:"For families with a full schedule and high expectations.", desc:"Multiple people, multiple properties, multiple needs. Every family is different, so let's talk about what works for yours." },
  { title:"Business", price:"Tailored", unit:"to your needs", sub:"For entrepreneurs, executives, and their teams.", desc:"Whether it's travel for your management team, client entertainment, or personal support for your key people, I build a setup that fits your business. No standard packages. Just what you actually need." },
];

// Each category has its own page at /what-we-do/<slug>. `seoTitle`/`seoDesc`
// become that page's <title> and meta description (shown in Google search
// results) — keep seoTitle under ~60 characters and seoDesc under ~155.
// `pageTitle`, `subtitle` and `longDesc` are optional — when set they override
// `title`/`desc` on that category's own page (the homepage grid always shows
// the shorter `title`/`desc`). `desc`/`longDesc` can be a string or an array of
// strings (one per paragraph). `requestTypes` (optional) is a plain bullet list,
// e.g. ["Restaurant reservations", "Private chef at home"]. `faqs` (optional)
// also feeds Google's FAQ rich-result markup automatically — good for SEO.
// `cover` (optional) shows the service as a photo tile on the homepage; services
// without one are listed below the tiles.
// `examples` and `photos` start empty — add any time:
//   examples: ["A short, concrete case you want to show visitors."],
//   examples: [{ title:"Case: Iceland", text:["First paragraph.", "Second paragraph."] }],
//   faqs: [{ q:"How far in advance should I book?", a:"As last-minute as needed..." }],
//   photos: ["/services/<slug>/photo-1.jpg"],   ← drop the image file in /public/services/<slug>/ first
//   ownPhotos: true   ← photos made by Emy, so the footer credits the photographer for the portrait only
//   affiliation: { text:"...", logo:"/file.svg", logoAlt:"..." }   ← partner block with logo (see hotels)
export const SERVICES = [
  { slug:"flights", cover:"/services/flights/cover.jpg", title:"Flights, private jets & helicopters", pageTitle:"Flights", subtitle:"Scheduled, chartered & beyond", desc:"Scheduled, chartered & beyond", seoTitle:"Private Jet Charter Antwerp | EMY", seoDesc:"Private jet, helicopter and scheduled flight bookings, arranged personally. EMY is your dedicated aviation concierge in Antwerp — chartered flights, hot air balloons and more.", longDesc:"Whether it's a seat on a scheduled flight, a fully chartered private jet, a helicopter transfer that skips the traffic altogether, or a hot air balloon ride, we arrange it. A last-minute change or a last-minute trip, we take care of it. Over ten years of aviation expertise, and a worldwide network to match.", examples:[], faqs:[
    { q:"How far in advance do I need to book?", a:"As last-minute as needed, EMY specialises in fast turnarounds, though for peak periods, booking ahead secures the best options." },
    { q:"Can you also book scheduled (non-private) flights?", a:"Yes, from a single seat on a scheduled flight to a fully chartered aircraft, whatever fits the trip." },
    { q:"Does this work worldwide?", a:"Yes, wherever you're headed, EMY works with a global network of operators." },
    { q:"What if my flight changes or gets cancelled?", a:"EMY handles last-minute changes personally, so you never have to sort it out yourself." },
    { q:"What if I need a flight within just a few hours?", a:"You can reach me 24/7 for exactly this kind of situation. After ten years in private aviation, I know how to move fast and call on the right network to make it happen." },
    { q:"Can I combine this with my own airline miles or loyalty programs?", a:"Yes, EMY works around your existing memberships wherever possible." },
  ], photos:[], introPhoto:{ src:"/services/flights/emy-jet.jpg", alt:"Emy on board a private jet, blue sky through the window" }, faqPhoto:{ src:"/services/flights/jet-dog-1.jpg", alt:"A dog in the seat of a private jet" } },
  { slug:"hotels", cover:"/services/hotels/cover.jpg", title:"Hotels & travel",            desc:"Travel designed around you, start to finish.", seoTitle:"Luxury Travel Designer Antwerp & Belgium | EMY", seoDesc:"Full trip planning from a personal travel designer: flights, hotels, transfers, restaurant reservations and on-the-ground activities, planned by someone with years of experience in the travel industry.", longDesc:["Every trip fully planned, from the airport transfer and reserved parking to booked tickets, hotels, on-the-ground activities, and restaurant reservations.", "I've traveled for years myself and come from the travel industry, so planning a trip is something I do with real passion. I see membership as a relationship we build together: with every trip, I get to know the client and their family a little better, and understand exactly what they want. Less explaining for them, more enjoyment."], examples:[{ title:"Case: Iceland", photo:"/services/hotels/iceland.jpg", photoAlt:"Mirrored glass house in the Icelandic landscape", text:["One phone call was enough to paint the picture: a love for nature, young children who could manage no more than a few hours of walking a day, and a soft spot for boutique hotels. From there, EMY took over, a fully tailored proposal with the most stunning houses, each perfectly matched to Iceland's landscape, activities for parents and children alike, and restaurant reservations throughout. A few messages later, it was approved, and everything was arranged and booked by EMY.", "But that's not where it ends. Throughout the trip, EMY stayed closely involved: coordinating every detail, making sure everything was in place, with follow-up during the trip and after."] }], photos:[], affiliation:{ text:"EMY members benefit from exclusive privileges at partner hotels worldwide, as EMY is an affiliate of Little Emperors.", logo:"/little-emperors.svg", logoAlt:"Little Emperors" } },
  { slug:"transfers", cover:"/services/transfers/cover.jpg", title:"Transfers",                  desc:"Wherever, whenever", seoTitle:"Chauffeur & Transfer Service Antwerp | EMY", seoDesc:"Reliable, discreet transfers in Antwerp and beyond — airport rides, chauffeurs, and last-minute transport, arranged personally by EMY.", longDesc:"Whether it's a last-minute transfer, someone to pick up your car, a ride to the airport, or a safe way home after a night out, we arrange it. Always reliable, always discreet.", examples:[], photos:["/services/transfers/car.jpg"], ownPhotos:true },
  { slug:"gastronomy", cover:"/services/gastronomy/cover.jpg", title:"Gastronomy",                 desc:"From restaurant reservations to a private chef at home, we take care of it.", seoTitle:"Restaurant Reservations & Private Chef Antwerp | EMY", seoDesc:"Restaurant reservations, private chefs and on-site catering, arranged by EMY — your personal concierge for dining in Antwerp and while travelling.", longDesc:"Restaurant reservations, taken care of. EMY handles the booking so you don't have to, and keeps track of new openings and hidden gems wherever your travels take you. The experience can come to you too, from a curated menu delivered to your door to a private chef in your own kitchen.", requestTypes:["Restaurant reservations","Restaurant recommendations for your travel destination","On-site catering","Private chef at home"], examples:[], photos:["/services/gastronomy/dessert.jpg","/services/gastronomy/wine.jpg"] },
  { slug:"entertainment-sport", cover:"/services/entertainment-sport/cover.jpg", title:"Entertainment & sport",       desc:"Tickets to the match, the concert, or the show you don't want to miss, anywhere in the world. Or live entertainment in your own home.", seoTitle:"VIP Concert & Sports Tickets | EMY Concierge Antwerp", seoDesc:"Tickets to sold-out concerts, football matches, F1 races and Grand Slams, arranged by EMY, your personal concierge in Antwerp.", longDesc:["From a seat at the match to front row at a concert, EMY arranges access to the events worth showing up for.", "The evening can also come to you. Your own jazz band in the living room, a singer in the garden, a pianist at your dinner. EMY finds the right artist and arranges everything around it."], requestTypes:["Football matches","World Cups & European Championships","Olympic Games","Grand Slams and other tennis tournaments","Formula 1 races","Concerts","Theatre shows and musicals","A jazz band, singer or pianist at your home","Live entertainment for your own dinner, party or event"], examples:[], photos:["/services/entertainment-sport/piano.jpg"] },
  { slug:"personal-shopping", title:"Personal shopping",          desc:"From a specific timepiece to a full wardrobe refresh. We find it, source it, and deliver it.", seoTitle:"Personal Shopping Concierge Antwerp | EMY", seoDesc:"Gift sourcing, personal shopping and styling in Antwerp — EMY finds it, sources it, and delivers it.", longDesc:"Never have to shop alone again. EMY helps you choose the right gift, tracks down that one item you've been searching for, or brings in a personal shopper to refresh your wardrobe from top to bottom.", requestTypes:["Gift selection & sourcing","Sourcing a specific item","Personal shopping for a new wardrobe","Styling with a personal shopper"], examples:[], photos:[] },
  { slug:"yachts", title:"Yachts & boat charters",     desc:"From a day on the water to a week at sea, or even a yacht of your own, fully arranged by the best in the industry.", seoTitle:"Luxury Yacht Charter Belgium | EMY", seoDesc:"Day charters, weekly yacht charters and yacht purchases, arranged by EMY with the best names in the industry.", longDesc:"From a day on the water in Ibiza to a full week at sea, or even the purchase of your own yacht, EMY works with the best names in the industry to arrange it. The right boat, the right crew, and every detail in between, fully taken care of.", requestTypes:["Day charters","Weekly yacht charters","Crewed yachts","Yacht purchases","Charters worldwide"], examples:[], photos:[] },
  { slug:"business", title:"Business",                   desc:"From meeting rooms to client dinners, EMY takes care of the details around your business too.", seoTitle:"Corporate Concierge Services Antwerp | EMY", seoDesc:"Meeting rooms, business travel, client dinners and corporate hosting in Antwerp, arranged by EMY on behalf of your company.", longDesc:"From meeting rooms to a client's arrival, EMY takes care of the details around your business too. A table for a client dinner, tickets for a work trip, a day out for the team, or someone to receive your client the moment they walk through the door, all arranged in your company's name.", requestTypes:["Meeting room bookings","Restaurant reservations for business dinners & lunches","Travel arrangements for work trips","Company outings","Client reception & hosting"], examples:[], photos:[] },
];

