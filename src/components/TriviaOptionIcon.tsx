import { Gift, Snowflake, Star, Trees } from 'lucide-react';
import type { TriviaOptionKey } from '../shared/gameTypes';

interface TriviaOptionIconProps {
  optionKey: TriviaOptionKey;
  size?: number;
  className?: string;
}

export function TriviaOptionIcon({ optionKey, size = 22, className = '' }: TriviaOptionIconProps) {
  switch (optionKey) {
    case 'A':
      return <Snowflake size={size} className={className} />;
    case 'B':
      return <Trees size={size} className={className} />;
    case 'C':
      return <Star size={size} className={className} fill="currentColor" />;
    case 'D':
      return <Gift size={size} className={className} />;
  }
}
