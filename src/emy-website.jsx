import { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { collection, addDoc, updateDoc, doc, getDoc, serverTimestamp } from "firebase/firestore";

const DEFAULT_LOCATIONS = [
  { city: "Amsterdam", country: "Netherlands" },
  { city: "Valencia",  country: "Spain"      },
  { city: "Antwerp",   country: "Belgium"    },
  { city: "Cape Town", country: "S. Africa"  },
  { city: "Zanzibar",  country: "Tanzania"   },
  { city: "Lima",      country: "Peru"       },
  { city: "Lisbon",    country: "Portugal"   },
  { city: "Windhoek",  country: "Namibia"    },
  { city: "Berlin",    country: "Germany"    },
  { city: "Paris",     country: "France"     },
];
function trailOpacity(i, total) {
  if (i === 0) return 1;
  const rest = total - 1;
  if (rest <= 1) return 0.55;
  const start = 0.62, end = 0.14;
  return start + (end - start) * ((i - 1) / (rest - 1));
}

// Extract email or phone number from any message
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const PHONE_RE = /(?:\+?\d[\d\s\-().]{6,}\d)/;
function extractContactInfo(text) {
  const em = text.match(EMAIL_RE);
  if (em) return { value: em[0], method: "email" };
  const ph = text.match(PHONE_RE);
  if (ph) return { value: ph[0].replace(/\s+/g, " ").trim(), method: "phone" };
  return null;
}

// Smart reply based on what the visitor said
function smartReply(userText, attemptCount) {
  const t = userText.toLowerCase();
  if (/prijs|price|cost|kost|hoeveel|how much|€|euro|fee|plan|membership|tarief|lid worden/.test(t))
    return "We have two membership plans — Solo at €175/month and Family at €245/month (excl. VAT). Both include fully personal, dedicated service. I'd love for Emy to tell you more — could I take your email address or phone number?";
  if (/restaurant|hotel|vlucht|flight|ticket|event|travel|reis|reis|sport|concert|arrange|reserv/.test(t))
    return "That's exactly what Emy is here for. From restaurant reservations to last-minute flights and sold-out events — she handles it all personally. What's the best way to reach you so she can follow up?";
  if (/who|wie|about emy|over emy|experience|background|aviation|achtergrond/.test(t))
    return "Emy spent ten years in private aviation, where she learned exactly what exceptional service looks like. She started EMY to bring that same level of care to people who expect more. Want to connect with her directly? Just share your email or phone.";
  if (/where|waar|antwerp|antwerpen|belgi|based|location/.test(t))
    return "Emy is based in Antwerp but works globally — wherever you need her. Could I take your contact details so she can reach out?";
  if (/how.*work|hoe.*werk|wat.*is|what.*is|explain|uitleg|more info|meer info/.test(t))
    return "EMY is a personal concierge membership — one dedicated contact who handles everything for you, whenever you need it. Think of it as always having the right person on the phone. I'd love to get you in touch with Emy directly — email or phone?";
  if (/\b(hi|hello|hey|hoi|hallo|goeie|dag|good)\b/.test(t))
    return "Hi! Great to hear from you. Feel free to ask me anything about EMY — or if you'd like Emy to reach out personally, just share your email or phone number.";
  if (attemptCount >= 2)
    return "I just need your email address or phone number and Emy will take it from there!";
  return "Thanks for reaching out! To make sure Emy can get back to you personally, could I take your email address or phone number?";
}

// Send collected conversation data to emy@ask-emy.com (FormSubmit – no backend needed)
async function sendToEmy(data) {
  try {
    await fetch("https://formsubmit.co/ajax/emy@ask-emy.com", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ _subject: "Nieuw contact via ask-emy.com", _captcha: "false", _template: "table", ...data }),
    });
  } catch (e) {
    console.warn("email send failed:", e?.message || e);
  }
}

// All site copy lives here. Edit these values to update the live site
// (commit + push → auto-deploys in ~30s). The admin panel no longer edits copy.
const DEFAULT_COPY = {
  greeting: "Hi! How can I help you today?",
  taglineLine1: "Lifestyle Membership",
  taglineLine2: "Lifestyle Management",
  labelWho: "Who is Emy.",
  whoPhoto: "/emy-who.jpg",
  whoP1: "My name is Emy. After ten years in private aviation, I know what is expected — and what it takes to deliver.",
  whoP2: "I understand the standards, the discretion, the details that matter.",
  whoP3: "Alongside that, travel has always been my passion. I've been lucky enough to explore some of the most extraordinary corners of the world, and that curiosity for discovering something special has never really faded. Today, I get to put that same passion to work for my clients: finding the places, people, and details that make an experience unforgettable. There's nothing I love more than arranging it all, down to the last detail, so you don't have to.",
  whoP4: "That's why I started EMY — a Lifestyle Membership for people who expect more. Based in Antwerp. Connected globally.",
  labelWhere: "Where is Emy.",
  locationPhoto: "/emy-location.jpg",  // ← paste a photo URL here to show it in the Where section
  labelTalk: "Talk to Emy.",
  labelAbout: "About Emy.",
  aboutP1: "Some things are better left to someone who truly knows you.",
  aboutP2: "A discreet, personal lifestyle membership for entrepreneurs, families and individuals. One dedicated point of contact. Whatever you need, handled.",
  aboutP3: "Personal. Discreet. And over time, effortless, because we learn your preferences, your standards, your life.",
  aboutP4: "Not a service. A relationship.",
  membershipTitle: "Membership",
  membershipSub: "Choose what fits your life.",
  membershipSolo: "Solo",
  membershipSoloPrice: "€ 175 / month excl. VAT",
  membershipSoloSub: "For individuals who want one person to handle it all.",
  membershipSoloDesc: "One dedicated contact. Available when you need it.",
  membershipFamily: "Family",
  membershipFamilyPrice: "On request",
  membershipFamilySub: "For families with a full schedule and high expectations.",
  membershipFamilyDesc: "Multiple people, multiple properties, multiple needs — handled by one person who knows your family. Every family is different. Let's talk about what works for yours.",
  membershipBusiness: "Business",
  membershipBusinessPrice: "Tailored to your needs",
  membershipBusinessSub: "For entrepreneurs, executives, and their teams.",
  membershipBusinessDesc: "Whether it's travel for your management team, client entertainment, or personal support for your key people — I build a setup that fits your business. No standard packages. Just what you actually need.",
  membershipCta1: "Not sure which membership fits? One conversation is usually enough to find out.",
  membershipCta2: "Get in touch.",
  price: "",
};

