import ForgotPasswordSection from '../components/sections/ForgotPasswordSection';
import { ForgotPasswordPageRedesign } from '../components/sections/redesign/member/AccountPagesRedesign';
import { redesignEnabled } from '../utils/featureFlags';

export default function ForgotPassword() {
  if (redesignEnabled) return <ForgotPasswordPageRedesign />;
  return (
    <div className="dark:bg-darkestblue flex h-full min-h-[85vh] w-full flex-col items-center bg-white">
      <ForgotPasswordSection />
    </div>
  );
}
