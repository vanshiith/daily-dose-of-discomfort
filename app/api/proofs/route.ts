import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Log a proof (POST)
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { actionDescription } = await request.json();
    if (!actionDescription) {
      return NextResponse.json(
        { error: 'Action description required' },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split('T')[0];

    // Check if already logged today
    const { data: existingProof } = await supabase
      .from('proofs')
      .select('id')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (existingProof) {
      return NextResponse.json(
        { error: 'Already logged today' },
        { status: 400 }
      );
    }

    // Insert proof
    const { error: insertError } = await supabase.from('proofs').insert({
      user_id: user.id,
      action_description: actionDescription,
      date: today,
    });

    if (insertError) throw insertError;

    // Increment proof count and update last_action_date
    const { data: profile, error: updateError } = await supabase
      .from('profiles')
      .update({
        proof_count: await getNewProofCount(supabase, user.id),
        last_action_date: today,
      })
      .eq('id', user.id)
      .select('proof_count')
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      proofCount: profile.proof_count,
    });
  } catch (error: any) {
    console.error('Error logging proof:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to log proof' },
      { status: 500 }
    );
  }
}

// Get user's proofs (GET)
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: proofs, error: proofsError } = await supabase
      .from('proofs')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false });

    if (proofsError) throw proofsError;

    return NextResponse.json({ proofs: proofs || [] });
  } catch (error: any) {
    console.error('Error fetching proofs:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch proofs' },
      { status: 500 }
    );
  }
}

// Helper to get new proof count
async function getNewProofCount(supabase: any, userId: string): Promise<number> {
  const { count } = await supabase
    .from('proofs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  return count || 0;
}
