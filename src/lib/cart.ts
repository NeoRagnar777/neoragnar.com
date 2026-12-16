/* Cart in localStorage: a list of { product, plan }. Prices are never stored
   here — the store API prices every order from the product files. */

export type CartItem = { product: string; plan: string }
const KEY = 'nr-cart-v1'
const EVENT = 'nr-cart-change'

export function readCart(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(raw)
      ? raw.filter((i): i is CartItem => typeof i?.product === 'string' && typeof i?.plan === 'string').slice(0, 10)
      : []
  } catch {
    return []
  }
}

function write(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* private mode: the cart lives for this page only */
  }
  window.dispatchEvent(new Event(EVENT))
}

/** One license per product: adding a product again replaces its plan. */
export function addToCart(item: CartItem) {
  write([...readCart().filter((i) => i.product !== item.product), item])
}

export function removeFromCart(product: string) {
  write(readCart().filter((i) => i.product !== product))
}

export function clearCart() {
  write([])
}

export function cartCount(): number {
  return readCart().length
}

export function onCartChange(fn: () => void) {
  window.addEventListener(EVENT, fn)
  window.addEventListener('storage', (e) => e.key === KEY && fn())
}
