// A long speech that dims as you scroll, until only the question is left.
import { useEffect, useRef } from "react";
import { HOME } from "../homeWords";
import { split } from "../parts/speech";
import { Photo } from "./Photo";

const { ramble } = HOME;

export function Ramble() {
  const speech = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let frame = 0;
    const dim = () => {
      frame = 0;
      const { top, height } = speech.current!.getBoundingClientRect();
      const high = window.innerHeight;
      const done = (high * 0.62 - top) / (height * 0.55 + high * 0.12);
      const words = speech.current!.querySelectorAll("span");
      words.forEach((word, i) => {
        word.classList.toggle("dim", done * words.length > i + 0.5);
      });
    };
    const soon = () => {
      frame ||= requestAnimationFrame(dim);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
    };
  }, []);
  return (
    <section className="ramble" data-part>
      <div>
        <h2>{ramble.title}</h2>
        <p ref={speech}>
          {split(ramble.speech).flatMap((word, i) => [<span key={i}>{word}</span>, " "])}
          <strong>
            <em>{ramble.question}</em>
          </strong>
        </p>
      </div>
      <figure>
        <Photo
          name="talker"
          alt={ramble.photo}
          sizes="(max-width: 640px) 90vw, 32rem"
          width={1120}
          height={1400}
        />
        <figcaption>{ramble.caption}</figcaption>
      </figure>
    </section>
  );
}
