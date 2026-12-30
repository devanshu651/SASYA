import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { SasyaWordmark } from '@/components/brand/Brand';
import { FormField, Input, PasswordInput } from '@/components/ui/Forms';
import { Button } from '@/components/ui/Buttons';
import { ThemeToggle } from '@/components/ui/Navigation';
import { routes } from '@/constants/routes';
import './account.css';

export function AccountPage({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup';
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const previous = document.title;
    document.title = signup ? 'Create an account · SASYA' : 'Sign in · SASYA';
    heading.current?.focus();
    return () => {
      document.title = previous;
    };
  }, [signup]);
  return (
    <div className="account-page">
      <header className="account-header">
        <Link to={routes.public.home} aria-label="SASYA home">
          <SasyaWordmark />
        </Link>
        <ThemeToggle />
      </header>
      <main className="account-main">
        <div className="account-intro">
          <p className="micro">YOUR HARVEST, IN VIEW</p>
          <h1 ref={heading} tabIndex={-1}>
            {signup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p>
            {signup
              ? 'Bring your storage and selling decisions together.'
              : 'Sign in to your SASYA workspace.'}
          </p>
        </div>
        <p className="account-preview" id="account-preview" role="status">
          Account access is coming soon
        </p>
        <form
          className="stack"
          aria-label={signup ? 'Create account' : 'Sign in'}
          aria-describedby="account-preview"
          autoComplete="off"
          onSubmit={(event) => event.preventDefault()}
        >
          <FormField label="Email address">
            {(field) => (
              <Input
                {...field}
                type="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@example.com"
              />
            )}
          </FormField>
          <FormField label="Password">
            {(field) => <PasswordInput {...field} autoComplete="off" />}
          </FormField>
          <Button type="submit" disabled>
            {signup ? 'Create account' : 'Sign In'}
          </Button>
        </form>
        <p className="account-switch">
          {signup ? 'Already have an account?' : 'New to SASYA?'}{' '}
          <Link to={signup ? routes.public.login : routes.public.signup}>
            {signup ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <Link className="account-demo" to="/#walkthrough">
          Explore the demo <ArrowUpRight size={16} />
        </Link>
        {signup && (
          <Link className="account-demo" to={routes.onboarding.warehouse}>
            Preview warehouse setup
          </Link>
        )}
      </main>
      <footer className="account-footer">
        SASYA · Agricultural intelligence
      </footer>
    </div>
  );
}
