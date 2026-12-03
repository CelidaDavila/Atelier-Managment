export type Customer = {
  id: number
  name: string
  email: string
  phone: string
}

const customersUrl = '/api/customers'

export async function listCustomers(signal: AbortSignal): Promise<Customer[]> {
  const response = await fetch(customersUrl, { signal })
  if (!response.ok) throw new Error('No se pudieron cargar los clientes.')
  return response.json()
}

export async function saveCustomer(
  { name, email, phone }: Customer,
  id?: number,
): Promise<Customer> {
  const response = await fetch(id === undefined ? customersUrl : `${customersUrl}/${id}`, {
    method: id === undefined ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone }),
  })
  if (!response.ok) throw new Error('No se pudo guardar el cliente.')
  return response.json()
}
