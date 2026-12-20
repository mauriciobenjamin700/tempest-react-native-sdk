import { NotFoundPage } from 'tempest-react-native-sdk/screens';

/** Showcase fallback route for unmatched URLs and deep links. */
export default function NotFoundRoute() {
  return <NotFoundPage showPath homeHref="/" />;
}
