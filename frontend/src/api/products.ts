export type Variant = { size: string; color: string; stock: number }

export type Product = {
  id: number
  version: number
  name: string
  sku: string
  category: string
  price: number
  supplierId: number | null
  tone: string
  photoUrl: string | null
  variants: Variant[]
}

export type ProductInput = Omit<Product, 'id' | 'version' | 'photoUrl'> & { photo?: string | null }
const productsUrl = '/api/products'

export async function listProducts(signal: AbortSignal): Promise<Product[]> {
  const response = await fetch(productsUrl, { signal })
  if (!response.ok) throw new Error('No se pudo cargar el catálogo.')
  return response.json()
}

async function writeProduct(url: string, method: 'POST' | 'PATCH', data: object): Promise<Product> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new Error(body?.error || 'No se pudo guardar el cambio.')
  return body
}

export function saveProduct({ price, ...fields }: ProductInput, existing: Product | null) {
  const data = { ...fields, priceCents: Math.round(price * 100) }
  return existing
    ? writeProduct(`${productsUrl}/${existing.id}`, 'PATCH', { ...data, version: existing.version })
    : writeProduct(productsUrl, 'POST', data)
}

export function adjustStock(product: Product, variant: Variant, type: string, qty: number, reason: string) {
  return writeProduct(`${productsUrl}/${product.id}/stock-movements`, 'POST', {
    size: variant.size,
    color: variant.color,
    version: product.version,
    type,
    qty,
    reason,
  })
}
