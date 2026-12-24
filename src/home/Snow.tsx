// Falling snow at three depths, behind the words. It rests when nobody can see it.
import { useEffect, useRef } from "react";
import { useHoliday } from "../holiday";
import { useOnScreen } from "../onScreen";

/** Far, middle and near: how big, how fast, how clear, and how much they sway. */
const DEPTHS = [
  { size: 1.5, fall: 17, clear: 0.5, sway: 7 },
  { size: 2.7, fall: 29, clear: 0.78, sway: 13 },
  { size: 4.4, fall: 46, clear: 0.95, sway: 20 },
];
const MOST = 190;

export function Snow() {
  const [holiday] = useHoliday();
  return holiday ? <Falling /> : null;
}

function Falling() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const seen = useOnScreen(canvas);
  useEffect(() => {
    const pen = canvas.current?.getContext("2d");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!seen || !pen || calm) return;
    const { canvas: sky } = pen;
    let wide = 0;
    let high = 0;
    let flakes: {
      x: number;
      y: number;
      size: number;
      fall: number;
      clear: number;
      sway: number;
    }[] = [];
    const fit = () => {
      if (sky.clientWidth === wide && sky.clientHeight === high) return;
      wide = sky.clientWidth;
      high = sky.clientHeight;
      const sharp = Math.min(window.devicePixelRatio, 1.5);
      sky.width = wide * sharp;
      sky.height = high * sharp;
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      pen.fillStyle = "#fff";
      flakes = Array.from({ length: Math.min(MOST, (wide * high) / 6200) }, (_, i) => {
        const depth = DEPTHS[i % 3];
        return {
          ...depth,
          x: Math.random() * wide,
          y: Math.random() * high,
          size: depth.size * (1 + ((i * 7) % 5) * 0.09),
          fall: depth.fall + (i % 9),
        };
      });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(sky);
    let last = performance.now();
    // The browser stops calling this while the tab is hidden.
    const draw = (now: number) => {
      const passed = Math.min(50, now - last) / 1000;
      last = now;
      pen.clearRect(0, 0, wide, high);
      flakes.forEach((one, i) => {
        one.y = one.y > high + 8 ? -8 : one.y + one.fall * passed;
        pen.globalAlpha = one.clear;
        pen.beginPath();
        pen.arc(one.x + Math.sin(now / 1900 + i) * one.sway, one.y, one.size, 0, 7);
        pen.fill();
      });
      frame = requestAnimationFrame(draw);
    };
    let frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [seen]);
  return <canvas className="snowfall" ref={canvas} aria-hidden="true" />;
}
