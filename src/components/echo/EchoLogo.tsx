import { Link } from "react-router-dom";

/** Logo always returns to the landing page — signed-in users can roam freely. */
const EchoLogo = () => (
  <Link
    to="/"
    className="font-display italic text-[24px] text-foreground select-none no-underline"
  >
    <span className="mr-0.5">●</span> Cor ad Cor
  </Link>
);

export { EchoLogo };
