// The end of the front page: your voice, short answers, the four tools, and the field at night.
import assemblyai from "../pictures/tools/assemblyai.svg";
import convex from "../pictures/tools/convex.svg";
import firecrawl from "../pictures/tools/firecrawl.svg";
import sentry from "../pictures/tools/sentry.svg";
import { HOME } from "../homeWords";
import { Mark } from "../parts/Icon";
import { Link } from "../parts/Link";
import { GITHUB, WORDS } from "../words";
import { Scene } from "./Photo";
import { Snow } from "./Snow";
import { TryIt } from "./TryIt";

const { voice, answers, tools, foot, menu } = HOME;

export function Voice() {
  return (
    <section className="voice" data-part>
      <h2 id="voice" tabIndex={-1}>
        {voice.title}
      </h2>
      <div>
        {voice.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </section>
  );
}

export function Answers() {
  return (
    <section className="answers" data-part>
      <h2 id="answers" tabIndex={-1}>
        {answers.title}
      </h2>
      <div>
        {answers.list.map(([question, answer], i) => (
          <details key={question} open={i === 0}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const TOOLS = [
  { name: "AssemblyAI", logo: assemblyai, line: tools.assemblyai },
  { name: "Convex", logo: convex, line: tools.convex },
  { name: "Firecrawl", logo: firecrawl, line: tools.firecrawl },
  { name: "Sentry", logo: sentry, line: tools.sentry },
];

export function Tools() {
  return (
    <section className="tools-list" data-part>
      <h2>{tools.title}</h2>
      <ul>
        {TOOLS.map(({ name, logo, line }) => (
          <li key={name}>
            <img src={logo} alt="" loading="lazy" width="52" height="52" />
            <strong>{name}</strong>
            <p>{line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Foot() {
  return (
    <footer className="night" data-part>
      <Snow />
      <div className="last">
        <h2>{foot.title}</h2>
        <TryIt name="foot-try" />
      </div>
      <div className="links">
        <div>
          <span className="brand">
            <Mark />
            {WORDS.louder}
          </span>
          <p>{foot.about}</p>
          <p>{foot.madeBy}</p>
        </div>
        <div>
          <h3>{foot.product}</h3>
          <Link name="foot-screen" href="/mic-to-screen">
            {menu.micToScreen}
          </Link>
          <Link name="foot-hosts" href="/hosts">
            {menu.hosts}
          </Link>
        </div>
        <div>
          <h3>{foot.help}</h3>
          <Link name="foot-answers" href="/answers">
            {menu.answers}
          </Link>
          <Link name="foot-voice" href="/voice">
            {foot.yourVoice}
          </Link>
        </div>
        <div>
          <h3>{menu.source}</h3>
          <a href={GITHUB}>{foot.code}</a>
          <a href={`${GITHUB}/blob/main/hackathon.md`}>{foot.log}</a>
          <a href={`${GITHUB}/blob/main/LICENSE`}>{foot.license}</a>
        </div>
      </div>
      <div className="end">
        <span>{foot.copyright}</span>
        <Link name="to-top" href="/">
          {foot.backToTop}
        </Link>
      </div>
      <div className="field-photo">
        <Scene
          plain="grass"
          snowy="snowfield"
          alt={foot.photo}
          sizes="100vw"
          width={1920}
          height={1275}
          lazy
        />
      </div>
    </footer>
  );
}
