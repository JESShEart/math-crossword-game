import {ReactNode} from 'react';
import {sounds} from './sound';
import './stamp.component.css';

interface IProps {
  /** Says where it goes, and when it lands, with an animation-delay. */
  readonly className: string;
  /** Lands without the thump, for one the player has already heard. */
  readonly silent?: boolean;
  readonly children: ReactNode;
}

/** An ink stamp, for something to be proud of. It lands with a thump, unless it's silent. */
export default function Stamp({className, silent, children}: IProps) {
  return <span className={`stamp ${className}`} onAnimationEnd={silent ? undefined : sounds.stamp}>{children}</span>;
}
