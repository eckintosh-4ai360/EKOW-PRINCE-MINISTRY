import './public-theme.css';
import Link from 'next/link';
import Reveal from './components/reveal';
import { db } from '@/lib/db';
import {
  ArrowDown,
  ArrowRight,
  Heart,
  HandHeart,
  UsersRound,
  Sprout,
  MapPin,
  Mail,
  Phone,
  Instagram,
  Facebook,
  ArrowUpRight,
  Quote,
  LockKeyhole,
} from 'lucide-react';

const programs = [
  {
    icon: HandHeart,
    number: '01',
    title: 'Everyday essentials',
    copy: 'Food, clothing, and practical support to help widows and their families meet everyday needs.',
  },
  {
    icon: Heart,
    number: '02',
    title: 'Care in difficult moments',
    copy: 'A helping hand with medical needs and emergency assistance when life takes an unexpected turn.',
  },
  {
    icon: Sprout,
    number: '03',
    title: 'A path to independence',
    copy: 'Skills training and opportunities that help women build confidence and a more secure future.',
  },
];
export const dynamic = 'force-dynamic';

export default async function Home() {
  let stats = null;
  let events = null;
  try {
    const [statsResult, eventsResult] = await Promise.all([
      db().query(`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE gender='Female')::int AS female,
        count(*) FILTER (WHERE gender='Male')::int AS male,
        count(*) FILTER (WHERE gender NOT IN ('Female','Male') OR gender IS NULL)::int AS unknown,
        count(*) FILTER (WHERE date_part('year', age((now() AT TIME ZONE 'Africa/Accra')::date,dob)) < 40)::int AS under_40,
        count(*) FILTER (WHERE date_part('year', age((now() AT TIME ZONE 'Africa/Accra')::date,dob)) BETWEEN 40 AND 59)::int AS age_40_59,
        count(*) FILTER (WHERE date_part('year', age((now() AT TIME ZONE 'Africa/Accra')::date,dob)) >= 60)::int AS age_60_plus
        FROM widows WHERE archived=false`),
      db().query(
        "SELECT id,title,to_char(event_date,'YYYY-MM-DD') AS event_date,location,details FROM outreach_events WHERE published=true AND event_date >= (now() AT TIME ZONE 'Africa/Accra')::date ORDER BY event_date,id LIMIT 6"
      ),
    ]);
    stats = statsResult.rows[0];
    events = eventsResult.rows;
  } catch (error) {
    console.error('Unable to load public updates:', error.message);
  }
  return (
    <main className="public-site">
      <div className="announcement">
        <span>Rooted in faith. Moved by compassion.</span>
        <a href="#contact">
          Connect with us <ArrowRight size={14} />
        </a>
      </div>
      <header className="site-header">
        <a className="brand" href="#home">
          <img className="brand-logo" src="/api/media/logo" alt="Ekow Prince Ministries" />
        </a>
        <nav className="main-nav">
          <a href="#about">Our story</a>
          <a href="#work">What we do</a>
          <a href="#support">Get involved</a>
          <a href="#events">Events</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="header-actions">
          <Link className="button button-outline header-admin" href="/admin/login">
            <LockKeyhole size={15} /> Admin
          </Link>
          <a className="button button-dark header-cta" href="#donate">
            Give with love <ArrowUpRight size={16} />
          </a>
        </div>
      </header>
      <section className="hero" id="home">
        <div className="hero-photo" />
        <div className="hero-overlay" />
        <Reveal className="hero-content wrap">
          <div className="eyebrow light">
            <span /> A MINISTRY OF COMPASSION IN GHANA
          </div>
          <h1>
            Every woman
            <br />
            deserves <em>hope.</em>
          </h1>
          <p>
            Standing alongside widows with care, community, and the support to face tomorrow with
            courage.
          </p>
          <div className="hero-actions">
            <a className="button button-cream" href="#donate">
              Support our mission <ArrowUpRight size={17} />
            </a>
            <a className="text-link light-link" href="#about">
              Discover our story <ArrowRight size={17} />
            </a>
          </div>
        </Reveal>
        <a className="scroll-cue" href="#about">
          <ArrowDown size={16} /> SCROLL TO EXPLORE
        </a>
        <div className="hero-side">
          TOGETHER, WE CAN DO MORE <span>✳</span>
        </div>
      </section>
      <Reveal as="section" className="intro section wrap" id="about">
        <div>
          <div className="eyebrow">
            <span /> WELCOME TO EKOW PRINCE MINISTRIES
          </div>
          <h2>
            Love becomes
            <br />
            <em>action</em> here.
          </h2>
        </div>
        <div className="intro-copy">
          <p className="lead">We believe no widow should have to walk through life alone.</p>
          <p>
            Ekow Prince Ministries exists to bring comfort, practical assistance, and a renewed
            sense of belonging to widows and their families across our communities in Ghana.
          </p>
          <a className="under-link" href="#work">
            Get to know our work <ArrowUpRight size={17} />
          </a>
        </div>
      </Reveal>
      <section className="impact-section" aria-labelledby="impact-heading">
        <div className="wrap">
          <div className="eyebrow">
            <span /> OUR COMMUNITY IN NUMBERS
          </div>
          <div className="impact-heading">
            <h2 id="impact-heading">
              Every number is <em>a life.</em>
            </h2>
            <p>Registered beneficiaries in our community, shown as totals.</p>
          </div>
          {stats ? (
            <>
              <div className="impact-grid">
                <div className="impact-card impact-total">
                  <strong>{stats.total}</strong>
                  <span>Total beneficiaries</span>
                </div>
                <div className="impact-card">
                  <strong>{stats.female}</strong>
                  <span>Female</span>
                </div>
                <div className="impact-card">
                  <strong>{stats.male}</strong>
                  <span>Male</span>
                </div>
              </div>
              {stats.unknown > 0 && (
                <p className="impact-data-note">
                  Female and male totals reflect records updated with gender.
                </p>
              )}
              <div className="impact-ages">
                <span>AGE GROUPS</span>
                <b>Under 40: {stats.under_40}</b>
                <b>40–59: {stats.age_40_59}</b>
                <b>60 and above: {stats.age_60_plus}</b>
              </div>
            </>
          ) : (
            <p className="impact-unavailable">Community statistics are temporarily unavailable.</p>
          )}
        </div>
      </section>
      <section className="values-strip">
        <div className="wrap values-inner">
          <span>FAITH IN ACTION</span>
          <i>✳</i>
          <span>COMPASSION IN COMMUNITY</span>
          <i>✳</i>
          <span>HOPE FOR TOMORROW</span>
          <i>✳</i>
          <span>DIGNITY FOR EVERY WOMAN</span>
        </div>
      </section>
      <section className="section work-section" id="work">
        <div className="wrap">
          <Reveal className="section-heading">
            <div>
              <div className="eyebrow">
                <span /> WHAT WE DO
              </div>
              <h2>
                Care that meets
                <br />
                people <em>where they are.</em>
              </h2>
            </div>
            <p>
              From immediate needs to lasting change, we show up with open hearts and practical
              support.
            </p>
          </Reveal>
          <div className="program-grid">
            {programs.map(({ icon: Icon, number, title, copy }) => (
              <Reveal
                as="article"
                className="program-card"
                key={number}
                delay={(Number(number) - 1) * 0.08}
              >
                <div className="card-top">
                  <span className="icon-box">
                    <Icon size={25} />
                  </span>
                  <span>{number} / 03</span>
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
                <a href="#contact" aria-label={`Ask about ${title}`}>
                  <ArrowUpRight size={20} />
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="story-section" id="support">
        <div className="story-image">
          <div className="image-caption">
            <span>✳</span> COMMUNITY. CARE. CONNECTION.
          </div>
        </div>
        <Reveal className="story-copy">
          <div className="eyebrow light">
            <span /> THERE IS ROOM FOR YOU HERE
          </div>
          <h2>
            Small acts.
            <br />
            <em>Lasting hope.</em>
          </h2>
          <p>
            Whether you give, volunteer, or simply share our mission, you become part of a community
            that believes in showing up for one another.
          </p>
          <div className="story-links">
            <a href="#donate">
              <span>01</span> Make a donation <ArrowUpRight size={19} />
            </a>
            <a href="#contact">
              <span>02</span> Volunteer your time <ArrowUpRight size={19} />
            </a>
            <a href="#contact">
              <span>03</span> Request assistance <ArrowUpRight size={19} />
            </a>
          </div>
        </Reveal>
      </section>
      <section className="events-section section" id="events">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span /> NEWS & EVENTS
              </div>
              <h2>
                Come together.
                <br />
                <em>Make a difference.</em>
              </h2>
            </div>
            <p>Upcoming events and updates from our ministry.</p>
          </div>
          {events === null ? (
            <p className="events-empty">Event updates are temporarily unavailable.</p>
          ) : events.length ? (
            <div className="events-grid">
              {events.map((event) => (
                <article className="event-card" key={event.id}>
                  <time dateTime={event.event_date}>
                    {new Intl.DateTimeFormat('en-GH', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(new Date(`${event.event_date}T00:00:00Z`))}
                  </time>
                  <h3>{event.title}</h3>
                  {event.location && (
                    <p className="event-location">
                      <MapPin size={16} />
                      {event.location}
                    </p>
                  )}
                  {event.details && <p className="event-details">{event.details}</p>}
                </article>
              ))}
            </div>
          ) : (
            <p className="events-empty">
              No upcoming events are published yet. Please check back soon.
            </p>
          )}
        </div>
      </section>
      <section className="quote-section section">
        <Reveal className="wrap quote-inner">
          <Quote size={34} />
          <p>
            “When we care for one another, <em>hope finds a way.</em>”
          </p>
          <span>THE HEART BEHIND OUR MINISTRY</span>
        </Reveal>
      </section>
      <section className="donate-section" id="donate">
        <div className="wrap donate-inner">
          <div>
            <div className="eyebrow light">
              <span /> MAKE A DIFFERENCE
            </div>
            <h2>
              Give a little.
              <br />
              <em>Change a lot.</em>
            </h2>
            <p>
              Your generosity can help provide essentials, care, and encouragement to a widow and
              her family.
            </p>
          </div>
          <Reveal className="donation-card">
            <span className="donation-icon">
              <Heart size={22} />
            </span>
            <h3>Give through mobile money</h3>
            <p>Send your gift directly using the ministry’s mobile money details.</p>
            <div className="momo-placeholder">
              <small>MOBILE MONEY NUMBER</small>
              <strong>024 512 6242</strong>
              <span>Account name: To be confirmed</span>
            </div>
            <a href="#contact">
              Contact us about giving <ArrowUpRight size={17} />
            </a>
            <small>No payment is collected on this website.</small>
          </Reveal>
        </div>
      </section>
      <Reveal as="section" className="contact-section section wrap" id="contact">
        <div>
          <div className="eyebrow">
            <span /> LET’S CONNECT
          </div>
          <h2>
            There’s power in
            <br />
            <em>coming together.</em>
          </h2>
          <p>
            Have a question, want to volunteer, or need support? We would love to hear from you.
          </p>
        </div>
        <div className="contact-details">
          <div>
            <Phone size={19} />
            <span>
              <small>CALL US</small>
              <b>Phone number coming soon</b>
            </span>
          </div>
          <div>
            <Mail size={19} />
            <span>
              <small>EMAIL US</small>
              <b>Email address coming soon</b>
            </span>
          </div>
          <div>
            <MapPin size={19} />
            <span>
              <small>FIND US</small>
              <b>Ghana</b>
            </span>
          </div>
        </div>
      </Reveal>
      <footer>
        <div className="wrap">
          <div className="footer-top">
            <a className="brand footer-brand" href="#home">
              <img className="brand-logo" src="/api/media/logo" alt="Ekow Prince Ministries" />
            </a>
            <p>
              Supporting widows. Restoring hope.
              <br />
              Strengthening communities.
            </p>
            <div className="footer-nav">
              <a href="#about">Our story</a>
              <a href="#work">Our work</a>
              <a href="#events">Events</a>
              <a href="#donate">Donate</a>
              <a href="#contact">Contact</a>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Ekow Prince Ministries. All rights reserved.</span>
            <span>
              Made with compassion in Ghana <span className="footer-spark">✳</span>
            </span>
            <Link href="/admin/login">Admin login</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
