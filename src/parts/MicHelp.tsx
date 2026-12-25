// The steps for turning the mic on, for the browser this looks like. Nothing in the pictures is a button.
import "../look/mic-help.css";
import { keep, useKept } from "../keep";
import { HELP, isBrowser, whichBrowser, type Picture } from "../micHelp";
import { useMicTurnedOn } from "../useMicTurnedOn";
import { WORDS } from "../words";
import { Icon } from "./Icon";

const PICKED = "browserHelp";
const { yourBrowser, stillOff } = WORDS.phone.micHelp;

export function MicHelp({ onTurnedOn }: { onTurnedOn: () => void }) {
  const picked = useKept(PICKED);
  const browser = isBrowser(picked) ? picked : whichBrowser();
  const { steps, still } = HELP[browser];
  useMicTurnedOn(onTurnedOn);
  return (
    <div className="mic-help">
      <label>
        <span>{yourBrowser}</span>
        <select value={browser} data-field="browser" onChange={(event) => keep(PICKED, event.target.value)}>
          {Object.entries(HELP).map(([id, { name }]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <ol>
        {steps.map(({ picture, says }) => (
          <li key={says}>
            <Small picture={picture} />
            <span>{bold(says)}</span>
          </li>
        ))}
      </ol>
      <details key={browser}>
        <summary>{stillOff}</summary>
        <p>{bold(still)}</p>
      </details>
    </div>
  );
}

const bold = (says: string) => says.split("*").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

function Small({ picture }: { picture: Picture }) {
  if ("bar" in picture) {
    return (
      <span className={picture.end ? "step-picture address end" : "step-picture address"} aria-hidden="true">
        <span>
          <i>
            <Icon name={picture.bar} />
          </i>
          <em>louder</em>
        </span>
      </span>
    );
  }
  return (
    <span className="step-picture" aria-hidden="true">
      <span>
        {"icon" in picture && picture.icon && <Icon name={picture.icon} />}
        <em>{"switch" in picture ? picture.switch : picture.row}</em>
        {"switch" in picture ? <u /> : picture.set && <b>{picture.set}</b>}
      </span>
    </span>
  );
}
