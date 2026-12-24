// Keeps one part breaking from taking down the rest of the page.
import { Component, type ReactNode } from "react";
import { WORDS } from "../words";
import { Button } from "./Button";

type Props = { children: ReactNode; small?: boolean };

export class SafePart extends Component<Props, { broke: boolean }> {
  state = { broke: false };

  static getDerivedStateFromError() {
    return { broke: true };
  }

  render() {
    if (!this.state.broke) return this.props.children;
    if (this.props.small) return null;
    return (
      <div className="broke" role="alert">
        <h2>{WORDS.broke.title}</h2>
        <p>{WORDS.broke.line}</p>
        <Button name="reload" main onClick={() => window.location.reload()}>
          {WORDS.buttons.reload}
        </Button>
      </div>
    );
  }
}
