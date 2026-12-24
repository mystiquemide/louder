// What the host does: names spelled right, and one tap to move the room along.
import { HOME } from "../homeWords";
import { Rows } from "../parts/LineList";
import { Photo } from "./Photo";
import { Pretend } from "./Preview";
import { TryIt } from "./TryIt";

const { hosts, preview } = HOME;

export function Hosts() {
  return (
    <section className="hosts" data-part>
      <div>
        <h2 id="hosts" tabIndex={-1}>
          {hosts.title}
        </h2>
        {hosts.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <TryIt name="try-hosts" />
      </div>
      <div className="desk">
        <Photo
          name="host"
          alt={hosts.photo}
          sizes="(max-width: 760px) 90vw, 34rem"
          width={1120}
          height={1400}
        />
        <div className="note">
          <strong>{preview.found}</strong>
          {hosts.fixed.map(([heard, spelled]) => (
            <span key={spelled}>
              <s>{heard}</s>
              {spelled}
            </span>
          ))}
        </div>
        <div className="console">
          <h3>{preview.asking}</h3>
          <Pretend first={preview.next} second={preview.clear} />
          <div className="waiting">
            <Rows rows={preview.waiting.slice(0, 2)} />
          </div>
        </div>
      </div>
    </section>
  );
}
