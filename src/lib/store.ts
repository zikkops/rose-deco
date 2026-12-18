"use client";

// DATA LAYER — Firestore (products, orders, messages) + Firebase Auth (admin).
// The shopping bag stays in each visitor's browser (localStorage).

import { useMemo, useSyncExternalStore } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db, isAdminEmail } from "./firebase";
import { DEFAULT_INSERT_PRICE, INSERT_LABEL, bundleParts, deliveryFeeFor, includesFurniture, type DeliveryKind, offersInsert, canBuyAlone, findSize, productImage, isListed, priceFor, resolveProduct, type BundlePart, type Product } from "./catalog";
import { deleteHostedImages } from "./image";

type Listener = () => void;

export const uid = () => Math.random().toString(36).slice(2, 10);

// ——— Types

export type OrderStatus = "New" | "Confirmed" | "Preparing" | "Shipped" | "Delivered" | "Cancelled";
export const orderStatuses: OrderStatus[] = ["New", "Confirmed", "Preparing", "Shipped", "Delivered", "Cancelled"];
/** Plain names for each status, shown to the admin and the customer */
export const statusLabel: Record<OrderStatus, string> = {
  New: "Pending",
  Confirmed: "Confirmed",
  Preparing: "In the works",
  Shipped: "On its way",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
};
/** The steps a customer sees on their order page */
export const customerSteps: { label: string; statuses: OrderStatus[] }[] = [
  { label: "Pending", statuses: ["New", "Confirmed"] },
  { label: "In the works", statuses: ["Preparing"] },
  { label: "On its way", statuses: ["Shipped"] },
  { label: "Delivered", statuses: ["Delivered"] },
];

export type OrderItem = {
  productId: string;
  colorId: string;
  name: string;
  colorName: string;
  colorHex: string;
  /** Products with several sizes: the one ordered */
  sizeId?: string;
  sizeLabel?: string;
  price: number;
  qty: number;
  image: string;
  /** false = was out of stock when ordered, needs ~2 weeks */
  readyNow: boolean;
  /** Bundles only: the pieces one set is made of (stock is taken from these) */
  parts?: BundlePart[];
};

export type Customer = { name: string; phone: string; email: string; city: string; address: string; notes: string };

export type Order = {
  id: string;
  number: string;
  createdAt: string;
  customer: Customer;
  items: OrderItem[];
  /** Delivery fee in $ (older orders don't have it) */
  delivery?: number;
  /** Items + delivery */
  total: number;
  status: OrderStatus;
  payment: string;
  /** stock has been deducted for this order (happens when the shop confirms it) */
  stockApplied: boolean;
};

export type Message = {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export type CartLine = { productId: string; colorId: string; sizeId?: string; qty: number; /** Cushion covers: with the cushion insert */ insert?: boolean };
const sameLine = (l: CartLine, productId: string, colorId: string, sizeId?: string, insert?: boolean) =>
  l.productId === productId && l.colorId === colorId && (l.sizeId ?? "") === (sizeId ?? "") && !!l.insert === !!insert;

// ——— Small external-store helper

function createState<T>(initial: T, server: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set: (next: T) => {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l: Listener) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    server: () => server,
  };
}

// ——— Auth (admin)

type AdminState = { status: "loading" | "signed-out" | "signed-in" | "not-admin"; email: string | null };
const adminState = createState<AdminState>({ status: "loading", email: null }, { status: "loading", email: null });
const authWatchers = new Set<(u: User | null) => void>();
let authStarted = false;

function startAuth() {
  if (authStarted || typeof window === "undefined") return;
  authStarted = true;
  onAuthStateChanged(auth, (u) => {
    adminState.set(
      !u ? { status: "signed-out", email: null } : { status: isAdminEmail(u.email) ? "signed-in" : "not-admin", email: u.email },
    );
    authWatchers.forEach((w) => w(u));
  });
}

export const useAdmin = () => {
  startAuth();
  return useSyncExternalStore(adminState.subscribe, adminState.get, adminState.server);
};

export async function login(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (!isAdminEmail(cred.user.email)) {
    await signOut(auth);
    throw new Error("This account doesn't have admin access.");
  }
}

export const logout = () => signOut(auth);

// ——— Live Firestore collections

type CollectionState<T> = { items: T[]; loaded: boolean; error: string | null };

