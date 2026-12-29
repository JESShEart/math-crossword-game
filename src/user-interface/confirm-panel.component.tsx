import {ReactNode} from 'react';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';

interface IProps {
  readonly title: string;
  /** A line under the title. */
  readonly subtitle?: ReactNode;
  /** The button that goes ahead. */
  readonly confirm: string;
  readonly onConfirm: () => void;
  /** Closes the question, going back to whatever asked it. */
  readonly onCancel: () => void;
  /** What Keep playing does, where the game isn't right behind the question. Defaults to onCancel. */
  readonly onKeepPlaying?: () => void;
  /** Makes Keep playing the main button, for something the player shouldn't be nudged into. */
  readonly discouraged?: boolean;
  readonly picture: ReactNode;
  readonly children: ReactNode;
}

/** Asks before doing something. Focus starts on the primary button, which is the way out if it's discouraged. */
export default function ConfirmPanel({
  title, subtitle, confirm, onConfirm, onCancel, onKeepPlaying = onCancel, discouraged, picture, children,
}: IProps) {
  return (
    <Clipboard
      title={title} subtitle={subtitle} label={title} onClose={onCancel} picture={picture}
      buttons={
        <>
          <GameButton variant={discouraged ? 'primary' : 'plain'} onClick={onKeepPlaying}>Keep playing</GameButton>
          <GameButton variant={discouraged ? 'plain' : 'primary'} onClick={onConfirm}>{confirm}</GameButton>
        </>
      }
    >
      {children}
    </Clipboard>
  );
}
