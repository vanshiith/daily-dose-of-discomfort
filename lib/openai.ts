import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generate a personalized uncomfortable action based on user's identity description
 *
 * @param identityDescription - User's custom identity (e.g., "Someone who doesn't procrastinate")
 * @param previousActions - Array of recent actions to avoid repetition
 * @returns A single uncomfortable action (string)
 */
export async function generateDailyAction(
  identityDescription: string,
  previousActions: string[] = []
): Promise<string> {
  const prompt = `You are helping someone build discipline through small, uncomfortable daily actions.

Their identity: "${identityDescription}"

Generate ONE specific, actionable task that:
1. Takes 5 minutes or less
2. Is slightly uncomfortable (small activation energy)
3. Directly reinforces their identity
4. Is concrete and measurable
5. Can be done today

${previousActions.length > 0 ? `Avoid these recent actions:\n${previousActions.map(a => `- ${a}`).join('\n')}` : ''}

Return ONLY the action itself, no explanation or preamble. Make it personal and specific to their identity.

Examples of good actions:
- "Text someone you've been avoiding and apologize"
- "Delete one app that wastes your time right now"
- "Do 20 pushups wherever you are, even if people are watching"

Your action:`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a supportive coach helping people build discipline through small daily challenges. Be direct, specific, and actionable.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    temperature: 0.8,
    max_tokens: 100,
  });

  const action = completion.choices[0]?.message?.content?.trim();

  if (!action) {
    throw new Error('Failed to generate action');
  }

  return action;
}
