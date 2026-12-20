import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { LoginForm } from '../components';
export default async function Login() {
  if (await currentUser()) redirect('/admin');
  return (
    <main className="login-page">
      <div className="login-art">
        <Link className="brand login-brand" href="/">
          <img className="brand-logo" src="/api/media/logo" alt="Ekow Prince Ministries" />
        </Link>
        <div>
          <div className="eyebrow light">
            <span /> TOGETHER IN SERVICE
          </div>
          <h1>
            Care starts
            <br />
            with <em>connection.</em>
          </h1>
          <p>A little organisation goes a long way in making a difference.</p>
        </div>
        <small>EKOW PRINCE MINISTRIES · GHANA</small>
      </div>
      <div className="login-main">
        <Link href="/" className="back-link">
          <ArrowLeft size={16} /> Back to website
        </Link>
        <div className="login-box">
          <div className="eyebrow">
            <span /> ADMIN PORTAL
          </div>
          <h2>Welcome back.</h2>
          <p>Sign in to manage ministry records and support.</p>
          <LoginForm />
          <div className="login-note">
            This portal is for authorised ministry administrators only.
          </div>
        </div>
        <span className="login-foot">© {new Date().getFullYear()} Ekow Prince Ministries</span>
      </div>
    </main>
  );
}
