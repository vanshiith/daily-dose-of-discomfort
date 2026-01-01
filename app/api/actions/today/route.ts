import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { generateDailyAction } from '@/lib/openai';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function GET(request: Request) {
  try {
    // Get auth token from header
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Create Supabase client with user's token
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date().toISOString().split('T')[0];

    // Check if action already exists for today
    const { data: existingAction } = await supabase
      .from('daily_actions')
      .select('action_text')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (existingAction) {
      return NextResponse.json({ action: existingAction.action_text });
    }

    // Get user's identity description
    const { data: profile } = await supabase
      .from('profiles')
      .select('identity_description')
      .eq('id', user.id)
      .single();

    if (!profile?.identity_description) {
      return NextResponse.json(
        { error: 'Identity description not found' },
        { status: 400 }
      );
    }

    // Get recent actions to avoid repetition
    const { data: recentActions } = await supabase
      .from('proofs')
      .select('action_description')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(10);

    const previousActions = recentActions?.map((p) => p.action_description) || [];

    // Generate new action using OpenAI
    const action = await generateDailyAction(
      profile.identity_description,
      previousActions
    );

    // Cache the action
    await supabase.from('daily_actions').insert({
      user_id: user.id,
      action_text: action,
      date: today,
    });

    return NextResponse.json({ action });
  } catch (error: any) {
    console.error('Error generating action:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate action' },
      { status: 500 }
    );
  }
}
