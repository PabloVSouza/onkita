/** A closet's doors, standing open at its sides. */
export function ClosetDoors({ scale }: { scale: number }) {
  const width = 70 * scale;
  return (
    <>
      <span aria-hidden className="wood pointer-events-none absolute inset-y-0 brightness-75" style={{ width, left: -width, clipPath: "polygon(0 -3%, 100% 0, 100% 100%, 0 103%)" }} />
      <span aria-hidden className="wood pointer-events-none absolute inset-y-0 brightness-75" style={{ width, right: -width, clipPath: "polygon(0 0, 100% -3%, 100% 103%, 0 100%)" }} />
    </>
  );
}