function liveCollection<T extends { id: string }>(
  name: string,
  sortField: string,
  adminOnly: boolean,
  transform: (items: T[]) => T[] = (items) => items,
) {
  const EMPTY: CollectionState<T> = { items: [], loaded: false, error: null };
  const state = createState<CollectionState<T>>(EMPTY, EMPTY);
  let stop: (() => void) | null = null;
  let users = 0;
  let allowed = !adminOnly; // admin collections are only readable by a signed-in admin

  const start = () => {
    if (stop || users === 0 || !allowed) return;
    stop = onSnapshot(
      query(collection(db, name), orderBy(sortField, "desc")),
      (snap) =>
        state.set({ items: transform(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))), loaded: true, error: null }),
      (err) => {
        console.error(`[firestore:${name}]`, err);
        stop = null;
        state.set({ items: [], loaded: true, error: err.message });
      },
    );
  };
  const halt = () => {
    stop?.();
    stop = null;
  };

  if (adminOnly) {
    authWatchers.add((u) => {
      allowed = !!u && isAdminEmail(u.email);
      if (allowed) start();
      else {
        halt();
        state.set(EMPTY);
      }
    });
  }

  const subscribe = (l: Listener) => {
    const off = state.subscribe(l);
    users++;
    if (adminOnly) startAuth();
    start();
    return () => {
      off();
      if (--users === 0) halt();
    };
  };

  return { get: state.get, use: () => useSyncExternalStore(subscribe, state.get, state.server) };
}

// Bundles get their colours & stock from their pieces (see resolveProduct)
const productsCol = liveCollection<Product>("products", "createdAt", false, (all) => all.map((p) => resolveProduct(p, all)));
const ordersCol = liveCollection<Order>("orders", "createdAt", true);
const messagesCol = liveCollection<Message>("messages", "createdAt", true);

// ——— Products

/** { items, loaded, error } — use `loaded` to show skeletons instead of "empty". */
export const useProductsState = () => productsCol.use();
export const useProducts = () => productsCol.use().items;
export const useActiveProducts = () => {
  const all = useProducts();
  return useMemo(() => all.filter(isListed), [all]);
};
export const useProduct = (idOrSlug: string) => useProducts().find((p) => p.id === idOrSlug || p.slug === idOrSlug);

export const saveProduct = (product: Product) => setDoc(doc(db, "products", product.id), product);
/** Images in `urls` that no product other than `productId` uses. */
const unusedImages = (urls: string[], productId: string) =>
  urls.filter((u) => !productsCol.get().items.some((p) => p.id !== productId && p.images.includes(u)));

/** Admin: delete images from the image host unless another product still uses them. */
export const releaseImages = (urls: string[], productId: string) => deleteHostedImages(unusedImages(urls, productId));

/** Admin: delete the product, then its images on ImageKit (if no other product uses them). */
export async function deleteProduct(id: string) {
  const images = productsCol.get().items.find((p) => p.id === id)?.images ?? [];
  await deleteDoc(doc(db, "products", id));
  await releaseImages(images, id);
}
export const setProductActive = (id: string, active: boolean) => updateDoc(doc(db, "products", id), { active });
/** Admin: only sell this piece inside sets (hidden as a single product). */
/** Signature pieces: the "featured" products shown on the home page */
export const setProductFeatured = (id: string, featured: boolean) => updateDoc(doc(db, "products", id), { featured });

export const setProductSetOnly = (id: string, setOnly: boolean) => updateDoc(doc(db, "products", id), { setOnly });

export const setColorQuantity = (productId: string, colorId: string, quantity: number) => {
  const p = productsCol.get().items.find((x) => x.id === productId);
  if (!p) return Promise.resolve();
  const q = Math.max(0, Math.floor(quantity) || 0);
  return updateDoc(doc(db, "products", productId), {
    colors: p.colors.map((c) => (c.id === colorId ? { ...c, quantity: q } : c)),
  });
};
// ——— Category photos and descriptions chosen by the admin
// (settings/categories → { images: { [slug]: url }, descriptions: { [slug]: text } })

type CategoryImagesState = {
  images: Record<string, string>;
  descriptions: Record<string, string>;
  /** Delivery fee in $ per main category */
  deliveryFees: Record<string, number>;
  /** Price of the cushion insert in $, if the admin changed it */
  insertPrice?: number;
  loaded: boolean;
};
const NO_CATEGORY_IMAGES: CategoryImagesState = { images: {}, descriptions: {}, deliveryFees: {}, loaded: false };
const categoryImagesState = createState<CategoryImagesState>(NO_CATEGORY_IMAGES, NO_CATEGORY_IMAGES);
const categoryImagesDoc = () => doc(db, "settings", "categories");
let categoryImagesUsers = 0;
let stopCategoryImages: (() => void) | null = null;

