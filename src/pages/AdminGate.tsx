import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert } from 'lucide-react';

export const AdminGate: React.FC = () => {
  const { profile, loading } = useAuth() as any;

  if (loading) return <div className="p-10 text-center text-xs opacity-70">Verifying credentials...</div>;
  if (profile?.role === 'admin') return <Navigate to="/admin" replace />;

  return (
    <div className="mx-auto mt-16 max-w-md rounded-3xl border border-rose-500/30 bg-rose-500/10 p-6 text-center backdrop-blur-xl">
      <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-400" />
      <h1 className="text-lg font-bold">Owner Access Required</h1>
      <p className="mt-1 text-xs opacity-80">
        Sign in with an account granted <code className="font-mono">role = 'admin'</code> in Supabase to open the Control Panel.
      </p>
    </div>
  );
};
