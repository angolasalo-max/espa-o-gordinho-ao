import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const indexPath = path.join(__dirname, 'index.html');
const adminPath = path.join(__dirname, 'public', 'admin.html');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();
const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const VALID_CATEGORIES = new Set(['burgers', 'wraps', 'snacks', 'pratos']);
const ALLOWED_IMAGE_KEYS = new Set([
  'smash', 'frangob', 'peixeb', 'shawarma', 'fajita', 'hot', 'fries',
  'tosta', 'passarinho', 'familia', 'roast', 'steak', 'calulu', 'crispy', 'logo',
]);

const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

function createUserClient(accessToken) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(String(value));
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parsePositiveId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateProductPayload(body, isUpdate = false) {
  if (!body || typeof body !== 'object') {
    return { error: 'Dados do produto inválidos.' };
  }

  const out = {};

  if (!isUpdate || body.name !== undefined) {
    const name = sanitizeText(body.name, 120);
    if (!name) return { error: 'O nome do prato é obrigatório.' };
    out.name = name;
  }

  if (!isUpdate || body.description !== undefined) {
    out.description = sanitizeText(typeof body.description === 'string' ? body.description : '', 1000);
  }

  if (!isUpdate || body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isInteger(price) || price < 0 || price > 100000000) {
      return { error: 'Preço inválido. Usa um número inteiro em Kzs.' };
    }
    out.price = price;
  }

  if (!isUpdate || body.prep_time !== undefined) {
    out.prep_time = sanitizeText(typeof body.prep_time === 'string' ? body.prep_time : 'Entrega rápida', 80) || 'Entrega rápida';
  }

  if (!isUpdate || body.category !== undefined) {
    const category = sanitizeText(body.category, 30);
    if (!VALID_CATEGORIES.has(category)) {
      return { error: 'Categoria inválida.' };
    }
    out.category = category;
  }

  if (body.image_key !== undefined) {
    const key = sanitizeText(body.image_key, 40);
    out.image_key = ALLOWED_IMAGE_KEYS.has(key) ? key : 'smash';
  } else if (!isUpdate) {
    out.image_key = 'smash';
  }

  if (body.image_url !== undefined) {
    const rawUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';
    if (rawUrl && (!isValidHttpUrl(rawUrl) || rawUrl.length > 1000)) {
      return { error: 'URL da imagem inválida. Usa http:// ou https://.' };
    }
    out.image_url = rawUrl || null;
  }

  if (body.video_index !== undefined) {
    if (body.video_index === null || body.video_index === '') {
      out.video_index = null;
    } else {
      const vi = Number(body.video_index);
      if (!Number.isInteger(vi) || vi < 0 || vi > 20) {
        return { error: 'Índice de vídeo inválido.' };
      }
      out.video_index = vi;
    }
  }

  if (body.is_best_seller !== undefined) out.is_best_seller = Boolean(body.is_best_seller);
  if (body.has_components_label !== undefined) out.has_components_label = Boolean(body.has_components_label);
  if (body.is_active !== undefined) out.is_active = Boolean(body.is_active);

  if (body.sort_order !== undefined) {
    const order = Number(body.sort_order);
    if (!Number.isInteger(order) || order < 0 || order > 100000) {
      return { error: 'Ordem inválida.' };
    }
    out.sort_order = order;
  }

  return { data: out };
}

function validateServicePayload(body, isUpdate = false) {
  if (!body || typeof body !== 'object') {
    return { error: 'Dados do serviço inválidos.' };
  }
  const out = {};
  if (!isUpdate || body.title !== undefined) {
    const title = sanitizeText(body.title, 160);
    if (!title) return { error: 'O nome do serviço é obrigatório.' };
    out.title = title;
  }
  if (body.sort_order !== undefined) {
    const order = Number(body.sort_order);
    if (!Number.isInteger(order) || order < 0 || order > 100000) {
      return { error: 'Ordem inválida.' };
    }
    out.sort_order = order;
  }
  if (body.is_active !== undefined) out.is_active = Boolean(body.is_active);
  return { data: out };
}

function validateSettingsPayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Definições inválidas.' };
  }
  const address = sanitizeText(typeof body.address === 'string' ? body.address : '', 600);
  const phone = sanitizeText(typeof body.phone === 'string' ? body.phone : '', 40);
  const whatsappRaw = typeof body.whatsapp === 'string' ? body.whatsapp.replace(/\D/g, '') : '';
  const whatsapp = whatsappRaw.slice(0, 20);
  const email = sanitizeText(typeof body.email === 'string' ? body.email : '', 120);
  const maps_url = sanitizeText(typeof body.maps_url === 'string' ? body.maps_url : '', 500);

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'E-mail inválido.' };
  }
  if (maps_url && !isValidHttpUrl(maps_url)) {
    return { error: 'Link do Google Maps inválido. Usa http:// ou https://.' };
  }

  let chef_product_id = null;
  if (body.chef_product_id !== undefined && body.chef_product_id !== null && body.chef_product_id !== '') {
    const parsedId = parsePositiveId(body.chef_product_id);
    if (!parsedId) return { error: 'Produto em destaque inválido.' };
    chef_product_id = parsedId;
  }

  return {
    data: { id: 1, address, phone, whatsapp, email, maps_url, chef_product_id },
  };
}

