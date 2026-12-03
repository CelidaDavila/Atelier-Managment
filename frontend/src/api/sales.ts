export type SaleItem = {
  productId: number
  name: string
  size: string
  color: string
  qty: number
  price: number
}

export type Sale = {
  id: string
  date: string
  customerId?: number
  items: SaleItem[]
  total: number
}

const salesUrl = '/api/sales'

export async function listSales(signal: AbortSignal): Promise<Sale[]> {
  const response = await fetch(salesUrl, { signal })
  if (!response.ok) throw new Error('No se pudieron cargar las ventas.')
  return response.json()
}

export async function createSale(requestId: string, items: SaleItem[], customerId?: number): Promise<Sale> {
  const response = await fetch(salesUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId,
      customerId,
      items: items.map(({ price, ...item }) => ({ ...item, priceCents: Math.round(price * 100) })),
    }),
  })
  if (response.status === 409) {
    throw new Error('Ya se registró una versión anterior de este ticket. Vuelve a ingresar los datos originales para confirmarlo.')
  }
  if (!response.ok) throw new Error('No se pudo registrar la venta.')
  return response.json()
}
