'use client';

import React, { Suspense } from 'react';
import LoginForm from './LoginForm';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="login-light-surface min-h-screen flex items-center justify-center bg-white text-sm text-slate-500">
          Chargement…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
