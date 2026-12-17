import { useLoaderData } from 'react-router-dom';
import NewPasswordSection from '../components/sections/NewPasswordSection';
import { NewPasswordPageRedesign } from '../components/sections/redesign/member/AccountPagesRedesign';
import { redesignEnabled } from '../utils/featureFlags';

/** `/nytt-passord`: where the recovery email lands. */
export default function NewPassword() {
  const { linkValid } = useLoaderData() as { linkValid: boolean };
  if (redesignEnabled) return <NewPasswordPageRedesign linkValid={linkValid} />;
  return (
    <div className="dark:bg-darkestblue flex h-full min-h-[85vh] w-full flex-col items-center bg-white">
      <NewPasswordSection linkValid={linkValid} />
    </div>
  );
}
