import { useState, useEffect } from 'react';
import { shippingAPI } from '../../../core/services/apiClient';
import { 
  ShippingMethod, 
  ShippingZone, 
  ShippingRate, 
  ShippingSettings 
} from '../../../types';

const mapMethodFromApi = (m: any): ShippingMethod => ({
  id: m.id,
  name: m.name || '',
  description: m.description || '',
  enabled: m.isActive !== undefined ? Boolean(m.isActive) : Boolean(m.enabled ?? true),
  displayOrder: Number(m.sortOrder ?? m.displayOrder ?? 0),
  deliveryTimeEstimation: m.estimatedDays || m.deliveryTimeEstimation || '',
  freeShippingRule: m.freeShippingRule || (m.freeShippingAbove != null ? { enabled: true, minOrderValue: Number(m.freeShippingAbove) } : undefined),
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
});

const mapZoneFromApi = (z: any): ShippingZone => ({
  id: z.id,
  name: z.name || '',
  countries: Array.isArray(z.countries) ? z.countries : [],
  states: Array.isArray(z.states) ? z.states : [],
  cities: Array.isArray(z.cities) ? z.cities : [],
  postalCodes: Array.isArray(z.postalCodes) ? z.postalCodes : [],
  enabled: z.isActive !== undefined ? Boolean(z.isActive) : Boolean(z.enabled ?? true),
  createdAt: z.createdAt,
  updatedAt: z.updatedAt,
});

const mapRateFromApi = (r: any): ShippingRate => ({
  id: r.id,
  methodId: r.methodId,
  zoneId: r.zoneId || '',
  rateType: (String(r.rateType || 'flat').toLowerCase()) as ShippingRate['rateType'],
  baseCharge: Number(r.baseCharge || 0),
  extraCharge: r.perKgRate != null ? Number(r.perKgRate) : undefined,
  minOrderValue: r.minOrderValue != null ? Number(r.minOrderValue) : undefined,
  maxOrderValue: r.maxOrderValue != null ? Number(r.maxOrderValue) : undefined,
  minWeight: r.minWeight != null ? Number(r.minWeight) : undefined,
  maxWeight: r.maxWeight != null ? Number(r.maxWeight) : undefined,
});

export const useShipping = () => {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [settings, setSettings] = useState<ShippingSettings | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        const [methodsRes, zonesRes, ratesRes, settingsRes] = await Promise.all([
          shippingAPI.getMethods(true),
          shippingAPI.getZones(true),
          shippingAPI.getRates(true),
          shippingAPI.getSettings(),
        ]);

        if (mounted) {
          setMethods((Array.isArray(methodsRes) ? methodsRes : []).map(mapMethodFromApi));
          setZones((Array.isArray(zonesRes) ? zonesRes : []).map(mapZoneFromApi));
          setRates((Array.isArray(ratesRes) ? ratesRes : []).map(mapRateFromApi));
          setSettings({
            id: 'global',
            processingTimeDays: 1,
            holidayCalendar: [],
            workingDays: [1, 2, 3, 4, 5],
            weekendDelivery: false,
            deliveryNotes: 'Standard delivery notes.',
            ...(settingsRes || {}),
          });
          setLoading(false);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  const saveMethod = async (method: ShippingMethod) => {
    const exists = methods.some(m => m.id === method.id);
    const payload = {
      name: method.name,
      description: method.description,
      isActive: method.enabled,
      sortOrder: method.displayOrder,
      estimatedDays: method.deliveryTimeEstimation,
      freeShippingAbove: method.freeShippingRule?.enabled ? method.freeShippingRule.minOrderValue : null,
    };
    const saved = exists
      ? await shippingAPI.updateMethod(method.id, payload)
      : await shippingAPI.createMethod(payload);
    const mapped = mapMethodFromApi(saved);
    setMethods(prev => exists ? prev.map(m => (m.id === method.id ? mapped : m)) : [...prev, mapped]);
  };

  const deleteMethod = async (id: string) => {
    await shippingAPI.deleteMethod(id);
    setMethods(prev => prev.filter(m => m.id !== id));
  };

  const saveZone = async (zone: ShippingZone) => {
    const exists = zones.some(z => z.id === zone.id);
    const payload = {
      name: zone.name,
      countries: zone.countries,
      states: zone.states || [],
      postalCodes: zone.postalCodes || [],
      isActive: zone.enabled,
    };
    const saved = exists
      ? await shippingAPI.updateZone(zone.id, payload)
      : await shippingAPI.createZone(payload);
    const mapped = mapZoneFromApi(saved);
    setZones(prev => exists ? prev.map(z => (z.id === zone.id ? mapped : z)) : [...prev, mapped]);
  };

  const deleteZone = async (id: string) => {
    await shippingAPI.deleteZone(id);
    setZones(prev => prev.filter(z => z.id !== id));
  };

  const saveRate = async (rate: ShippingRate) => {
    const exists = rates.some(r => r.id === rate.id);
    const payload = {
      methodId: rate.methodId,
      zoneId: rate.zoneId || null,
      rateType: String(rate.rateType || 'flat').toUpperCase(),
      baseCharge: rate.baseCharge,
      perKgRate: rate.extraCharge ?? null,
      minOrderValue: rate.minOrderValue ?? null,
      maxOrderValue: rate.maxOrderValue ?? null,
      minWeight: rate.minWeight ?? null,
      maxWeight: rate.maxWeight ?? null,
    };
    const saved = exists
      ? await shippingAPI.updateRate(rate.id, payload)
      : await shippingAPI.createRate(payload);
    const mapped = mapRateFromApi(saved);
    setRates(prev => exists ? prev.map(r => (r.id === rate.id ? mapped : r)) : [...prev, mapped]);
  };

  const deleteRate = async (id: string) => {
    await shippingAPI.deleteRate(id);
    setRates(prev => prev.filter(r => r.id !== id));
  };

  const saveSettings = async (newSettings: ShippingSettings) => {
    const saved = await shippingAPI.saveSettings({
      ...newSettings,
      updatedAt: new Date().toISOString(),
    });
    setSettings({ ...(settings || {}), ...(saved || newSettings) } as ShippingSettings);
  };

  return {
    methods,
    zones,
    rates,
    settings,
    loading,
    error,
    saveMethod,
    deleteMethod,
    saveZone,
    deleteZone,
    saveRate,
    deleteRate,
    saveSettings
  };
};
