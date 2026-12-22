import { useState, useEffect, useRef } from "react";
import Logo from "./Logo.jsx";
import { SERVICES, FOR_WHOM, MEMBERSHIPS, CONTACT, HOME_TITLE, HOME_DESC } from "./content.js";

// Copy lives in content.js, styling in site.css.
// PREVIEW is only for the shareable test version, which has no real URLs.
const PREVIEW = import.meta.env.MODE === "preview";
const asset = (p) => import.meta.env.BASE_URL + p.replace(/^\//, "");
const pathOf = (slug) => (PREVIEW ? `#${slug}` : `/what-we-do/${slug}`);
const homeHref = (id) => (PREVIEW ? `#${id}` : `/#${id}`);

const NAV = [
  ["what", "What we do"],
  ["whom", "For whom"],
  ["membership", "Membership"],
  ["who", "Who is Emy"],
  ["talk", "Talk to Emy"],
];

// Each service has a real URL, so Google can index it on its own.
export function findService(pathname) {
  const m = (pathname || "").match(/^\/what-we-do\/([a-z0-9-]+)\/?$/);
  return (m && SERVICES.find((s) => s.slug === m[1])) || null;
}
const current = () =>
  PREVIEW
    ? SERVICES.find((s) => s.slug === window.location.hash.slice(1)) || null
    : findService(window.location.pathname);

export function metaFor(service) {
  return service
    ? { title: service.seoTitle || service.title, desc: service.seoDesc || HOME_DESC, path: `/what-we-do/${service.slug}` }
    : { title: HOME_TITLE, desc: HOME_DESC, path: "/" };
}
export function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: [].concat(f.a).join(" ") },
    })),
  };
}

const Paras = ({ text, className }) => [].concat(text).map((p, i) => <p key={i} className={className}>{p}</p>);

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7" /></svg>
);

// `photo` shows the portrait: on service pages, not on the homepage or on
// pages that already have a photo of Emy (introPhoto).
function Talk({ photo }) {
  return (
    <section id="talk" className={photo ? "talk duo" : "talk"}>
      <div className="wrap">
        <h2>Talk to Emy.</h2>
        <p className="lead">Reach out directly, and within 24 hours you will know if we are a good match.</p>
        <div className="acts">
          <a className="btn" href={CONTACT.whatsapp} target="_blank" rel="noreferrer">WhatsApp Emy</a>
          <a className="btn line" href={CONTACT.phoneHref}>{CONTACT.phone}</a>
          <a className="btn line" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </div>
      </div>
      {photo && <img src={asset("/emy-talk.jpg")} alt="Emy, smiling, with warm lights behind her" loading="lazy" />}
    </section>
  );
}

