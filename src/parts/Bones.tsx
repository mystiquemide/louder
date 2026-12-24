// Soft blocks in the shape of what's coming, while a page waits for its data.
import type { ReactNode } from "react";
import { useAfter } from "../clock";
import { WORDS } from "../words";

/** Quick loads finish before anyone sees them, so the blocks wait a moment. Their space doesn't. */
export function Bones({ children, quiet = false }: { children: ReactNode; quiet?: boolean }) {
  const show = useAfter(0.2, true);
  return (
    <>
      {!quiet && (
        <span className="unseen" role="status">
          {WORDS.loading.title}
        </span>
      )}
      <div className={show ? "bones" : "bones early"} aria-hidden="true">
        {children}
      </div>
    </>
  );
}

/** One line of text, as tall as the text around it. */
export const Line = ({ width }: { width: string }) => <i className="bone line" style={{ width }} />;

/** A button, a box or a picture. */
export const Block = ({ width = "100%", height }: { width?: string; height?: string }) => (
  <i className="bone block" style={{ width, height }} />
);

export function InviteBones() {
  return (
    <div className="invite">
      <Bones>
        <div>
          <h2>
            <Line width="75%" />
          </h2>
          <p>
            <Line width="60%" />
            <Line width="85%" />
          </p>
          <strong className="bone">MAPL</strong>
        </div>
        <i className="bone square" />
      </Bones>
    </div>
  );
}

export function TalkBones() {
  return (
    <Bones>
      <div className="who">
        <Line width="9em" />
      </div>
      <div className="words">
        <Line width="94%" />
        <Line width="86%" />
        <Line width="58%" />
      </div>
      <div className="foot" />
    </Bones>
  );
}

/** Your turn, beside the big screen. */
export function PanelBones() {
  return (
    <section className="panel" data-now="loading">
      <Bones>
        <div>
          <h2>
            <Line width="70%" />
          </h2>
          <p>
            <Line width="100%" />
            <Line width="80%" />
          </p>
        </div>
        <div className="panel-buttons">
          <Block />
        </div>
      </Bones>
    </section>
  );
}

export function RowBones() {
  return (
    <Bones quiet>
      <ul className="rows">
        {["45%", "60%"].map((width) => (
          <li key={width}>
            <i className="bone dot" />
            <Line width={width} />
          </li>
        ))}
      </ul>
    </Bones>
  );
}
