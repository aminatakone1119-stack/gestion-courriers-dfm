import { redirect } from 'next/navigation';

/** Ancienne route — redirige vers /login */
export default function ConnexionPage() {
  redirect('/login');
}
