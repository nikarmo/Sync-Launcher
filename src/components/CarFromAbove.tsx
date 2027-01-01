import React from 'react';

/** Made from design/car-from-above.svg; CarOverlay.kt draws the same pictures, always the dark ones */
const layer = (name: string, isDark: boolean) => `/assets/car/${isDark ? '' : 'light/'}${name}.webp`;

// Ready before the first door opens, so that the car does not appear piece by piece
['body', 'mirror', 'front-door', 'rear-door', 'trunk', 'hood-open', 'lights', 'lamps'].forEach((name) => {
  new Image().src = layer(name, true);
  new Image().src = layer(name, false);
});

/** The car with its open doors, and lit lamps with a soft glow while the lights are on. [doors] has the bits of the car's message. */
export const CarFromAbove: React.FC<{ doors: number; lights: boolean; isDark: boolean }> = ({
  doors,
  lights,
  isDark,
}) => {
  const layers: [name: string, mirrored: boolean][] = [];
  if (lights) layers.push(['lights', false]);
  layers.push(
    ['body', false],
    ...(lights ? [['lamps', false] as [string, boolean]] : []),
    [doors & 0x40 ? 'front-door' : 'mirror', false],
    [doors & 0x80 ? 'front-door' : 'mirror', true]
  );
  if (doors & 0x10) layers.push(['rear-door', false]);
  if (doors & 0x20) layers.push(['rear-door', true]);
  if (doors & 0x08) layers.push(['trunk', false]);
  if (doors & 0x04) layers.push(['hood-open', false]);

  return (
    <span className="relative block h-44 low:h-32 aspect-[176/272] shrink-0" aria-hidden="true">
      {layers.map(([name, mirrored]) => (
        <img
          key={`${name} ${mirrored}`}
          src={layer(name, isDark)}
          alt=""
          className={`absolute inset-0 w-full h-full ${mirrored ? '-scale-x-100' : ''}`}
        />
      ))}
    </span>
  );
};
