import { InfoPage } from './InfoPage';
import { ABOUT, HELP, PRIVACY } from './sections';

export function HelpPage() {
  return <InfoPage title="nav.help" intro="help.intro" sections={HELP} />;
}

export function AboutPage() {
  return <InfoPage title="nav.about" intro="about.intro" sections={ABOUT} />;
}

export function PrivacyPage() {
  return (
    <InfoPage
      title="nav.privacy"
      intro="privacy.intro"
      sections={PRIVACY}
      footnote="privacy.updated"
    />
  );
}
