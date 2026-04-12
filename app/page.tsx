import { supabase } from '@/lib/supabaseClient'
import { revalidatePath } from 'next/cache'
import ClientsTable from './clients-table'

const BUSINESS_ID = '11111111-1111-1111-1111-111111111111'

type Props = {
  searchParams: Promise<{ month?: string }>
}

type Client = {
  id: string
  name: string
  dni: string
  payment_status: 'al_dia' | 'debe'
  last_payment_date: string | null
  plan_name: string
  plan_price: number
}

function getCurrentMonth() {
  return new Date().toISOString().slice(0, 7)
}

/* ---------------- SERVER ACTION ---------------- */
async function createPayment(formData: FormData) {
  'use server'

  const clientId = formData.get('client_id') as string | null
  const method = formData.get('method') as string | null
  const period = formData.get('period') as string | null

  /*  VALIDACIONES */
  if (!clientId) throw new Error('Client requerido')
  if (!method) throw new Error('Método requerido')
  if (!period) throw new Error('Periodo requerido')

  const { data: clientPlan, error: clientPlanError } = await supabase
    .from('clients')
    .select('plan:plans (price)')
    .eq('id', clientId)
    .single()

  if (clientPlanError) {
    throw new Error(clientPlanError.message)
  }

  const amount = clientPlan?.plan?.price

  if (!amount || Number(amount) <= 0) {
    throw new Error('Plan inválido o sin precio')
  }

  /* 💾 INSERT */
  const { error } = await supabase.from('payments').insert({
    client_id: clientId,
    amount,
    method,
    period,
  })

  if (error) {
    throw new Error(error.message)
  }

  /* 🔄 REVALIDATE */
  revalidatePath('/')
}

/* ---------------- PAGE ---------------- */
export default async function Home(props: Props) {
  const searchParams = await props.searchParams
  const month = searchParams.month || getCurrentMonth()

  /* 📡 DATA */
  const { data: clientsData, error: clientsError } =
    await supabase.rpc('get_clients_with_status', {
      p_business_id: BUSINESS_ID,
      p_month: month,
    })

  const { data: revenueData, error: revenueError } =
    await supabase.rpc('get_monthly_revenue', {
      p_business_id: BUSINESS_ID,
      p_month: month,
    })

  if (clientsError) {
    throw new Error(clientsError.message)
  }

  if (revenueError) {
    throw new Error(revenueError.message)
  }

  const clients: Client[] = clientsData ?? []
  const revenue: number = revenueData ?? 0

  const clientIds = clients.map((c) => c.id)
  const { data: plansData, error: plansError } = await supabase
    .from('clients')
    .select('id, plan:plans (name, price)')
    .in('id', clientIds)

  if (plansError) {
    throw new Error(plansError.message)
  }

  const plansByClientId = new Map(
    (plansData ?? []).map((row) => [row.id, row.plan])
  )

  const clientsWithPlans = clients.map((client) => {
    const plan = plansByClientId.get(client.id)
    if (!plan) {
      throw new Error(`Cliente sin plan: ${client.id}`)
    }
    return {
      ...client,
      plan_name: plan.name,
      plan_price: plan.price,
    }
  })

  return (
    <ClientsTable
      members={clientsWithPlans}
      selectedMonth={month}
      revenue={revenue}
      onCreatePayment={createPayment}
    />
  )
}
