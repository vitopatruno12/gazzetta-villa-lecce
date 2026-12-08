const MERCATINI = [
  '/eventi/mercatini-artigianato/logo-mercatini.jpg',
  '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
  '/eventi/villaggio-babbo-natale/locandina.jpg',
  '/eventi/villa-lab/locandina.jpg',
  '/eventi/passeggiata-pony/locandina-pony.png',
  '/eventi/jam-session-in-villa/locandina.jpg',
];

const PEOPLE = [
  { color: '#e63946', delay: '0s' },
  { color: '#457b9d', delay: '-2.4s' },
  { color: '#2a9d8f', delay: '-4.8s' },
  { color: '#e9c46a', delay: '-1.2s' },
  { color: '#9b5de5', delay: '-3.6s' },
  { color: '#f4a261', delay: '-6s' },
  { color: '#00b4d8', delay: '-0.6s' },
  { color: '#ef476f', delay: '-5.2s' },
];

function Person({ color }) {
  return (
    <svg className="parade-person" viewBox="0 0 48 96" aria-hidden="true">
      <g fill={color}>
        <circle cx="24" cy="12" r="9" />
        <path d="M12 24h24l3 28H33l-3 38h-8L19 52H9z" />
        <path d="M15 52l-12 14 5 4 11-12z" />
        <path d="M33 52l12 16-5 3L30 54z" />
      </g>
      <g fill="#fff" opacity="0.35">
        <circle cx="21" cy="11" r="1.6" />
        <circle cx="27" cy="11" r="1.6" />
      </g>
    </svg>
  );
}

function MercatiniTrack() {
  const loop = [...MERCATINI, ...MERCATINI];
  return (
    <div className="parade-track parade-track-markets">
      <div className="parade-track-inner parade-track-inner-slow">
        {loop.map((src, i) => (
          <div className="parade-market-card" key={`m-${i}`}>
            <img src={src} alt="" loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PeopleTrack() {
  const loop = [...PEOPLE, ...PEOPLE];
  return (
    <div className="parade-track parade-track-people">
      <div className="parade-track-inner parade-track-inner-fast">
        {loop.map((person, i) => (
          <div className="parade-person-slot" key={`p-${i}`} style={{ '--person': person.color }}>
            <Person color={person.color} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Atmosfera orizzontale: mercatini dietro + gente colorata davanti */
export default function SideAtmosphere() {
  return (
    <div className="chi-siamo-parade" aria-hidden="true">
      <MercatiniTrack />
      <PeopleTrack />
    </div>
  );
}
