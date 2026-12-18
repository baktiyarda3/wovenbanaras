import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

const DEFAULT_SHIPPING_SETTINGS = {
  enableShippingCalculator: true,
  freeShippingEnabled: true,
  freeShippingThreshold: 2999,
  defaultShippingCost: 150,
  expressShippingCost: 350,
  enableCod: true,
  codCharge: 0,
  defaultEstimatedDays: '3-5 business days',
  originPincode: '221001',
  originCity: 'Varanasi',
  originState: 'Uttar Pradesh',
};

// Public: GET shipping settings
router.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'shipping_settings' } });
    return sendSuccess(res, { ...DEFAULT_SHIPPING_SETTINGS, ...((cfg?.value as any) || {}) });
  } catch (error) {
    next(error);
  }
});

// Admin: PUT shipping settings
router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).storeConfig.findUnique({ where: { key: 'shipping_settings' } });
    const merged = { ...DEFAULT_SHIPPING_SETTINGS, ...((existing?.value as any) || {}), ...(req.body || {}) };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'shipping_settings' },
      update: { value: merged },
      create: { key: 'shipping_settings', category: 'shipping', value: merged },
    });
    return sendSuccess(res, merged, 'Shipping settings saved successfully');
  } catch (error) {
    next(error);
  }
});

// Public: GET active shipping methods (or all with ?all=true)
router.get('/methods', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeAll = req.query.all === 'true';
    const methods = await (prisma as any).shippingMethod.findMany({
      where: includeAll ? { deletedAt: null } : { isActive: true, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { baseCost: 'asc' }],
    });
    return sendSuccess(res, methods);
  } catch (error) {
    next(error);
  }
});

// Public: GET active shipping zones (or all with ?all=true)
router.get('/zones', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeAll = req.query.all === 'true';
    const zones = await (prisma as any).shippingZone.findMany({
      where: includeAll ? { deletedAt: null } : { isActive: true, deletedAt: null },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, zones);
  } catch (error) {
    next(error);
  }
});

// Public: GET shipping rates
router.get('/rates', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeAll = req.query.all === 'true';
    const rates = await (prisma as any).shippingRate.findMany({
      where: includeAll ? { deletedAt: null } : { isActive: true, deletedAt: null },
      include: { method: true, zone: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, rates);
  } catch (error) {
    next(error);
  }
});

// Public: GET pincode list (Admin or storefront lookup)
router.get('/pincodes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : '';
    const pincodes = await (prisma as any).pincodeService.findMany({
      where: {
        deletedAt: null,
        ...(search
          ? {
              OR: [
                { pincode: { contains: search } },
                { city: { contains: search } },
                { state: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: [{ priority: 'asc' }, { pincode: 'asc' }],
      take: 500,
    });
    return sendSuccess(res, pincodes);
  } catch (error) {
    next(error);
  }
});

// Public: GET check single pincode serviceability
router.get('/pincodes/check/:pincode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pincode = String(req.params.pincode || '').trim();
    if (!pincode) {
      return sendError(res, 'Pincode is required', 400);
    }

    const record = await (prisma as any).pincodeService.findFirst({
      where: { pincode, deletedAt: null, isActive: true },
    });

    if (record) {
      return sendSuccess(res, {
        pincode: record.pincode,
        city: record.city,
        state: record.state,
        country: record.country,
        deliveryAvailable: record.deliveryAvailable,
        codAvailable: record.isCodAvailable,
        expressAvailable: record.expressAvailable,
        estimatedDays: `${record.deliveryDays}-${record.deliveryDays + 2} business days`,
        deliveryDays: record.deliveryDays,
        shippingCharge: Number(record.shippingCharge),
        freeShippingAbove: record.freeShippingAbove ? Number(record.freeShippingAbove) : null,
        notes: record.notes,
        configured: true,
      });
    }

    // Check matching ShippingZone by postalCodes if specific pincode record not present
    const zones = await (prisma as any).shippingZone.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { priority: 'asc' },
    });
    const matchedZone = zones.find((z) => {
      const codes = Array.isArray(z.postalCodes) ? (z.postalCodes as any[]).map(String) : [];
      return codes.some((c) => c === pincode || (c.endsWith('*') && pincode.startsWith(c.slice(0, -1))));
    });

    if (matchedZone) {
      return sendSuccess(res, {
        pincode,
        city: matchedZone.name,
        state: Array.isArray(matchedZone.states) ? String(matchedZone.states[0] || '') : '',
        country: 'India',
        deliveryAvailable: true,
        codAvailable: matchedZone.codAvailable,
        expressAvailable: matchedZone.expressAvailable,
        estimatedDays: matchedZone.estimatedDays || '4-6 business days',
        shippingCharge: Number(matchedZone.rate),
        configured: true,
        fromZone: matchedZone.name,
      });
    }

    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'shipping_settings' } });
    const settings = { ...DEFAULT_SHIPPING_SETTINGS, ...((cfg?.value as any) || {}) };

    return sendSuccess(res, {
      pincode,
      city: '',
      state: '',
      country: 'India',
      deliveryAvailable: true,
      codAvailable: Boolean(settings.enableCod),
      expressAvailable: false,
      estimatedDays: settings.defaultEstimatedDays,
      shippingCharge: Number(settings.defaultShippingCost || 0),
      freeShippingAbove: Number(settings.freeShippingThreshold || 0),
      configured: false,
    });
  } catch (error) {
    next(error);
  }
});