const WA_NUMBER_INTL = "+32471481010";

const FOR_WHOM = [
  { icon:"ti-briefcase", title:"Entrepreneurs & executives", desc:"Your agenda is your most valuable asset. Let me protect it." },
  { icon:"ti-plane",     title:"Frequent travellers",        desc:"From private aviation to hotel suites — every detail arranged before you ask." },
  { icon:"ti-users",     title:"Families",                   desc:"Complex schedules, multiple properties, children — one person handles it all." },
  { icon:"ti-world",     title:"Expats in Antwerp",          desc:"New to Belgium and Antwerp — one person who already knows the city, from opening a bank account to finding the best table in town." },
  { icon:"ti-building-bank", title:"Private banking clients",desc:"Referred by your wealth manager. Expects the same level of service in daily life." },
  { icon:"ti-star",      title:"Those who simply know",      desc:"You know what you want. You just need someone to make it happen." },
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
// `examples` and `photos` start empty — add any time:
//   examples: ["A short, concrete case you want to show visitors."],
//   examples: [{ title:"Case: Iceland", text:["First paragraph.", "Second paragraph."] }],
//   faqs: [{ q:"How far in advance should I book?", a:"As last-minute as needed..." }],
//   photos: ["/services/<slug>/photo-1.jpg"],   ← drop the image file in /public/services/<slug>/ first
//   affiliation: { text:"...", logo:"/file.png", logoAlt:"...", caption:"..." }   ← partner block with logo (see hotels)
const WHAT_I_DO = [
  { slug:"flights",             icon:"ti-plane",        title:"Flights, private jets & helicopters", pageTitle:"Flights", subtitle:"Scheduled, chartered & beyond", desc:"Scheduled, chartered & beyond", seoTitle:"Private Jet Charter Antwerp | EMY", seoDesc:"Private jet, helicopter and scheduled flight bookings, arranged personally. EMY is your dedicated aviation concierge in Antwerp — chartered flights, hot air balloons and more.", longDesc:"Whether it's a seat on a scheduled flight, a fully chartered private jet, a helicopter transfer that skips the traffic altogether, or a hot air balloon ride, we arrange it. A last-minute change or a last-minute trip, we take care of it. Over ten years of aviation expertise, and a worldwide network to match.", examples:[], faqs:[
    { q:"How far in advance do I need to book?", a:"As last-minute as needed, EMY specialises in fast turnarounds, though for peak periods, booking ahead secures the best options." },
    { q:"Can you also book scheduled (non-private) flights?", a:"Yes, from a single seat on a scheduled flight to a fully chartered aircraft, whatever fits the trip." },
    { q:"Does this work worldwide?", a:"Yes, wherever you're headed, EMY works with a global network of operators." },
    { q:"What if my flight changes or gets cancelled?", a:"EMY handles last-minute changes personally, so you never have to sort it out yourself." },
    { q:"What if I need a flight within just a few hours?", a:"You can reach me 24/7 for exactly this kind of situation. After ten years in private aviation, I know how to move fast and call on the right network to make it happen." },
    { q:"Can I combine this with my own airline miles or loyalty programs?", a:"Yes, EMY works around your existing memberships wherever possible." },
  ], photos:["/services/flights/victoria-falls-1.jpg","/services/flights/hot-air-balloon-1.jpg","/services/flights/jet-dog-1.jpg"] },
  { slug:"hotels",               icon:"ti-map",          title:"Hotels & travel",            desc:"Travel designed around you, start to finish.", seoTitle:"Luxury Travel Designer Antwerp & Belgium | EMY", seoDesc:"Full trip planning from a personal travel designer: flights, hotels, transfers, restaurant reservations and on-the-ground activities, planned by someone with years of experience in the travel industry.", longDesc:["Every trip fully planned, from the airport transfer and reserved parking to booked tickets, hotels, on-the-ground activities, and restaurant reservations.", "I've traveled for years myself and come from the travel industry, so planning a trip is something I do with real passion. I see membership as a relationship we build together: with every trip, I get to know the client and their family a little better, and understand exactly what they want. Less explaining for them, more enjoyment."], examples:[{ title:"Case: Iceland", text:["One phone call was enough to paint the picture: a love for nature, young children who could manage no more than a few hours of walking a day, and a soft spot for boutique hotels. From there, EMY took over, a fully tailored proposal with the most stunning houses, each perfectly matched to Iceland's landscape, activities for parents and children alike, and restaurant reservations throughout. A few messages later, it was approved, and everything was arranged and booked by EMY.", "But that's not where it ends. Throughout the trip, EMY stayed closely involved: coordinating every detail, making sure everything was in place, with follow-up during the trip and after."] }], photos:[], affiliation:{ text:"EMY members benefit from exclusive privileges at partner hotels worldwide, as EMY is an affiliate of Little Emperors.", logo:"/little-emperors-myler.png", logoAlt:"Little Emperors MyLER", caption:"Powered by Little Emperors" } },
  { slug:"transfers",            icon:"ti-car",          title:"Transfers",                  desc:"Wherever, whenever", seoTitle:"Chauffeur & Transfer Service Antwerp | EMY", seoDesc:"Reliable, discreet transfers in Antwerp and beyond — airport rides, chauffeurs, and last-minute transport, arranged personally by EMY.", longDesc:"Whether it's a last-minute transfer, someone to pick up your car, a ride to the airport, or a safe way home after a night out, we arrange it. Always reliable, always discreet.", examples:[], photos:[] },
  { slug:"gastronomy",           icon:"ti-chef-hat",     title:"Gastronomy",                 desc:"From restaurant reservations to a private chef at home, we take care of it.", seoTitle:"Restaurant Reservations & Private Chef Antwerp | EMY", seoDesc:"Restaurant reservations, private chefs and on-site catering, arranged by EMY — your personal concierge for dining in Antwerp and while travelling.", longDesc:"Restaurant reservations, taken care of. EMY handles the booking so you don't have to, and keeps track of new openings and hidden gems wherever your travels take you. The experience can come to you too, from a curated menu delivered to your door to a private chef in your own kitchen.", requestTypes:["Restaurant reservations","Restaurant recommendations for your travel destination","On-site catering","Private chef at home"], examples:[], photos:[] },
  { slug:"entertainment-sport",  icon:"ti-confetti",     title:"Entertainment & sport",       desc:"Tickets to the match, the concert, or the show you don't want to miss, anywhere in the world.", seoTitle:"VIP Concert & Sports Tickets | EMY Concierge Antwerp", seoDesc:"Tickets to sold-out concerts, football matches, F1 races and Grand Slams, arranged by EMY, your personal concierge in Antwerp.", longDesc:"From a seat at the match to front row at a concert, EMY arranges access to the events worth showing up for.", requestTypes:["Football matches","World Cups & European Championships","Olympic Games","Grand Slams and other tennis tournaments","Formula 1 races","Concerts","Theatre shows and musicals"], examples:[], photos:[] },
  { slug:"personal-shopping",    icon:"ti-shopping-bag", title:"Personal shopping",          desc:"From a specific timepiece to a full wardrobe refresh. We find it, source it, and deliver it.", seoTitle:"Personal Shopping Concierge Antwerp | EMY", seoDesc:"Gift sourcing, personal shopping and styling in Antwerp — EMY finds it, sources it, and delivers it.", longDesc:"Never have to shop alone again. EMY helps you choose the right gift, tracks down that one item you've been searching for, or brings in a personal shopper to refresh your wardrobe from top to bottom.", requestTypes:["Gift selection & sourcing","Sourcing a specific item","Personal shopping for a new wardrobe","Styling with a personal shopper"], examples:[], photos:[] },
  { slug:"yachts",               icon:"ti-sailboat",     title:"Yachts & boat charters",     desc:"From a day on the water to a week at sea, or even a yacht of your own, fully arranged by the best in the industry.", seoTitle:"Luxury Yacht Charter Belgium | EMY", seoDesc:"Day charters, weekly yacht charters and yacht purchases, arranged by EMY with the best names in the industry.", longDesc:"From a day on the water in Ibiza to a full week at sea, or even the purchase of your own yacht, EMY works with the best names in the industry to arrange it. The right boat, the right crew, and every detail in between, fully taken care of.", requestTypes:["Day charters","Weekly yacht charters","Crewed yachts","Yacht purchases","Charters worldwide"], examples:[], photos:[] },
  { slug:"business",             icon:"ti-briefcase",    title:"Business",                   desc:"From meeting rooms to client dinners, EMY takes care of the details around your business too.", seoTitle:"Corporate Concierge Services Antwerp | EMY", seoDesc:"Meeting rooms, business travel, client dinners and corporate hosting in Antwerp, arranged by EMY on behalf of your company.", longDesc:"From meeting rooms to a client's arrival, EMY takes care of the details around your business too. A table for a client dinner, tickets for a work trip, a day out for the team, or someone to receive your client the moment they walk through the door, all arranged in your company's name.", requestTypes:["Meeting room bookings","Restaurant reservations for business dinners & lunches","Travel arrangements for work trips","Company outings","Client reception & hosting"], examples:[], photos:[] },
];

// ── Logo ──────────────────────────────────────────────────────────────────────
function Logo({ width = 210 }) {
  const LW=74,LH=60,LS=14,SW=6;
  const ex=0,mx=LW+LS,yx=2*(LW+LS);
  const ax=mx+LW/2,ay=LH*0.45,jx=yx+LW/2,jy=LH*0.48;
  const pxPos=yx+LW+LS,pSq=SW*1.9,tw=pxPos+pSq;
  const sc=width/tw,sp=SW*sc,pad=sp*1.2;
  const tx=u=>u*sc,ty=u=>(LH-u)*sc;
  const j={stroke:"#fff",strokeWidth:sp,fill:"none",strokeLinecap:"square",strokeLinejoin:"miter",strokeMiterlimit:10};
  return (
    <svg viewBox={`${-pad} ${-pad} ${tw*sc+pad*2} ${LH*sc+pad*2}`} width={width} style={{display:"block"}}>
      <polyline points={`${tx(ex+LW)},${ty(0)} ${tx(ex)},${ty(0)} ${tx(ex)},${ty(LH)} ${tx(ex+LW)},${ty(LH)}`} {...j}/>
      <line x1={tx(ex)} y1={ty(LH*.5)} x2={tx(ex+LW*.70)} y2={ty(LH*.5)} {...j}/>
      <polyline points={`${tx(mx)},${ty(0)} ${tx(mx)},${ty(LH)} ${tx(ax)},${ty(LH-ay)} ${tx(mx+LW)},${ty(LH)} ${tx(mx+LW)},${ty(0)}`} {...j}/>
      <polyline points={`${tx(yx)},${ty(0)} ${tx(jx)},${ty(jy)} ${tx(jx)},${ty(LH)}`} {...j}/>
      <line x1={tx(yx+LW)} y1={ty(0)} x2={tx(jx)} y2={ty(jy)} {...j}/>
      <rect x={tx(pxPos)} y={ty(pSq)} width={pSq*sc} height={pSq*sc} fill="#fff"/>
    </svg>
  );
}

// ── Scroll fade ───────────────────────────────────────────────────────────────
function useInView() {
  const ref = useRef(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) setV(true); }, { threshold:0.08 });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, v];
}
function Section({ children, delay=0 }) {
  const [ref, v] = useInView();
  return (
    <div ref={ref} style={{ opacity:v?1:0, transform:v?"translateY(0)":"translateY(10px)", transition:`opacity 0.8s ease ${delay}s, transform 0.8s ease ${delay}s` }}>
      {children}
    </div>
  );
}
function Rule() {
  return <div style={{ height:0, margin:"40px 0 0" }}/>;
}
function Label({ children }) {
  return <div style={{ fontSize:10, letterSpacing:"0.22em", color:"rgba(255,255,255,0.38)", textTransform:"uppercase", marginBottom:24, fontWeight:400, fontFamily:"'Space Mono','Courier New',monospace" }}>{children}</div>;
}

