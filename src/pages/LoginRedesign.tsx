import { useSearchParams } from 'react-router-dom';
import { SignInPageRedesign } from '../components/sections/redesign/member/SignInPageRedesign';

/** `/login` in the new design. */
export default function LoginRedesign() {
  const [searchParams] = useSearchParams();
  return (
    <SignInPageRedesign
      kind="login"
      reason={searchParams.get('reason') || undefined}
      next={searchParams.get('neste') || undefined}
    />
  );
}