// Public: POST calculate shipping estimate
router.post('/calculate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subtotal = 0, pincode, methodId, state, country = 'India' } = req.body || {};
    const orderSubTotal = Number(subtotal) || 0;

    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'shipping_settings' } });
    const settings = { ...DEFAULT_SHIPPING_SETTINGS, ...((cfg?.value as any) || {}) };

    if (settings.freeShippingEnabled && orderSubTotal >= Number(settings.freeShippingThreshold || 0)) {
      return sendSuccess(res, {
        shippingCost: 0,
        freeShipping: true,
        estimatedDays: settings.defaultEstimatedDays,
      });
    }

    if (methodId) {
      const method = await (prisma as any).shippingMethod.findFirst({
        where: { id: methodId, isActive: true, deletedAt: null },
      });
      if (method) {
        const freeAbove = method.freeShippingAbove ? Number(method.freeShippingAbove) : null;
        const cost = freeAbove && orderSubTotal >= freeAbove ? 0 : Number(method.baseCost);
        return sendSuccess(res, {
          shippingCost: cost,
          freeShipping: cost === 0,
          method,
          estimatedDays: method.estimatedDays || settings.defaultEstimatedDays,
        });
      }
    }

    if (pincode) {
      const pinRecord = await (prisma as any).pincodeService.findFirst({
        where: { pincode: String(pincode).trim(), isActive: true, deletedAt: null },
      });
      if (pinRecord) {
        const freeAbove = pinRecord.freeShippingAbove ? Number(pinRecord.freeShippingAbove) : null;
        const cost = freeAbove && orderSubTotal >= freeAbove ? 0 : Number(pinRecord.shippingCharge);
        return sendSuccess(res, {
          shippingCost: cost,
          freeShipping: cost === 0,
          estimatedDays: `${pinRecord.deliveryDays}-${pinRecord.deliveryDays + 2} business days`,
          codAvailable: pinRecord.isCodAvailable,
        });
      }
    }

    const zones = await (prisma as any).shippingZone.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { priority: 'asc' },
    });
    const matchedZone = zones.find((z) => {
      const states = Array.isArray(z.states) ? (z.states as any[]).map((s) => String(s).toLowerCase()) : [];
      const countries = Array.isArray(z.countries) ? (z.countries as any[]).map((c) => String(c).toLowerCase()) : [];
      if (state && states.includes(String(state).toLowerCase())) return true;
      if (country && countries.includes(String(country).toLowerCase())) return true;
      return false;
    });

    const cost = matchedZone ? Number(matchedZone.rate) : Number(settings.defaultShippingCost || 0);
    return sendSuccess(res, {
      shippingCost: cost,
      freeShipping: cost === 0,
      estimatedDays: matchedZone?.estimatedDays || settings.defaultEstimatedDays,
    });
  } catch (error) {
    next(error);
  }
});

