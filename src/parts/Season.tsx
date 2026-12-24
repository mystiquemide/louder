// The holiday switch, and the town square photo it changes. Only the photo that's showing loads.
import day from "../pictures/day.avif";
import night from "../pictures/night.avif";
import snowDay from "../pictures/snow-day.avif";
import snowNight from "../pictures/snow-night.avif";
import { useHoliday } from "../holiday";
import { WORDS } from "../words";

export function HolidaySwitch() {
  const [on, flip] = useHoliday();
  return (
    <button
      type="button"
      className="season"
      role="switch"
      aria-label={WORDS.holiday}
      aria-checked={on}
      data-button="holiday"
      onClick={flip}
    >
      <span>{WORDS.holiday}</span>
      <span aria-hidden="true" />
    </button>
  );
}

export function Town({ dark = false }: { dark?: boolean }) {
  const [holiday] = useHoliday();
  const photo = holiday ? (dark ? snowNight : snowDay) : dark ? night : day;
  return <img className="town" src={photo} alt="" width="1600" height="900" />;
}