const subscribeCategoryImages = (l: Listener) => {
  const off = categoryImagesState.subscribe(l);
  if (categoryImagesUsers++ === 0)
    stopCategoryImages = onSnapshot(
      categoryImagesDoc(),
      (snap) =>
        categoryImagesState.set({
          images: (snap.data()?.images as Record<string, string>) ?? {},
          descriptions: (snap.data()?.descriptions as Record<string, string>) ?? {},
          deliveryFees: (snap.data()?.deliveryFees as Record<string, number>) ?? {},
          insertPrice: typeof snap.data()?.insertPrice === "number" ? (snap.data()!.insertPrice as number) : undefined,
          loaded: true,
        }),
      (err) => {
        console.error("[firestore:settings/categories]", err);
        categoryImagesState.set({ images: {}, descriptions: {}, deliveryFees: {}, loaded: true }); // fall back to the built-in photos
      },
    );
  return () => {
    off();
    if (--categoryImagesUsers === 0) {
      stopCategoryImages?.();
      stopCategoryImages = null;
    }
  };
};

/** { images, descriptions, loaded } — wait for `loaded` so the built-in photo doesn't flash before the admin's one. */
export const useCategoryImages = () =>
  useSyncExternalStore(subscribeCategoryImages, categoryImagesState.get, categoryImagesState.server);

/** Admin: set a category's photo (`null` = back to the built-in one), then delete the old upload if nothing uses it. */
export async function setCategoryImage(slug: string, url: string | null) {
  const previous = categoryImagesState.get().images[slug];
  const images = { ...categoryImagesState.get().images };
  if (url) images[slug] = url;
  else delete images[slug];
  await setDoc(categoryImagesDoc(), { ...categorySettings(), images });
  if (previous && previous !== url && !Object.values(images).includes(previous)) void releaseImages([previous], "");
}

const categorySettings = () => {
  const { images, descriptions, deliveryFees, insertPrice } = categoryImagesState.get();
  return { images, descriptions, deliveryFees, ...(insertPrice !== undefined ? { insertPrice } : {}) };
};

/** Price of the cushion insert in $ (Admin → Categories → Cushions). */
export const useInsertPrice = () => useCategoryImages().insertPrice ?? DEFAULT_INSERT_PRICE;

/** Admin: set the cushion insert price (`null` = back to the default). */
export async function setInsertPrice(price: number | null) {
  const { insertPrice: _old, ...rest } = categorySettings();
  void _old;
  await setDoc(categoryImagesDoc(), price === null ? rest : { ...rest, insertPrice: Math.max(0, Math.round(price * 100) / 100) });
}

/** Admin: set the standard or furniture delivery fee in $ (`null` = back to the default). */
export async function setDeliveryFee(kind: DeliveryKind, fee: number | null) {
  const deliveryFees = { ...categoryImagesState.get().deliveryFees };
  if (fee === null) delete deliveryFees[kind];
  else deliveryFees[kind] = Math.max(0, Math.round(fee * 100) / 100);
  await setDoc(categoryImagesDoc(), { ...categorySettings(), deliveryFees });
}

/** The delivery fees, waiting for them to load if nothing has yet (used when placing an order). */
async function currentPriceSettings(): Promise<{ deliveryFees: Record<string, number>; insertPrice: number }> {
  const state = categoryImagesState.get();
  if (state.loaded) return { deliveryFees: state.deliveryFees, insertPrice: state.insertPrice ?? DEFAULT_INSERT_PRICE };
  try {
    const data = (await getDoc(categoryImagesDoc())).data();
    return {
      deliveryFees: (data?.deliveryFees as Record<string, number>) ?? {},
      insertPrice: typeof data?.insertPrice === "number" ? data.insertPrice : DEFAULT_INSERT_PRICE,
    };
  } catch {
    return { deliveryFees: {}, insertPrice: DEFAULT_INSERT_PRICE };
  }
}

/** Admin: set a category's description (empty = back to the built-in one). */
export async function setCategoryDescription(slug: string, text: string) {
  const descriptions = { ...categoryImagesState.get().descriptions };
  if (text.trim()) descriptions[slug] = text.trim();
  else delete descriptions[slug];
  await setDoc(categoryImagesDoc(), { ...categorySettings(), descriptions });
}

