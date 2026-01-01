'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface Profile {
  identity_description: string;
  proof_count: number;
  last_action_date: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dailyAction, setDailyAction] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [hasLoggedToday, setHasLoggedToday] = useState(false);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [daysMissed, setDaysMissed] = useState(0);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      router.push('/login');
      return;
    }

    await loadProfile();
    await checkForLapse();
    await loadDailyAction();
    setLoading(false);
  };

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error loading profile:', error);
      return;
    }

    setProfile(data);

    // Check if logged today
    const today = new Date().toISOString().split('T')[0];
    setHasLoggedToday(data.last_action_date === today);
  };

  const checkForLapse = async () => {
    if (!profile?.last_action_date) return;

    const today = new Date();
    const lastDate = new Date(profile.last_action_date);
    const diffTime = today.getTime() - lastDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 1) {
      setShowWelcomeBack(true);
      setDaysMissed(diffDays - 1);
    }
  };

  const loadDailyAction = async () => {
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/actions/today', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setDailyAction(data.action);
      } else {
        setError(data.error || 'Failed to load action');
      }
    } catch (err) {
      console.error('Error loading action:', err);
      setError('Failed to load daily action');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogProof = async () => {
    if (hasLoggedToday) return;

    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/proofs', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ actionDescription: dailyAction }),
      });

      const data = await response.json();

      if (response.ok) {
        setProfile((prev) => prev ? { ...prev, proof_count: data.proofCount } : null);
        setHasLoggedToday(true);
        setShowConfirmation(true);
        setShowWelcomeBack(false);
        setTimeout(() => setShowConfirmation(false), 3000);
      } else {
        setError(data.error || 'Failed to log proof');
      }
    } catch (err) {
      console.error('Error logging proof:', err);
      setError('Failed to log proof');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  if (showWelcomeBack) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <h2 className="text-3xl font-bold text-white">Welcome back</h2>
          <p className="text-xl text-gray-300">
            You didn't fail. You paused. Coming back is what matters.
          </p>
          {daysMissed > 1 && (
            <p className="text-sm text-gray-500">
              {daysMissed} days since your last action
            </p>
          )}
          <button
            onClick={() => setShowWelcomeBack(false)}
            className="w-full py-3 px-4 bg-white text-black font-semibold rounded-lg hover:bg-gray-100 transition-all"
          >
            Today's action
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Header */}
      <header className="p-4 border-b border-gray-800">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold text-white">Discomfort</h1>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-start p-6 max-w-2xl mx-auto w-full">
        {/* Proof Counter */}
        <div className="text-center py-8">
          <div className="text-6xl font-bold text-white mb-2">
            {profile?.proof_count || 0}
          </div>
          <div className="text-sm text-gray-500 uppercase tracking-wider">
            proof{profile?.proof_count !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Action Card */}
        <div className="w-full bg-gray-900 border-2 border-gray-800 rounded-2xl p-8 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Today's action</h2>
          {actionLoading ? (
            <p className="text-gray-400">Generating your personalized action...</p>
          ) : (
            <p className="text-xl text-gray-200 leading-relaxed">{dailyAction}</p>
          )}
        </div>

        {/* Confirmation */}
        {showConfirmation && (
          <div className="w-full bg-green-900/20 border-2 border-green-900 rounded-xl p-6 mb-6 animate-fadeIn">
            <p className="text-lg text-center text-green-400">
              That's proof #{profile?.proof_count} that you're {profile?.identity_description.toLowerCase()}
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="w-full bg-red-900/20 border border-red-900 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        {hasLoggedToday ? (
          <div className="w-full text-center space-y-2">
            <p className="text-lg text-gray-400">✓ Already logged today</p>
            <p className="text-sm text-gray-600">Come back tomorrow</p>
          </div>
        ) : (
          <div className="w-full space-y-3">
            <button
              onClick={handleLogProof}
              disabled={actionLoading}
              className="w-full py-4 px-6 bg-white text-black font-semibold text-lg rounded-xl hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              I did it
            </button>
            <button className="w-full py-3 px-6 bg-transparent text-gray-500 border border-gray-800 font-medium rounded-xl hover:border-gray-600 hover:text-gray-400 transition-all">
              I'll do it later
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
