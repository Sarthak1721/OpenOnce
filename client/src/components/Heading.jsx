import { useEffect, useRef } from 'react';

// Moves focus to the new heading, so screen readers announce that the page changed.
export default function Heading({ children }) {
  const heading = useRef(null);
  useEffect(() => heading.current.focus(), []);

  return <h1 ref={heading} tabIndex="-1">{children}</h1>;
}