// ——— Cart (per visitor, localStorage)

const CART_KEY = "rd:v1:cart";
let cartCache: { raw: string | null; value: CartLine[] } | null = null;
const cartListeners = new Set<Listener>();
const NO_LINES: CartLine[] = [];

const readCart = (): CartLine[] => {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CART_KEY);
  } catch {}
  if (cartCache && cartCache.raw === raw) return cartCache.value;
  let value: CartLine[] = NO_LINES;
  try {
    value = raw ? (JSON.parse(raw) as CartLine[]) : NO_LINES;
  } catch {}
  cartCache = { raw, value };
  return value;
};
const writeCart = (lines: CartLine[]) => {
  const raw = JSON.stringify(lines);
  try {
    localStorage.setItem(CART_KEY, raw);
  } catch {}
  cartCache = { raw, value: lines };
  cartListeners.forEach((l) => l());
};
const subscribeCart = (l: Listener) => {
  cartListeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === CART_KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    cartListeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export const useCart = () => useSyncExternalStore(subscribeCart, readCart, () => NO_LINES);

export const addToCart = (productId: string, colorId: string, qty = 1, sizeId?: string, insert?: boolean) => {
  const lines = readCart();
  const i = lines.findIndex((l) => sameLine(l, productId, colorId, sizeId, insert));
  writeCart(
    i === -1
      ? [...lines, { productId, colorId, qty, ...(sizeId ? { sizeId } : {}), ...(insert ? { insert: true } : {}) }]
      : lines.map((l, j) => (j === i ? { ...l, qty: l.qty + qty } : l)),
  );
};

export const setCartQty = (productId: string, colorId: string, qty: number, sizeId?: string, insert?: boolean) => {
  const lines = readCart();
  writeCart(
    qty <= 0
      ? lines.filter((l) => !sameLine(l, productId, colorId, sizeId, insert))
      : lines.map((l) => (sameLine(l, productId, colorId, sizeId, insert) ? { ...l, qty } : l)),
  );
};

export const clearCart = () => writeCart([]);

// The customer's details, remembered on this device so the next order is quicker
const CUSTOMER_KEY = "rd:v1:customer";
export function savedCustomer(): Partial<Customer> {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "{}") as Partial<Customer>;
  } catch {
    return {};
  }
}
function rememberCustomer({ name, phone, email, city, address }: Customer) {
  try {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone, email, city, address }));
  } catch {}
}

const cartOpenState = createState(false, false);
export const setCartOpen = (v: boolean) => cartOpenState.set(v);
export const useCartOpen = () => useSyncExternalStore(cartOpenState.subscribe, cartOpenState.get, cartOpenState.server);

/** Cart lines joined with live product data. */
export const useCartDetails = () => {
  const lines = useCart();
  const products = useProducts();
  const { deliveryFees, insertPrice = DEFAULT_INSERT_PRICE } = useCategoryImages();
  return useMemo(() => {
    const items = lines.flatMap((l) => {
      const product = products.find((p) => p.id === l.productId);
      const color = product?.colors.find((c) => c.id === l.colorId);
      if (!product || !color || !canBuyAlone(product, products)) return [];
      const size = findSize(product, l.sizeId);
      const insert = !!l.insert && offersInsert(product);
      const price = priceFor(product, l.sizeId) + (insert ? insertPrice : 0);
      return [{ ...l, insert, product, color, size, price, readyNow: color.quantity >= l.qty, lineTotal: price * l.qty }];
    });
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const delivery = deliveryFeeFor(items.map((i) => i.product.category), deliveryFees);
    const withFurniture = includesFurniture(items.map((i) => i.product.category));
    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal,
      delivery,
      /** true when the furniture delivery fee applies */
      withFurniture,
      total: subtotal + delivery,
      hasMadeToOrder: items.some((i) => !i.readyNow),
    };
  }, [lines, products, deliveryFees, insertPrice]);
};

// ——— Orders

export const useOrders = () => ordersCol.use().items;

