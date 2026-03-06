export type Profile = {
  id: string
  full_name: string | null
  phone: string | null
  created_at: string
}

export type Room = {
  id: string
  landlord_id: string
  title: string
  description: string | null
  price: number
  room_type: string
  area: string | null
  bills_included: boolean
  available_from: string
  published: boolean
  photo_url: string | null
  enquiries: number
  views: number
  created_at: string
}

export type Tenant = {
  id: string
  landlord_id: string
  room_id: string | null
  full_name: string
  email: string | null
  phone: string | null
  rent_amount: number
  rent_due_day: number
  payment_status: 'paid' | 'pending' | 'overdue'
  move_in_date: string | null
  created_at: string
}

export type Document = {
  id: string
  tenant_id: string
  landlord_id: string
  name: string
  file_url: string | null
  doc_type: string
  created_at: string
}
