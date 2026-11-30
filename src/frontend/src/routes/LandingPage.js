import { h } from '../lib/react.js';
import { LandingHero } from './LandingHero.js';
import { LandingDemoAccounts } from './LandingDemoAccounts.js';
import { LandingFeatures } from './LandingFeatures.js';

export function LandingPage({ onOpenLogin }) {
  return h(
    'div',
    { className: 'animate-fade-in' },
    h(LandingHero, { onOpenLogin }),
    h(
      'p',
      { style: { textAlign: 'center', margin: '0 0 24px' } },
      h(
        'a',
        {
          href: 'https://github.com/AWAD-26-27/awad-leetkob/blob/main/PA4.md#tài-khoản-demo',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Tài khoản demo và hướng dẫn vào lớp',
      ),
    ),
    h(LandingDemoAccounts, { onOpenLogin }),
    h(LandingFeatures, null),
  );
}
