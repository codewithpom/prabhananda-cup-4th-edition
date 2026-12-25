import { GoogleGenAI } from '@google/genai';
import { Match } from '../types';

function getClient(): GoogleGenAI {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error('Gemini API key not configured');
  return new GoogleGenAI({ apiKey });
}

function formatEvents(match: Match): string {
  if (!match.events || match.events.length === 0) return 'No events recorded yet.';
  return match.events
    .map((e) => `${e.time} — [${e.type}] ${e.description}`)
    .join('\n');
}

export async function generateMatchCommentary(match: Match): Promise<string> {
  const homeScore = match.homeScore !== null ? match.homeScore : '-';
  const awayScore = match.awayScore !== null ? match.awayScore : '-';
  const events = formatEvents(match);

  const prompt =
    `You are a sports journalist covering the Prabhananda Cup, an Under-16 football tournament in West Bengal, India. ` +
    `Write a 2-paragraph editorial summary for this match:\n\n` +
    `${match.homeTeam.name} ${homeScore} — ${awayScore} ${match.awayTeam.name}\n` +
    `Status: ${match.status}\n` +
    `Date: ${match.date}\n\n` +
    `Key events:\n${events}\n\n` +
    `Write in an energetic but factual sports journalism tone. Keep it under 120 words total.`;

  const response = await getClient().models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
  });
  if (!response.text) throw new Error('Gemini returned no commentary');
  return response.text;
}