// Public: POST submit customer delivery request for unserviceable / requested pincodes
router.post('/delivery-requests', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, pincode, productId, productName, notes } = req.body || {};
    if (!name || !email || !pincode) {
      return sendError(res, 'Name, email, and pincode are required', 400);
    }
    const created = await (prisma as any).deliveryRequest.create({
      data: {
        name: String(name).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : null,
        pincode: String(pincode).trim(),
        productId: productId || null,
        productName: productName || null,
        notes: notes || null,
        status: 'PENDING',
      },
    });
    return sendSuccess(res, created, 'Delivery request submitted successfully', 201);
  } catch (error) {
    next(error);
  }
});

// Admin: Shipping Methods CRUD
router.post('/methods', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, baseCost, estimatedDays, carrier, minOrderAmount, maxOrderAmount, freeShippingAbove, sortOrder, isActive } = req.body;
    const method = await (prisma as any).shippingMethod.create({
      data: {
        name: String(name),
        description: description ?? null,
        baseCost: Number(baseCost || 0),
        estimatedDays: estimatedDays ?? null,
        carrier: carrier ?? null,
        minOrderAmount: minOrderAmount != null ? Number(minOrderAmount) : null,
        maxOrderAmount: maxOrderAmount != null ? Number(maxOrderAmount) : null,
        freeShippingAbove: freeShippingAbove != null ? Number(freeShippingAbove) : null,
        sortOrder: sortOrder != null ? Number(sortOrder) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });
    return sendSuccess(res, method, 'Shipping method created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/methods/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, baseCost, estimatedDays, carrier, minOrderAmount, maxOrderAmount, freeShippingAbove, sortOrder, isActive } = req.body;
    const method = await (prisma as any).shippingMethod.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name: String(name) }),
        ...(description !== undefined && { description }),
        ...(baseCost !== undefined && { baseCost: Number(baseCost) }),
        ...(estimatedDays !== undefined && { estimatedDays }),
        ...(carrier !== undefined && { carrier }),
        ...(minOrderAmount !== undefined && { minOrderAmount: minOrderAmount != null ? Number(minOrderAmount) : null }),
        ...(maxOrderAmount !== undefined && { maxOrderAmount: maxOrderAmount != null ? Number(maxOrderAmount) : null }),
        ...(freeShippingAbove !== undefined && { freeShippingAbove: freeShippingAbove != null ? Number(freeShippingAbove) : null }),
        ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });
    return sendSuccess(res, method, 'Shipping method updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/methods/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await (prisma as any).shippingMethod.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Shipping method deleted successfully');
  } catch (error) {
    next(error);
  }
});

// Admin: Shipping Zones CRUD
router.post('/zones', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, countries, states, postalCodes, rate, estimatedDays, codAvailable, expressAvailable, priority, isActive } = req.body;
    const zone = await (prisma as any).shippingZone.create({
      data: {
        name: String(name),
        countries: countries ?? [],
        states: states ?? [],
        postalCodes: postalCodes ?? [],
        rate: Number(rate || 0),
        estimatedDays: estimatedDays ?? null,
        codAvailable: codAvailable !== undefined ? Boolean(codAvailable) : true,
        expressAvailable: expressAvailable !== undefined ? Boolean(expressAvailable) : false,
        priority: priority != null ? Number(priority) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });
    return sendSuccess(res, zone, 'Shipping zone created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/zones/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, countries, states, postalCodes, rate, estimatedDays, codAvailable, expressAvailable, priority, isActive } = req.body;
    const zone = await (prisma as any).shippingZone.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name: String(name) }),
        ...(countries !== undefined && { countries }),
        ...(states !== undefined && { states }),
        ...(postalCodes !== undefined && { postalCodes }),
        ...(rate !== undefined && { rate: Number(rate) }),
        ...(estimatedDays !== undefined && { estimatedDays }),
        ...(codAvailable !== undefined && { codAvailable: Boolean(codAvailable) }),
        ...(expressAvailable !== undefined && { expressAvailable: Boolean(expressAvailable) }),
        ...(priority !== undefined && { priority: Number(priority) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });
    return sendSuccess(res, zone, 'Shipping zone updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/zones/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await (prisma as any).shippingZone.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Shipping zone deleted successfully');
  } catch (error) {
    next(error);
  }
});

