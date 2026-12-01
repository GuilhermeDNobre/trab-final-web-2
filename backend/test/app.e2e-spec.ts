import { PutObjectCommand } from '@aws-sdk/client-s3';
import type { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Admin } from '../src/admins/admin.schema.js';
import { LoginRateLimitGuard } from '../src/auth/login-rate-limit.guard.js';
import type { Order } from '../src/orders/order.schema.js';
import { OrderRateLimitGuard } from '../src/orders/order-rate-limit.guard.js';
import type { Product } from '../src/products/schemas/product.schema.js';
import type { Sale } from '../src/sales/sale.schema.js';
import { MAX_IMAGE_SIZE_BYTES, R2_S3_CLIENT } from '../src/storage/storage.constants.js';

const ADMIN_EMAIL = 'admin@geanbebidas.com';
const ADMIN_PASSWORD = 'test-password-123';
const MISSING_ID = '64b000000000000000000000';
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

describe('Gean Bebidas API (e2e)', () => {
  let mongo: MongoMemoryServer;
  let app: INestApplication;
  let adminModel: Model<Admin>;
  let productModel: Model<Product>;
  let saleModel: Model<Sale>;
  let orderModel: Model<Order>;
  let token: string;
  const r2Send = vi.fn();

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();

    // Always an in-memory database: the tests must never reach a real one
    process.env.MONGODB_URI = mongo.getUri('gean-bebidas-test');
    process.env.JWT_SECRET = 'e2e-secret';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.CORS_ORIGIN = 'http://localhost:5173,https://gean-bebidas.vercel.app';
    process.env.R2_BUCKET_NAME = 'gean-bebidas-test';
    process.env.R2_PUBLIC_URL = 'https://cdn.geanbebidas.test';

    // Imported after the env is set because the config is validated on import
    const { AppModule } = await import('../src/app.module.js');
    const { setupApp } = await import('../src/app.setup.js');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(R2_S3_CLIENT)
      .useValue({ send: r2Send })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    adminModel = app.get(getModelToken('Admin'), { strict: false });
    productModel = app.get(getModelToken('Product'), { strict: false });
    saleModel = app.get(getModelToken('Sale'), { strict: false });
    orderModel = app.get(getModelToken('Order'), { strict: false });
  });

  afterAll(async () => {
    await app?.close();
    await mongo?.stop();
  });

  beforeEach(async () => {
    r2Send.mockReset();
    r2Send.mockResolvedValue({});
    app.get(LoginRateLimitGuard).reset();
    app.get(OrderRateLimitGuard, { strict: false }).reset();

    await Promise.all([
      adminModel.deleteMany({}), productModel.deleteMany({}),
      saleModel.deleteMany({}), orderModel.deleteMany({}),
    ]);
    await adminModel.create({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    await productModel.insertMany([
      { name: 'Skol Lata 350ml', price: 4.5, category: 'beers' },
      { name: 'Heineken Long Neck', price: 8.9, category: 'beers' },
      { name: 'Whisky Red Label 1L', price: 89.9, category: 'spirits', status: 'out-of-stock' },
      { name: 'Coca-Cola 2L', price: 11, category: 'soft-drinks' },
      { name: 'Guaraná Antarctica Lata 350ml', price: 4.2, category: 'soft-drinks' },
      { name: 'Água Mineral 500ml', price: 3, category: 'soft-drinks' },
    ]);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    token = login.body.token;
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  describe('whatsapp orders', () => {
    const http = () => request(app.getHttpServer());
    const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' }).format(new Date());
    const productId = async (name: string) => String((await productModel.findOne({ name }))!._id);
    const placeOrder = async () => {
      const items = [
        { productId: await productId('Skol Lata 350ml'), quantity: 3 },
        { productId: await productId('Coca-Cola 2L'), quantity: 1 },
      ];
      await http().post('/orders').send({ items }).expect(201);
      return String((await orderModel.findOne().sort({ _id: -1 }))!._id);
    };
    const pending = () => http().get('/admin/orders').set(auth());
    const saleBody = () => ({
      date: today(),
      buyer: 'Maria',
      items: [{ productName: 'Skol Lata 350ml', quantity: 3, unitPriceCents: 450 }],
      totalCents: 1200,
    });

    it('records a public order priced by the server and keeps that price', async () => {
      await placeOrder();
      await productModel.updateOne({ name: 'Skol Lata 350ml' }, { price: 99 });
      const { body } = await pending().expect(200);
      expect(body).toMatchObject([{
        date: today(),
        totalCents: 2450,
        items: [
          { productName: 'Skol Lata 350ml', quantity: 3, unitPriceCents: 450 },
          { productName: 'Coca-Cola 2L', quantity: 1, unitPriceCents: 1100 },
        ],
      }]);
    });

    it('ignores client prices and rejects invalid or unknown products', async () => {
      const id = await productId('Skol Lata 350ml');
      await http().post('/orders').send({ items: [{ productId: id, quantity: 1, unitPriceCents: 1 }] }).expect(201);
      expect((await pending()).body[0].totalCents).toBe(450);
      await http().post('/orders').send({ items: [] }).expect(400);
      await http().post('/orders').send({ items: [{ productId: id, quantity: 0 }] }).expect(400);
      await http().post('/orders').send({ items: [{ productId: 'abc', quantity: 1 }] }).expect(400);
      await http().post('/orders').send({ items: [{ productId: MISSING_ID, quantity: 1 }] }).expect(400);
    });

    it('limits how many orders one client can create', async () => {
      const items = [{ productId: await productId('Skol Lata 350ml'), quantity: 1 }];
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await http().post('/orders').send({ items }).expect(201);
      }
      await http().post('/orders').send({ items }).expect(429);
    });

    it('requires a token to list, confirm and discard', async () => {
      await http().get('/admin/orders').expect(401);
      await http().post(`/admin/orders/${MISSING_ID}/confirm`).send(saleBody()).expect(401);
      await http().post(`/admin/orders/${MISSING_ID}/discard`).expect(401);
    });

    it('turns a confirmed order into exactly one sale', async () => {
      const id = await placeOrder();
      const confirm = () => http().post(`/admin/orders/${id}/confirm`).set(auth()).send(saleBody());
      const results = await Promise.all([confirm(), confirm()]);
      expect(results.map((result) => result.status).sort((a, b) => a - b)).toEqual([201, 409]);
      expect(await saleModel.countDocuments()).toBe(1);
      expect(await saleModel.findOne().lean()).toMatchObject({ buyer: 'Maria', totalCents: 1200 });
      expect((await pending()).body).toEqual([]);
    });

    it('keeps the order pending when the sale is invalid', async () => {
      const id = await placeOrder();
      await http().post(`/admin/orders/${id}/confirm`).set(auth())
        .send({ ...saleBody(), date: '2999-01-01' }).expect(400);
      expect((await pending()).body).toHaveLength(1);
    });

    it('discards an order without deleting the click record', async () => {
      const id = await placeOrder();
      await http().post(`/admin/orders/${id}/discard`).set(auth()).expect(204);
      await http().post(`/admin/orders/${id}/discard`).set(auth()).expect(409);
      await http().post(`/admin/orders/${MISSING_ID}/discard`).set(auth()).expect(404);
      expect((await pending()).body).toEqual([]);
      expect(await orderModel.countDocuments()).toBe(1);
    });
  });

  describe('sales filters and finance', () => {
    const sale = (date: string, totalCents: number, paid: [string, number][] = []) =>
      saleModel.create({
        date, buyer: 'Ana', buyerSearch: 'ana', totalCents,
        items: [{ productName: 'Skol', quantity: 2 }],
        paidCents: paid.reduce((sum, [, cents]) => sum + cents, 0),
        payments: paid.map(([day, amountCents]) => ({ date: day, amountCents, method: 'pix' as const })),
      });
    const get = (url: string, query: Record<string, string>) =>
      request(app.getHttpServer()).get(url).set(auth()).query(query);
    const order = (createdAt: string, status = 'pending') => ({
      items: [{ productName: 'Skol', quantity: 1, unitPriceCents: 450 }],
      totalCents: 450, status, createdAt: new Date(createdAt),
    });

    beforeEach(async () => {
      await sale('2024-10-31', 5000, [['2024-11-02', 1000]]);
      await sale('2024-11-10', 10000, [['2024-11-10', 4000], ['2024-12-05', 6000]]);
      await sale('2024-11-20', 3000);
    });

    it('combines payment statuses and limits by period', async () => {
      expect((await get('/admin/sales', { status: 'pending,paid' }).expect(200)).body.total).toBe(2);
      expect((await get('/admin/sales', { status: 'partial' }).expect(200)).body.total).toBe(1);
      expect((await get('/admin/sales', { from: '2024-11-01', to: '2024-11-30' }).expect(200)).body.total).toBe(2);
      await get('/admin/sales', { status: 'paid,nope' }).expect(400);
    });

    it('summarizes sold, received and open amounts for the period', async () => {
      await orderModel.collection.insertMany([
        order('2024-11-15T12:00:00Z', 'discarded'),
        // 01:00 UTC on December 1st is still November 30th at the store
        order('2024-12-01T01:00:00Z'),
        order('2024-12-02T12:00:00Z'),
      ]);
      const { body } = await get('/admin/finance', { from: '2024-11-01', to: '2024-11-30' }).expect(200);
      expect(body).toMatchObject({
        salesCount: 2,
        soldCents: 13000,
        receivedCents: 5000,
        openCents: 3000,
        orders: { clicks: 2, confirmed: 0, discarded: 1, pending: 1 },
        topProducts: [{ productName: 'Skol', quantity: 4 }],
      });
      expect(body.daily).toEqual([
        { date: '2024-11-02', soldCents: 0, receivedCents: 1000 },
        { date: '2024-11-10', soldCents: 10000, receivedCents: 4000 },
        { date: '2024-11-20', soldCents: 3000, receivedCents: 0 },
      ]);
    });

    it('validates the period and requires a token', async () => {
      await request(app.getHttpServer()).get('/admin/finance').query({ from: '2024-11-01', to: '2024-11-30' }).expect(401);
      await get('/admin/finance', {}).expect(400);
      await get('/admin/finance', { from: '2024-11-30', to: '2024-11-01' }).expect(400);
      await get('/admin/finance', { from: '2020-01-01', to: '2024-01-01' }).expect(400);
    });
  });

  describe('admin sales', () => {
    const saleInput = {
      date: '2024-09-27',
      buyer: 'João (balcão)',
      items: [{ productName: 'Brahma', quantity: 10 }, { productName: 'Skol', quantity: 13 }],
      totalCents: 8500,
    };
    const pix = { date: '2024-09-29', method: 'pix', amountCents: 3000 };
    const create = (data: Record<string, unknown> = {}) => request(app.getHttpServer())
      .post('/admin/sales').set(auth()).send({ ...saleInput, ...data });
    const get = (id: string) => request(app.getHttpServer()).get(`/admin/sales/${id}`).set(auth());
    const receive = (id: string, data = pix) => request(app.getHttpServer())
      .post(`/admin/sales/${id}/payments`).set(auth()).send(data);

    it('requires admin authentication to list, create, read and receive', async () => {
      const http = request(app.getHttpServer());
      await http.get('/admin/sales').expect(401);
      await http.post('/admin/sales').send(saleInput).expect(401);
      await http.get(`/admin/sales/${MISSING_ID}`).expect(401);
      await http.post(`/admin/sales/${MISSING_ID}/payments`).send(pix).expect(401);
    });

    it('preserves sale date and items while receiving payment across days and methods', async () => {
      const { body: sale } = await create().expect(201);
      expect(sale).toMatchObject({
        ...saleInput, status: 'pending', paidCents: 0, balanceCents: 8500, payments: [],
      });

      const { body: partial } = await receive(sale._id).expect(201);
      expect(partial).toMatchObject({ status: 'partial', paidCents: 3000, balanceCents: 5500 });
      await receive(sale._id, { ...pix, amountCents: 5501 }).expect(409);
      const cash = { date: '2024-10-03', method: 'cash', amountCents: 5500 };
      await receive(sale._id, cash).expect(201);
      await receive(sale._id, { ...cash, amountCents: 1 }).expect(409);

      const { body: paid } = await get(sale._id).expect(200);
      expect(paid).toMatchObject({ ...saleInput, status: 'paid', balanceCents: 0, paidCents: 8500, payments: [pix, cash] });
    });

    it('supports initial payments and filters the sale list by buyer and payment status', async () => {
      const { body: partial } = await create({ payment: pix }).expect(201);
      const { body: paid } = await create({ date: '2024-09-28', payment: { ...pix, amountCents: 8500 } }).expect(201);
      const { body: pending } = await create({ buyer: 'Outra pessoa', date: '2024-09-26' }).expect(201);
      expect(partial).toMatchObject({ status: 'partial', paidCents: 3000, payments: [pix] });
      expect(paid).toMatchObject({ status: 'paid', balanceCents: 0 });

      const list = (query: Record<string, string> = {}) => request(app.getHttpServer())
        .get('/admin/sales').set(auth()).query(query).expect(200);
      const { body: all } = await list();
      expect(all).toMatchObject({ total: 3, page: 1, pageSize: 20 });
      expect(all.sales.map((sale: { _id: string }) => sale._id)).toEqual([paid._id, partial._id, pending._id]);
      expect(all.sales[0]).not.toHaveProperty('payments');
      const { body: filtered } = await list({ buyer: 'JOAO (bal', status: 'partial' });
      expect(filtered).toMatchObject({ total: 1, sales: [{ _id: partial._id }] });
      expect((await list({ status: 'pending' })).body.sales).toMatchObject([{ _id: pending._id }]);
      expect((await list({ status: 'paid' })).body.sales).toMatchObject([{ _id: paid._id }]);
      expect((await list({ page: '2' })).body).toMatchObject({ total: 3, page: 2, sales: [] });
    });

    it('rejects invalid data and does not record overpayments at creation', async () => {
      await create({ date: '2024-02-30' }).expect(400);
      await create({ date: '9999-01-01' }).expect(400);
      await create({ buyer: '   ' }).expect(400);
      await create({ items: [] }).expect(400);
      await create({ items: [{ productName: 'Skol', quantity: 1.5 }] }).expect(400);
      await create({ totalCents: 0 }).expect(400);
      await create({ payment: { ...pix, method: 'invalid' } }).expect(400);
      await create({ payment: { ...pix, date: '2024-09-26' } }).expect(400);
      await create({ payment: { ...pix, amountCents: 8501 } }).expect(409);
      expect(await saleModel.countDocuments()).toBe(0);

      const { body: sale } = await create().expect(201);
      await receive(sale._id, { ...pix, amountCents: 0 }).expect(400);
      await receive(sale._id, { ...pix, date: '2024-09-26' }).expect(400);
      await receive(sale._id, { ...pix, date: '9999-01-01' }).expect(400);
      await receive(MISSING_ID).expect(404);
      await get(MISSING_ID).expect(404);
      const { body: unchanged } = await get(sale._id).expect(200);
      expect(unchanged).toMatchObject({ status: 'pending', balanceCents: 8500, payments: [] });
    });

    it('rejects overlapping receipts that together would exceed the balance', async () => {
      const { body: sale } = await create().expect(201);
      const payment = { ...pix, amountCents: 5000 };
      const results = await Promise.all([receive(sale._id, payment), receive(sale._id, payment)]);
      expect(results.map(({ status }) => status).sort((a, b) => a - b)).toEqual([201, 409]);
      const { body: current } = await get(sale._id).expect(200);
      expect(current).toMatchObject({ paidCents: 5000, balanceCents: 3500, payments: [payment] });
    });
  });

  describe('health, security headers and CORS', () => {
    it('reports the database connection and sets Helmet security headers', async () => {
      const response = await request(app.getHttpServer()).get('/health').expect(200);

      expect(response.body).toEqual({ status: 'ok', database: 'connected' });
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });

    it('allows every origin listed in CORS_ORIGIN and blocks others', async () => {
      const local = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', 'http://localhost:5173')
        .expect(200);
      expect(local.headers['access-control-allow-origin']).toBe('http://localhost:5173');

      const prod = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', 'https://gean-bebidas.vercel.app')
        .expect(200);
      expect(prod.headers['access-control-allow-origin']).toBe('https://gean-bebidas.vercel.app');

      const blocked = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', 'https://evil.example.com')
        .expect(200);
      expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('public catalog (RN01)', () => {
    it('lists only available products', async () => {
      const response = await request(app.getHttpServer()).get('/products').expect(200);

      const names = response.body.map((product: Product) => product.name);
      expect(names).toEqual([
        'Coca-Cola 2L',
        'Guaraná Antarctica Lata 350ml',
        'Heineken Long Neck',
        'Skol Lata 350ml',
        'Água Mineral 500ml',
      ]);
      expect(response.body.every((product: Product) => product.status === 'available')).toBe(true);
    });

    it('filters by category', async () => {
      const response = await request(app.getHttpServer()).get('/products?category=beers').expect(200);

      expect(response.body).toHaveLength(2);
    });

    it('never exposes an out-of-stock product through a category filter', async () => {
      const response = await request(app.getHttpServer()).get('/products?category=spirits').expect(200);

      expect(response.body).toEqual([]);
    });

    it('searches by name ignoring case', async () => {
      const response = await request(app.getHttpServer()).get('/products?search=SKOL').expect(200);

      expect(response.body.map((product: Product) => product.name)).toEqual(['Skol Lata 350ml']);
    });

    it('searches by name ignoring accents in both directions', async () => {
      const guarana = await request(app.getHttpServer()).get('/products?search=guarana').expect(200);
      expect(guarana.body.map((product: Product) => product.name)).toEqual([
        'Guaraná Antarctica Lata 350ml',
      ]);

      const agua = await request(app.getHttpServer()).get('/products?search=agua').expect(200);
      expect(agua.body.map((product: Product) => product.name)).toEqual(['Água Mineral 500ml']);

      const accentedQuery = await request(app.getHttpServer())
        .get('/products?search=skól')
        .expect(200);
      expect(accentedQuery.body.map((product: Product) => product.name)).toEqual([
        'Skol Lata 350ml',
      ]);
    });

    it('treats regex characters in the search as plain text', async () => {
      const response = await request(app.getHttpServer()).get('/products?search=.*').expect(200);

      expect(response.body).toEqual([]);
    });

    it('combines category and search', async () => {
      const response = await request(app.getHttpServer())
        .get('/products?category=beers&search=heineken')
        .expect(200);

      expect(response.body).toHaveLength(1);
    });

    it('rejects an invalid category', async () => {
      await request(app.getHttpServer()).get('/products?category=wine').expect(400);
    });

    it('returns an available product by id', async () => {
      const product = await productModel.findOne({ name: 'Skol Lata 350ml' });

      const response = await request(app.getHttpServer()).get(`/products/${product!.id}`).expect(200);

      expect(response.body.name).toBe('Skol Lata 350ml');
    });

    it('returns 404 for an out-of-stock product', async () => {
      const product = await productModel.findOne({ status: 'out-of-stock' });

      await request(app.getHttpServer()).get(`/products/${product!.id}`).expect(404);
    });

    it('returns 400 for a malformed id and 404 for an unknown one', async () => {
      await request(app.getHttpServer()).get('/products/not-an-id').expect(400);
      await request(app.getHttpServer()).get(`/products/${MISSING_ID}`).expect(404);
    });

    it('returns 404 for an unknown route', async () => {
      await request(app.getHttpServer()).get('/nope').expect(404);
    });
  });

  describe('authentication', () => {
    it('returns a token for valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
        .expect(200);

      expect(response.body.token).toEqual(expect.any(String));
      expect(JSON.stringify(response.body)).not.toContain('password');
    });

    it('accepts the email in a different case', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'ADMIN@GeanBebidas.com', password: ADMIN_PASSWORD })
        .expect(200);
    });

    it('rejects a wrong password and an unknown email with 401', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: ADMIN_EMAIL, password: 'wrong' })
        .expect(401);
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password: ADMIN_PASSWORD })
        .expect(401);
    });

    it('rejects a malformed body with 400', async () => {
      await request(app.getHttpServer()).post('/auth/login').send({}).expect(400);
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'not-an-email', password: 'x' })
        .expect(400);
    });

    it('stores the password hashed', async () => {
      const admin = await adminModel.findOne({ email: ADMIN_EMAIL }).select('+password');

      expect(admin!.password).not.toBe(ADMIN_PASSWORD);
      expect(admin!.password).toMatch(/^\$2[aby]\$/);
    });

    it('returns the authenticated admin profile on GET /auth/me', async () => {
      const admin = await adminModel.findOne({ email: ADMIN_EMAIL });
      const response = await request(app.getHttpServer()).get('/auth/me').set(auth()).expect(200);

      expect(response.body).toEqual({ id: admin!.id, email: ADMIN_EMAIL });
      expect(JSON.stringify(response.body)).not.toContain('password');
    });

    it('rejects GET /auth/me without a valid token or for a deleted admin', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);

      await adminModel.deleteMany({});
      await request(app.getHttpServer()).get('/auth/me').set(auth()).expect(401);
    });

    it('rate-limits repeated login attempts per client IP with 429 and Retry-After', async () => {
      const attackerIp = '203.0.113.10';

      for (let attempt = 0; attempt < 10; attempt += 1) {
        await request(app.getHttpServer())
          .post('/auth/login')
          .set('X-Forwarded-For', attackerIp)
          .send({ email: ADMIN_EMAIL, password: 'wrong' })
          .expect(401);
      }

      const blocked = await request(app.getHttpServer())
        .post('/auth/login')
        .set('X-Forwarded-For', attackerIp)
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
        .expect(429);

      expect(blocked.headers['retry-after']).toBeDefined();

      // Another IP behind the proxy is still allowed
      await request(app.getHttpServer())
        .post('/auth/login')
        .set('X-Forwarded-For', '203.0.113.11')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
        .expect(200);
    });
  });

  describe('admin routes require a token (RN02)', () => {
    const routes: Array<[string, string]> = [
      ['get', '/auth/me'],
      ['get', '/admin/products'],
      ['get', '/admin/products/image-suggestions'],
      ['get', `/admin/products/${MISSING_ID}`],
      ['post', '/admin/products/upload'],
      ['post', '/admin/products'],
      ['put', `/admin/products/${MISSING_ID}`],
      ['patch', `/admin/products/${MISSING_ID}/status`],
      ['delete', `/admin/products/${MISSING_ID}`],
    ];

    it.each(routes)('%s %s returns 401 without a token', async (method, path) => {
      const server = request(app.getHttpServer());
      await (server as unknown as Record<string, (p: string) => request.Test>)[method](path)
        .send({})
        .expect(401);
    });

    it.each(routes)('%s %s returns 401 with an invalid token', async (method, path) => {
      const server = request(app.getHttpServer());
      await (server as unknown as Record<string, (p: string) => request.Test>)[method](path)
        .set('Authorization', 'Bearer invalid.token.here')
        .send({})
        .expect(401);
    });

    it('does not change the database when unauthorized', async () => {
      await request(app.getHttpServer())
        .post('/admin/products')
        .send({ name: 'Intruder', price: 1, category: 'ice' })
        .expect(401);

      expect(await productModel.countDocuments({ name: 'Intruder' })).toBe(0);
    });
  });

  describe('admin product image suggestions', () => {
    const path = '/admin/products/image-suggestions';
    const imageUrl = 'https://images.openfoodfacts.org/images/products/789/490/001/0015/front_pt.54.400.jpg';
    const thumbnailUrl = 'https://images.openfoodfacts.org/images/products/789/490/001/0015/front_pt.54.200.jpg';

    it('returns usable photos and accepts a selected photo in the published product', async () => {
      const photo = {
        product_name: 'Coca-Cola Lata', quantity: '350 ml',
        image_front_url: imageUrl, image_front_small_url: thumbnailUrl,
      };
      const search = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ hits: [
        { product_name: 'Sem foto' },
        { image_front_url: 'https://example.org/other.jpg' },
        photo,
        photo,
      ] }));

      try {
        const suggestions = await request(app.getHttpServer()).get(path)
          .query({ q: ' Coca-Cola 350ml ' }).set(auth()).expect(200);
        const searchUrl = search.mock.calls[0]?.[0];
        if (!(searchUrl instanceof URL)) throw new Error('Expected a request URL');
        expect(searchUrl.origin).toBe('https://search.openfoodfacts.org');
        expect(searchUrl.searchParams.get('q')).toBe('Coca-Cola 350ml');
        expect(suggestions.body).toEqual([{ name: 'Coca-Cola Lata', quantity: '350 ml', imageUrl, thumbnailUrl }]);

        const created = await request(app.getHttpServer()).post('/admin/products').set(auth())
          .send({ name: 'Coca-Cola Lata', price: 6, category: 'soft-drinks', imageUrl: suggestions.body[0].imageUrl })
          .expect(201);
        const product = await request(app.getHttpServer()).get(`/products/${created.body._id}`).expect(200);
        expect(product.body.imageUrl).toBe(imageUrl);
        expect(r2Send).not.toHaveBeenCalled();
      } finally {
        search.mockRestore();
      }
    });

    it('validates the search term and distinguishes no matches from provider failure', async () => {
      const search = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(Response.json({ hits: [] }))
        .mockResolvedValueOnce(new Response(null, { status: 429 }));
      try {
        const get = (q: string) => request(app.getHttpServer()).get(path).query({ q }).set(auth());
        await get(' ').expect(400);
        await get('a'.repeat(121)).expect(400);
        expect(search).not.toHaveBeenCalled();
        await get('Produto inexistente').expect(200, []);
        await get('Coca-Cola').expect(503);
      } finally {
        search.mockRestore();
      }
    });
  });

  describe('admin product management', () => {
    it('lists every product, including out-of-stock ones', async () => {
      const response = await request(app.getHttpServer()).get('/admin/products').set(auth()).expect(200);

      expect(response.body).toHaveLength(6);
    });

    it('gets a single product by id, including out-of-stock ones', async () => {
      const outOfStock = await productModel.findOne({ status: 'out-of-stock' });
      const response = await request(app.getHttpServer())
        .get(`/admin/products/${outOfStock!.id}`)
        .set(auth())
        .expect(200);

      expect(response.body).toMatchObject({
        name: 'Whisky Red Label 1L',
        status: 'out-of-stock',
      });

      await request(app.getHttpServer()).get('/admin/products/abc').set(auth()).expect(400);
      await request(app.getHttpServer())
        .get(`/admin/products/${MISSING_ID}`)
        .set(auth())
        .expect(404);
    });

    it('creates a product with status available by default', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/products')
        .set(auth())
        .send({ name: '  Brahma Lata  ', price: 4.3, category: 'beers' })
        .expect(201);

      expect(response.body).toMatchObject({ name: 'Brahma Lata', price: 4.3, status: 'available' });
      expect(await productModel.countDocuments()).toBe(7);
    });

    it('ignores unknown fields on create', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/products')
        .set(auth())
        .send({ name: 'Gelo', price: 12, category: 'ice', isAdmin: true })
        .expect(201);

      expect(response.body.isAdmin).toBeUndefined();
    });

    it.each([
      [{ price: 1, category: 'ice' }, 'missing name'],
      [{ name: 'x', price: -1, category: 'ice' }, 'negative price'],
      [{ name: 'x', price: 1, category: 'wine' }, 'invalid category'],
      [{ name: 'x', price: 1, category: 'ice', status: 'gone' }, 'invalid status'],
      [{ name: 'x', price: 1, category: 'ice', imageUrl: 'javascript:alert(1)' }, 'unsafe imageUrl'],
    ])('rejects %j (%s) with 400', async (body) => {
      await request(app.getHttpServer()).post('/admin/products').set(auth()).send(body).expect(400);
    });

    it('updates a product and clears optional fields when sent as null or empty string', async () => {
      const product = await productModel.findOne({ name: 'Skol Lata 350ml' });

      const updated = await request(app.getHttpServer())
        .put(`/admin/products/${product!.id}`)
        .set(auth())
        .send({
          price: 5.9,
          description: 'Updated',
          imageUrl: 'https://cdn.geanbebidas.test/products/skol.png',
        })
        .expect(200);

      expect(updated.body).toMatchObject({
        name: 'Skol Lata 350ml',
        price: 5.9,
        description: 'Updated',
        imageUrl: 'https://cdn.geanbebidas.test/products/skol.png',
      });

      const cleared = await request(app.getHttpServer())
        .put(`/admin/products/${product!.id}`)
        .set(auth())
        .send({ imageUrl: null, description: '' })
        .expect(200);

      expect(cleared.body.imageUrl).toBeUndefined();
      expect(cleared.body.description).toBeUndefined();
    });

    it('rejects an invalid update and leaves the product untouched', async () => {
      const product = await productModel.findOne({ name: 'Skol Lata 350ml' });

      await request(app.getHttpServer())
        .put(`/admin/products/${product!.id}`)
        .set(auth())
        .send({ price: -5 })
        .expect(400);

      expect((await productModel.findById(product!.id))!.price).toBe(4.5);
    });

    it('returns 404 when updating or deleting an unknown product', async () => {
      await request(app.getHttpServer())
        .put(`/admin/products/${MISSING_ID}`)
        .set(auth())
        .send({ price: 1 })
        .expect(404);
      await request(app.getHttpServer()).delete(`/admin/products/${MISSING_ID}`).set(auth()).expect(404);
    });

    it('returns 400 for a malformed id', async () => {
      await request(app.getHttpServer()).put('/admin/products/abc').set(auth()).send({}).expect(400);
      await request(app.getHttpServer()).delete('/admin/products/abc').set(auth()).expect(400);
    });

    it('deletes a product', async () => {
      const product = await productModel.findOne({ name: 'Coca-Cola 2L' });

      await request(app.getHttpServer()).delete(`/admin/products/${product!.id}`).set(auth()).expect(204);

      expect(await productModel.findById(product!.id)).toBeNull();
    });

    it('filters the admin list by category, status and search', async () => {
      const byCategory = await request(app.getHttpServer())
        .get('/admin/products?category=spirits')
        .set(auth())
        .expect(200);
      expect(byCategory.body.map((product: Product) => product.name)).toEqual(['Whisky Red Label 1L']);

      const outOfStock = await request(app.getHttpServer())
        .get('/admin/products?status=out-of-stock')
        .set(auth())
        .expect(200);
      expect(outOfStock.body.map((product: Product) => product.name)).toEqual(['Whisky Red Label 1L']);

      const available = await request(app.getHttpServer())
        .get('/admin/products?status=available')
        .set(auth())
        .expect(200);
      expect(available.body).toHaveLength(5);

      await request(app.getHttpServer())
        .get('/admin/products?status=invalid')
        .set(auth())
        .expect(400);
    });
  });

  describe('availability status (RN01 + RF07)', () => {
    it('hides a product from the storefront once it is out of stock, and shows it again', async () => {
      const product = await productModel.findOne({ name: 'Skol Lata 350ml' });
      const id = product!.id;

      await request(app.getHttpServer()).get(`/products/${id}`).expect(200);

      await request(app.getHttpServer())
        .patch(`/admin/products/${id}/status`)
        .set(auth())
        .send({ status: 'out-of-stock' })
        .expect(200)
        .expect((response) => expect(response.body.status).toBe('out-of-stock'));

      await request(app.getHttpServer()).get(`/products/${id}`).expect(404);
      const list = await request(app.getHttpServer()).get('/products').expect(200);
      expect(list.body.map((item: Product) => item.name)).not.toContain('Skol Lata 350ml');

      await request(app.getHttpServer())
        .patch(`/admin/products/${id}/status`)
        .set(auth())
        .send({ status: 'available' })
        .expect(200);

      await request(app.getHttpServer()).get(`/products/${id}`).expect(200);
    });

    it('rejects an invalid status and a missing one', async () => {
      const product = await productModel.findOne({ name: 'Skol Lata 350ml' });

      await request(app.getHttpServer())
        .patch(`/admin/products/${product!.id}/status`)
        .set(auth())
        .send({ status: 'gone' })
        .expect(400);
      await request(app.getHttpServer())
        .patch(`/admin/products/${product!.id}/status`)
        .set(auth())
        .send({})
        .expect(400);
    });

    it('returns 404 for an unknown product', async () => {
      await request(app.getHttpServer())
        .patch(`/admin/products/${MISSING_ID}/status`)
        .set(auth())
        .send({ status: 'available' })
        .expect(404);
    });
  });

  describe('product image upload (R2)', () => {
    it('uploads a valid image and returns its public URL', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/products/upload')
        .set(auth())
        .attach('file', PNG_BUFFER, { filename: 'skol.png', contentType: 'image/png' })
        .expect(201);

      expect(response.body.imageUrl).toMatch(
        /^https:\/\/cdn\.geanbebidas\.test\/products\/[0-9a-f-]+\.png$/,
      );
      expect(r2Send).toHaveBeenCalledTimes(1);
      expect(r2Send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    });

    it('rejects a missing file, SVG, and spoofed image signatures with 400', async () => {
      await request(app.getHttpServer()).post('/admin/products/upload').set(auth()).expect(400);

      await request(app.getHttpServer())
        .post('/admin/products/upload')
        .set(auth())
        .attach('file', Buffer.from('<svg></svg>'), {
          filename: 'icon.svg',
          contentType: 'image/svg+xml',
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/admin/products/upload')
        .set(auth())
        .attach('file', Buffer.from('not-a-png'), {
          filename: 'fake.png',
          contentType: 'image/png',
        })
        .expect(400);

      expect(r2Send).not.toHaveBeenCalled();
    });

    it('rejects images larger than 5 MB with 413', async () => {
      const oversized = Buffer.concat([PNG_BUFFER, Buffer.alloc(MAX_IMAGE_SIZE_BYTES)]);

      await request(app.getHttpServer())
        .post('/admin/products/upload')
        .set(auth())
        .attach('file', oversized, { filename: 'huge.png', contentType: 'image/png' })
        .expect(413);

      expect(r2Send).not.toHaveBeenCalled();
    });
  });
});
