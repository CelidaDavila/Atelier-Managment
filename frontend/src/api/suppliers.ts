export type Supplier = {
  id: number
  name: string
  contact: string
  email: string
  phone: string
}

const suppliersUrl = '/api/suppliers'

export async function listSuppliers(signal: AbortSignal): Promise<Supplier[]> {
  const response = await fetch(suppliersUrl, { signal })
  if (!response.ok) throw new Error('No se pudieron cargar los proveedores.')
  return response.json()
}

export async function saveSupplier(
  { name, contact, email, phone }: Supplier,
  id?: number,
): Promise<Supplier> {
  const response = await fetch(id === undefined ? suppliersUrl : `${suppliersUrl}/${id}`, {
    method: id === undefined ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, contact, email, phone }),
  })
  if (!response.ok) throw new Error('No se pudo guardar el proveedor.')
  return response.json()
}
