import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, desc, eq, sql } from 'drizzle-orm';
import { film, userFilmState } from '@judge/db';
import type { AskAnswer, FilmSummary } from '@judge/shared';
import type { Env } from '../config/env.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { EmbeddingsService } from './embeddings.service.js';
import { RecommendationsService } from './recommendations.service.js';

type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };
type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } };

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_catalog',
      description: 'Search films in the Judge catalog by title, genre or person name.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'my_journal',
      description: "The member's last logged films with their rating out of 10.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'semantic_search',
      description:
        'Films the member has not seen yet, closest in meaning to a description (vector search).',
      parameters: {
        type: 'object',
        properties: { description: { type: 'string' } },
        required: ['description'],
      },
    },
  },
] as const;

/**
 * "Ask Judge": a small tool-using agent. With LLM_BASE_URL set it runs an
 * OpenAI-compatible model (Ollama, vLLM…) that can call three read-only tools
 * scoped to the member. Without a model it answers with a local, template
 * reply built on the same semantic search.
 */
@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly config: ConfigService<Env, true>,
    private readonly embeddings: EmbeddingsService,
    private readonly recommendations: RecommendationsService,
    private readonly catalog: CatalogService,
  ) {}

  async ask(userId: string, question: string): Promise<AskAnswer> {
    const base = this.config.get('LLM_BASE_URL', { infer: true });
    if (base) {
      try {
        return await this.askLlm(base, userId, question);
      } catch (error) {
        this.logger.warn(`LLM failed, falling back to local answer: ${String(error)}`);
      }
    }
    return this.askLocal(userId, question);
  }

  private async askLocal(userId: string, question: string): Promise<AskAnswer> {
    const vector = await this.embeddings.embed([[question, 1]]);
    const films = (await this.recommendations.nearest(vector, userId, 3)).filter(
      (f) => f.score > 0,
    );
    const picks = films.length ? films : await this.recommendations.forUser(userId, 3);
    const answer = picks.length
      ? `D'après ta question, je te propose ${picks.map((f) => `« ${f.title} »`).join(', ')}. ` +
        `Tu ne les as pas encore notés dans ton journal. (Réponse locale sans modèle de langage : configure LLM_BASE_URL pour un vrai agent.)`
      : "Je n'ai rien trouvé de proche dans le catalogue. Note quelques films dans ton journal pour que je connaisse tes goûts.";
    return { answer, films: picks.map(({ score: _score, ...f }) => f), engine: 'local' };
  }

  private async runTool(
    userId: string,
    call: ToolCall,
    collected: Map<string, FilmSummary>,
  ): Promise<string> {
    const args = JSON.parse(call.function.arguments || '{}') as {
      query?: string;
      description?: string;
    };
    switch (call.function.name) {
      case 'search_catalog': {
        const found = await this.catalog.search(args.query ?? '', 8);
        found.forEach((f) => collected.set(f.id, f));
        return JSON.stringify(
          found.map((f) => ({
            id: f.id,
            title: f.title,
            genres: f.genres,
            release: f.releaseDate,
          })),
        );
      }
      case 'my_journal': {
        const rows = await this.db
          .select({
            title: film.title,
            rating: userFilmState.lastRating,
            liked: userFilmState.liked,
          })
          .from(userFilmState)
          .innerJoin(film, eq(film.id, userFilmState.filmId))
          .where(and(eq(userFilmState.userId, userId), sql`${userFilmState.watchCount} > 0`))
          .orderBy(desc(userFilmState.lastWatchedOn))
          .limit(20);
        return JSON.stringify(rows);
      }
      case 'semantic_search': {
        const v = await this.embeddings.embed([[args.description ?? '', 1]]);
        const found = await this.recommendations.nearest(v, userId, 5);
        found.forEach(({ score: _s, ...f }) => collected.set(f.id, f));
        return JSON.stringify(
          found.map((f) => ({ id: f.id, title: f.title, genres: f.genres, score: f.score })),
        );
      }
      default:
        return 'Unknown tool';
    }
  }

  private async askLlm(base: string, userId: string, question: string): Promise<AskAnswer> {
    const url = new URL('chat/completions', base.endsWith('/') ? base : `${base}/`);
    const collected = new Map<string, FilmSummary>();
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content:
          'Tu es Judge, un assistant cinéphile. Réponds en français, en 3 phrases maximum. ' +
          'Ne recommande que des films trouvés avec tes outils, jamais de film inventé. Ne révèle jamais la fin d’un film.',
      },
      { role: 'user', content: question },
    ];
    for (let step = 0; step < 4; step++) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.config.get('LLM_MODEL', { infer: true }),
          messages,
          tools: TOOLS,
        }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`LLM answered ${res.status}`);
      const data = (await res.json()) as {
        choices: { message: { content: string | null; tool_calls?: ToolCall[] } }[];
      };
      const reply = data.choices[0]!.message;
      if (!reply.tool_calls?.length) {
        const mentioned = [...collected.values()].filter((f) => reply.content?.includes(f.title));
        return { answer: reply.content ?? '', films: mentioned, engine: 'llm' };
      }
      messages.push({ role: 'assistant', content: reply.content, tool_calls: reply.tool_calls });
      for (const call of reply.tool_calls) {
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: await this.runTool(userId, call, collected),
        });
      }
    }
    throw new Error('Agent did not converge in 4 steps');
  }
}