// --- Real-time SSE hub powered by Supabase Realtime ---
const sseClients = new Set();

function broadcastUpdate(table, eventType) {
  const payload = JSON.stringify({ table, eventType, ts: Date.now() });
  const message = `event: update\ndata: ${payload}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(message);
    } catch {
      sseClients.delete(res);
    }
  }
}

let realtimeChannel = null;
if (supabase && !process.env.VERCEL) {
  realtimeChannel = supabase
    .channel('espaco-gordinho-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (p) => {
      broadcastUpdate('products', p.eventType);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, (p) => {
      broadcastUpdate('services', p.eventType);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (p) => {
      broadcastUpdate('site_settings', p.eventType);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log('Supabase Realtime channel subscribed.');
      }
    });
}

async function fetchStoreContent(includeInactive = false, client = supabase) {
  const productsQuery = client
    .from('products')
    .select('id, name, description, price, prep_time, category, image_key, image_url, video_index, is_best_seller, has_components_label, is_active, sort_order, updated_at')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (!includeInactive) productsQuery.eq('is_active', true);

  const servicesQuery = client
    .from('services')
    .select('id, title, sort_order, is_active, updated_at')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (!includeInactive) servicesQuery.eq('is_active', true);

  const settingsQuery = client
    .from('site_settings')
    .select('id, address, phone, whatsapp, email, maps_url, chef_product_id, updated_at')
    .eq('id', 1)
    .maybeSingle();

  const [pRes, sRes, stRes] = await Promise.all([productsQuery, servicesQuery, settingsQuery]);
  if (pRes.error) throw pRes.error;
  if (sRes.error) throw sRes.error;
  if (stRes.error) throw stRes.error;

  return {
    products: pRes.data || [],
    services: sRes.data || [],
    settings: stRes.data || null,
  };
}

async function requireAdmin(req, res, next) {
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase ainda não está configurado no servidor.' });
  }
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sessão necessária. Inicia sessão primeiro.' });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Token de sessão inválido.' });
  }
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Sessão expirada ou inválida.' });
    }
    req.user = data.user;
    req.supabaseUser = createUserClient(token);
    return next();
  } catch {
    return res.status(401).json({ error: 'Não foi possível validar a sessão.' });
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.sendFile(indexPath);
});

app.get('/admin', (_req, res) => {
  res.sendFile(adminPath);
});

let schemaWarningLogged = false;

function isMissingSchemaError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /schema cache/i.test(msg) ||
    /could not find the table/i.test(msg)
  );
}

// Public live content endpoint
app.get('/api/content', async (_req, res) => {
  if (!supabase) {
    return res.json({ configured: false });
  }
  try {
    const data = await fetchStoreContent(false, supabase);
    schemaWarningLogged = false;
    return res.json({ configured: true, schemaReady: true, ...data });
  } catch (err) {
    if (isMissingSchemaError(err) || String(err?.code || '') === '42501') {
      if (!schemaWarningLogged) {
        schemaWarningLogged = true;
        const msg = String(err?.code || '') === '42501'
          ? '[api/content] Missing Postgres GRANT permissions. Run the GRANT statements from supabase/schema.sql in your Supabase SQL Editor.'
          : '[api/content] Supabase tables not found yet. Run supabase/schema.sql in your Supabase SQL Editor.';
        console.warn(msg);
      }
      return res.json({ configured: true, schemaReady: false });
    }
    console.error('[api/content] Failed to load Supabase content:', err?.code || '', err?.message || err);
    return res.status(500).json({ configured: true, error: 'Erro ao carregar dados da base de dados.' });
  }
});

// Public real-time SSE stream
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  // Vercel serverless functions cannot keep SSE streams open indefinitely.
  if (process.env.VERCEL) {
    res.write(`retry: 5000\nevent: ready\ndata: ${JSON.stringify({ configured: isSupabaseConfigured, mode: 'poll' })}\n\n`);
    return res.end();
  }

  res.write(`event: ready\ndata: ${JSON.stringify({ configured: isSupabaseConfigured })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Admin auth endpoints
app.get('/api/admin/status', (_req, res) => {
  res.json({ configured: isSupabaseConfigured });
});

app.post('/api/admin/login', async (req, res) => {
  if (!supabase) {
    return res.status(503).json({ error: 'Configura SUPABASE_URL e SUPABASE_ANON_KEY nas definições do servidor.' });
  }
  const email = sanitizeText(req.body?.email, 160);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ error: 'Preenche o e-mail e a palavra-passe.' });
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.session?.access_token) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }
    return res.json({
      access_token: data.session.access_token,
      user: { id: data.user.id, email: data.user.email },
    });
  } catch {
    return res.status(500).json({ error: 'Erro ao iniciar sessão.' });
  }
});