// ── Contact links (reused on the talk section and every service page) ─────────
function ContactLinks() {
  const linkStyle = { display:"flex", alignItems:"center", gap:12, padding:"14px 20px", border:"1px solid rgba(255,255,255,0.15)", color:"rgba(255,255,255,0.85)", textDecoration:"none", fontSize:12, letterSpacing:"0.14em", textTransform:"uppercase", fontWeight:700, fontFamily:"inherit" };
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <a href="https://wa.me/32471481010" target="_blank" rel="noreferrer" style={linkStyle}>
        <i className="ti ti-brand-whatsapp" style={{ fontSize:18 }}/> WhatsApp
        <i className="ti ti-external-link" style={{ fontSize:13, marginLeft:"auto", opacity:0.45 }}/>
      </a>
      <a href="mailto:emy@ask-emy.com" style={linkStyle}>
        <i className="ti ti-mail" style={{ fontSize:18 }}/> emy@ask-emy.com
        <i className="ti ti-external-link" style={{ fontSize:13, marginLeft:"auto", opacity:0.45 }}/>
      </a>
    </div>
  );
}

// Renders one or more paragraphs — `content` can be a single string or an array of strings.
function Paragraphs({ content, style }) {
  const paras = Array.isArray(content) ? content : [content];
  return paras.map((p, i) => (
    <p key={i} className="emy-body" style={{ ...style, marginBottom: i < paras.length - 1 ? 18 : 0 }}>{p}</p>
  ));
}

