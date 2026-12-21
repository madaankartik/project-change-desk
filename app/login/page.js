import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function LoginPage({ searchParams }) {
  if (await getCurrentUser()) redirect('/projects');
  const { error } = await searchParams;
  return (
    <main style={{ maxWidth: 380, marginTop: 80 }}>
      <div className="card">
        <h1>Project Change Desk</h1>
        {error && <div className="flash error">{error}</div>}
        <form action="/api/auth/login" method="post">
          <p><input name="email" type="email" placeholder="Email" required style={{ width: '100%' }} /></p>
          <p><input name="password" type="password" placeholder="Password" required style={{ width: '100%' }} /></p>
          <button style={{ width: '100%' }}>Log in</button>
        </form>
      </div>
    </main>
  );
}
