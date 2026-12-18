/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { validateCoupon } from "../../core/utils/couponUtils";
import {
  Sparkles,
  CreditCard,
  ShoppingBag,
  ShieldAlert,
  Check,
  Plus,
  Trash2,
  Edit2,
  User,
  MapPin,
  Truck,
  Wallet,
  Lock,
  AlertCircle,
  Calendar,
  Building,
  Home,
  Briefcase,
  HelpCircle,
  X,
  Globe,
  Smartphone,
  Info,
  ShieldCheck,
  AlertTriangle
} from "lucide-react";
import { Address, ShippingMethod, ShippingRate } from "../../types";
import { useShipping } from "../../admin/shipping/hooks/useShipping";
import { WhatsAppCheckoutSupport } from "../../components/WhatsAppSupportWidget";

type CheckoutStep = 1 | 2 | 3 | 4 | 5 | 6;

export const CheckoutView: React.FC<{ data?: any }> = ({ data }) => {
  const {
    cart,
    user,
    placeCODOrder,
    initiateOnlineOrder,
    verifyAndProcessOnlinePayment,
    cancelOrder,
    navigateTo,
    coupons,
    cmsCheckoutConfig,
    addUserAddress,
    updateUserAddress,
    deleteUserAddress,
    setDefaultUserAddress,
    addNotification,
    paymentGateways,
    paymentCheckoutSettings,
    customerGiftCards,
    applyGiftCard,
    selectedGiftCard,
    storeSettingsFeatures,
    authSettings
  } = useApp();

  const codeApplied = data?.codeApplied || null;

  // Ensure User is logged in to checkout (Allow Guest Mode if enabled)
  useEffect(() => {
    if (!user && !authSettings?.guestCheckout) {
      addNotification("Authentication Required", "Please sign in to proceed with checkout.", "system");
      navigateTo("login");
    }
  }, [user, authSettings, navigateTo, addNotification]);

  // Checkout flow state
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(1);
  const [maxCompletedStep, setMaxCompletedStep] = useState<number>(1);

  // Step 1: Customer Information

  // Step 2: Address state
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  // Address Form fields
  const [formName, setFormName] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formAltMobile, setFormAltMobile] = useState("");
  const [formPincode, setFormPincode] = useState("");
  const [formHouseNumber, setFormHouseNumber] = useState("");
  const [formStreet, setFormStreet] = useState("");
  const [formLandmark, setFormLandmark] = useState("");
  const [formArea, setFormArea] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formState, setFormState] = useState("");
  const [formCountry, setFormCountry] = useState("India");
  const [formType, setFormType] = useState<"Home" | "Office" | "Other">("Home");
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Step 3: Delivery options state
  const { methods: shippingMethods, rates: shippingRates, zones: shippingZones, settings: shippingSettings } = useShipping();
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string>("");
  const [deliveryType, setDeliveryType] = useState<"standard" | "express">("standard");

  useEffect(() => {
    if (shippingMethods.length > 0 && !selectedShippingMethodId) {
      const activeMethods = shippingMethods.filter(m => m.enabled);
      if (activeMethods.length > 0) {
        setSelectedShippingMethodId(activeMethods[0].id);
      }
    }
  }, [shippingMethods]);

  // Step 4: Payment gateways state
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");

  useEffect(() => {
    if (paymentCheckoutSettings?.defaultPaymentMethod) {
      setPaymentMethod(paymentCheckoutSettings.defaultPaymentMethod);
    }
  }, [paymentCheckoutSettings]);

  // Step 5: Placement state
  const [isPlacing, setIsPlacing] = useState(false);
  const [successOrder, setSuccessOrder] = useState<any | null>(null);
  const [placementError, setPlacementError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  // Real Payment Gateways state
  const [activeGateway, setActiveGateway] = useState<"stripe" | "razorpay" | "paypal" | "none">("none");
  const [pendingOnlineCheckout, setPendingOnlineCheckout] = useState<any | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentFailedState, setPaymentFailedState] = useState<{ failed: boolean; reason: string } | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);



  const addresses = user ? user.addresses || [] : [];

  // Auto-fill selected address with default address on load
  useEffect(() => {
    if (addresses.length > 0) {
      const defaultAddr = addresses.find((a) => a.isDefault);
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
      } else {
        setSelectedAddressId(addresses[0].id);
      }
    }
  }, [addresses]);

  // Pre-fill fields for editing
  const startEditingAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setIsAddingAddress(true);
    setFormName(addr.name);
    setFormMobile(addr.mobile);
    setFormAltMobile(addr.altMobile || "");
    setFormPincode(addr.pincode);
    setFormHouseNumber(addr.houseNumber);
    setFormStreet(addr.street);
    setFormLandmark(addr.landmark || "");
    setFormArea(addr.area);
    setFormCity(addr.city);
    setFormState(addr.state);
    setFormCountry(addr.country);
    setFormType(addr.type);
    setFormIsDefault(addr.isDefault);
    setFormError(null);
  };

  const startAddingNewAddress = () => {
    setEditingAddressId(null);
    setIsAddingAddress(true);
    setFormName("");
    setFormMobile("");
    setFormAltMobile("");
    setFormPincode("");
    setFormHouseNumber("");
    setFormStreet("");
    setFormLandmark("");
    setFormArea("");
    setFormCity("");
    setFormState("");
    setFormCountry("India");
    setFormType("Home");
    setFormIsDefault(false);
    setFormError(null);
  };

  // Rigorous address validation
  const validateAddressForm = (): boolean => {
    if (!formName.trim()) {
      setFormError("Recipient's full name is required.");
      return false;
    }
    if (!formMobile.trim() || !/^\d{10}$/.test(formMobile.trim())) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return false;
    }
    if (formAltMobile.trim() && !/^\d{10}$/.test(formAltMobile.trim())) {
      setFormError("Alternative mobile number must be exactly 10 digits.");
      return false;
    }
    if (!formPincode.trim() || !/^\d{6}$/.test(formPincode.trim())) {
      setFormError("Please enter a valid 6-digit postal PIN code.");
      return false;
    }
    if (!formHouseNumber.trim()) {
      setFormError("House / Apartment / Plot number is required.");
      return false;
    }
    if (!formStreet.trim()) {
      setFormError("Street / Road name is required.");
      return false;
    }
    if (!formArea.trim()) {
      setFormError("Locality / Sector / Area is required.");
      return false;
    }
    if (!formCity.trim()) {
      setFormError("City / Town is required.");
      return false;
    }
    if (!formState.trim()) {
      setFormError("State / Union Territory is required.");
      return false;
    }

    // Check for exact duplicates (excluding the self being edited)
    const isDuplicate = addresses.some(
      (a) =>
        a.id !== editingAddressId &&
        a.houseNumber.toLowerCase().trim() === formHouseNumber.toLowerCase().trim() &&
        a.street.toLowerCase().trim() === formStreet.toLowerCase().trim() &&
        a.pincode.trim() === formPincode.trim() &&
        a.city.toLowerCase().trim() === formCity.toLowerCase().trim()
    );

    if (isDuplicate) {
      setFormError("This identical delivery coordinate already exists in your registry.");
      return false;
    }

    setFormError(null);
    return true;
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAddressForm()) return;

    const addressPayload = {
      name: formName.trim(),
      mobile: formMobile.trim(),
      altMobile: formAltMobile.trim() || null,
      pincode: formPincode.trim(),
      houseNumber: formHouseNumber.trim(),
      street: formStreet.trim(),
      landmark: formLandmark.trim() || null,
      area: formArea.trim(),
      city: formCity.trim(),
      state: formState.trim(),
      country: formCountry.trim(),
      type: formType,
      isDefault: formIsDefault
    };

    if (editingAddressId) {
      await updateUserAddress(editingAddressId, addressPayload);
    } else {
      await addUserAddress(addressPayload);
    }

    setIsAddingAddress(false);
    setEditingAddressId(null);
  };

  // Checkout invoice calculations
  const subtotal = cart.reduce((acc, item) => {
    const itemPrice = item.product.discountPrice || item.product.price;
    return acc + itemPrice * item.quantity;
  }, 0);

  // Dynamic Shipping Fee Calculation
  let currentShippingFee = 0;
  let estimatedDeliveryDateDisplay = "5-7 business days";

  if (shippingMethods.length > 0 && selectedShippingMethodId) {
    const method = shippingMethods.find(m => m.id === selectedShippingMethodId);
    if (method) {
      estimatedDeliveryDateDisplay = method.deliveryTimeEstimation || "Standard Time";
      
      let isFree = false;
      if (method.freeShippingRule?.enabled) {
        if (method.freeShippingRule.minOrderValue && subtotal >= method.freeShippingRule.minOrderValue) {
          isFree = true;
        }
        if (method.freeShippingRule.requiredCoupon && method.freeShippingRule.requiredCoupon.toUpperCase() === codeApplied?.toUpperCase()) {
          isFree = true;
        }
      }

      if (!isFree) {
        const activeAddress = addresses.find(a => a.id === selectedAddressId);
        let applicableZoneId: string | null = null;
        if (activeAddress) {
          const matchedZone = shippingZones.find(z => z.enabled && z.countries.includes(activeAddress.country));
          if (matchedZone) applicableZoneId = matchedZone.id;
        } else {
          // default to first zone
          if (shippingZones.length > 0) applicableZoneId = shippingZones[0].id;
        }

        if (applicableZoneId) {
          // Find rate for this method and zone
          const rate = shippingRates.find(r => r.methodId === method.id && r.zoneId === applicableZoneId);
          if (rate) {
            if (rate.rateType === "flat") currentShippingFee = rate.baseCharge;
            else if (rate.rateType === "free") currentShippingFee = 0;
            else if (rate.rateType === "price") {
              if (
                (!rate.minOrderValue || subtotal >= rate.minOrderValue) &&
                (!rate.maxOrderValue || subtotal <= rate.maxOrderValue)
              ) {
                currentShippingFee = rate.baseCharge;
              }
            } else {
              currentShippingFee = rate.baseCharge; // default fallback
            }
          }
        }
      }
    }
  } else {
    // Fallback to legacy
    const configThreshold = cmsCheckoutConfig.freeShippingThreshold || 25000;
    const configStandard = cmsCheckoutConfig.standardDeliveryFee || 500;
    const configExpress = cmsCheckoutConfig.expressDeliveryFee || 1000;
    currentShippingFee = subtotal >= configThreshold ? 0 : deliveryType === "express" ? configExpress : configStandard;
  }

  let discount = 0;
  if (codeApplied) {
    const coupon = coupons.find((c) => c.code.toUpperCase() === codeApplied.toUpperCase());
    if (coupon) {
      const validation = validateCoupon(coupon, subtotal, cart);
      if (validation.isValid) {
        discount = validation.discountAmount;
      }
    }
  }

  const totalBeforeGiftCard = subtotal + currentShippingFee - discount;
  const giftCardAmount = selectedGiftCard ? Math.min(selectedGiftCard.remainingBalance, totalBeforeGiftCard) : 0;
  const total = totalBeforeGiftCard - giftCardAmount;

  // Step Transitions with validations
  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!user) {
        alert("Please sign in to proceed.");
        return;
      }
    }

    if (currentStep === 2) {
      if (addresses.length === 0) {
        alert("Please register a shipping coordinates address to proceed.");
        return;
      }
      if (!selectedAddressId) {
        alert("Please select a primary delivery destination.");
        return;
      }
    }

    const next = (currentStep + 1) as CheckoutStep;
    setCurrentStep(next);
    if (next > maxCompletedStep) {
      setMaxCompletedStep(next);
    }
  };

  const handleGoToStep = (step: CheckoutStep) => {
    if (step <= maxCompletedStep) {
      setCurrentStep(step);
    }
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Place order or initiate server-side payment order
  const handlePlaceOrder = async () => {
    if (isPlacing) return;
    setIsPlacing(true);
    setPlacementError(null);
    setPaymentError(null);
    setPaymentFailedState(null);

    if (!user) {
      setPlacementError("Authentication required. Please sign in to place an order.");
      setIsPlacing(false);
      return;
    }

    if (cart.length === 0) {
      setPlacementError("Your shopping cart is empty.");
      setIsPlacing(false);
      return;
    }

    // Verify stock client-side (server re-verifies inside MySQL transaction)
    const outOfStockItem = cart.find((item) => item.product.stock < item.quantity);
    if (outOfStockItem) {
      setPlacementError(
        `One or more selections (${outOfStockItem.product.name}) has sold out during your session.`
      );
      setIsPlacing(false);
      return;
    }

    try {
      const activeAddress = addresses.find((a) => a.id === selectedAddressId);
      if (!activeAddress) throw new Error("No active shipping address chosen.");

      const finalAddressString = {
        name: activeAddress.name,
        mobile: activeAddress.mobile,
        street: `${activeAddress.houseNumber}, ${activeAddress.street}, ${activeAddress.area}`,
        city: activeAddress.city,
        state: activeAddress.state,
        zipCode: activeAddress.pincode,
        country: activeAddress.country,
        landmark: activeAddress.landmark || ""
      };

      let methodName = "Standard Delivery";
      if (shippingMethods.length > 0 && selectedShippingMethodId) {
        methodName = shippingMethods.find(m => m.id === selectedShippingMethodId)?.name || methodName;
      } else {
        methodName = deliveryType === "express" ? "Express Courier" : "Standard Transit";
      }

      if (paymentMethod === "cod") {
        const orderResult = await placeCODOrder(
          finalAddressString,
          codeApplied,
          currentShippingFee,
          methodName,
          estimatedDeliveryDateDisplay,
          idempotencyKey,
          selectedShippingMethodId
        );

        setSuccessOrder(orderResult);
        setIdempotencyKey(`ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
        setCurrentStep(6);
        addNotification("Order placed successfully.", `Your COD order ${orderResult.invoiceNumber || orderResult.id} has been confirmed.`, "order");
        setIsPlacing(false);
        return;
      }

      // Online payment: create server-side order & gateway intent in MySQL transaction
      const normalizedGateway =
        paymentMethod === "stripe"
          ? "stripe"
          : paymentMethod === "paypal"
          ? "paypal"
          : "razorpay";

      const initiated = await initiateOnlineOrder(
        finalAddressString,
        normalizedGateway.toUpperCase(),
        codeApplied,
        methodName,
        idempotencyKey,
        selectedShippingMethodId
      );

      setPendingOnlineCheckout({
        gateway: normalizedGateway,
        ...initiated,
      });

      if (normalizedGateway === "razorpay" && initiated.razorpayOrder && initiated.razorpayKeyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !(window as any).Razorpay) {
          throw new Error("Unable to load Razorpay Checkout SDK. Please check your network connection.");
        }

        const rzp = new (window as any).Razorpay({
          key: initiated.razorpayKeyId,
          amount: initiated.razorpayOrder.amount,
          currency: initiated.razorpayOrder.currency || "INR",
          name: "Woven Banaras",
          description: `Order ${initiated.order.invoiceNumber || initiated.order.id}`,
          order_id: initiated.razorpayOrder.id,
          prefill: {
            name: activeAddress.name || user.displayName || "",
            email: user.email || "",
            contact: activeAddress.mobile || user.phoneNumber || "",
          },
          handler: async (rzpResponse: any) => {
            setIsProcessingPayment(true);
            try {
              const verifiedOrder = await verifyAndProcessOnlinePayment(
                initiated.order.id,
                "RAZORPAY",
                rzpResponse.razorpay_payment_id,
                rzpResponse.razorpay_signature,
                { razorpayOrderId: rzpResponse.razorpay_order_id || initiated.razorpayOrder.id }
              );
              setSuccessOrder(verifiedOrder);
              setPendingOnlineCheckout(null);
              setActiveGateway("none");
              setIdempotencyKey(`ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
              setCurrentStep(6);
              addNotification("Payment Verified", `Your order ${verifiedOrder.invoiceNumber || verifiedOrder.id} has been placed.`, "order");
            } catch (verifyErr: any) {
              setPaymentError(verifyErr.message || "Server payment verification failed.");
              setPaymentFailedState({ failed: true, reason: verifyErr.message || "Server payment verification failed." });
            } finally {
              setIsProcessingPayment(false);
              setIsPlacing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setPaymentError("Razorpay checkout window was closed before completing payment.");
              setIsPlacing(false);
            },
          },
        });

        rzp.open();
        return;
      }

      // Stripe / PayPal pending verification modal (verifies strictly against backend provider APIs)
      setActiveGateway(normalizedGateway);
      setIsPlacing(false);
    } catch (err: any) {
      console.error(err);
      setPlacementError(err.message || "Unable to initiate order or payment gateway. Please try again.");
      setIsPlacing(false);
    }
  };

  const handleVerifyServerPaymentStatus = async () => {
    if (isProcessingPayment || !pendingOnlineCheckout?.order) return;
    setIsProcessingPayment(true);
    setPaymentError(null);
    try {
      const gateway = pendingOnlineCheckout.gateway;
      const completedOrder = await verifyAndProcessOnlinePayment(
        pendingOnlineCheckout.order.id,
        gateway.toUpperCase(),
        gateway === "stripe"
          ? pendingOnlineCheckout.stripePaymentIntentId || ""
          : gateway === "paypal"
          ? pendingOnlineCheckout.paypalOrderId || ""
          : "",
        "",
        {
          paymentIntentId: pendingOnlineCheckout.stripePaymentIntentId,
          paypalOrderId: pendingOnlineCheckout.paypalOrderId,
        }
      );

      setSuccessOrder(completedOrder);
      setPendingOnlineCheckout(null);
      setActiveGateway("none");
      setPaymentFailedState(null);
      setIdempotencyKey(`ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
      setCurrentStep(6);
      addNotification("Payment Verified", `Your order ${completedOrder.invoiceNumber || completedOrder.id} has been placed.`, "order");
    } catch (err: any) {
      console.error("Payment verification error:", err);
      setPaymentError(err.message || "Payment has not been verified by the payment provider.");
      setPaymentFailedState({ failed: true, reason: err.message || "Payment has not been verified by the payment provider." });
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handlePaymentCancel = async () => {
    if (pendingOnlineCheckout?.order?.id) {
      await cancelOrder(pendingOnlineCheckout.order.id, "Customer cancelled checkout before payment completion").catch(() => {});
    }
    setPaymentError("Checkout cancelled and pending reservation released. Your cart remains available.");
    setActiveGateway("none");
    setPendingOnlineCheckout(null);
    setIsProcessingPayment(false);
    setIsPlacing(false);
    setIdempotencyKey(`ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  };

  // Success Confirmation Stage
  if (currentStep === 6 && successOrder) {
    const stepsList = [
      { key: "PENDING", label: "Awaiting Clearance", desc: "Digital reservation set." },
      { key: "PROCESSING", label: "Warp Loom Set", desc: "Handloom coordinates mapped." },
      { key: "WEAVING", label: "Artist Weaving", desc: "Cooperatives active." },
      { key: "QUALITY_CHECK", label: "Quality Inspected", desc: "Double-warp finish check." },
      { key: "SHIPPED", label: "Dispatched", desc: "Tracking activated." }
    ];

    const currentStatusIndex = stepsList.findIndex((s) => s.key === successOrder.status) || 0;

    return (
      <div className="max-w-4xl mx-auto py-16 px-4 font-sans animate-fade-in text-luxury-black">
        {/* Header Ribbon */}
        <div className="text-center mb-12">
          <div className="h-16 w-16 bg-luxury-cream/60 border border-luxury-gold/30 text-luxury-gold flex items-center justify-center rounded-full mb-6 mx-auto">
            <Check size={28} />
          </div>
          <span className="text-[10px] tracking-[0.4em] text-luxury-gold font-bold uppercase mb-2 block">
            ORDER CONFIRMED
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-luxury-black tracking-wide font-bold uppercase leading-tight">
            BOOKING RESERVED SUCCESSFULLY
          </h2>
          <p className="text-xs text-gray-500 font-light mt-3 max-w-lg mx-auto leading-relaxed">
            Order Reference <span className="font-mono font-bold text-luxury-black">{successOrder.invoiceNumber || successOrder.id}</span> is securely logged in the MySQL database. Master weavers have commenced loom setup.
          </p>
        </div>

        {/* Dynamic Timeline Tracker */}
        <div className="bg-luxury-cream/15 border border-luxury-border/50 p-6 sm:p-8 rounded mb-10">
          <h3 className="text-[10px] tracking-widest font-bold uppercase text-luxury-black mb-6 border-b border-luxury-border/30 pb-2 flex justify-between">
            <span>ORDER STATUS</span>
            <span className="font-mono text-luxury-gold uppercase">{successOrder.status}</span>
          </h3>

          <div className="relative flex flex-col md:flex-row justify-between gap-6 md:gap-2">
            {/* Timeline connectors */}
            <div className="absolute left-[15px] md:left-0 md:top-[15px] bottom-4 md:bottom-auto md:w-full h-full md:h-[1px] bg-gray-200 -z-10" />
            {stepsList.map((step, idx) => {
              const isPast = idx <= currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;
              return (
                <div key={step.key} className="flex md:flex-col items-start md:items-center gap-4 md:gap-3 text-left md:text-center flex-1">
                  <div
                    className={`h-8 w-8 shrink-0 rounded-full border flex items-center justify-center text-xs font-mono transition-all duration-300 ${
                      isCurrent
                        ? "bg-luxury-black text-white border-luxury-black ring-4 ring-luxury-cream"
                        : isPast
                        ? "bg-luxury-gold text-luxury-black border-luxury-gold"
                        : "bg-white text-gray-400 border-gray-200"
                    }`}
                  >
                    {isPast && !isCurrent ? <Check size={14} /> : idx + 1}
                  </div>
                  <div>
                    <h4 className={`text-[10px] tracking-wider font-bold uppercase ${isCurrent ? "text-luxury-black" : "text-gray-500"}`}>
                      {step.label}
                    </h4>
                    <p className="text-[8px] text-gray-400 font-light mt-0.5 max-w-[120px] mx-auto hidden md:block">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 border-t border-luxury-border/40 pt-10">
          <div>
            <h4 className="text-[10px] tracking-widest font-bold uppercase text-luxury-black mb-4">
              SHIPPING RECIPIENT
            </h4>
            <div className="text-xs text-gray-600 space-y-1 font-light leading-relaxed">
              <p className="font-bold text-luxury-black uppercase">{successOrder.customerName}</p>
              <p>{successOrder.customerEmail}</p>
              <p>{successOrder.shippingAddress.street}</p>
              <p>{successOrder.shippingAddress.city}, {successOrder.shippingAddress.state} - {successOrder.shippingAddress.zipCode}</p>
              <p className="font-mono text-[10px] pt-1">Mobile: {successOrder.shippingAddress.mobile}</p>
            </div>

            <h4 className="text-[10px] tracking-widest font-bold uppercase text-luxury-black mb-3 mt-6">
              ESTIMATED ARRIVAL
            </h4>
            <div className="flex items-center gap-2.5 text-xs text-gray-600 font-light">
              <Calendar size={14} className="text-luxury-gold" />
              <span>{successOrder.estimatedDelivery}</span>
            </div>
          </div>

          <div className="bg-gray-50/50 p-6 rounded border border-gray-100">
            <h4 className="text-[10px] tracking-widest font-bold uppercase text-luxury-black mb-4 pb-2 border-b border-gray-200">
              PURCHASE RECEIPT
            </h4>
            <div className="space-y-3 mb-4">
              {successOrder.items.map((item: any, i: number) => (
                <div key={i} className="flex justify-between items-center text-xs font-light text-gray-600">
                  <span className="truncate max-w-[200px]">
                    {item.productName} ({item.selectedColor}) <span className="font-mono font-bold text-luxury-black">x{item.quantity}</span>
                  </span>
                  <span className="font-mono">₹{item.price.toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-200 pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-gray-400 font-light">
                <span>Subtotal</span>
                <span className="font-mono text-luxury-black">₹{successOrder.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-400 font-light">
                <span>Delivery Charge ({successOrder.shippingMethod || "Standard"})</span>
                <span className="font-mono text-luxury-black">
                  {successOrder.shippingFee === 0 ? "COMPLIMENTARY" : `₹${successOrder.shippingFee}`}
                </span>
              </div>
              {successOrder.discount > 0 && (
                <div className="flex justify-between text-green-600 font-light">
                  <span>Privilege Code Savings</span>
                  <span className="font-mono">-₹{successOrder.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-luxury-black font-bold pt-2 border-t border-gray-200 text-sm">
                <span>TOTAL PAID DUE</span>
                <span className="font-mono">₹{successOrder.total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 border-t border-luxury-border/30 pt-8">
          <button
            onClick={() => navigateTo("orders")}
            className="flex-1 py-3.5 bg-luxury-black hover:bg-luxury-gold text-white text-[10px] tracking-widest font-bold uppercase hover:text-luxury-black transition-colors cursor-pointer text-center rounded"
          >
            TRACK WEAVING CONSOLE
          </button>
          <button
            onClick={() => navigateTo("categories")}
            className="flex-1 py-3.5 border border-luxury-border hover:bg-luxury-cream text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors cursor-pointer text-center rounded"
          >
            CONTINUE SHOPPING
          </button>
        </div>
      </div>
    );
  }

  // Handle empty cart state in checkout page
  if (cart.length === 0 && !successOrder) {
    return (
      <div className="w-full bg-white pb-24 px-4 sm:px-8 min-h-screen animate-fade-in flex flex-col justify-center items-center font-sans">
        <div className="text-center py-24 max-w-md flex flex-col items-center">
          <div className="h-16 w-16 bg-luxury-cream/60 border border-luxury-gold/20 flex items-center justify-center rounded-full mb-6">
            <ShoppingBag size={24} className="text-luxury-gold stroke-1" />
          </div>
          <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase mb-2">
            YOUR BASKET IS EMPTY
          </span>
          <h2 className="text-2xl font-serif text-luxury-black tracking-widest uppercase mb-4">
            NO ITEMS FOR CHECKOUT
          </h2>
          <p className="text-xs text-gray-400 font-light leading-relaxed mb-8 uppercase tracking-wider">
            You must add at least one luxury handloom saree to your shopping bag before proceeding to checkout.
          </p>
          <button
            onClick={() => navigateTo("categories")}
            className="px-8 py-3.5 bg-luxury-black text-white text-[10px] tracking-[0.25em] font-bold hover:bg-luxury-gold hover:text-luxury-black transition-all cursor-pointer border border-luxury-black rounded"
          >
            CONTINUE SHOPPING
          </button>
        </div>
      </div>
    );
  }

  // Active checkout gate rendering
  return (
    <div className="w-full bg-white pb-24 animate-fade-in font-sans">
      {/* Title ribbon */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 border-b border-luxury-border/40 text-center mb-8">
        <div className="flex items-center justify-center gap-1.5 mb-1.5">
          <Sparkles size={11} className="text-luxury-gold" />
          <span className="text-[10px] tracking-[0.4em] text-luxury-gold uppercase font-bold">
            SECURE CHECKOUT
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif text-luxury-black tracking-[0.15em] font-semibold uppercase">
          CHECKOUT CLEARANCE
        </h2>
      </div>

      {/* 1. ORDER SUMMARY (PURCHASED PRODUCTS) IMMEDIATELY BELOW TITLE AS NORMAL SECTION */}
      <div className="max-w-4xl mx-auto px-3 sm:px-6 mb-10">
        <div className="bg-luxury-cream/15 border border-luxury-border rounded-lg p-4 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-luxury-border/60 pb-4 mb-6 gap-2.5 sm:gap-0">
            <div className="flex items-center gap-2">
              <ShoppingBag size={18} className="text-luxury-gold shrink-0" />
              <h3 className="text-xs sm:text-sm font-serif tracking-[0.15em] sm:tracking-[0.2em] text-luxury-black font-bold uppercase leading-tight">
                ORDER SUMMARY ({cart.reduce((a, c) => a + c.quantity, 0)} {cart.reduce((a, c) => a + c.quantity, 0) === 1 ? "Item" : "Items"})
              </h3>
            </div>
            <span className="text-[10px] font-mono tracking-wider text-luxury-gold uppercase font-semibold bg-luxury-gold/10 px-2.5 py-1 rounded border border-luxury-gold/30 self-start sm:self-auto">
              Reserved Weaves
            </span>
          </div>

          {/* Purchased Products List with full details */}
          <div className="space-y-6 divide-y divide-luxury-border/40">
            {cart.map((item, idx) => {
              const unitPrice = item.product.discountPrice || item.product.price;
              const itemTotal = unitPrice * item.quantity;
              return (
                <div key={idx} className="pt-6 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-5">
                  <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0 w-full sm:w-auto">
                    <div className="w-16 h-20 sm:w-20 sm:h-24 shrink-0 bg-gray-50 border border-luxury-border/50 rounded overflow-hidden shadow-sm">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <h4 className="text-xs sm:text-base font-serif font-bold text-luxury-black uppercase tracking-wide leading-snug line-clamp-2">
                        {item.product.name}
                      </h4>
                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:flex-wrap gap-1 sm:gap-x-5 sm:gap-y-1 text-xs text-gray-600 font-light">
                        <p><span className="text-gray-400 font-normal">Fabric:</span> <span className="font-medium text-luxury-black">{item.product.fabric || "Pure Handloom Silk"}</span></p>
                        <p><span className="text-gray-400 font-normal">Color:</span> <span className="font-medium text-luxury-black">{item.selectedColor.name}</span></p>
                        <p><span className="text-gray-400 font-normal">Quantity:</span> <span className="font-mono font-bold text-luxury-black">x{item.quantity}</span></p>
                      </div>
                      <div className="flex flex-col xs:flex-row xs:flex-wrap gap-1 sm:gap-x-5 sm:gap-y-1 text-xs pt-1">
                        <p><span className="text-gray-400 font-normal">Unit Price:</span> <span className="font-mono text-luxury-black font-semibold">₹{unitPrice.toLocaleString()}</span></p>
                        <p className="flex items-center gap-1">
                          <span className="text-gray-400 font-normal">Estimated Delivery:</span>{" "}
                          <span className="font-medium text-luxury-gold flex items-center gap-1">
                            <Truck size={12} className="inline shrink-0" /> {estimatedDeliveryDateDisplay}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:block w-full sm:w-auto border-t sm:border-t-0 border-luxury-border/30 pt-3 sm:pt-0 mt-1 sm:mt-0 text-left sm:text-right bg-white/60 sm:bg-transparent px-3 py-2 sm:p-0 rounded sm:rounded-none">
                    <span className="sm:hidden text-xs font-serif font-bold text-luxury-black uppercase tracking-wider">Total Price:</span>
                    <div>
                      <span className="text-[10px] text-gray-400 font-normal uppercase hidden sm:block">Total Price</span>
                      <span className="text-sm sm:text-lg font-mono font-bold text-luxury-black">₹{itemTotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. PROGRESS INDICATOR (STEP 1-5 VISIBLE) */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 mb-8">
        <div className="bg-white border border-luxury-border/60 rounded-lg p-4 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between relative px-2 sm:px-8">
            {/* Horizontal progress connecting line */}
            <div className="absolute left-10 right-10 top-4 -translate-y-1/2 h-[2px] bg-gray-100 -z-10" />
            <div 
              className="absolute left-10 top-4 -translate-y-1/2 h-[2px] bg-luxury-gold transition-all duration-500 -z-10"
              style={{ width: `${Math.min(100, Math.max(0, ((Math.min(currentStep, 5) - 1) / 4) * 80))}%` }}
            />
            
            {[
              { step: 1, label: "Customer" },
              { step: 2, label: "Shipping" },
              { step: 3, label: "Delivery" },
              { step: 4, label: "Payment" },
              { step: 5, label: "Review" }
            ].map((item) => {
              const isCompleted = item.step < currentStep || (item.step === 5 && currentStep === 6);
              const isCurrent = item.step === currentStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={item.step > maxCompletedStep}
                  onClick={() => handleGoToStep(item.step as CheckoutStep)}
                  className={`flex flex-col items-center gap-1.5 transition-all ${
                    item.step <= maxCompletedStep ? "cursor-pointer" : "cursor-not-allowed opacity-40"
                  }`}
                >
                  <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all border ${
                    isCurrent
                      ? "bg-luxury-black text-white border-luxury-black ring-4 ring-luxury-cream shadow-md scale-110"
                      : isCompleted
                      ? "bg-luxury-gold text-luxury-black border-luxury-gold"
                      : "bg-white text-gray-400 border-gray-200"
                  }`}>
                    {isCompleted ? <Check size={14} className="stroke-[3]" /> : item.step}
                  </div>
                  <span className={`text-[10px] tracking-widest font-bold uppercase hidden sm:block ${
                    isCurrent ? "text-luxury-black font-extrabold" : isCompleted ? "text-luxury-gold" : "text-gray-400"
                  }`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. CHECKOUT ACCORDION STEPS IN REQUIRED ORDER */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col gap-5 mb-12">
        {/* STEP 1: CUSTOMER INFORMATION */}
        <div className={`border rounded-lg overflow-hidden transition-all duration-300 ${
          currentStep === 1 ? "border-luxury-gold shadow-md bg-white" : "border-luxury-border/60 bg-white/80"
        }`}>
          <div
            onClick={() => handleGoToStep(1)}
            className={`w-full px-6 py-4 flex justify-between items-center text-left transition-all cursor-pointer ${
              currentStep === 1 ? "bg-luxury-cream/35 border-b border-luxury-border/60" : "hover:bg-gray-50/50"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                currentStep > 1 ? "bg-luxury-gold text-luxury-black border-luxury-gold" : currentStep === 1 ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-400 border-luxury-border"
              }`}>
                {currentStep > 1 ? <Check size={13} className="stroke-[3]" /> : "1"}
              </div>
              <div>
                <span className="text-xs tracking-widest uppercase font-bold text-luxury-black block">
                  1. CUSTOMER INFORMATION
                </span>
                {currentStep !== 1 && user && (
                  <span className="text-[10px] text-gray-500 font-light block mt-0.5">
                    {user.displayName} ({user.email})
                  </span>
                )}
              </div>
            </div>
            {currentStep !== 1 && maxCompletedStep >= 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGoToStep(1);
                }}
                className="flex items-center gap-1 px-3 py-1 bg-luxury-cream/40 hover:bg-luxury-gold text-luxury-black border border-luxury-gold/40 rounded text-[9px] tracking-wider font-bold uppercase transition-all shadow-2xs"
              >
                <Edit2 size={10} className="text-luxury-gold group-hover:text-luxury-black" />
                <span>EDIT</span>
              </button>
            )}
          </div>

          {currentStep === 1 && (
            <div className="p-6 sm:p-8 bg-white animate-slide-down">
              {user ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-4 bg-luxury-cream/15 p-4 sm:p-5 border border-luxury-border/50 rounded-lg">
                  <div className="w-12 h-12 shrink-0 bg-gradient-to-br from-luxury-gold/25 to-yellow-500/15 text-luxury-black border-2 border-luxury-gold/60 flex items-center justify-center rounded-full text-base font-serif font-bold uppercase shadow-sm">
                    {(() => {
                      const name = user.displayName || user.name || "Customer";
                      const parts = name.trim().split(/\s+/);
                      if (parts.length >= 2 && parts[0] && parts[1]) {
                        return (parts[0][0] + parts[1][0]).toUpperCase();
                      }
                      return name.slice(0, 2).toUpperCase();
                    })()}
                  </div>
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-bold tracking-wider text-luxury-black uppercase truncate">
                        {user.displayName}
                      </h4>
                      <span className="text-[9px] bg-green-50 text-green-700 px-2 py-0.5 rounded border border-green-200 font-mono uppercase font-bold flex items-center gap-1 shrink-0">
                        <ShieldCheck size={11} className="inline shrink-0" /> Verified Member
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 font-light mt-0.5 truncate">{user.email}</p>
                    {user.phoneNumber && <p className="text-xs font-mono text-gray-500 mt-0.5 truncate">{user.phoneNumber}</p>}
                  </div>
                </div>
              ) : (
                <div className="p-4 border border-red-100 bg-red-50 text-red-600 text-xs rounded flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>Authentication required to proceed. Redirecting to login...</span>
                </div>
              )}
              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8 py-3.5 bg-luxury-black hover:bg-luxury-gold text-white text-[10px] tracking-[0.2em] font-bold uppercase hover:text-luxury-black transition-all rounded cursor-pointer shadow-md"
                >
                  CONTINUE TO SHIPPING
                </button>
              </div>
            </div>
          )}
        </div>

        {/* STEP 2: SHIPPING ADDRESS */}
        <div className={`border rounded-lg overflow-hidden transition-all duration-300 ${
          currentStep === 2 ? "border-luxury-gold shadow-md bg-white" : "border-luxury-border/60 bg-white/80"
        }`}>
          <div
            onClick={() => { if (maxCompletedStep >= 2) handleGoToStep(2); }}
            className={`w-full px-6 py-4 flex justify-between items-center text-left transition-all ${
              maxCompletedStep >= 2 ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            } ${currentStep === 2 ? "bg-luxury-cream/35 border-b border-luxury-border/60" : "hover:bg-gray-50/50"}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                currentStep > 2 ? "bg-luxury-gold text-luxury-black border-luxury-gold" : currentStep === 2 ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-400 border-luxury-border"
              }`}>
                {currentStep > 2 ? <Check size={13} className="stroke-[3]" /> : "2"}
              </div>
              <div>
                <span className="text-xs tracking-widest uppercase font-bold text-luxury-black block">
                  2. SHIPPING ADDRESS
                </span>
                {currentStep !== 2 && selectedAddressId && (() => {
                  const addr = addresses.find(a => a.id === selectedAddressId);
                  return addr ? (
                    <span className="text-[10px] text-gray-500 font-light block mt-0.5 truncate max-w-md">
                      {addr.name} — {addr.houseNumber}, {addr.street}, {addr.city}
                    </span>
                  ) : null;
                })()}
              </div>
            </div>
            {currentStep !== 2 && maxCompletedStep >= 2 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGoToStep(2);
                }}
                className="flex items-center gap-1 px-3 py-1 bg-luxury-cream/40 hover:bg-luxury-gold text-luxury-black border border-luxury-gold/40 rounded text-[9px] tracking-wider font-bold uppercase transition-all shadow-2xs"
              >
                <Edit2 size={10} className="text-luxury-gold" />
                <span>EDIT</span>
              </button>
            )}
          </div>

          {currentStep === 2 && (
            <div className="p-6 sm:p-8 bg-white animate-slide-down">
              {isAddingAddress ? (
                <form onSubmit={handleSaveAddress} className="space-y-5">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                    <h4 className="text-xs tracking-[0.15em] font-bold uppercase text-luxury-black">
                      {editingAddressId ? "EDIT DELIVERY COORDINATE" : "ADD NEW SHIPPING ADDRESS"}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                      className="text-gray-400 hover:text-luxury-black cursor-pointer p-1"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {formError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded flex items-center gap-2">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        RECIPIENT NAME *
                      </label>
                      <input
                        type="text"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Full name"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        MOBILE PHONE *
                      </label>
                      <input
                        type="tel"
                        value={formMobile}
                        onChange={(e) => setFormMobile(e.target.value)}
                        placeholder="10-digit mobile"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        ALTERNATIVE MOBILE (OPTIONAL)
                      </label>
                      <input
                        type="tel"
                        value={formAltMobile}
                        onChange={(e) => setFormAltMobile(e.target.value)}
                        placeholder="Alternative 10-digit phone"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        POSTAL PINCODE *
                      </label>
                      <input
                        type="text"
                        value={formPincode}
                        onChange={(e) => setFormPincode(e.target.value)}
                        placeholder="6-digit PIN code"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        FLAT / HOUSE NO. / APARTMENT *
                      </label>
                      <input
                        type="text"
                        value={formHouseNumber}
                        onChange={(e) => setFormHouseNumber(e.target.value)}
                        placeholder="Flat, House, Office Number"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        STREET / ROAD *
                      </label>
                      <input
                        type="text"
                        value={formStreet}
                        onChange={(e) => setFormStreet(e.target.value)}
                        placeholder="Street name, colony, locality"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        AREA / LOCALITY *
                      </label>
                      <input
                        type="text"
                        value={formArea}
                        onChange={(e) => setFormArea(e.target.value)}
                        placeholder="Locality or sector name"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        LANDMARK (OPTIONAL)
                      </label>
                      <input
                        type="text"
                        value={formLandmark}
                        onChange={(e) => setFormLandmark(e.target.value)}
                        placeholder="e.g. Near Heritage Temple"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        CITY / TOWN *
                      </label>
                      <input
                        type="text"
                        value={formCity}
                        onChange={(e) => setFormCity(e.target.value)}
                        placeholder="City name"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        STATE / REGION *
                      </label>
                      <input
                        type="text"
                        value={formState}
                        onChange={(e) => setFormState(e.target.value)}
                        placeholder="State name"
                        className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black focus:outline-none focus:border-luxury-gold rounded shadow-2xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] tracking-widest text-gray-500 uppercase font-bold block mb-1.5">
                        ADDRESS CLASSIFICATION
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { value: "Home", label: "HOME", icon: Home },
                          { value: "Office", label: "OFFICE", icon: Briefcase },
                          { value: "Other", label: "OTHER", icon: Building }
                        ].map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => setFormType(item.value as any)}
                            className={`py-2 px-3 border text-[10px] font-bold tracking-wider rounded uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                              formType === item.value
                                ? "border-luxury-black bg-luxury-black text-white"
                                : "border-luxury-border text-luxury-black hover:border-luxury-gold bg-white"
                            }`}
                          >
                            <item.icon size={11} />
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        id="isDefaultCheckbox"
                        checked={formIsDefault}
                        onChange={(e) => setFormIsDefault(e.target.checked)}
                        className="h-4.5 w-4.5 border border-luxury-border accent-luxury-gold rounded cursor-pointer"
                      />
                      <label
                        htmlFor="isDefaultCheckbox"
                        className="text-[10px] font-semibold text-luxury-black tracking-wider uppercase cursor-pointer selection:bg-none"
                      >
                        SET AS PRIMARY DEFAULT ADDRESS
                      </label>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                      className="px-5 py-2.5 border border-luxury-border text-luxury-black text-[10px] font-bold tracking-widest uppercase hover:bg-gray-50 transition-colors rounded cursor-pointer"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] font-bold tracking-widest uppercase transition-all rounded cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <Check size={12} />
                      SAVE COORDINATES
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-5">
                  {addresses.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
                      <MapPin size={28} className="text-gray-300 mx-auto mb-3" />
                      <p className="text-xs text-gray-500 font-light mb-5 max-w-sm mx-auto">
                        No delivery coordinates logged. Create a safe destination point to route your luxury saree weave.
                      </p>
                      <button
                        type="button"
                        onClick={startAddingNewAddress}
                        className="px-6 py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors rounded cursor-pointer flex items-center gap-1.5 mx-auto shadow-sm"
                      >
                        <Plus size={14} />
                        ADD FIRST ADDRESS
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-xs text-gray-600 font-light">
                          Select your delivery coordinate below:
                        </p>
                        <button
                          type="button"
                          onClick={startAddingNewAddress}
                          className="text-luxury-gold hover:text-luxury-black text-[10px] font-bold tracking-widest uppercase flex items-center gap-1 cursor-pointer bg-luxury-gold/10 px-3 py-1.5 rounded border border-luxury-gold/30"
                        >
                          <Plus size={12} />
                          ADD NEW ADDRESS
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {addresses.map((addr) => {
                          const isSelected = selectedAddressId === addr.id;
                          return (
                            <div
                              key={addr.id}
                              onClick={() => setSelectedAddressId(addr.id)}
                              className={`p-5 border rounded-lg text-left transition-all relative cursor-pointer flex justify-between items-start ${
                                isSelected
                                  ? "border-luxury-gold bg-luxury-cream/15 ring-1 ring-luxury-gold/50 shadow-sm"
                                  : "border-luxury-border/60 bg-white hover:border-luxury-gold/50"
                              }`}
                            >
                              <div className="space-y-1.5 flex-1 min-w-0 pr-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs tracking-widest font-bold uppercase text-luxury-black">
                                    {addr.name}
                                  </span>
                                  <span className="text-[8px] bg-luxury-black text-white px-1.5 py-0.5 rounded font-mono uppercase font-bold tracking-wider">
                                    {addr.type}
                                  </span>
                                  {addr.isDefault && (
                                    <span className="text-[8px] border border-luxury-gold text-luxury-gold px-1.5 py-0.5 rounded font-mono uppercase font-bold tracking-wider">
                                      DEFAULT
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-600 font-light leading-relaxed truncate">
                                  {addr.houseNumber}, {addr.street}, {addr.area}
                                  {addr.landmark && `, ${addr.landmark}`}
                                </p>
                                <p className="text-xs text-gray-500 font-light">
                                  {addr.city}, {addr.state} - <span className="font-mono font-medium">{addr.pincode}</span>
                                </p>
                                <p className="text-[10px] font-mono text-gray-400 pt-0.5">
                                  Mobile: {addr.mobile} {addr.altMobile && `| Alt: ${addr.altMobile}`}
                                </p>
                              </div>

                              <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startEditingAddress(addr);
                                  }}
                                  className="p-1.5 border border-luxury-border rounded text-gray-400 hover:text-luxury-black hover:border-luxury-black cursor-pointer bg-white"
                                  title="Edit Coordinate"
                                >
                                  <Edit2 size={12} />
                                </button>
                                {!addr.isDefault && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteUserAddress(addr.id);
                                    }}
                                    className="p-1.5 border border-luxury-border rounded text-red-400 hover:text-red-600 hover:border-red-400 cursor-pointer bg-white"
                                    title="Delete Coordinate"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-8 flex justify-end">
                        <button
                          type="button"
                          onClick={handleNextStep}
                          className="px-8 py-3.5 bg-luxury-black hover:bg-luxury-gold text-white text-[10px] tracking-[0.2em] font-bold uppercase hover:text-luxury-black transition-all rounded cursor-pointer shadow-md"
                        >
                          CONTINUE TO DELIVERY
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* STEP 3: DELIVERY METHOD */}
        <div className={`border rounded-lg overflow-hidden transition-all duration-300 ${
          currentStep === 3 ? "border-luxury-gold shadow-md bg-white" : "border-luxury-border/60 bg-white/80"
        }`}>
          <div
            onClick={() => { if (maxCompletedStep >= 3) handleGoToStep(3); }}
            className={`w-full px-6 py-4 flex justify-between items-center text-left transition-all ${
              maxCompletedStep >= 3 ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            } ${currentStep === 3 ? "bg-luxury-cream/35 border-b border-luxury-border/60" : "hover:bg-gray-50/50"}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                currentStep > 3 ? "bg-luxury-gold text-luxury-black border-luxury-gold" : currentStep === 3 ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-400 border-luxury-border"
              }`}>
                {currentStep > 3 ? <Check size={13} className="stroke-[3]" /> : "3"}
              </div>
              <div>
                <span className="text-xs tracking-widest uppercase font-bold text-luxury-black block">
                  3. DELIVERY METHOD
                </span>
                {currentStep !== 3 && (() => {
                  let name = deliveryType === "express" ? "Express Courier" : "Standard Transit";
                  if (shippingMethods.length > 0 && selectedShippingMethodId) {
                    name = shippingMethods.find(m => m.id === selectedShippingMethodId)?.name || name;
                  }
                  return <span className="text-[10px] text-gray-500 font-light block mt-0.5">{name} ({estimatedDeliveryDateDisplay})</span>;
                })()}
              </div>
            </div>
            {currentStep !== 3 && maxCompletedStep >= 3 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGoToStep(3);
                }}
                className="flex items-center gap-1 px-3 py-1 bg-luxury-cream/40 hover:bg-luxury-gold text-luxury-black border border-luxury-gold/40 rounded text-[9px] tracking-wider font-bold uppercase transition-all shadow-2xs"
              >
                <Edit2 size={10} className="text-luxury-gold" />
                <span>EDIT</span>
              </button>
            )}
          </div>

          {currentStep === 3 && (
            <div className="p-6 sm:p-8 bg-white animate-slide-down">
              <p className="text-xs text-gray-500 font-light mb-6">
                Select your dispatch transit priority. Each shipment contains custom handmade tissue layers:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {shippingMethods.filter(m => m.enabled).length > 0 ? (
                  shippingMethods.filter(m => m.enabled).map((method) => {
                    let methodFee = 0;
                    let isFree = false;
                    if (method.freeShippingRule?.enabled) {
                      if (method.freeShippingRule.minOrderValue && subtotal >= method.freeShippingRule.minOrderValue) {
                        isFree = true;
                      }
                      if (method.freeShippingRule.requiredCoupon && method.freeShippingRule.requiredCoupon.toUpperCase() === codeApplied?.toUpperCase()) {
                        isFree = true;
                      }
                    }

                    if (!isFree) {
                      const activeAddress = addresses.find(a => a.id === selectedAddressId);
                      let applicableZoneId: string | null = null;
                      if (activeAddress) {
                        const matchedZone = shippingZones.find(z => z.enabled && z.countries.includes(activeAddress.country));
                        if (matchedZone) applicableZoneId = matchedZone.id;
                      } else {
                        if (shippingZones.length > 0) applicableZoneId = shippingZones[0].id;
                      }

                      if (applicableZoneId) {
                        const rate = shippingRates.find(r => r.methodId === method.id && r.zoneId === applicableZoneId);
                        if (rate) {
                          if (rate.rateType === "flat") methodFee = rate.baseCharge;
                          else if (rate.rateType === "free") methodFee = 0;
                          else if (rate.rateType === "price") {
                            if (
                              (!rate.minOrderValue || subtotal >= rate.minOrderValue) &&
                              (!rate.maxOrderValue || subtotal <= rate.maxOrderValue)
                            ) {
                              methodFee = rate.baseCharge;
                            }
                          } else {
                            methodFee = rate.baseCharge;
                          }
                        }
                      }
                    }

                    const isSelected = selectedShippingMethodId === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedShippingMethodId(method.id)}
                        className={`p-5 border text-left flex flex-col gap-2 rounded-lg transition-all cursor-pointer ${
                          isSelected
                            ? "border-luxury-gold bg-luxury-cream/15 ring-1 ring-luxury-gold/50 shadow-sm"
                            : "border-luxury-border/60 bg-white hover:border-luxury-gold/50"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <Truck size={18} className={isSelected ? "text-luxury-gold" : "text-gray-400"} />
                          <span className="text-xs font-mono font-bold text-luxury-black">
                            {methodFee === 0 ? (
                              <span className="text-[10px] text-luxury-gold bg-luxury-gold/10 px-2 py-0.5 rounded border border-luxury-gold/20 font-bold uppercase">COMPLIMENTARY</span>
                            ) : (
                              `₹${methodFee.toFixed(2)}`
                            )}
                          </span>
                        </div>
                        <span className="text-xs tracking-widest font-bold uppercase text-luxury-black mt-1">
                          {method.name}
                        </span>
                        {method.description && (
                          <span className="text-xs text-gray-500 font-light">
                            {method.description}
                          </span>
                        )}
                        <span className="text-[11px] text-gray-500 font-medium pt-1 flex items-center gap-1">
                          <Calendar size={12} className="inline text-luxury-gold" /> Delivery in {method.deliveryTimeEstimation || "Standard Time"}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => { setDeliveryType("standard"); setSelectedShippingMethodId("standard"); }}
                      className={`p-5 border text-left flex flex-col gap-2 rounded-lg transition-all cursor-pointer ${
                        deliveryType === "standard"
                          ? "border-luxury-gold bg-luxury-cream/15 ring-1 ring-luxury-gold/50 shadow-sm"
                          : "border-luxury-border/60 bg-white hover:border-luxury-gold/50"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Truck size={18} className={deliveryType === "standard" ? "text-luxury-gold" : "text-gray-400"} />
                        <span className="text-xs font-mono font-bold text-luxury-black">
                          {subtotal >= cmsCheckoutConfig.freeShippingThreshold ? (
                            <span className="text-[10px] text-luxury-gold bg-luxury-gold/10 px-2 py-0.5 rounded border border-luxury-gold/20 font-bold uppercase">COMPLIMENTARY</span>
                          ) : (
                            `₹${cmsCheckoutConfig.standardDeliveryFee}`
                          )}
                        </span>
                      </div>
                      <span className="text-xs tracking-widest font-bold uppercase text-luxury-black mt-1">
                        STANDARD TRANSIT
                      </span>
                      <span className="text-xs text-gray-500 font-light">
                        Delivery in 5-7 working days.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setDeliveryType("express"); setSelectedShippingMethodId("express"); }}
                      className={`p-5 border text-left flex flex-col gap-2 rounded-lg transition-all cursor-pointer ${
                        deliveryType === "express"
                          ? "border-luxury-gold bg-luxury-cream/15 ring-1 ring-luxury-gold/50 shadow-sm"
                          : "border-luxury-border/60 bg-white hover:border-luxury-gold/50"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Sparkles size={18} className={deliveryType === "express" ? "text-luxury-gold" : "text-gray-400"} />
                        <span className="text-xs font-mono font-bold text-luxury-black">
                          {subtotal >= cmsCheckoutConfig.freeShippingThreshold ? (
                            <span className="text-[10px] text-luxury-gold bg-luxury-gold/10 px-2 py-0.5 rounded border border-luxury-gold/20 font-bold uppercase">COMPLIMENTARY</span>
                          ) : (
                            `₹${cmsCheckoutConfig.expressDeliveryFee}`
                          )}
                        </span>
                      </div>
                      <span className="text-xs tracking-widest font-bold uppercase text-luxury-black mt-1">
                        EXPRESS DISPATCH
                      </span>
                      <span className="text-xs text-gray-500 font-light">
                        Loom fast-tracking. Delivery in 2-3 days.
                      </span>
                    </button>
                  </>
                )}
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8 py-3.5 bg-luxury-black hover:bg-luxury-gold text-white text-[10px] tracking-[0.2em] font-bold uppercase hover:text-luxury-black transition-all rounded cursor-pointer shadow-md"
                >
                  CONTINUE TO PAYMENT
                </button>
              </div>
            </div>
          )}
        </div>

        {/* STEP 4: PAYMENT METHOD */}
        <div className={`border rounded-lg overflow-hidden transition-all duration-300 ${
          currentStep === 4 ? "border-luxury-gold shadow-md bg-white" : "border-luxury-border/60 bg-white/80"
        }`}>
          <div
            onClick={() => { if (maxCompletedStep >= 4) handleGoToStep(4); }}
            className={`w-full px-6 py-4 flex justify-between items-center text-left transition-all ${
              maxCompletedStep >= 4 ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            } ${currentStep === 4 ? "bg-luxury-cream/35 border-b border-luxury-border/60" : "hover:bg-gray-50/50"}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                currentStep > 4 ? "bg-luxury-gold text-luxury-black border-luxury-gold" : currentStep === 4 ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-400 border-luxury-border"
              }`}>
                {currentStep > 4 ? <Check size={13} className="stroke-[3]" /> : "4"}
              </div>
              <div>
                <span className="text-xs tracking-widest uppercase font-bold text-luxury-black block">
                  4. PAYMENT METHOD
                </span>
                {currentStep !== 4 && (
                  <span className="text-[10px] text-gray-500 font-light block mt-0.5">
                    {paymentGateways.find(g => g.id === paymentMethod)?.name || paymentMethod.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            {currentStep !== 4 && maxCompletedStep >= 4 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGoToStep(4);
                }}
                className="flex items-center gap-1 px-3 py-1 bg-luxury-cream/40 hover:bg-luxury-gold text-luxury-black border border-luxury-gold/40 rounded text-[9px] tracking-wider font-bold uppercase transition-all shadow-2xs"
              >
                <Edit2 size={10} className="text-luxury-gold" />
                <span>EDIT</span>
              </button>
            )}
          </div>

          {currentStep === 4 && (
            <div className="p-6 sm:p-8 bg-white animate-slide-down">
              <p className="text-xs text-gray-500 font-light mb-6">
                Choose your secure luxury payment method. Fully certified with PCI-DSS AES-256 encryption:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(() => {
                  const activeAddr = addresses.find((a) => a.id === selectedAddressId);
                  const isCodCityAllowed = () => {
                    if (!paymentCheckoutSettings?.codCities) return true;
                    const citiesStr = paymentCheckoutSettings.codCities.trim();
                    if (!citiesStr || citiesStr.toLowerCase() === "all" || citiesStr.toLowerCase() === "any") return true;
                    if (!activeAddr?.city) return true;
                    const allowedList = citiesStr.split(",").map(c => c.trim().toLowerCase());
                    return allowedList.includes(activeAddr.city.trim().toLowerCase());
                  };

                  const getGatewayIcon = (id: string) => {
                    switch (id) {
                      case "cod": return Truck;
                      case "stripe": return CreditCard;
                      case "razorpay": return ShoppingBag;
                      case "paypal": return Globe;
                      case "phonepe": return Smartphone;
                      case "gpay": return Wallet;
                      case "upi": return Sparkles;
                      case "bank_transfer": return Building;
                      default: return CreditCard;
                    }
                  };

                  const activeGateways = paymentGateways
                    .filter(g => g.enabled)
                    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

                  if (activeGateways.length === 0) {
                    return (
                      <div className="sm:col-span-2 text-center py-8 text-xs text-gray-400 bg-gray-50/50 rounded border border-dashed border-gray-200">
                        No payment gateways are currently enabled by the administrator.
                      </div>
                    );
                  }

                  return activeGateways.map((gateway) => {
                    const isSelected = paymentMethod === gateway.id;
                    const GatewayIcon = getGatewayIcon(gateway.id);
                    const isCod = gateway.id === "cod";
                    const isAllowed = !isCod || isCodCityAllowed();

                    return (
                      <button
                        key={gateway.id}
                        type="button"
                        disabled={!isAllowed}
                        onClick={() => setPaymentMethod(gateway.id)}
                        className={`p-5 border text-left flex flex-col gap-2 rounded-lg transition-all relative ${
                          isSelected
                            ? "border-luxury-gold bg-luxury-cream/15 ring-1 ring-luxury-gold/50 shadow-sm"
                            : isAllowed
                            ? "border-luxury-border/60 bg-white hover:border-luxury-gold/50 cursor-pointer"
                            : "border-gray-100 bg-gray-50/50 opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <div className="flex justify-between items-center w-full">
                          {gateway.logo ? (
                            <img src={gateway.logo} alt={gateway.name} className="h-6 w-auto max-w-[90px] object-contain rounded" />
                          ) : (
                            <GatewayIcon size={18} className={isSelected ? "text-luxury-gold" : "text-gray-400"} />
                          )}
                          {!isAllowed && (
                            <span className="text-[8px] border border-red-300 text-red-500 px-1.5 py-0.5 rounded uppercase font-mono bg-red-50 font-semibold">
                              Restricted City
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-[8px] bg-luxury-gold text-luxury-black px-1.5 py-0.5 rounded font-mono uppercase font-bold">
                              SELECTED
                            </span>
                          )}
                        </div>
                        <span className="text-xs tracking-widest font-bold uppercase text-luxury-black block mt-1">
                          {gateway.name}
                        </span>
                        <span className="text-xs text-gray-500 font-light block">
                          {gateway.description}
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono italic block pt-1">
                          {isCod && !isAllowed 
                            ? `Excludes ${activeAddr?.city || "your city"}`
                            : gateway.liveMode 
                            ? "Secured Route" 
                            : "Test Mode"}
                        </span>
                      </button>
                    );
                  });
                })()}
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8 py-3.5 bg-luxury-black hover:bg-luxury-gold text-white text-[10px] tracking-[0.2em] font-bold uppercase hover:text-luxury-black transition-all rounded cursor-pointer shadow-md"
                >
                  CONTINUE TO REVIEW
                </button>
              </div>
            </div>
          )}
        </div>

        {/* STEP 5: ORDER REVIEW */}
        <div className={`border rounded-lg overflow-hidden transition-all duration-300 ${
          currentStep === 5 ? "border-luxury-gold shadow-md bg-white" : "border-luxury-border/60 bg-white/80"
        }`}>
          <div
            onClick={() => { if (maxCompletedStep >= 5) handleGoToStep(5); }}
            className={`w-full px-6 py-4 flex justify-between items-center text-left transition-all ${
              maxCompletedStep >= 5 ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            } ${currentStep === 5 ? "bg-luxury-cream/35 border-b border-luxury-border/60" : "hover:bg-gray-50/50"}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                currentStep > 5 ? "bg-luxury-gold text-luxury-black border-luxury-gold" : currentStep === 5 ? "bg-luxury-black text-white border-luxury-black" : "bg-white text-gray-400 border-luxury-border"
              }`}>
                {currentStep > 5 ? <Check size={13} className="stroke-[3]" /> : "5"}
              </div>
              <span className="text-xs tracking-widest uppercase font-bold text-luxury-black block">
                5. ORDER REVIEW
              </span>
            </div>
          </div>

          {currentStep === 5 && (
            <div className="p-6 sm:p-8 bg-white animate-slide-down">
              <p className="text-xs text-gray-500 font-light mb-6">
                Please review your dispatch specifications and billing parameters before placing your order:
              </p>

              <div className="space-y-6">
                {/* Customer Block */}
                <div className="border-b border-gray-100 pb-4 flex justify-between items-start">
                  <div>
                    <h4 className="text-[10px] tracking-widest font-bold text-gray-400 uppercase mb-2">
                      CUSTOMER PROFILE
                    </h4>
                    {user && (
                      <p className="text-xs text-luxury-black font-semibold">
                        {user.displayName} ({user.email})
                      </p>
                    )}
                  </div>
                  <button onClick={() => handleGoToStep(1)} className="text-[9px] text-luxury-gold font-bold uppercase hover:underline">Edit</button>
                </div>

                {/* Address Block */}
                <div className="border-b border-gray-100 pb-4 flex justify-between items-start">
                  <div>
                    <h4 className="text-[10px] tracking-widest font-bold text-gray-400 uppercase mb-2">
                      SHIPPING TARGET
                    </h4>
                    {(() => {
                      const activeAddr = addresses.find((a) => a.id === selectedAddressId);
                      if (!activeAddr) return <p className="text-xs text-red-500">No destination selected.</p>;
                      return (
                        <div className="text-xs text-luxury-black">
                          <p className="font-bold">{activeAddr.name}</p>
                          <p className="font-light">
                            {activeAddr.houseNumber}, {activeAddr.street}, {activeAddr.area}
                          </p>
                          <p className="font-light">
                            {activeAddr.city}, {activeAddr.state} - <span className="font-mono font-medium">{activeAddr.pincode}</span>
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                  <button onClick={() => handleGoToStep(2)} className="text-[9px] text-luxury-gold font-bold uppercase hover:underline">Edit</button>
                </div>

                {/* Delivery & Payment Summary */}
                <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-4">
                  <div className="flex justify-between items-start pr-4">
                    <div>
                      <h4 className="text-[10px] tracking-widest font-bold text-gray-400 uppercase mb-1.5">
                        DISPATCH MODE
                      </h4>
                      <p className="text-xs text-luxury-black font-semibold uppercase">
                        {(() => {
                          let name = deliveryType === "express" ? "Express Courier" : "Standard Transit";
                          if (shippingMethods.length > 0 && selectedShippingMethodId) {
                            name = shippingMethods.find(m => m.id === selectedShippingMethodId)?.name || name;
                          }
                          return name;
                        })()}
                      </p>
                      <p className="text-[10px] text-luxury-gold font-medium mt-0.5">{estimatedDeliveryDateDisplay}</p>
                    </div>
                    <button onClick={() => handleGoToStep(3)} className="text-[9px] text-luxury-gold font-bold uppercase hover:underline">Edit</button>
                  </div>
                  <div className="flex justify-between items-start pl-4 border-l border-gray-100">
                    <div>
                      <h4 className="text-[10px] tracking-widest font-bold text-gray-400 uppercase mb-1.5">
                        PAYMENT METHOD
                      </h4>
                      <p className="text-xs text-luxury-black font-semibold uppercase">
                        {paymentGateways.find(g => g.id === paymentMethod)?.name || paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <button onClick={() => handleGoToStep(4)} className="text-[9px] text-luxury-gold font-bold uppercase hover:underline">Edit</button>
                  </div>
                </div>

                {placementError && (
                  <div className="p-4 bg-red-50 border border-red-200 text-red-600 text-xs rounded flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{placementError}</span>
                  </div>
                )}

                {paymentError && (
                  <div className="p-4 bg-red-50 border border-red-200 text-red-600 text-xs rounded flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="pt-4 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={isPlacing || cart.length === 0}
                    className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-xs tracking-[0.25em] font-bold uppercase transition-all rounded cursor-pointer disabled:bg-gray-300 flex items-center justify-center gap-2 shadow-lg"
                  >
                    {isPlacing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      paymentMethod === "cod" ? "PLACE COD ORDER" : "Authorize Payment"
                    )}
                  </button>
                  <p className="text-[10px] text-gray-400 text-center font-light leading-relaxed">
                    By clicking above, you authorize Woven Banaras master cooperatives to reserve silk thread and book the looms.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. AT THE BOTTOM SHOW: SUBTOTAL, SHIPPING, DISCOUNT, TAX (IF ENABLED), GRAND TOTAL */}
      <div className="max-w-4xl mx-auto px-3 sm:px-6">
        <div className="bg-luxury-cream/15 border border-luxury-border rounded-lg p-4 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-luxury-border/60 pb-4 mb-6 gap-2 sm:gap-0">
            <h3 className="text-xs font-serif tracking-[0.2em] sm:tracking-[0.25em] text-luxury-black font-bold uppercase leading-tight">
              FINAL PRICE BREAKDOWN
            </h3>
            <span className="text-[10px] font-mono tracking-wider text-luxury-gold uppercase font-bold self-start sm:self-auto bg-luxury-gold/10 px-2 py-0.5 rounded border border-luxury-gold/30">
              All Inclusive
            </span>
          </div>

          <div className="space-y-3.5 text-xs font-light text-luxury-black">
            <div className="flex justify-between items-center text-gray-600">
              <span className="uppercase tracking-wider">Subtotal</span>
              <span className="font-mono font-semibold text-luxury-black text-sm">₹{subtotal.toLocaleString()}</span>
            </div>

            <div className="flex justify-between items-center text-gray-600">
              <span className="uppercase tracking-wider">
                Shipping ({deliveryType === "express" ? "Express Courier" : "Standard Transit"})
              </span>
              <span className="font-mono font-semibold text-luxury-black">
                {currentShippingFee === 0 ? (
                  <span className="text-luxury-gold font-bold uppercase text-[10px] tracking-wider bg-luxury-gold/10 px-2 py-0.5 rounded border border-luxury-gold/30">
                    COMPLIMENTARY
                  </span>
                ) : (
                  `₹${currentShippingFee}`
                )}
              </span>
            </div>

            {discount > 0 ? (
              <div className="flex justify-between items-center text-green-700 font-medium">
                <span className="uppercase tracking-wider">Discount (Privilege Code)</span>
                <span className="font-mono font-bold">-₹{discount.toLocaleString()}</span>
              </div>
            ) : (
              <div className="flex justify-between items-center text-gray-400">
                <span className="uppercase tracking-wider">Discount</span>
                <span className="font-mono">₹0</span>
              </div>
            )}

            {/* Tax (if enabled / 5% GST Included) */}
            <div className="flex justify-between items-center text-gray-600">
              <span className="uppercase tracking-wider flex items-center gap-1.5">
                <span>Tax (5% GST Included)</span>
                <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-mono uppercase">GST 5%</span>
              </span>
              <span className="font-mono text-gray-500">₹{Math.round(subtotal * 0.05).toLocaleString()}</span>
            </div>

            {/* Gift Card Credit if applied */}
            {selectedGiftCard && giftCardAmount > 0 && (
              <div className="flex justify-between items-center text-luxury-gold font-semibold pt-2 border-t border-dashed border-luxury-border/40">
                <span className="uppercase tracking-wider">Gift Card Credit Applied</span>
                <span className="font-mono font-bold">-₹{giftCardAmount.toLocaleString()}</span>
              </div>
            )}

            {/* Grand Total */}
            <div className="flex justify-between items-center text-luxury-black font-bold pt-4 border-t border-luxury-border/60 mt-2">
              <span className="text-sm sm:text-base tracking-[0.15em] uppercase font-bold">GRAND TOTAL</span>
              <span className="font-mono text-lg sm:text-2xl text-luxury-black font-extrabold">
                ₹{total.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Gift Card Selector Option */}
          {storeSettingsFeatures.isGiftCardsEnabled && (
            <div className="border-t border-luxury-border/30 pt-5 mt-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <CreditCard size={14} className="text-luxury-gold" />
                  <span className="text-[10px] tracking-widest font-bold uppercase text-luxury-black">Apply Gift Card Credit</span>
                </div>
                {selectedGiftCard && (
                  <button 
                    onClick={() => applyGiftCard("", 0)} 
                    className="text-[9px] text-red-500 uppercase font-bold hover:underline cursor-pointer"
                  >
                    Remove Card
                  </button>
                )}
              </div>
              
              {customerGiftCards.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <select
                    value={selectedGiftCard?.id || ""}
                    onChange={(e) => applyGiftCard(e.target.value, 0)}
                    className="w-full bg-white border border-luxury-border/60 px-3 py-2 text-xs tracking-wider uppercase focus:border-luxury-gold outline-none rounded shadow-2xs"
                  >
                    <option value="">Select a Gift Card to apply</option>
                    {customerGiftCards.filter(c => c.status === "active" && c.remainingBalance > 0).map(card => (
                      <option key={card.id} value={card.id}>
                        {card.code} (Balance: ₹{card.remainingBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                  {selectedGiftCard && (
                    <div className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded border border-green-200 flex items-center justify-between">
                      <span className="font-semibold uppercase tracking-wider text-[10px]">Applied: {selectedGiftCard.code}</span>
                      <span className="font-mono font-bold">-₹{giftCardAmount.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[10px] text-gray-400 italic">No active gift cards available in your wallet.</p>
              )}
            </div>
          )}

          {/* Security and WhatsApp support footer */}
          <div className="mt-8 pt-6 border-t border-luxury-border/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[10px] text-gray-500 font-light">
              <Lock size={14} className="text-luxury-gold shrink-0" />
              <span>256-Bit SSL Encryption. Your payment details are protected.</span>
            </div>
            <WhatsAppCheckoutSupport />
          </div>
        </div>
      </div>

      {/* SERVER-VERIFIED ONLINE PAYMENT MODAL (Stripe / PayPal awaiting live provider confirmation) */}
      {activeGateway !== "none" && pendingOnlineCheckout?.order && (
        <div className="fixed inset-0 z-[9999] bg-luxury-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-lg shadow-2xl border border-luxury-border/60 overflow-hidden my-8">
            <div className="bg-luxury-black p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-luxury-gold" />
                <span className="text-xs font-sans tracking-[0.2em] font-black uppercase">
                  {activeGateway.toUpperCase()} PAYMENT VERIFICATION
                </span>
              </div>
              <span className="text-[10px] bg-white/15 px-2 py-1 rounded font-mono font-bold">SERVER VERIFIED</span>
            </div>

            <div className="p-6 space-y-5 text-left">
              <div className="bg-luxury-cream/10 border border-luxury-border/40 p-4 rounded flex justify-between items-center">
                <div>
                  <p className="text-[9px] tracking-wider text-gray-400 font-bold uppercase">ORDER REFERENCE</p>
                  <p className="text-xs font-mono font-bold text-luxury-black">
                    {pendingOnlineCheckout.order.invoiceNumber || pendingOnlineCheckout.order.id}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] tracking-wider text-gray-400 font-bold uppercase">SERVER TOTAL</p>
                  <p className="text-base font-mono font-bold text-luxury-gold">
                    ₹{Number(pendingOnlineCheckout.order.total || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800 leading-relaxed">
                Complete authorization through your {activeGateway.toUpperCase()} gateway window before confirming. The server verifies settlement directly with {activeGateway.toUpperCase()} before marking your order paid.
              </div>

              {paymentError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                  {paymentError}
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={handleVerifyServerPaymentStatus}
                  className="w-full py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-bold text-xs tracking-wider uppercase rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-gray-400"
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Verifying with Provider...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={14} />
                      <span>VERIFY PAYMENT STATUS</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePaymentCancel}
                  className="py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 border border-gray-200 font-bold text-[10px] tracking-wider uppercase rounded transition-colors cursor-pointer"
                >
                  CANCEL CHECKOUT &amp; RELEASE STOCK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT FAILED MODAL */}
      {paymentFailedState && paymentFailedState.failed && (
        <div className="fixed inset-0 z-[9999] bg-luxury-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-lg shadow-2xl border border-red-200 overflow-hidden text-left p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Payment Verification Failed</h3>
                <p className="text-xs text-red-600 font-medium">{paymentFailedState.reason}</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Your payment has not been verified. You can retry payment verification or cancel checkout to release reserved inventory.
            </p>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPaymentFailedState(null);
                  handlePlaceOrder();
                }}
                className="w-full py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-bold text-xs tracking-wider uppercase rounded transition-colors cursor-pointer"
              >
                Retry Payment
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentFailedState(null);
                  setCurrentStep(4);
                }}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs tracking-wider uppercase rounded transition-colors cursor-pointer"
              >
                Change Payment Method
              </button>

              <button
                type="button"
                onClick={handlePaymentCancel}
                className="w-full py-2 bg-transparent text-gray-400 hover:text-gray-600 font-medium text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                Cancel Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
