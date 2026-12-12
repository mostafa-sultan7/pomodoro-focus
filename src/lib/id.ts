let counter = 0;

/** Collision-resistant local id (time + counter + randomness). No network or native module required. */
export function createId(): string {
  counter = (counter + 1) % 1_679_616;
  const time = Date.now().toString(36);
  const count = counter.toString(36).padStart(4, '0');
  const rand = Math.floor(Math.random() * 2_176_782_336).toString(36).padStart(6, '0');
  return `${time}${count}${rand}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}