app.post('/api/admin/logout', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ user: { id: req.user.id, email: req.user.email } });
});

app.get('/api/admin/content', requireAdmin, async (req, res) => {
  try {
    const data = await fetchStoreContent(true, req.supabaseUser);
    return res.json({ schemaReady: true, ...data });
  } catch (err) {
    if (isMissingSchemaError(err) || String(err?.code || '') === '42501') {
      return res.json({
        schemaReady: false,
        products: [],
        services: [],
        settings: null,
        message: String(err?.code || '') === '42501'
          ? 'Faltam permissões GRANT nas tabelas do Supabase. Executa os comandos GRANT de supabase/schema.sql no SQL Editor.'
          : 'As tabelas ainda não existem no Supabase. Executa supabase/schema.sql no SQL Editor do teu projeto Supabase.',
      });
    }
    console.error('[api/admin/content]', err?.message || err);
    return res.status(500).json({ error: 'Erro ao carregar conteúdo de gestão.' });
  }
});

// Admin products CRUD
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const { error: vErr, data: payload } = validateProductPayload(req.body, false);
  if (vErr) return res.status(400).json({ error: vErr });
  try {
    const { data, error } = await req.supabaseUser.from('products').insert(payload).select().single();
    if (error) throw error;
    broadcastUpdate('products', 'INSERT');
    return res.status(201).json(data);
  } catch (err) {
    console.error('[POST /api/admin/products]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível criar o prato.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido.' });
  const { error: vErr, data: payload } = validateProductPayload(req.body, true);
  if (vErr) return res.status(400).json({ error: vErr });
  try {
    const { data, error } = await req.supabaseUser.from('products').update(payload).eq('id', id).select().single();
    if (error) throw error;
    broadcastUpdate('products', 'UPDATE');
    return res.json(data);
  } catch (err) {
    console.error('[PUT /api/admin/products/:id]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível atualizar o prato.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido.' });
  try {
    const { error } = await req.supabaseUser.from('products').delete().eq('id', id);
    if (error) throw error;
    broadcastUpdate('products', 'DELETE');
    return res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/products/:id]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível eliminar o prato.' });
  }
});

// Admin services CRUD
app.post('/api/admin/services', requireAdmin, async (req, res) => {
  const { error: vErr, data: payload } = validateServicePayload(req.body, false);
  if (vErr) return res.status(400).json({ error: vErr });
  try {
    const { data, error } = await req.supabaseUser.from('services').insert(payload).select().single();
    if (error) throw error;
    broadcastUpdate('services', 'INSERT');
    return res.status(201).json(data);
  } catch (err) {
    console.error('[POST /api/admin/services]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível criar o serviço.' });
  }
});

app.put('/api/admin/services/:id', requireAdmin, async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido.' });
  const { error: vErr, data: payload } = validateServicePayload(req.body, true);
  if (vErr) return res.status(400).json({ error: vErr });
  try {
    const { data, error } = await req.supabaseUser.from('services').update(payload).eq('id', id).select().single();
    if (error) throw error;
    broadcastUpdate('services', 'UPDATE');
    return res.json(data);
  } catch (err) {
    console.error('[PUT /api/admin/services/:id]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível atualizar o serviço.' });
  }
});

app.delete('/api/admin/services/:id', requireAdmin, async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido.' });
  try {
    const { error } = await req.supabaseUser.from('services').delete().eq('id', id);
    if (error) throw error;
    broadcastUpdate('services', 'DELETE');
    return res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/admin/services/:id]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível eliminar o serviço.' });
  }
});

// Admin site settings update
app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const { error: vErr, data: payload } = validateSettingsPayload(req.body);
  if (vErr) return res.status(400).json({ error: vErr });
  try {
    const { data, error } = await req.supabaseUser
      .from('site_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    broadcastUpdate('site_settings', 'UPDATE');
    return res.json(data);
  } catch (err) {
    console.error('[PUT /api/admin/settings]', err?.message || err);
    return res.status(500).json({ error: 'Não foi possível guardar as definições.' });
  }
});

app.use((req, res) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(indexPath);
  }
  return res.status(404).end();
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  process.on('SIGTERM', () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel).catch(() => {});
    }
    process.exit(0);
  });
}

export default app;