// Admin: Shipping Rates CRUD
router.post('/rates', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { methodId, zoneId, name, rateType, baseCharge, perKgRate, minOrderValue, maxOrderValue, minWeight, maxWeight, isActive } = req.body;
    const rate = await (prisma as any).shippingRate.create({
      data: {
        methodId,
        zoneId: zoneId || null,
        name: String(name || 'Standard Rate'),
        rateType: rateType || 'FLAT',
        baseCharge: Number(baseCharge || 0),
        perKgRate: perKgRate != null ? Number(perKgRate) : null,
        minOrderValue: minOrderValue != null ? Number(minOrderValue) : null,
        maxOrderValue: maxOrderValue != null ? Number(maxOrderValue) : null,
        minWeight: minWeight != null ? Number(minWeight) : null,
        maxWeight: maxWeight != null ? Number(maxWeight) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });
    return sendSuccess(res, rate, 'Shipping rate created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/rates/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { methodId, zoneId, name, rateType, baseCharge, perKgRate, minOrderValue, maxOrderValue, minWeight, maxWeight, isActive } = req.body;
    const rate = await (prisma as any).shippingRate.update({
      where: { id: req.params.id },
      data: {
        ...(methodId !== undefined && { methodId }),
        ...(zoneId !== undefined && { zoneId: zoneId || null }),
        ...(name !== undefined && { name: String(name) }),
        ...(rateType !== undefined && { rateType }),
        ...(baseCharge !== undefined && { baseCharge: Number(baseCharge) }),
        ...(perKgRate !== undefined && { perKgRate: perKgRate != null ? Number(perKgRate) : null }),
        ...(minOrderValue !== undefined && { minOrderValue: minOrderValue != null ? Number(minOrderValue) : null }),
        ...(maxOrderValue !== undefined && { maxOrderValue: maxOrderValue != null ? Number(maxOrderValue) : null }),
        ...(minWeight !== undefined && { minWeight: minWeight != null ? Number(minWeight) : null }),
        ...(maxWeight !== undefined && { maxWeight: maxWeight != null ? Number(maxWeight) : null }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });
    return sendSuccess(res, rate, 'Shipping rate updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/rates/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await (prisma as any).shippingRate.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Shipping rate deleted');
  } catch (error) {
    next(error);
  }
});

// Admin: Pincodes CRUD + bulk upsert
router.post('/pincodes', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { pincode, city, state, country, deliveryAvailable, isCodAvailable, codAvailable, expressAvailable, deliveryDays, shippingCharge, freeShippingAbove, priority, notes, isActive } = req.body;
    if (!pincode) return sendError(res, 'Pincode is required', 400);
    const cleanPin = String(pincode).trim();

    const record = await (prisma as any).pincodeService.upsert({
      where: { pincode: cleanPin },
      update: {
        city: city ?? '',
        state: state ?? '',
        country: country || 'India',
        deliveryAvailable: deliveryAvailable !== undefined ? Boolean(deliveryAvailable) : true,
        isCodAvailable: isCodAvailable !== undefined ? Boolean(isCodAvailable) : (codAvailable !== undefined ? Boolean(codAvailable) : true),
        expressAvailable: expressAvailable !== undefined ? Boolean(expressAvailable) : false,
        deliveryDays: deliveryDays != null ? Number(deliveryDays) : 3,
        shippingCharge: shippingCharge != null ? Number(shippingCharge) : 0,
        freeShippingAbove: freeShippingAbove != null ? Number(freeShippingAbove) : null,
        priority: priority != null ? Number(priority) : 1,
        notes: notes ?? null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        deletedAt: null,
      },
      create: {
        pincode: cleanPin,
        city: city ?? '',
        state: state ?? '',
        country: country || 'India',
        deliveryAvailable: deliveryAvailable !== undefined ? Boolean(deliveryAvailable) : true,
        isCodAvailable: isCodAvailable !== undefined ? Boolean(isCodAvailable) : (codAvailable !== undefined ? Boolean(codAvailable) : true),
        expressAvailable: expressAvailable !== undefined ? Boolean(expressAvailable) : false,
        deliveryDays: deliveryDays != null ? Number(deliveryDays) : 3,
        shippingCharge: shippingCharge != null ? Number(shippingCharge) : 0,
        freeShippingAbove: freeShippingAbove != null ? Number(freeShippingAbove) : null,
        priority: priority != null ? Number(priority) : 1,
        notes: notes ?? null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });
    return sendSuccess(res, record, 'Pincode rule saved successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/pincodes/bulk', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = Array.isArray(req.body?.pincodes) ? req.body.pincodes : [];
    let count = 0;
    for (const item of items) {
      if (!item?.pincode) continue;
      const cleanPin = String(item.pincode).trim();
      await (prisma as any).pincodeService.upsert({
        where: { pincode: cleanPin },
        update: {
          city: String(item.city || ''),
          state: String(item.state || ''),
          country: String(item.country || 'India'),
          deliveryAvailable: item.deliveryAvailable !== undefined ? Boolean(item.deliveryAvailable) : true,
          isCodAvailable: item.codAvailable !== undefined ? Boolean(item.codAvailable) : Boolean(item.isCodAvailable ?? true),
          expressAvailable: Boolean(item.expressAvailable),
          deliveryDays: Number(item.deliveryDays || 3),
          shippingCharge: Number(item.shippingCharge || 0),
          freeShippingAbove: item.freeShippingAbove != null ? Number(item.freeShippingAbove) : null,
          isActive: true,
          deletedAt: null,
        },
        create: {
          pincode: cleanPin,
          city: String(item.city || ''),
          state: String(item.state || ''),
          country: String(item.country || 'India'),
          deliveryAvailable: item.deliveryAvailable !== undefined ? Boolean(item.deliveryAvailable) : true,
          isCodAvailable: item.codAvailable !== undefined ? Boolean(item.codAvailable) : Boolean(item.isCodAvailable ?? true),
          expressAvailable: Boolean(item.expressAvailable),
          deliveryDays: Number(item.deliveryDays || 3),
          shippingCharge: Number(item.shippingCharge || 0),
          freeShippingAbove: item.freeShippingAbove != null ? Number(item.freeShippingAbove) : null,
          isActive: true,
        },
      });
      count++;
    }
    return sendSuccess(res, { imported: count }, `${count} pincodes imported successfully`);
  } catch (error) {
    next(error);
  }
});

router.delete('/pincodes/:pincode', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pin = String(req.params.pincode).trim();
    await (prisma as any).pincodeService.deleteMany({
      where: { OR: [{ pincode: pin }, { id: pin }] },
    });
    return sendSuccess(res, null, 'Pincode rule deleted');
  } catch (error) {
    next(error);
  }
});

// Admin: Delivery Requests CRUD
router.get('/delivery-requests', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const requests = await (prisma as any).deliveryRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, requests);
  } catch (error) {
    next(error);
  }
});

router.put('/delivery-requests/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, notes } = req.body;
    const updated = await (prisma as any).deliveryRequest.update({
      where: { id: req.params.id },
      data: {
        ...(status !== undefined && { status: String(status) }),
        ...(notes !== undefined && { notes }),
      },
    });
    return sendSuccess(res, updated, 'Delivery request updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/delivery-requests/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await (prisma as any).deliveryRequest.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Delivery request deleted');
  } catch (error) {
    next(error);
  }
});

export default router;