// ── Service detail page (/what-we-do/<slug>) ────────────────────────────────────
function ServiceDetail({ service, onBack }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    if (service) {
      setMeta(service.seoTitle || service.title, service.seoDesc || HOME_DESC);
      setFaqSchema(service.faqs);
    }
    return () => setFaqSchema(null);
  }, [service?.slug]);
  if (!service) return null;
  return (
    <div className="emy-section" style={{ paddingBottom:120 }}>
      <Section>
        <button onClick={onBack} style={{ background:"none", border:"none", cursor:"pointer", padding:0, marginBottom:40, display:"flex", alignItems:"center", gap:8, fontSize:11, letterSpacing:"0.18em", textTransform:"uppercase", color:"rgba(255,255,255,0.45)", fontFamily:"inherit" }}>
          <i className="ti ti-arrow-left" style={{ fontSize:14 }}/> What we do.
        </button>

        <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:service.subtitle ? 10 : 24 }}>
          <i className={`ti ${service.icon}`} style={{ fontSize:26, color:"rgba(255,255,255,0.4)" }}/>
          <h1 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:300, fontSize:28, letterSpacing:"0.01em", color:"rgba(255,255,255,0.92)" }}>{service.pageTitle || service.title}</h1>
        </div>
        {service.subtitle && (
          <div style={{ fontSize:13, letterSpacing:"0.08em", color:"rgba(255,255,255,0.4)", fontFamily:"'Montserrat',sans-serif", marginBottom:24 }}>{service.subtitle}</div>
        )}
        <div style={{ marginBottom:48 }}>
          <Paragraphs content={service.longDesc || service.desc} style={{ color:"rgba(255,255,255,0.55)" }}/>
        </div>

        {service.affiliation && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:40, marginBottom:48 }}>
            <Paragraphs content={service.affiliation.text} style={{ color:"rgba(255,255,255,0.55)" }}/>
            <img src={service.affiliation.logo} alt={service.affiliation.logoAlt} style={{ width:160, height:"auto", display:"block", marginTop:32 }}/>
            <div style={{ marginTop:14, fontSize:10, letterSpacing:"0.22em", textTransform:"uppercase", color:"rgba(255,255,255,0.38)", fontFamily:"'Space Mono','Courier New',monospace" }}>{service.affiliation.caption}</div>
          </div>
        )}

        {service.requestTypes?.length > 0 && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:40, marginBottom:48 }}>
            <Label>Types of requests.</Label>
            <ul style={{ listStyle:"none", display:"flex", flexDirection:"column", gap:12 }}>
              {service.requestTypes.map((r, i) => (
                <li key={i} className="emy-body" style={{ color:"rgba(255,255,255,0.55)", display:"flex", gap:10 }}>
                  <span style={{ color:"rgba(255,255,255,0.3)" }}>—</span>{r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {service.examples?.length > 0 && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:40, marginBottom:48 }}>
            <Label>Examples.</Label>
            <div style={{ display:"flex", flexDirection:"column", gap:32 }}>
              {service.examples.map((ex, i) => {
                const item = typeof ex === "string" ? { text: ex } : ex;
                return (
                  <div key={i}>
                    {item.title && <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.72)", marginBottom:10 }}>{item.title}</div>}
                    <Paragraphs content={item.text} style={{ color:"rgba(255,255,255,0.5)" }}/>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {service.photos?.length > 0 && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:40, marginBottom:48 }}>
            <Label>Gallery.</Label>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:16 }}>
              {service.photos.map((src, i) => (
                <img key={i} src={src} alt={`${service.title} ${i+1}`} style={{ width:"100%", height:"auto", display:"block" }}/>
              ))}
            </div>
          </div>
        )}

        {service.faqs?.length > 0 && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:40, marginBottom:48 }}>
            <Label>FAQ.</Label>
            <div style={{ display:"flex", flexDirection:"column", gap:28 }}>
              {service.faqs.map((f, i) => (
                <div key={i}>
                  <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.72)", marginBottom:8 }}>{f.q}</div>
                  <Paragraphs content={f.a} style={{ color:"rgba(255,255,255,0.5)" }}/>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop:32, borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:72 }}>
          <Label>Talk to Emy.</Label>
          <p style={{ fontSize:13, lineHeight:1.85, color:"rgba(255,255,255,0.45)", marginBottom:32 }}>
            No forms, no waiting. Reach out directly — and within 24 hours you will know if we are a good match.
          </p>
          <ContactLinks/>
        </div>
      </Section>
    </div>
  );
}