/** Customer checkout: creates the order. Stock is deducted when the shop confirms it. */
/** Places an order for the bag — or, with `lines`, for just those items ("Order now"), leaving the bag as it is. */
export async function placeOrder(customer: Customer, lines?: CartLine[]): Promise<Order> {
  const products = productsCol.get().items;
  const { deliveryFees, insertPrice } = await currentPriceSettings();
  const items: OrderItem[] = (lines ?? readCart()).flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    const col = p?.colors.find((x) => x.id === l.colorId);
    if (!p || !col || !canBuyAlone(p, products)) return [];
    const parts = p.bundle?.length ? bundleParts(p, col.id, products) : undefined;
    const size = findSize(p, l.sizeId);
    const insert = !!l.insert && offersInsert(p);
    return [{
      productId: p.id, colorId: col.id, name: insert ? `${p.name} — ${INSERT_LABEL}` : p.name, colorName: col.name, colorHex: col.hex,
      ...(size ? { sizeId: size.id, sizeLabel: size.label } : {}),
      price: priceFor(p, l.sizeId) + (insert ? insertPrice : 0), qty: l.qty, image: productImage(p, col, products) ?? "", readyNow: col.quantity >= l.qty,
      ...(parts?.length ? { parts } : {}),
    }];
  });
  if (items.length === 0) throw new Error("Your bag is empty.");
  // One delivery fee per order: the highest among the categories ordered (Admin → Categories)
  const categoriesOrdered = (lines ?? readCart()).flatMap((l) => products.find((x) => x.id === l.productId)?.category ?? []);
  const delivery = deliveryFeeFor(categoriesOrdered, deliveryFees);

  const now = new Date();
  const order: Omit<Order, "id"> = {
    number: `RD-${now.getFullYear().toString().slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}-${uid().slice(0, 4).toUpperCase()}`,
    createdAt: now.toISOString(),
    customer,
    items,
    delivery,
    total: items.reduce((s, i) => s + i.price * i.qty, 0) + delivery,
    status: "New",
    payment: "Cash on delivery",
    stockApplied: false,
  };
  const ref = await addDoc(collection(db, "orders"), order);
  // Email the order to the shop (and a copy to the customer) — never blocks the order
  void fetch("/api/order-email", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: ref.id }) }).catch(() => {});
  if (!lines) clearCart();
  rememberCustomer(customer);
  return { ...order, id: ref.id };
}

/**
 * Admin: change status. The first move out of "New" (except to Cancelled) deducts
 * stock; cancelling an order whose stock was deducted puts it back.
 */
export async function updateOrderStatus(id: string, status: OrderStatus) {
  await runTransaction(db, async (tx) => {
    const orderRef = doc(db, "orders", id);
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const order = snap.data() as Order;
    const deduct = !order.stockApplied && status !== "New" && status !== "Cancelled";
    const restore = order.stockApplied && status === "Cancelled";

    if (deduct || restore) {
      // Bundles take stock from their pieces
      const usage = order.items.flatMap((i) =>
        i.parts?.length
          ? i.parts.map((part) => ({ productId: part.productId, colorId: part.colorId, qty: part.qty * i.qty }))
          : [{ productId: i.productId, colorId: i.colorId, qty: i.qty }],
      );
      const ids = [...new Set(usage.map((u) => u.productId))];
      const docs = await Promise.all(ids.map((pid) => tx.get(doc(db, "products", pid))));
      docs.forEach((d) => {
        if (!d.exists()) return;
        const p = d.data() as Product;
        const colors = p.colors.map((c) => {
          const used = usage.filter((u) => u.productId === d.id && u.colorId === c.id).reduce((s, u) => s + u.qty, 0);
          return used ? { ...c, quantity: Math.max(0, c.quantity + (deduct ? -used : used)) } : c;
        });
        tx.update(d.ref, { colors });
      });
    }
    tx.update(orderRef, { status, stockApplied: deduct ? true : restore ? false : order.stockApplied });
  });
}

export const deleteOrder = (id: string) => deleteDoc(doc(db, "orders", id));

// ——— Messages

export const useMessages = () => messagesCol.use().items;

export const addMessage = (m: Omit<Message, "id" | "createdAt" | "read">) =>
  addDoc(collection(db, "messages"), { ...m, createdAt: new Date().toISOString(), read: false });

export const markMessageRead = (id: string) => updateDoc(doc(db, "messages", id), { read: true });
export const deleteMessage = (id: string) => deleteDoc(doc(db, "messages", id));

// ——— Utilities

export const exportData = () =>
  JSON.stringify(
    { products: productsCol.get().items, orders: ordersCol.get().items, messages: messagesCol.get().items, exportedAt: new Date().toISOString() },
    null,
    2,
  );

/** false during server render / hydration, true once running in the browser. */
export const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
