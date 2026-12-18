// The front door's picture for this time of day. Fetched before the door shows (logging out, deleting the
// account), so the cover lifts onto a finished door and the picture doesn't pop in afterwards.
import { timeOfDay } from "../ui";

let ready = null;
export function prepDoor() {
  const img = new Image(); img.src = `/art/scene-${timeOfDay().art}.webp`;
  ready = Promise.race([(img.decode?.() || Promise.resolve()).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
  return ready;
}
export const doorReady = () => ready;