// ── Chat ──────────────────────────────────────────────────────────────────────
// Phases:
//   "collecting"   greeting shown, smart replies, keeps asking until email/phone found
//   "done"         contact captured, email sent to emy@ask-emy.com
function EmyChat({ greeting }) {
  const GREETING = greeting || DEFAULT_COPY.greeting;
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [phase, setPhase]       = useState("collecting");
  const attemptRef = useRef(0);
  const docIdRef   = useRef(null);
  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);

  useEffect(() => {
    setMessages([{ role:"emy", text: GREETING, ts: Date.now() }]);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:"smooth", block:"nearest" });
  }, [messages, loading]);

  async function persist(allMessages, extra = {}) {
    try {
      const base = {
        messages: allMessages.map(m => ({ role:m.role, text:m.text, ts:m.ts })),
        updatedAt: serverTimestamp(),
        ...extra,
      };
      if (!docIdRef.current) {
        const ref = await addDoc(collection(db, "requests"), { ...base, createdAt: serverTimestamp() });
        docIdRef.current = ref.id;
      } else {
        await updateDoc(doc(db, "requests", docIdRef.current), base);
      }
    } catch (e) {
      console.warn("requests save failed:", e?.message || e);
    }
  }

  async function reply(withUser, botText, nextPhase, extra = {}) {
    await new Promise(r => setTimeout(r, 420 + Math.random()*280));
    const all = [...withUser, { role:"emy", text:botText, ts: Date.now() }];
    setMessages(all);
    setLoading(false);
    setPhase(nextPhase);
    persist(all, { phase: nextPhase, ...extra });
    setTimeout(() => inputRef.current?.focus(), 40);
  }

  async function send() {
    if (!input.trim() || loading || phase === "done") return;
    const userText = input.trim();
    setInput("");
    const withUser = [...messages, { role:"user", text:userText, ts: Date.now() }];
    setMessages(withUser);
    setLoading(true);

    // Check if this message contains an email or phone number
    const contact = extractContactInfo(userText);
    if (contact) {
      const transcript = withUser
        .map(m => `${m.role === "emy" ? "EMY" : "VISITOR"}: ${m.text}`)
        .join("\n");
      sendToEmy({
        "Contact": contact.value,
        "Method": contact.method,
        "Conversation": transcript,
      });
      await reply(withUser, "Perfect, got it! Emy will be in touch with you shortly.", "done", { contact: contact.value, method: contact.method, completed: true });
      return;
    }

    // No contact info yet — give a smart response and ask again
    attemptRef.current += 1;
    const botText = smartReply(userText, attemptRef.current);
    await reply(withUser, botText, "collecting", { attempt: attemptRef.current });
  }

  return (
    <div>
      {/* Messages */}
      <div style={{ marginBottom:22, display:"flex", flexDirection:"column", gap:22, maxHeight:260, overflowY:"auto" }}>
        {messages.map((m, i) => {
          const isUser = m.role === "user";
          return (
            <div key={i} style={{
              display:"flex", flexDirection:"column",
              alignItems: isUser ? "flex-end" : "flex-start",
              gap:6, animation:"msgIn 0.35s ease forwards",
            }}>
              <div style={{ fontSize:9, letterSpacing:"0.32em", color:"rgba(255,255,255,0.45)", textTransform:"uppercase", fontWeight:700 }}>
                {isUser ? "you" : "emy"}
              </div>
              <div style={{
                maxWidth:"88%", fontSize:15, lineHeight:1.7,
                color: isUser ? "rgba(255,255,255,0.98)" : "rgba(255,255,255,0.62)",
                textAlign: isUser ? "right" : "left",
                letterSpacing:"0.01em",
              }}>
                {m.text}
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-start", gap:6 }}>
            <div style={{ fontSize:9, letterSpacing:"0.32em", color:"rgba(255,255,255,0.45)", textTransform:"uppercase", fontWeight:700 }}>emy</div>
            <div style={{ display:"flex", gap:5, padding:"6px 0" }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width:3, height:3, borderRadius:"50%", background:"rgba(255,255,255,0.45)", animation:"dotPulse 1.2s ease-in-out infinite", animationDelay:`${i*0.2}s` }}/>
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>

      {/* Input */}
      {phase !== "done" ? (
        <div style={{ display:"flex", alignItems:"center", borderBottom:"1px solid rgba(255,255,255,0.14)", paddingBottom:10, gap:10 }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key==="Enter" && send()}
            placeholder="type here"
            disabled={loading}
            style={{
              flex:1, background:"transparent", border:"none", outline:"none",
              color:"rgba(255,255,255,0.95)", fontFamily:"inherit", fontSize:15,
              letterSpacing:"0.01em", caretColor:"rgba(255,255,255,0.6)",
            }}
          />
          <button onClick={send} disabled={loading||!input.trim()} style={{
            background:"transparent", border:"none",
            cursor:input.trim()&&!loading?"pointer":"default",
            color:"rgba(255,255,255,0.7)", fontSize:18,
            opacity:input.trim()&&!loading?1:0.25, transition:"opacity 0.15s",
            fontFamily:"inherit", padding:"0 2px",
          }}>→</button>
        </div>
      ) : (
        <div style={{ fontSize:9, letterSpacing:"0.3em", color:"rgba(255,255,255,0.32)", textTransform:"uppercase", paddingTop:6 }}>
          message received.
        </div>
      )}
    </div>
  );
}

// Hidden admin link: clicking the word "management" in the tagline navigates
// to #/admin. Styled identically to surrounding text — only cursor hints at it.
function renderWithAdminLink(text) {
  const goAdmin = (e) => { e?.preventDefault?.(); window.location.hash = "#/admin"; };
  const m = (text || "").match(/^(.*?)(\bmanagement\b)(.*)$/i);
  const linkStyle = { cursor: "pointer", color: "inherit", textDecoration: "none" };
  if (m) {
    const [, before, word, after] = m;
    return (
      <>
        {before}
        <a href="#/admin" onClick={goAdmin} style={linkStyle}>{word}</a>
        {after}
      </>
    );
  }
  // Fallback: whole second line becomes the hidden link.
  return <a href="#/admin" onClick={goAdmin} style={linkStyle}>{text}</a>;
}

// A service page lives at /what-we-do/<slug>; everything else is the home page.
// Real URLs (not #hash) so each page is crawlable and indexable on its own.
function parseRoute(pathname) {
  const m = (pathname || "").match(/^\/what-we-do\/([a-z0-9-]+)\/?$/);
  return m ? { name:"service", slug:m[1] } : { name:"home" };
}

const HOME_TITLE = "EMY. — Lifestyle Membership Antwerp";
const HOME_DESC  = "A discreet, personal lifestyle membership for entrepreneurs, families and individuals. One dedicated point of contact. Based in Antwerp, connected globally.";

// Updates <title>, meta description and the canonical link for the current page.
// Keep HOME_TITLE/HOME_DESC in sync with the defaults in index.html.
function setMeta(title, description) {
  document.title = title;
  let desc = document.querySelector('meta[name="description"]');
  if (!desc) { desc = document.createElement("meta"); desc.setAttribute("name", "description"); document.head.appendChild(desc); }
  desc.setAttribute("content", description);
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement("link"); canonical.setAttribute("rel", "canonical"); document.head.appendChild(canonical); }
  canonical.setAttribute("href", `https://ask-emy.com${window.location.pathname}`);
}

// Adds/removes FAQPage structured data so Google can show FAQ rich results.
// Pass null/empty to clear it (e.g. when leaving a service page).
function setFaqSchema(faqs) {
  let el = document.getElementById("faq-schema");
  if (!faqs || faqs.length === 0) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "faq-schema";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: Array.isArray(f.a) ? f.a.join(" ") : f.a },
    })),
  });
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [mounted, setMounted] = useState(false);
  const [locations, setLocations] = useState(DEFAULT_LOCATIONS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const copy = DEFAULT_COPY;

  const aboutRef = useRef(null);
  const whatRef  = useRef(null);
  const whoRef   = useRef(null);
  const talkRef  = useRef(null);
  const pendingScroll = useRef(null); // menu key to scroll to once the home page is back

  useEffect(() => { setTimeout(() => setMounted(true), 80); window.scrollTo(0, 0); }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (route.name === "home") setMeta(HOME_TITLE, HOME_DESC);
  }, [route.name]);

  // Client-side navigation to a real URL (pushes history, no full page reload).
  const navigate = (path) => {
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    setRoute(parseRoute(path));
  };

  const scrollToKey = (key, behavior) => {
    if (key === "landing") { window.scrollTo({ top: 0, behavior }); return; }
    const refs = { about: aboutRef, what: whatRef, who: whoRef, talk: talkRef };
    refs[key]?.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (route.name === "home" && pendingScroll.current) {
      const key = pendingScroll.current;
      pendingScroll.current = null;
      requestAnimationFrame(() => scrollToKey(key, "instant"));
    }
  }, [route]);

  const goTo = (key) => {
    setMenuOpen(false);
    if (route.name === "service") { pendingScroll.current = key; navigate("/"); return; }
    scrollToKey(key, window.innerWidth <= 680 ? "smooth" : "instant");
  };

  const backFromService = () => goTo("what");

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, "meta", "current"));
        if (snap.exists()) {
          const d = snap.data();
          const current = d.city ? [{ city: d.city, country: d.country || "" }] : [];
          const trail = Array.isArray(d.trail) ? d.trail : [];
          const combined = [...current, ...trail].slice(0, 10);
          if (combined.length) setLocations(combined);
        }
      } catch (e) {
        console.warn("location fetch failed:", e?.message || e);
      }
    })();
  }, []);

  const baseStyle = { background:"#0d0c0a", minHeight:"100vh", fontFamily:"'Space Mono','Courier New',monospace", color:"#fff" };
  const globalCss = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Montserrat:wght@300;400&display=swap');
    @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css');
    *{box-sizing:border-box;margin:0;padding:0;}
    html,body{background:#0d0c0a;overflow-x:hidden;}
    @keyframes fadeIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
    @keyframes blink{0%,100%{opacity:1;}50%{opacity:0.2;}}
    @keyframes dotPulse{0%,100%{opacity:0.15;}50%{opacity:0.65;}}
    @keyframes msgIn{from{opacity:0;transform:translateY(4px);}to{opacity:1;transform:translateY(0);}}
    @keyframes caretBlink{0%,50%{opacity:0.9;}51%,100%{opacity:0;}}
    .emy-caret{display:inline-block;margin-left:2px;color:rgba(255,255,255,0.55);animation:caretBlink 1s step-end infinite;}
    input::placeholder,textarea::placeholder{color:rgba(255,255,255,0.3);}
    ::-webkit-scrollbar{width:0;}
    ::selection{background:rgba(255,255,255,0.12);}
    .emy-topbar{position:fixed;top:0;left:0;right:0;z-index:50;padding:20px 32px 32px;text-align:right;background:linear-gradient(to bottom,rgba(13,12,10,0.97) 40%,rgba(13,12,10,0.6) 75%,transparent);pointer-events:none;}
    .emy-topbar>*{pointer-events:auto;}
    .emy-hamburger{position:fixed;top:24px;left:24px;z-index:200;}
    .ti{font-size:20px;color:rgba(255,255,255,0.45);}
    .emy-section{max-width:1080px;margin:0 auto;padding:100px 72px 80px;}
    .emy-divider{max-width:1080px;margin:0 auto;padding:0 72px;}
    .emy-for-whom-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;border:1px solid rgba(255,255,255,0.06);}
    .emy-photo{width:100%;height:auto;display:block;}
    @media(min-width:681px){.emy-photo{max-width:480px;}}
    .emy-body{font-size:14px;line-height:1.9;color:rgba(255,255,255,0.65);}
    .emy-section p{font-size:14px;line-height:1.9;}
    @media(min-width:681px){
      .emy-body{font-size:17px;line-height:1.9;}
      .emy-section p{font-size:17px;line-height:1.9;}
      .emy-section .emy-item-title{font-size:17px;}
    }
    @media(max-width:680px){
      .emy-section{padding:90px 28px 70px;}
      .emy-divider{padding:0 28px;}
      .emy-for-whom-grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));}
      .emy-menu-item-label{font-size:24px!important;}
    }
    .emy-menu-item{opacity:0.82;transition:opacity 0.25s ease;}
    .emy-menu-item:hover{opacity:1;}
    .emy-menu-item:hover .emy-menu-item-label{color:#fff!important;transform:translateX(6px);}
  `;

  const HamburgerBtn = () => (
    <button onClick={() => setMenuOpen(o => !o)} className="emy-hamburger" style={{ background:"none", border:"none", cursor:"pointer", padding:8 }}>
      {menuOpen ? (
        <div style={{ width:22, height:22, position:"relative" }}>
          <div style={{ position:"absolute", top:"50%", left:0, width:"100%", height:1.5, background:"#fff", transform:"rotate(45deg)" }}/>
          <div style={{ position:"absolute", top:"50%", left:0, width:"100%", height:1.5, background:"#fff", transform:"rotate(-45deg)" }}/>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
          <div style={{ width:22, height:1.5, background:"#fff" }}/>
          <div style={{ width:22, height:1.5, background:"#fff" }}/>
          <div style={{ width:22, height:1.5, background:"#fff" }}/>
        </div>
      )}
    </button>
  );

  const MenuOverlay = () => (
    <div style={{ position:"fixed", inset:0, zIndex:100, background:"#0d0c0a", display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"stretch", overflowY:"auto", padding:"40px 28px" }}>
      <div style={{ maxWidth:480, margin:"0 auto", width:"100%" }}>
        {[
          { label:"For whom.", key:"about" },
          { label:"What we do.", key:"what" },
          { label:"Who is Emy.", key:"who" },
          { label:"Talk to Emy.", key:"talk" },
        ].map((item, i, arr) => (
          <button key={item.key} onClick={() => goTo(item.key)} className="emy-menu-item" style={{ display:"flex", alignItems:"baseline", gap:22, width:"100%", background:"none", border:"none", borderBottom: i < arr.length-1 ? "1px solid rgba(255,255,255,0.08)" : "none", cursor:"pointer", padding:"28px 4px", fontFamily:"inherit" }}
          >
            <span style={{ fontSize:11, letterSpacing:"0.18em", color:"rgba(255,255,255,0.28)", fontFamily:"'Space Mono','Courier New',monospace", flexShrink:0 }}>{String(i+1).padStart(2,"0")}</span>
            <span className="emy-menu-item-label" style={{ fontSize:32, letterSpacing:"0.01em", color:"rgba(255,255,255,0.9)", fontFamily:"'Montserrat',sans-serif", fontWeight:300, transition:"color 0.25s ease, transform 0.25s ease" }}>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const TopBar = () => (
    <div className="emy-topbar">
      <button onClick={() => goTo("landing")} style={{ background:"none", border:"none", cursor:"pointer", display:"block", marginLeft:"auto" }}>
        <Logo width={110}/>
      </button>
      <span style={{ display:"none" }}>{renderWithAdminLink(copy.taglineLine2)}</span>
    </div>
  );

  const Divider = () => <div className="emy-divider"><div style={{ height:1, background:"rgba(255,255,255,0.06)" }}/></div>;

  return (
    <div style={baseStyle}>
      <style>{globalCss}</style>
      <HamburgerBtn/>
      <TopBar/>
      {menuOpen && <MenuOverlay/>}

      {route.name === "service" ? (
        <ServiceDetail service={WHAT_I_DO.find(s => s.slug === route.slug)} onBack={backFromService}/>
      ) : (
      <>
      {/* ── Landing ── */}
      <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", opacity:mounted?1:0, transition:"opacity 1s ease" }}>
        <div style={{ textAlign:"center" }}>
          <Logo width={420}/>
          <div style={{ marginTop:20, fontSize:26, fontFamily:"'Montserrat',sans-serif", fontWeight:300, letterSpacing:"0.06em", color:"rgba(255,255,255,0.32)" }}>
            Stop arranging. Start living.
          </div>
        </div>
      </div>

      <Divider/>

      {/* ── About ── */}
      <div ref={aboutRef} className="emy-section">
        <Section>
          <Label>{copy.labelAbout}</Label>
          <div className="emy-body" style={{ marginBottom:56 }}>
            <p style={{ marginBottom:18 }}>{copy.aboutP1}</p>
            <p style={{ marginBottom:18 }}>{copy.aboutP2}</p>
            <p style={{ marginBottom:18 }}>{copy.aboutP3}</p>
            <p style={{ marginBottom:0, color:"rgba(255,255,255,0.35)" }}>{copy.aboutP4}</p>
          </div>

          {/* For Whom */}
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:48, marginBottom:56 }}>
            <Label>For whom.</Label>
            <p style={{ lineHeight:1.85, color:"rgba(255,255,255,0.65)", marginBottom:6 }}>
              A lifestyle membership for those who expect more.
            </p>
            <p style={{ lineHeight:1.85, color:"rgba(255,255,255,0.65)", marginBottom:32 }}>
              Because your time is better spent elsewhere.
            </p>
            <div className="emy-for-whom-grid">
              {FOR_WHOM.map((p, i) => (
                <div key={i} style={{ padding:"22px 18px", borderRight:"1px solid rgba(255,255,255,0.08)", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
                  <i className={`ti ${p.icon}`} style={{ fontSize:16, color:"rgba(255,255,255,0.32)", display:"block", marginBottom:10 }}/>
                  <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.72)", marginBottom:6 }}>{p.title}</div>
                  <p style={{ color:"rgba(255,255,255,0.38)" }}>{p.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* What we do */}
          <div ref={whatRef} style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:48, marginBottom:56 }}>
            <Label>What we do.</Label>
            <p style={{ fontSize:15, color:"rgba(255,255,255,0.72)", marginBottom:24, lineHeight:1.85 }}>
              Everything that costs you time.
            </p>
            <div style={{ display:"flex", flexDirection:"column" }}>
              {WHAT_I_DO.map((s, i) => (
                <a key={i} href={`/what-we-do/${s.slug}`} onClick={e => { e.preventDefault(); navigate(`/what-we-do/${s.slug}`); }} style={{ display:"flex", gap:18, padding:"22px 0", borderTop:"1px solid rgba(255,255,255,0.08)", textDecoration:"none", cursor:"pointer" }}>
                  <i className={`ti ${s.icon}`} style={{ fontSize:18, color:"rgba(255,255,255,0.35)", flexShrink:0, marginTop:4 }}/>
                  <div style={{ flex:1 }}>
                    <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.72)", marginBottom: s.desc ? 6 : 0 }}>{s.title}</div>
                    {s.desc && <p style={{ color:"rgba(255,255,255,0.42)" }}>{s.desc}</p>}
                  </div>
                  <i className="ti ti-chevron-right" style={{ fontSize:16, color:"rgba(255,255,255,0.25)", alignSelf:"center", flexShrink:0 }}/>
                </a>
              ))}
            </div>
            <p style={{ marginTop:24, fontSize:15, lineHeight:1.8, color:"rgba(255,255,255,0.35)", borderTop:"1px solid rgba(255,255,255,0.07)", paddingTop:20 }}>
              Don't see what you need? Ask anyway. If it can be arranged, we will arrange it.
            </p>
          </div>

          {/* Membership */}
          <div style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:48 }}>
            <Label>{copy.membershipTitle}</Label>
            <div style={{ display:"flex", flexDirection:"column" }}>
              {[
                { title: copy.membershipSolo,     price: copy.membershipSoloPrice,     sub: copy.membershipSoloSub,     desc: copy.membershipSoloDesc },
                { title: copy.membershipFamily,   price: copy.membershipFamilyPrice,   sub: copy.membershipFamilySub,   desc: copy.membershipFamilyDesc },
                { title: copy.membershipBusiness, price: copy.membershipBusinessPrice, sub: copy.membershipBusinessSub, desc: copy.membershipBusinessDesc },
              ].map((tier, i) => (
                <div key={i} style={{ borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:28, paddingBottom:28 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:10 }}>
                    <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.82)" }}>{tier.title}</div>
                    <div className="emy-item-title" style={{ color:"rgba(255,255,255,0.38)" }}>{tier.price}</div>
                  </div>
                  <p style={{ fontSize:15, lineHeight:1.8, color:"rgba(255,255,255,0.62)", marginBottom:8 }}>{tier.sub}</p>
                  <p style={{ fontSize:15, lineHeight:1.8, color:"rgba(255,255,255,0.38)" }}>{tier.desc}</p>
                </div>
              ))}
            </div>
            <div style={{ marginTop:8, paddingTop:28, borderTop:"1px solid rgba(255,255,255,0.07)" }}>
              <p style={{ fontSize:15, lineHeight:1.8, color:"rgba(255,255,255,0.45)", marginBottom:16 }}>{copy.membershipCta1}</p>
              <button onClick={() => goTo("talk")} style={{ background:"none", border:"none", cursor:"pointer", fontSize:11, letterSpacing:"0.22em", textTransform:"uppercase", color:"rgba(255,255,255,0.45)", fontFamily:"inherit", fontWeight:400, padding:0, textDecoration:"underline", textUnderlineOffset:4 }}>{copy.membershipCta2}</button>
            </div>
          </div>
        </Section>
      </div>

      <Divider/>

      {/* ── Who ── */}
      <div ref={whoRef} className="emy-section">
        <Section>
          <Label>{copy.labelWho}</Label>
          <div className="emy-body" style={{ marginBottom:40 }}>
            <p style={{ marginBottom:18 }}>{copy.whoP1}</p>
            <p style={{ marginBottom:18 }}>{copy.whoP2}</p>
            <p style={{ marginBottom:18 }}>{copy.whoP3}</p>
            <p style={{ marginBottom:0 }}>{copy.whoP4}</p>
          </div>
          {copy.whoPhoto && (
            <div>
              <img src={copy.whoPhoto} alt="Emy Engels" className="emy-photo"/>
              <div style={{ padding:"12px 28px 0", fontSize:10, letterSpacing:"0.2em", textTransform:"uppercase", color:"rgba(255,255,255,0.32)", fontFamily:"inherit" }}>Emy Engels</div>
            </div>
          )}
        </Section>
      </div>

      <Divider/>

      {/* ── Talk ── */}
      <div ref={talkRef} className="emy-section" style={{ paddingBottom:120 }}>
        <Section>
          <Label>{copy.labelTalk}</Label>
          <p style={{ fontSize:13, lineHeight:1.85, color:"rgba(255,255,255,0.45)", marginBottom:32 }}>
            No forms, no waiting. Reach out directly — and within 24 hours you will know if we are a good match.
          </p>
          <ContactLinks/>
        </Section>
      </div>
      </>
      )}
    </div>
  );
}