function Home() {
  return (
    <>
      <h1 className="hero" aria-label="Stop arranging. Start living." style={{ font: "inherit", letterSpacing: 0 }}>
        <div><span>Stop<br />arranging.</span></div>
        <div className="live">
          <img src={asset("/emy-location.jpg")} alt="" fetchpriority="high" />
          <span>Start<br />living.</span>
        </div>
      </h1>

      <section id="what">
        <div className="wrap">
          <h2 className="wide">Some things are better left to someone who truly knows you.</h2>
          <div className="what">
            <p className="lead">A discreet, personal lifestyle membership for entrepreneurs, families and individuals. One dedicated point of contact. Whatever you need, handled.</p>
            <div className="tiles">
              {SERVICES.filter((s) => s.cover).map((s) => (
                <a key={s.slug} href={pathOf(s.slug)}>
                  <img src={asset(s.cover)} alt="" loading="lazy" />
                  <h3>{s.title}</h3>
                  <span className="go">View <Arrow /></span>
                </a>
              ))}
            </div>
            <div className="rows">
              {SERVICES.filter((s) => !s.cover).map((s) => (
                <a key={s.slug} href={pathOf(s.slug)}>
                  <div><h3>{s.title}</h3><p className="soft">{s.desc}</p></div>
                  <Arrow />
                </a>
              ))}
            </div>
            <p>Don't see what you need? Ask anyway. If it can be arranged, we will arrange it.</p>
          </div>
        </div>
      </section>

      <section id="whom" className="white">
        <div className="wrap">
          <div className="intro">
            <h2>Not a service. A&nbsp;relationship.</h2>
            <p className="lead soft">Personal. Discreet. And over time, effortless, because we learn your preferences, your standards, your life.</p>
          </div>
          <div className="who4">
            {FOR_WHOM.map((p) => (
              <div key={p.title}><h3>{p.title}</h3><p className="soft">{p.desc}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="membership">
        <div className="wrap">
          <h2>Membership</h2>
          <div className="tiers">
            {MEMBERSHIPS.map((t) => (
              <div key={t.title}>
                <h3>{t.title}</h3>
                <div className="price">{t.price}</div>
                <p className="unit soft">{t.unit}</p>
                <p>{t.sub}</p>
                <p className="soft">{t.desc}</p>
              </div>
            ))}
          </div>
          <div className="ask">
            <a className="btn" href={homeHref("talk")}>Get in touch</a>
            <p>Not sure which membership fits? One conversation is usually enough to find out.</p>
          </div>
        </div>
      </section>

      <section id="who" className="white emy">
        <img src={asset("/emy-who.jpg")} alt="Emy Engels in the cabin of a private jet" loading="lazy" />
        <div>
          <h2>My name is Emy.</h2>
          <p className="lead">After ten years in private aviation, I know what is expected, and what it takes to deliver. I understand the standards, the discretion, the details that matter.</p>
          <p className="soft">Travel has always been my passion. Today, I put that same passion to work for my clients: finding the places, people, and details that make an experience unforgettable. Based in Antwerp. Connected globally.</p>
        </div>
      </section>
    </>
  );
}

function ServicePage({ service: s }) {
  return (
    <article className="wrap page">
      <a className="back" href={homeHref("what")}>All services</a>
      <h1>{s.pageTitle || s.title}</h1>
      <div className="cols" style={{ marginTop: "clamp(32px,4vw,56px)" }}>
        <div>
          <p className="lead">{s.subtitle || (s.longDesc ? s.desc : "")}</p>
          {s.introPhoto && <img className="case" src={asset(s.introPhoto.src)} alt={s.introPhoto.alt} />}
        </div>
        <div>
          <Paras text={s.longDesc || s.desc} className="lead soft" />
        </div>
      </div>

      {s.photos?.length > 0 && (
        <div className={`pics n${s.photos.length}`}>
          {s.photos.map((src, i) => <img key={src} src={asset(src)} alt={`${s.title} ${i + 1}`} loading="lazy" />)}
        </div>
      )}
      {s.requestTypes?.length > 0 && (
        <div className="cols"><h2>What you can ask</h2><ul>{s.requestTypes.map((r) => <li key={r}>{r}</li>)}</ul></div>
      )}
      {s.examples?.map((ex, i) => {
        const e = typeof ex === "string" ? { text: ex } : ex;
        return <div className="cols" key={i}><div><h2>{e.title || "Example"}</h2>{e.photo && <img className="case" src={asset(e.photo)} alt={e.photoAlt || ""} loading="lazy" />}</div><div><Paras text={e.text} className={e.photo ? "lead soft" : "soft"} /></div></div>;
      })}
      {s.affiliation && (
        <div className="cols">
          <h2>Hotel privileges</h2>
          <div>
            <Paras text={s.affiliation.text} className="soft" />
            <img className="partner" src={asset(s.affiliation.logo)} alt={s.affiliation.logoAlt} />
          </div>
        </div>
      )}
      {s.faqs?.length > 0 && (
        <div className="cols">
          <div><h2>Good to know</h2>{s.faqPhoto && <img className="case" src={asset(s.faqPhoto.src)} alt={s.faqPhoto.alt} loading="lazy" />}</div>
          <div>{s.faqs.map((f) => <details key={f.q}><summary>{f.q}</summary><Paras text={f.a} className="soft" /></details>)}</div>
        </div>
      )}
      <div className="cols">
        <h2>Also arranged</h2>
        <div className="others">{SERVICES.filter((o) => o !== s).map((o) => <a key={o.slug} href={pathOf(o.slug)}>{o.pageTitle || o.title}</a>)}</div>
      </div>
    </article>
  );
}

export default function App({ initialPath }) {
  const [service, setService] = useState(() => (initialPath != null ? findService(initialPath) : current()));
  const [open, setOpen] = useState(false);
  const first = useRef(true);
  const target = useRef(null); // section to scroll to after switching page

  useEffect(() => {
    const sync = () => {
      // An old address such as /#talk opened in a tab that already shows the site.
      if (!PREVIEW && /^#[a-z]/.test(window.location.hash)) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        // After the browser's own jump to the section, not before it.
        setTimeout(() => window.scrollTo({ top: 0, behavior: "instant" }), 50);
      }
      setService(current());
      setOpen(false);
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => { window.removeEventListener("popstate", sync); window.removeEventListener("hashchange", sync); };
  }, []);

  // After switching page: right title, right scroll position.
  useEffect(() => {
    const m = metaFor(service);
    document.title = m.title;
    if (first.current) {
      first.current = false;
      if (!PREVIEW) return; // opens at the top, see index.html
    }
    document.querySelector('meta[name="description"]')?.setAttribute("content", m.desc);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", `https://ask-emy.com${m.path}`);
    const id = target.current || window.location.hash.slice(1);
    target.current = null;
    const el = id && document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [service]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  // Internal links switch without a page reload; everything else is a normal link.
  const onClick = (e) => {
    const a = e.target.closest?.("a");
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const href = a.getAttribute("href");
    if (/^(\/|#)/.test(href)) setOpen(false);
    if (PREVIEW || !/^(\/|#)/.test(href)) return;
    const [path, hash] = href.split("#");
    e.preventDefault();
    const next = path ? findService(path) : service;
    if (next !== service) {
      // Sections stay out of the address, so the browser can't reopen the site there.
      window.history.pushState(null, "", path);
      target.current = hash || null;
      setService(next);
    }
    else if (hash) document.getElementById(hash)?.scrollIntoView();
    else window.scrollTo({ top: 0 });
  };

  return (
    <div onClick={onClick}>
      <header className="bar">
        <a href={PREVIEW ? "#top" : "/"} aria-label="EMY, home"><Logo /></a>
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><i /><i /></button>
        <nav className={open ? "open" : ""}>
          {NAV.map(([id, label]) => <a key={id} href={id === "talk" && service ? "#talk" : homeHref(id)}>{label}</a>)}
        </nav>
      </header>
      <main>
        {service ? <ServicePage key={service.slug} service={service} /> : <Home />}
        <Talk photo={service && !service.introPhoto} />
      </main>
      <footer>
        <div>
          <span>{CONTACT.company}<span className="soft">{CONTACT.vat}</span>{service && !service.introPhoto && <span className="soft">{service.photos?.length && !service.ownPhotos ? "Photos" : "Portrait"}: Chiara Steemans</span>}</span>
          <span><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></span>
        </div>
      </footer>
    </div>
  );
}
